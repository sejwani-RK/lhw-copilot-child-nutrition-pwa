import { NextRequest, NextResponse } from "next/server";
import { UniversalEdgeTTS } from "edge-tts-universal";
import { sindhiToUrduReadable } from "@/lib/speech";

type Lang = "en" | "ur" | "sd";

const VOICES: Record<Lang, string> = {
  en: process.env.TTS_VOICE_EN?.trim() || "en-US-EmmaMultilingualNeural",
  ur: process.env.TTS_VOICE_UR?.trim() || "ur-PK-UzmaNeural",
  sd: process.env.TTS_VOICE_SD?.trim() || "ur-PK-UzmaNeural",
};

function isLang(v: unknown): v is Lang {
  return v === "en" || v === "ur" || v === "sd";
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const rawText = typeof body?.text === "string" ? body.text.trim() : "";
    const lang = body?.lang;

    if (!rawText || !isLang(lang)) {
      return NextResponse.json(
        { error: "Valid 'text' and 'lang' ('en' | 'ur' | 'sd') are required" },
        { status: 400 }
      );
    }

    const boundedText = rawText.slice(0, 2500);
    const spokenText =
      lang === "sd" ? sindhiToUrduReadable(boundedText) : boundedText;
    const voice = VOICES[lang];

    const tts = new UniversalEdgeTTS(spokenText, voice, {
      rate: lang === "en" ? "+0%" : "-8%",
      pitch: "+0Hz",
    });

    let timer: ReturnType<typeof setTimeout> | undefined;
    const result = await Promise.race([
      tts.synthesize(),
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () => reject(new Error("UniversalEdgeTTS timed out")),
          10000
        );
      }),
    ]).finally(() => {
      if (timer) clearTimeout(timer);
    });

    const arrayBuffer = await result.audio.arrayBuffer();
    if (!arrayBuffer || arrayBuffer.byteLength === 0) {
      return NextResponse.json(
        { error: "UniversalEdgeTTS returned empty audio" },
        { status: 502 }
      );
    }

    return NextResponse.json({
      audioBase64: Buffer.from(arrayBuffer).toString("base64"),
      mimeType: "audio/mpeg",
      engine: "universal-edge-tts",
      voice,
      lang,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Speech synthesis failed";
    console.error("UniversalEdgeTTS route error:", message);
    return NextResponse.json({ error: message }, { status: 502 });
  }
}