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

    const { childName, ageMonths, weightKg, muacCm, status, district, village, notes } =
      await req.json();

    if (!childName || !status) {
      return NextResponse.json(
        { error: "childName and status are required." },
        { status: 400 }
      );
    }

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
      model: "gemini-3.5-flash-lite",
      generationConfig: {
        responseMimeType: "application/json",
      },
    });

    const prompt = `You are a community nutrition advisor supporting Lady Health Workers (LHWs) in rural Sindh, Pakistan (districts like Tharparkar, Umerkot, Badin, Sanghar).

Create practical, low-cost home nutrition and feeding guidance for this child:
- Child Name: ${childName}
- Age (months): ${ageMonths}
- Weight (kg): ${weightKg}
- MUAC (cm): ${muacCm}
- WHO Triage Status: ${status} (RED = Severe Acute Malnutrition / urgent OTP referral + safe home feeding support while arranging care; YELLOW = Moderate Acute Malnutrition / energy & protein-dense home meals; GREEN = Healthy growth maintenance)
- Location: ${village || "Rural Goth"}, ${district || "Sindh"}
- Notes: ${notes || "None"}

Focus on affordable foods commonly accessible in rural Sindh households (e.g., bajra/wheat porridge or dalia, moong dal / lentils, khichri with a few drops of ghee/oil, mashed seasonal vegetables/pumpkin/spinach, soft egg or curd/yogurt if available, mashed banana/dates if age-appropriate, frequent small feeds, hygiene/handwashing). Keep language warm, respectful, and easy for a mother/caregiver to understand. Do not invent medical diagnoses; if status is RED, emphasize prompt health-facility/OTP referral.

Return strictly this JSON object:
{
  "planEn": "concise 4-5 sentence practical feeding plan in English",
  "planUr": "practical feeding plan in clear Urdu script (اردو)",
  "planSd": "practical feeding plan in clear Sindhi script (سنڌي)"
}`;

    const result = await model.generateContent(prompt);
    const rawText = result.response.text();
    const cleanedJson = rawText.replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(cleanedJson);

    return NextResponse.json(parsed);
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to generate diet plan";
    console.error("Diet plan generation error:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}