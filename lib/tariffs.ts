export type ResidentialTariffModel = {
  state: string;
  regionLabel: string;
  effectiveRatePerKWh: number;
  source: "state_tariff_estimate" | "fallback_estimate";
  basis: string;
  note: string;
};

const DEFAULT_TARIFF_MODEL: ResidentialTariffModel = {
  state: "Unresolved",
  regionLabel: "India baseline",
  effectiveRatePerKWh: 8,
  source: "fallback_estimate",
  basis: "National residential rooftop feasibility baseline",
  note: "Gross estimate before subsidy; replace with bill/DISCOM slab data for formal quotes.",
};

const STATE_TARIFF_ESTIMATES: Record<
  string,
  Omit<ResidentialTariffModel, "state" | "source">
> = {
  "andhra pradesh": {
    regionLabel: "Andhra Pradesh residential estimate",
    effectiveRatePerKWh: 7.2,
    basis: "State-level residential effective tariff estimate",
    note: "Gross estimate before subsidy; actual bills vary by slab, fixed charges, duty, and DISCOM.",
  },
  assam: {
    regionLabel: "Assam residential estimate",
    effectiveRatePerKWh: 8,
    basis: "State-level residential effective tariff estimate",
    note: "Gross estimate before subsidy; actual APDCL bills vary by slab, fixed charges, FAC, and duty.",
  },
  bihar: {
    regionLabel: "Bihar residential estimate",
    effectiveRatePerKWh: 7.3,
    basis: "State-level residential effective tariff estimate",
    note: "Gross estimate before subsidy; actual bills vary by slab, fixed charges, duty, and DISCOM.",
  },
  delhi: {
    regionLabel: "Delhi residential estimate",
    effectiveRatePerKWh: 7.5,
    basis: "State-level residential effective tariff estimate",
    note: "Gross estimate before subsidy; actual bills vary by slab, fixed charges, subsidy category, and DISCOM.",
  },
  gujarat: {
    regionLabel: "Gujarat residential estimate",
    effectiveRatePerKWh: 6.8,
    basis: "State-level residential effective tariff estimate",
    note: "Gross estimate before subsidy; actual bills vary by slab, fixed charges, duty, and DISCOM.",
  },
  haryana: {
    regionLabel: "Haryana residential estimate",
    effectiveRatePerKWh: 7.1,
    basis: "State-level residential effective tariff estimate",
    note: "Gross estimate before subsidy; actual bills vary by slab, fixed charges, duty, and DISCOM.",
  },
  jharkhand: {
    regionLabel: "Jharkhand residential estimate",
    effectiveRatePerKWh: 6.9,
    basis: "State-level residential effective tariff estimate",
    note: "Gross estimate before subsidy; actual bills vary by slab, fixed charges, duty, and DISCOM.",
  },
  karnataka: {
    regionLabel: "Karnataka residential estimate",
    effectiveRatePerKWh: 8.2,
    basis: "State-level residential effective tariff estimate",
    note: "Gross estimate before subsidy; actual bills vary by slab, fixed charges, duty, and DISCOM.",
  },
  kerala: {
    regionLabel: "Kerala residential estimate",
    effectiveRatePerKWh: 7.4,
    basis: "State-level residential effective tariff estimate",
    note: "Gross estimate before subsidy; actual bills vary by slab, fixed charges, duty, and DISCOM.",
  },
  maharashtra: {
    regionLabel: "Maharashtra residential estimate",
    effectiveRatePerKWh: 9.5,
    basis: "State-level residential effective tariff estimate",
    note: "Gross estimate before subsidy; actual bills vary by slab, fixed charges, duty, and DISCOM.",
  },
  odisha: {
    regionLabel: "Odisha residential estimate",
    effectiveRatePerKWh: 6.2,
    basis: "State-level residential effective tariff estimate",
    note: "Gross estimate before subsidy; actual bills vary by slab, fixed charges, duty, and DISCOM.",
  },
  punjab: {
    regionLabel: "Punjab residential estimate",
    effectiveRatePerKWh: 7.1,
    basis: "State-level residential effective tariff estimate",
    note: "Gross estimate before subsidy; actual bills vary by slab, fixed charges, subsidy category, and DISCOM.",
  },
  rajasthan: {
    regionLabel: "Rajasthan residential estimate",
    effectiveRatePerKWh: 7.6,
    basis: "State-level residential effective tariff estimate",
    note: "Gross estimate before subsidy; actual bills vary by slab, fixed charges, duty, and DISCOM.",
  },
  "tamil nadu": {
    regionLabel: "Tamil Nadu residential estimate",
    effectiveRatePerKWh: 7.8,
    basis: "State-level residential effective tariff estimate",
    note: "Gross estimate before subsidy; actual bills vary by slab, fixed charges, subsidy category, and DISCOM.",
  },
  telangana: {
    regionLabel: "Telangana residential estimate",
    effectiveRatePerKWh: 8.1,
    basis: "State-level residential effective tariff estimate",
    note: "Gross estimate before subsidy; actual bills vary by slab, fixed charges, duty, and DISCOM.",
  },
  "uttar pradesh": {
    regionLabel: "Uttar Pradesh residential estimate",
    effectiveRatePerKWh: 6.8,
    basis: "State-level residential effective tariff estimate",
    note: "Gross estimate before subsidy; actual bills vary by slab, fixed charges, duty, and DISCOM.",
  },
  "west bengal": {
    regionLabel: "West Bengal residential estimate",
    effectiveRatePerKWh: 8.4,
    basis: "State-level residential effective tariff estimate",
    note: "Gross estimate before subsidy; actual bills vary by slab, fixed charges, duty, and DISCOM.",
  },
};

const STATE_ALIASES: Record<string, string> = {
  "nct of delhi": "delhi",
  "national capital territory of delhi": "delhi",
  "orissa": "odisha",
};

export function getResidentialTariffModel(
  state: string | undefined
): ResidentialTariffModel {
  const normalizedState = normalizeState(state ?? "");
  const tariffKey = STATE_ALIASES[normalizedState] ?? normalizedState;
  const estimate = STATE_TARIFF_ESTIMATES[tariffKey];

  if (!estimate) {
    return {
      ...DEFAULT_TARIFF_MODEL,
      state: state?.trim() || DEFAULT_TARIFF_MODEL.state,
    };
  }

  return {
    ...estimate,
    state: state?.trim() || estimate.regionLabel,
    source: "state_tariff_estimate",
  };
}

function normalizeState(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}
