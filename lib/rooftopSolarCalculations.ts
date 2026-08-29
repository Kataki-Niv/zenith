// Photon Hunter - deterministic rooftop solar calculations

export const ROOFTOP_USABLE_ROOF_FACTOR = 0.58;
export const ROOFTOP_MODULE_FOOTPRINT_SQFT = 21;
export const ROOFTOP_CO2_KG_PER_KWH = 0.82;
export const ROOFTOP_FALLBACK_ANNUAL_KWH_PER_KW = 1435;
export const ROOFTOP_FALLBACK_SOLAR_PRODUCTION_PER_KW_DAY =
  ROOFTOP_FALLBACK_ANNUAL_KWH_PER_KW / 365;

export type RooftopSolarInput = {
  recommendedKW: number;
};

export type RooftopSolarResult = {
  systemSizeKW: number;
  annualProduction: number;
  co2Reduction: number;
};

export type CalibratedRooftopSizingInput = {
  estimatedRoofAreaSqFt: number;
  selectedPanelWattage: number;
  solarProductionPerKWDay?: number | null;
  annualConsumptionKWh?: number | null;
  usableRoofFactor?: number;
  panelAreaSqFt?: number;
  co2KgPerKWh?: number;
};

export type CalibratedRooftopSizingResult = {
  estimatedRoofAreaSqFt: number;
  usableRoofAreaSqFt: number;
  usableRoofFactor: number;
  panelAreaSqFt: number;
  maxPanelsByArea: number;
  panelCount: number;
  selectedPanelWattage: number;
  systemCapacityKW: number;
  solarProductionPerKWDay: number;
  solarProductionSource: "service1" | "fallback";
  annualProductionKWh: number;
  annualConsumptionKWh: number | null;
  energyCoveragePercent: number | null;
  annualCo2Tons: number;
};

const positiveOrNull = (value: number | null | undefined): number | null =>
  typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null;

export function calculateRooftopSolar(
  input: RooftopSolarInput
): RooftopSolarResult {
  const { recommendedKW } = input;

  const annualProduction = recommendedKW * ROOFTOP_FALLBACK_ANNUAL_KWH_PER_KW;
  const co2Reduction = (annualProduction * ROOFTOP_CO2_KG_PER_KWH) / 1000;

  return {
    systemSizeKW: recommendedKW,
    annualProduction,
    co2Reduction,
  };
}

export function calculateCalibratedRooftopSizing(
  input: CalibratedRooftopSizingInput
): CalibratedRooftopSizingResult {
  const estimatedRoofAreaSqFt = positiveOrNull(input.estimatedRoofAreaSqFt) ?? 0;
  const selectedPanelWattage = positiveOrNull(input.selectedPanelWattage) ?? 0;
  const usableRoofFactor =
    positiveOrNull(input.usableRoofFactor) ?? ROOFTOP_USABLE_ROOF_FACTOR;
  const panelAreaSqFt =
    positiveOrNull(input.panelAreaSqFt) ?? ROOFTOP_MODULE_FOOTPRINT_SQFT;
  const co2KgPerKWh = positiveOrNull(input.co2KgPerKWh) ?? ROOFTOP_CO2_KG_PER_KWH;

  const usableRoofAreaSqFt = estimatedRoofAreaSqFt * usableRoofFactor;
  const maxPanelsByArea =
    panelAreaSqFt > 0 ? Math.max(0, Math.floor(usableRoofAreaSqFt / panelAreaSqFt)) : 0;
  const panelCount = selectedPanelWattage > 0 ? maxPanelsByArea : 0;
  const systemCapacityKW = (panelCount * selectedPanelWattage) / 1000;

  const service1Production = positiveOrNull(input.solarProductionPerKWDay);
  const solarProductionPerKWDay =
    service1Production ?? ROOFTOP_FALLBACK_SOLAR_PRODUCTION_PER_KW_DAY;
  const solarProductionSource = service1Production ? "service1" : "fallback";
  const annualProductionKWh = systemCapacityKW * solarProductionPerKWDay * 365;

  const annualConsumptionKWh = positiveOrNull(input.annualConsumptionKWh);
  const energyCoveragePercent =
    annualConsumptionKWh && annualConsumptionKWh > 0
      ? Math.min((annualProductionKWh / annualConsumptionKWh) * 100, 100)
      : null;

  const annualCo2Tons = (annualProductionKWh * co2KgPerKWh) / 1000;

  return {
    estimatedRoofAreaSqFt: Number(estimatedRoofAreaSqFt.toFixed(2)),
    usableRoofAreaSqFt: Number(usableRoofAreaSqFt.toFixed(2)),
    usableRoofFactor,
    panelAreaSqFt,
    maxPanelsByArea,
    panelCount,
    selectedPanelWattage,
    systemCapacityKW: Number(systemCapacityKW.toFixed(3)),
    solarProductionPerKWDay: Number(solarProductionPerKWDay.toFixed(4)),
    solarProductionSource,
    annualProductionKWh: Math.round(annualProductionKWh),
    annualConsumptionKWh: annualConsumptionKWh === null ? null : Math.round(annualConsumptionKWh),
    energyCoveragePercent:
      energyCoveragePercent === null ? null : Number(energyCoveragePercent.toFixed(1)),
    annualCo2Tons: Number(annualCo2Tons.toFixed(3)),
  };
}
