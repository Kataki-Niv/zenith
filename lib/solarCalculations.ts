// Zenith - Payback Pulse solar calculations

export type SolarCalculationInput = {
  monthlyBill: number;
  tariffPerKWh: number;
  offsetFactor: number;
  feasibilityScore: number;
  solarProductionPerKWDay?: number;
};

export type SolarCalculationResult = {
  systemSizeKW: number;
  numberOfPanels: number;
  installationCost: number;
  annualSavings: number;
  paybackYears: number;
  lifetimeProfit: number;
  feasibilityScore: number;
  solarProductionPerKWDay: number;
  monthlyUsageKWh: number;
  annualConsumptionKWh: number;
  tariffPerKWh: number;
};

export function calculateSolarBenefits(
  input: SolarCalculationInput
): SolarCalculationResult {
  const {
    monthlyBill,
    tariffPerKWh,
    offsetFactor,
    feasibilityScore,
    solarProductionPerKWDay,
  } = input;

  /* -------------------------
     1. Electricity usage
  -------------------------- */
  const monthlyKWh = monthlyBill / tariffPerKWh;
  const dailyKWh = monthlyKWh / 30;

  /* -------------------------
     2. Production efficiency
     (realistic lower bound)
  -------------------------- */
  const rawEfficiency = feasibilityScore / 10;
  const efficiency = Math.max(rawEfficiency, 0.7);

  /* -------------------------
     3. Solar generation
  -------------------------- */
  const IDEAL_PRODUCTION_PER_KW = 4.5; // India avg (kWh/day)
  const productionPerKW =
    typeof solarProductionPerKWDay === "number" && solarProductionPerKWDay > 0
      ? solarProductionPerKWDay
      : IDEAL_PRODUCTION_PER_KW * efficiency;

  /* -------------------------
     4. System sizing
  -------------------------- */
  const targetDailyKWh = dailyKWh * offsetFactor;
  const rawSystemSizeKW = targetDailyKWh / productionPerKW;

  /* -------------------------
     5. Panel sizing
  -------------------------- */
  const PANEL_SIZE_KW = 0.55;
  const numberOfPanels = Math.ceil(
    rawSystemSizeKW / PANEL_SIZE_KW
  );
  const systemSizeKW = numberOfPanels * PANEL_SIZE_KW;

  /* -------------------------
     6. Tiered installation cost
     (economy of scale)
  -------------------------- */
  let costPerKW = 65000;
  if (systemSizeKW > 2) costPerKW = 60000;
  if (systemSizeKW > 5) costPerKW = 52000;

  const FIXED_INSTALLATION_COST = 25000;

  const installationCost =
    systemSizeKW * costPerKW +
    FIXED_INSTALLATION_COST;

  /* -------------------------
     7. Annual savings
  -------------------------- */
  const targetAnnualOffsetKWh =
    monthlyKWh * 12 * offsetFactor;

  const estimatedAnnualProductionKWh =
    systemSizeKW * productionPerKW * 365;

  const usableAnnualSolarKWh =
    Math.min(estimatedAnnualProductionKWh, targetAnnualOffsetKWh);

  const grossAnnualSavings =
    usableAnnualSolarKWh * tariffPerKWh;

  const annualMaintenanceCost =
    installationCost * 0.01;

  const netAnnualSavings =
    grossAnnualSavings - annualMaintenanceCost;

  /* -------------------------
     8. Payback period
  -------------------------- */
  const paybackYears =
    installationCost / netAnnualSavings;

  /* -------------------------
     9. Lifetime profit
     (year-by-year projection)
  -------------------------- */
  const SYSTEM_LIFETIME_YEARS = 25;
  const TARIFF_ESCALATION_RATE = 0.03;
  const PANEL_DEGRADATION_RATE = 0.005;
  const MAINTENANCE_INFLATION_RATE = 0.04;
  const INVERTER_REPLACEMENT_YEAR = 12;
  const INVERTER_REPLACEMENT_RATE = 0.1;

  let projectedNetSavings = 0;

  for (let year = 1; year <= SYSTEM_LIFETIME_YEARS; year += 1) {
    const tariffMultiplier =
      (1 + TARIFF_ESCALATION_RATE) ** (year - 1);
    const degradationMultiplier =
      (1 - PANEL_DEGRADATION_RATE) ** (year - 1);
    const maintenanceMultiplier =
      (1 + MAINTENANCE_INFLATION_RATE) ** (year - 1);

    const yearlyGrossSavings =
      grossAnnualSavings *
      tariffMultiplier *
      degradationMultiplier;

    let yearlyCost =
      annualMaintenanceCost *
      maintenanceMultiplier;

    if (year === INVERTER_REPLACEMENT_YEAR) {
      yearlyCost += installationCost * INVERTER_REPLACEMENT_RATE;
    }

    projectedNetSavings += yearlyGrossSavings - yearlyCost;
  }

  const lifetimeProfit =
    projectedNetSavings - installationCost;

  return {
    systemSizeKW,
    numberOfPanels,
    installationCost: Math.round(installationCost),
    annualSavings: Math.round(netAnnualSavings),
    paybackYears,
    lifetimeProfit: Math.round(lifetimeProfit),
    feasibilityScore,
    solarProductionPerKWDay: productionPerKW,
    monthlyUsageKWh: Math.round(monthlyKWh),
    annualConsumptionKWh: Math.round(monthlyKWh * 12),
    tariffPerKWh,
  };
}
