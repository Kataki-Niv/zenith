import { GoogleGenerativeAI } from "@google/generative-ai";

type ExplanationRequest = {
  location?: unknown;
  monthlyBill?: unknown;
  systemSizeKW?: unknown;
  paybackYears?: unknown;
  investmentLabel?: unknown;
};

function asFiniteNumber(value: unknown) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function buildFallbackExplanation(body: ExplanationRequest) {
  const location =
    typeof body.location === "string" && body.location.trim()
      ? body.location.trim()
      : "this location";
  const monthlyBill = asFiniteNumber(body.monthlyBill);
  const systemSizeKW = asFiniteNumber(body.systemSizeKW);
  const paybackYears = asFiniteNumber(body.paybackYears);
  const investmentLabel =
    typeof body.investmentLabel === "string" && body.investmentLabel.trim()
      ? body.investmentLabel.trim().toUpperCase()
      : "GOOD";

  return [
    `${investmentLabel}: This appears to be a practical rooftop solar case for ${location}.`,
    `The model recommends about ${
      systemSizeKW !== null ? systemSizeKW.toFixed(1) : "the shown"
    } kW based on ${
      monthlyBill !== null
        ? `a monthly bill of INR ${Math.round(monthlyBill).toLocaleString("en-IN")}`
        : "the entered electricity bill"
    }.`,
    `The estimated payback is ${
      paybackYears !== null ? `${paybackYears.toFixed(1)} years` : "shown in the dashboard"
    } before applying any subsidy benefit.`,
    "After payback, savings mainly come from lower grid electricity purchases.",
    "Actual results can vary with roof shading, final DISCOM tariff, net-metering terms, and maintenance.",
  ].join("\n");
}

export async function POST(req: Request) {
  let body: ExplanationRequest;

  try {
    body = (await req.json()) as ExplanationRequest;
  } catch {
    return Response.json(
      {
        text:
          "GOOD: This appears to be a practical rooftop solar case based on the calculated payback.\n" +
          "The result is an estimate before subsidy and depends on tariff, generation, and system cost assumptions.\n" +
          "After payback, savings mainly come from lower grid electricity purchases.\n" +
          "Actual results can vary with roof shading, final DISCOM tariff, net-metering terms, and maintenance.",
      },
      { status: 400 }
    );
  }

  const fallbackText = buildFallbackExplanation(body);
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    return Response.json({ text: fallbackText }, { status: 200 });
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const location = body.location ?? "the entered location";
    const monthlyBill = body.monthlyBill ?? "the entered bill";
    const systemSizeKW = body.systemSizeKW ?? "the recommended";
    const paybackYears = body.paybackYears ?? "the estimated";

    const prompt = `
You are a senior solar energy advisor for Indian households.

User data already calculated by the application:
- Location: ${location}
- Monthly electricity bill: INR ${monthlyBill}
- Recommended solar system size: ${systemSizeKW} kW
- Estimated payback period before subsidy: ${paybackYears} years

Your task:
Explain the solar feasibility clearly and honestly.

Rules:
- First, state whether this is a GOOD, MODERATE, or POOR solar investment.
- Explain why the payback period is ${paybackYears} years.
- Make it clear these The Payback Pulse figures are before subsidy.
- Mention what happens after the payback period.
- Include one realistic limitation or expectation.
- Do not invent numbers or schemes.

Formatting:
- No markdown.
- No bold or italic markers.
- No emojis.
- 5 concise lines maximum.
`;

    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();

    return Response.json({ text: text || fallbackText });
  } catch (error) {
    console.error("Gemini explanation error:", error);
    return Response.json({ text: fallbackText }, { status: 200 });
  }
}
