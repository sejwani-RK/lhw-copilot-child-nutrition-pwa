import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is missing in .env.local" },
        { status: 500 }
      );
    }

    const { imageBase64, mimeType } = await req.json();
    if (!imageBase64 || !mimeType) {
      return NextResponse.json(
        { error: "Image base64 data and mimeType are required." },
        { status: 400 }
      );
    }

    const safeMime = mimeType === "image/jpg" ? "image/jpeg" : mimeType;

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-3.5-flash-lite",
      generationConfig: {
        responseMimeType: "application/json",
      },
    });

    const prompt = `You are a medical data extraction assistant for Lady Health Workers in Sindh, Pakistan.
Examine this photo of a handwritten child health card, growth register, or vaccination log (which may contain English, Urdu, or Sindhi handwriting and numbers).
Extract the values into this exact JSON structure. If a field is missing or illegible, set it to null instead of guessing or writing "Unknown":
{
  "childName": string | null,
  "ageMonths": number | null,
  "weightKg": number | null,
  "muacCm": number | null,
  "village": string | null,
  "notes": "concise summary of vaccines, growth remarks, or feeding notes"
}`;

    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: imageBase64,
          mimeType: safeMime,
        },
      },
    ]);

    const rawText = result.response.text();
    const cleanedJson = rawText.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(cleanedJson);

    return NextResponse.json(parsed);
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Unknown Gemini OCR error";
    console.error("OCR extraction error:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}