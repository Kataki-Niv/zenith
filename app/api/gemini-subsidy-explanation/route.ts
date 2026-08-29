import { GoogleGenerativeAI } from "@google/generative-ai";

type SubsidyExplanationRequest = {
  mode?: unknown;
  location?: unknown;
  jurisdiction?: unknown;
  monthlyBill?: unknown;
  systemSizeKW?: unknown;
  tariff?: unknown;
  batteryKwh?: unknown;
  paybackYears?: unknown;
  centralSubsidy?: unknown;
  stateSubsidy?: unknown;
  totalSubsidy?: unknown;
  taxPolicyBenefit?: unknown;
  totalBenefit?: unknown;
  netSystemCost?: unknown;
  subsidyCoverage?: unknown;
};

function asNumber(value: unknown) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function asText(value: unknown, fallback: string) {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function formatINR(value: unknown) {
  return `INR ${Math.round(asNumber(value)).toLocaleString("en-IN")}`;
}

function buildFallbackExplanation(body: SubsidyExplanationRequest) {
  const mode = asText(body.mode, "Residential");
  const location = asText(body.location, "this project");
  const jurisdiction = asText(body.jurisdiction, "the selected jurisdiction");
  const systemSizeKW = asNumber(body.systemSizeKW);
  const paybackYears = asNumber(body.paybackYears);
  const centralSubsidy = asNumber(body.centralSubsidy);
  const stateSubsidy = asNumber(body.stateSubsidy);
  const totalSubsidy = asNumber(body.totalSubsidy);
  const subsidyCoverage = asNumber(body.subsidyCoverage);

  if (mode.toLowerCase().includes("c&i")) {
    return [
      "GOOD: This project is evaluated through tax and policy benefits, not direct residential subsidies.",
      `For ${location}, the modeled policy benefit is ${formatINR(body.totalBenefit)}.`,
      "Residential PM Surya Ghar capital subsidy is not applied to this C&I scenario.",
      "Battery storage is treated as additional project cost unless a specific battery incentive is provided.",
      "Final eligibility should be verified against current policy and tax rules before investment.",
    ].join(" ");
  }

  return [
    `GOOD: This ${systemSizeKW.toFixed(2)} kW residential system in ${location} matches the central subsidy slab used by Zenith.`,
    `The model estimates a central subsidy of ${formatINR(centralSubsidy)} and a state incentive of ${formatINR(stateSubsidy)} for ${jurisdiction}.`,
    `The total subsidy is ${formatINR(totalSubsidy)}, covering approximately ${subsidyCoverage.toFixed(1)}% of the original system cost.`,
    `After subsidy, the estimated payback is ${paybackYears.toFixed(2)} years.`,
    "Final eligibility depends on current portal rules, consumer category, DISCOM process, and successful net-metering approval.",
  ].join(" ");
}

export async function POST(req: Request) {
  let body: SubsidyExplanationRequest;

  try {
    body = (await req.json()) as SubsidyExplanationRequest;
  } catch {
    return Response.json(
      {
        text:
          "GOOD: Zenith estimates subsidy impact using built-in policy slabs. The subsidy percentage is calculated against original system cost, not net cost. Final eligibility should be verified on official portals.",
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
    const prompt = `
You are an expert solar subsidy and policy advisor for Indian rooftop solar users.

User configuration:
Mode: ${body.mode}
Location: ${body.location}
Mapped jurisdiction: ${body.jurisdiction}
System size: ${body.systemSizeKW} kW
Monthly electricity bill: INR ${body.monthlyBill}
Electricity tariff: INR ${body.tariff}/kWh
Battery capacity: ${body.batteryKwh} kWh

Financial results from Zenith engine:
Central residential subsidy estimate: INR ${body.centralSubsidy}
State incentive estimate: INR ${body.stateSubsidy}
Total direct subsidy estimate: INR ${body.totalSubsidy}
C&I tax/policy benefit estimate: INR ${body.taxPolicyBenefit}
Total modeled benefit shown to user: INR ${body.totalBenefit}
Net cost after subsidy: INR ${body.netSystemCost}
Subsidy coverage of original system cost: ${body.subsidyCoverage}%
Estimated payback after subsidy: ${body.paybackYears} years

Task:
Explain the subsidy or policy-benefit result for the current mode.

Instructions:
1. First classify investment as GOOD, MODERATE, or POOR.
2. Use estimate language. Do not say the user is definitely eligible.
3. If Residential mode, explain the central and state subsidy estimate.
4. If mentioning subsidy percentage, say it covers that percentage of the original system cost or system cost. Never say net system cost.
5. If C&I Enterprise mode, clearly say residential subsidies are not modeled and any benefit is tax/policy benefit, not a direct subsidy.
6. Mention battery only as cost unless a battery subsidy is explicitly present in the data.
7. Mention one realistic eligibility or verification limitation.
8. Do not claim live tracking, real-time monitoring, or automatic government policy updates.

Style:
Clear and professional.
Maximum 5 sentences.
No markdown or symbols.
`;

    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });
    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();

    return Response.json({ text: text || fallbackText });
  } catch (error) {
    console.error("Gemini subsidy error:", error);
    return Response.json({ text: fallbackText }, { status: 200 });
  }
}
