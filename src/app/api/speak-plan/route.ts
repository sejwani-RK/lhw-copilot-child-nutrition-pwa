import { NextRequest, NextResponse } from "next/server";

interface GeminiPart {
  inlineData?: {
    data?: string;
    mimeType?: string;
  };
}

interface GeminiAudioResponse {
  candidates?: Array<{
    content?: {
      parts?: GeminiPart[];
    };
  }>;
  error?: {
    message?: string;
  };
}

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is missing in .env.local" },
        { status: 500 }
      );
    }

    const { text, lang } = await req.json();
    if (!text || !lang) {
      return NextResponse.json(
        { error: "text and lang are required" },
        { status: 400 }
      );
    }

    const languageLabel = lang === "sd" ? "Sindhi" : "Urdu";
    const promptText = `Read the following ${languageLabel} nutrition guidance clearly, warmly, and at a calm, easy-to-understand pace for a Lady Health Worker and mother in rural Sindh. Speak ONLY the text below with no extra commentary:\n\n${text}`;

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;

    const geminiRes = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            role: "user",
            parts: [{ text: promptText }],
          },
        ],
        generationConfig: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: "Aoede",
              },
            },
          },
        },
      }),
    });

    const data = (await geminiRes.json()) as GeminiAudioResponse;

    if (!geminiRes.ok) {
      return NextResponse.json(
        { error: data.error?.message || "Gemini audio request failed" },
        { status: geminiRes.status }
      );
    }

    const parts = data.candidates?.[0]?.content?.parts ?? [];
    const audioPart = parts.find(
      (
        part
      ): part is GeminiPart & { inlineData: { data: string; mimeType?: string } } =>
        Boolean(part.inlineData?.data)
    );

    if (!audioPart) {
      return NextResponse.json(
        { error: "No audio returned by model" },
        { status: 502 }
      );
    }

    return NextResponse.json({
      audioBase64: audioPart.inlineData.data,
      mimeType: audioPart.inlineData.mimeType || "audio/pcm;rate=24000",
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to synthesize speech";
    console.error("Speak plan error:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}