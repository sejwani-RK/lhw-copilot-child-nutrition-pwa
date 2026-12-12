import { NextRequest, NextResponse } from "next/server";
import { EdgeTTS } from "edge-tts-universal";
import { spawn } from "node:child_process";
import {
  EDGE_VOICES,
  ESPEAK_VOICES,
  SpeechLang,
  isSpeechLang,
  textForNeuralVoice,
} from "@/lib/speech";

const MAX_CHARS = 4000;

type SpeechResult = {
  audio: Buffer;
  mimeType: string;
  engine: string;
  voice: string;
};

/** Online neural voice (Microsoft Edge read-aloud). */
async function synthesizeWithEdge(
  text: string,
  lang: SpeechLang
): Promise<SpeechResult> {
  const voice =
    process.env[`TTS_VOICE_${lang.toUpperCase()}`]?.trim() || EDGE_VOICES[lang];
  const tts = new EdgeTTS(textForNeuralVoice(text, lang), voice, {
    rate: lang === "en" ? "+0%" : "-8%",
    pitch: "+0Hz",
  });
  const result = await Promise.race([
    tts.synthesize(),
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("Edge TTS timed out")), 12000)
    ),
  ]);
  const arrayBuffer = await result.audio.arrayBuffer();
  if (!arrayBuffer || arrayBuffer.byteLength === 0) {
    throw new Error("Edge TTS returned empty audio");
  }
  return {
    audio: Buffer.from(arrayBuffer),
    mimeType: "audio/mpeg",
    engine: "edge-neural",
    voice,
  };
}

/**
 * Offline fallback for self-hosted / clinic-laptop deployments: espeak-ng has
 * native Urdu and Sindhi voices. Silently unavailable on hosts without it
 * (e.g. Vercel), in which case the client falls back to browser speech.
 */
function synthesizeWithEspeak(
  text: string,
  lang: SpeechLang
): Promise<SpeechResult> {
  const voice = ESPEAK_VOICES[lang];
  return new Promise((resolve, reject) => {
    const proc = spawn(
      "espeak-ng",
      ["-v", voice, "-s", lang === "en" ? "160" : "140", "--stdout"],
      { stdio: ["pipe", "pipe", "ignore"] }
    );
    const chunks: Buffer[] = [];
    proc.on("error", reject);
    proc.stdout.on("data", (c: Buffer) => chunks.push(c));
    proc.on("close", (code) => {
      const audio = Buffer.concat(chunks);
      if (code === 0 && audio.byteLength > 44) {
        resolve({ audio, mimeType: "audio/wav", engine: "espeak-ng", voice });
      } else {
        reject(new Error(`espeak-ng exited with code ${code}`));
      }
    });
    proc.stdin.end(text, "utf8");
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const text = typeof body?.text === "string" ? body.text.trim() : "";
    const lang = body?.lang;

    if (!text || !isSpeechLang(lang)) {
      return NextResponse.json(
        { error: "text and lang ('en' | 'ur' | 'sd') are required" },
        { status: 400 }
      );
    }

    const safeText = text.slice(0, MAX_CHARS);
    const errors: string[] = [];
    let result: SpeechResult | null = null;

    if (process.env.TTS_DISABLE_EDGE !== "1") {
      try {
        result = await synthesizeWithEdge(safeText, lang);
      } catch (err) {
        errors.push(`edge: ${err instanceof Error ? err.message : err}`);
      }
    }

    if (!result) {
      try {
        result = await synthesizeWithEspeak(safeText, lang);
      } catch (err) {
        errors.push(`espeak: ${err instanceof Error ? err.message : err}`);
      }
    }

    if (!result) {
      console.error("Speak-plan TTS error:", errors.join(" | "));
      return NextResponse.json(
        { error: "No speech engine available", details: errors },
        { status: 502 }
      );
    }

    return NextResponse.json({
      audioBase64: result.audio.toString("base64"),
      mimeType: result.mimeType,
      engine: result.engine,
      voice: result.voice,
      lang,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to synthesize speech";
    console.error("Speak-plan TTS error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
