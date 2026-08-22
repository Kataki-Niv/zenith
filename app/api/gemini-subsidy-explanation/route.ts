import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY!);

export async function POST(req: Request) {
  try {
    console.log("Subsidy Gemini route HIT");

    const body = await req.json();

    const {
      mode,
      location,
      jurisdiction,
      monthlyBill,
      systemSizeKW,
      tariff,
      batteryKwh,
      paybackYears,
      centralSubsidy,
      stateSubsidy,
      totalSubsidy,
      taxPolicyBenefit,
      totalBenefit,
      netSystemCost,
      subsidyCoverage,
    } = body;

    const prompt = `
You are an expert solar subsidy and policy advisor for Indian rooftop solar users.

User configuration:
Mode: ${mode}
Location: ${location}
Mapped jurisdiction: ${jurisdiction}
System size: ${systemSizeKW} kW
Monthly electricity bill: INR ${monthlyBill}
Electricity tariff: INR ${tariff}/kWh
Battery capacity: ${batteryKwh} kWh

Financial results from Zenith engine:
Central residential subsidy: INR ${centralSubsidy}
State incentive estimate: INR ${stateSubsidy}
Total direct subsidy: INR ${totalSubsidy}
C&I tax/policy benefit estimate: INR ${taxPolicyBenefit}
Total modeled benefit shown to user: INR ${totalBenefit}
Net system cost: INR ${netSystemCost}
Subsidy coverage: ${subsidyCoverage}%
Estimated payback: ${paybackYears} years

Task:
Explain the subsidy or policy-benefit result for the current mode.

Instructions:
1. First classify investment as GOOD, MODERATE, or POOR.
2. If Residential mode, explain the central and state subsidy estimate.
3. If C&I Enterprise mode, clearly say residential subsidies are not modeled and any benefit is tax/policy benefit, not a direct subsidy.
4. Mention battery only as cost unless a battery subsidy is explicitly present in the data.
5. Mention one realistic eligibility or verification limitation.
6. Do not claim live tracking, real-time monitoring, or automatic government policy updates.

Style:
Clear and professional.
Maximum 5 sentences.
No markdown or symbols.
`;

    console.log("Gemini Subsidy Prompt:\n", prompt);

    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const result = await model.generateContent(prompt);
    const text = result.response.text();

    return Response.json({ text });
  } catch (error) {
    console.error("Gemini subsidy error:", error);

    return Response.json(
      { text: "Unable to generate subsidy explanation right now." },
      { status: 500 }
    );
  }
}
