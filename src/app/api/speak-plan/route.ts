import { NextRequest, NextResponse } from "next/server";
import { EdgeTTS } from "edge-tts-universal";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const text = typeof body?.text === "string" ? body.text.trim() : "";
    const lang = typeof body?.lang === "string" ? body.lang : "";

    if (!text || !lang) {
      return NextResponse.json(
        { error: "text and lang are required" },
        { status: 400 }
      );
    }

    const safeText = text.slice(0, 1500);
    const voice = "ur-PK-UzmaNeural";

    const tts = new EdgeTTS(safeText, voice, {
      rate: "-5%",
      pitch: "+0Hz",
    });

    const result = await tts.synthesize();
    const arrayBuffer = await result.audio.arrayBuffer();

    if (!arrayBuffer || arrayBuffer.byteLength === 0) {
      return NextResponse.json(
        { error: "TTS returned empty audio" },
        { status: 502 }
      );
    }

    const audioBase64 = Buffer.from(arrayBuffer).toString("base64");

    return NextResponse.json({
      audioBase64,
      mimeType: "audio/mpeg",
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to synthesize speech";
    console.error("Speak-plan TTS error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}