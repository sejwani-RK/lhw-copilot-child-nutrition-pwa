import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      return NextResponse.json(
        { error: "GEMINI_API_KEY is missing in .env.local" },
        { status: 500 }
      );
    }

    const { districtFilter, stats, redCases } = await req.json();

    const prompt = `You are a Public Health Nutrition Advisor for the Sindh Health Department in Pakistan.
Analyze the following live Lady Health Worker (LHW) child screening data for ${
      districtFilter === "ALL" ? "all Sindh target districts" : districtFilter
    }:

- Total Screened: ${stats.total}
- Severe Acute Malnutrition (RED / MUAC < 11.5 cm): ${stats.red}
- Moderate Acute Malnutrition (YELLOW / MUAC 11.5–12.4 cm): ${stats.yellow}
- Healthy Growth (GREEN / MUAC >= 12.5 cm): ${stats.green}
- High-Risk SAM Cases: ${JSON.stringify(redCases)}

Provide a concise, executive 4-bullet District Health Officer (DHO) action brief covering:
1. Immediate RED-case Stabilization Center (NSC) referral priority.
2. Village/Goth hotspot clusters requiring mobile nutrition team deployment.
3. Ready-to-Use Therapeutic Food (RUTF) & micronutrient supply allocation.
4. LHW follow-up & maternal counseling priority for YELLOW cases.

Keep each bullet crisp, actionable, and grounded only in the numbers provided.`;

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;

    const geminiRes = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
      }),
    });

    const data = await geminiRes.json();
    if (!geminiRes.ok) {
      return NextResponse.json(
        { error: data.error?.message || "Failed to generate district brief" },
        { status: geminiRes.status }
      );
    }

    const brief =
      data.candidates?.[0]?.content?.parts?.[0]?.text ||
      "No brief generated.";

    return NextResponse.json({ brief });
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : "Failed to generate brief";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}