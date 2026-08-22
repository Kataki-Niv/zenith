export type LocationSource = "curated" | "nominatim";

export type ResolvedLocation = {
  query: string;
  name: string;
  city: string;
  state: string;
  country: "India";
  latitude: number;
  longitude: number;
  source: LocationSource;
};

export type MonthlyClimateValues = Record<string, number>;

export type ClimateData = {
  ghi: MonthlyClimateValues;
  temperature: MonthlyClimateValues;
  precipitation: MonthlyClimateValues;
};

export type FactorScore = {
  raw: number;
  normalized: number;
  weight: number;
  contribution: number;
};

export type FeasibilityBreakdown = {
  ghi: FactorScore;
  temperature: FactorScore;
  monsoonStability: FactorScore & {
    monsoonRatio: number;
    monsoonGHI: number;
    monsoonPrecipitation: number;
    ghiRetentionScore: number;
    variabilityScore: number;
    precipitationScore: number;
    coefficientOfVariation: number;
  };
};

export type FeasibilityResult = {
  annualGHI: number;
  annualTemperature: number;
  monsoonGHI: number;
  monsoonRatio: number;
  monsoonPrecipitation: number;
  environmentalScore: number;
  feasibilityScore: number;
  solarProductionPerKWDay: number;
  performanceRatio: number;
  factors: FeasibilityBreakdown;
};

export const PERFORMANCE_RATIO = 0.8;

const MONTHS = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
];

const MONSOON_MONTHS = ["JUN", "JUL", "AUG", "SEP"];

export const CURATED_INDIAN_LOCATIONS: Omit<ResolvedLocation, "query" | "source">[] = [
  {
    name: "Bhubaneswar, Odisha, India",
    city: "Bhubaneswar",
    state: "Odisha",
    country: "India",
    latitude: 20.2961,
    longitude: 85.8245,
  },
  {
    name: "Delhi, India",
    city: "Delhi",
    state: "Delhi",
    country: "India",
    latitude: 28.6139,
    longitude: 77.209,
  },
  {
    name: "Chennai, Tamil Nadu, India",
    city: "Chennai",
    state: "Tamil Nadu",
    country: "India",
    latitude: 13.0827,
    longitude: 80.2707,
  },
  {
    name: "Guwahati, Assam, India",
    city: "Guwahati",
    state: "Assam",
    country: "India",
    latitude: 26.1445,
    longitude: 91.7362,
  },
  {
    name: "Hyderabad, Telangana, India",
    city: "Hyderabad",
    state: "Telangana",
    country: "India",
    latitude: 17.385,
    longitude: 78.4867,
  },
  {
    name: "Mumbai, Maharashtra, India",
    city: "Mumbai",
    state: "Maharashtra",
    country: "India",
    latitude: 19.076,
    longitude: 72.8777,
  },
  {
    name: "Kolkata, West Bengal, India",
    city: "Kolkata",
    state: "West Bengal",
    country: "India",
    latitude: 22.5726,
    longitude: 88.3639,
  },
  {
    name: "Lucknow, Uttar Pradesh, India",
    city: "Lucknow",
    state: "Uttar Pradesh",
    country: "India",
    latitude: 26.8467,
    longitude: 80.9462,
  },
  {
    name: "Patna, Bihar, India",
    city: "Patna",
    state: "Bihar",
    country: "India",
    latitude: 25.5941,
    longitude: 85.1376,
  },
  {
    name: "Arrah, Bihar, India",
    city: "Arrah",
    state: "Bihar",
    country: "India",
    latitude: 25.556,
    longitude: 84.6634,
  },
  {
    name: "Bengaluru, Karnataka, India",
    city: "Bengaluru",
    state: "Karnataka",
    country: "India",
    latitude: 12.9716,
    longitude: 77.5946,
  },
  {
    name: "Pune, Maharashtra, India",
    city: "Pune",
    state: "Maharashtra",
    country: "India",
    latitude: 18.5204,
    longitude: 73.8567,
  },
];

export function getInvestmentLabel(paybackYears: number) {
  if (paybackYears <= 8) return "GOOD";
  if (paybackYears > 12) return "POOR";
  return "MODERATE";
}

export function findCuratedIndianLocation(query: string): ResolvedLocation | null {
  const normalizedQuery = normalizeLocation(query);

  if (!normalizedQuery) {
    return null;
  }

  const match = CURATED_INDIAN_LOCATIONS.find((location) => {
    const city = normalizeLocation(location.city);
    const name = normalizeLocation(location.name);
    return (
      normalizedQuery === city ||
      normalizedQuery.includes(city) ||
      name.includes(normalizedQuery)
    );
  });

  return match
    ? {
        ...match,
        query,
        source: "curated",
      }
    : null;
}

export function calculateEnvironmentalFeasibility(
  climateData: ClimateData
): FeasibilityResult {
  const annualGHI = safeValue(climateData.ghi.ANN);
  const annualTemperature = safeValue(climateData.temperature.ANN);
  const monsoonGHI = averageValues(climateData.ghi, MONSOON_MONTHS);
  const monsoonRatio = clamp(annualGHI > 0 ? monsoonGHI / annualGHI : 0, 0, 1);
  const monsoonPrecipitation = averageValues(
    climateData.precipitation,
    MONSOON_MONTHS
  );
  const monthlyGHIValues = MONTHS.map((month) => climateData.ghi[month]).filter(
    Number.isFinite
  );
  const meanGHI = averageNumbers(monthlyGHIValues);
  const ghiStandardDeviation = standardDeviation(monthlyGHIValues, meanGHI);
  const coefficientOfVariation = meanGHI > 0 ? ghiStandardDeviation / meanGHI : 0;

  const ghiScore = clamp(((annualGHI - 3.5) / (6.5 - 3.5)) * 100, 0, 100);
  const temperatureScore = calculateTemperatureScore(annualTemperature);
  const ghiRetentionScore = clamp(
    ((monsoonRatio - 0.4) / (1.0 - 0.4)) * 100,
    0,
    100
  );
  const variabilityScore = clamp(
    (1 - coefficientOfVariation / 0.5) * 100,
    0,
    100
  );
  const precipitationScore = clamp(
    (1 - monsoonPrecipitation / 15) * 100,
    0,
    100
  );
  const monsoonScore =
    ghiRetentionScore * 0.6 +
    variabilityScore * 0.25 +
    precipitationScore * 0.15;

  const ghiWeight = 0.6;
  const temperatureWeight = 0.2;
  const monsoonWeight = 0.2;

  const ghiContribution = ghiScore * ghiWeight;
  const temperatureContribution = temperatureScore * temperatureWeight;
  const monsoonContribution = monsoonScore * monsoonWeight;
  const environmentalScore =
    ghiContribution + temperatureContribution + monsoonContribution;

  return {
    annualGHI: roundMetric(annualGHI),
    annualTemperature: roundMetric(annualTemperature),
    monsoonGHI: roundMetric(monsoonGHI),
    monsoonRatio: roundMetric(monsoonRatio),
    monsoonPrecipitation: roundMetric(monsoonPrecipitation),
    environmentalScore: roundMetric(environmentalScore),
    feasibilityScore: roundToOneDecimal(1 + environmentalScore * 0.09),
    solarProductionPerKWDay: roundMetric(annualGHI * PERFORMANCE_RATIO),
    performanceRatio: PERFORMANCE_RATIO,
    factors: {
      ghi: {
        raw: roundMetric(annualGHI),
        normalized: roundMetric(ghiScore),
        weight: ghiWeight,
        contribution: roundMetric(ghiContribution),
      },
      temperature: {
        raw: roundMetric(annualTemperature),
        normalized: roundMetric(temperatureScore),
        weight: temperatureWeight,
        contribution: roundMetric(temperatureContribution),
      },
      monsoonStability: {
        raw: roundMetric(monsoonGHI),
        monsoonRatio: roundMetric(monsoonRatio),
        monsoonGHI: roundMetric(monsoonGHI),
        monsoonPrecipitation: roundMetric(monsoonPrecipitation),
        ghiRetentionScore: roundMetric(ghiRetentionScore),
        variabilityScore: roundMetric(variabilityScore),
        precipitationScore: roundMetric(precipitationScore),
        coefficientOfVariation: roundMetric(coefficientOfVariation),
        normalized: roundMetric(monsoonScore),
        weight: monsoonWeight,
        contribution: roundMetric(monsoonContribution),
      },
    },
  };
}

export function calculateTemperatureScore(temperatureC: number): number {
  if (temperatureC >= 20 && temperatureC <= 30) {
    return 100;
  }

  if (temperatureC > 30 && temperatureC <= 35) {
    return interpolate(temperatureC, 30, 35, 100, 80);
  }

  if (temperatureC > 35 && temperatureC <= 40) {
    return interpolate(temperatureC, 35, 40, 80, 60);
  }

  if (temperatureC > 40) {
    return 50;
  }

  if (temperatureC >= 10 && temperatureC < 20) {
    return interpolate(temperatureC, 10, 20, 70, 100);
  }

  return 60;
}

export function validateMonthlyClimateValues(values: MonthlyClimateValues) {
  const requiredKeys = [...MONTHS, "ANN"];
  return requiredKeys.every((key) => Number.isFinite(values[key]));
}

function normalizeLocation(value: string) {
  return value.trim().toLowerCase();
}

function safeValue(value: number) {
  return Number.isFinite(value) ? value : 0;
}

function averageValues(values: MonthlyClimateValues, keys: string[]) {
  const validValues = keys.map((key) => values[key]).filter(Number.isFinite);
  return validValues.length > 0
    ? validValues.reduce((sum, value) => sum + value, 0) / validValues.length
    : 0;
}

function averageNumbers(values: number[]) {
  return values.length > 0
    ? values.reduce((sum, value) => sum + value, 0) / values.length
    : 0;
}

function standardDeviation(values: number[], mean: number) {
  if (values.length === 0) {
    return 0;
  }

  const variance =
    values.reduce((sum, value) => sum + (value - mean) ** 2, 0) /
    values.length;

  return Math.sqrt(variance);
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max);
}

function interpolate(
  value: number,
  inputMin: number,
  inputMax: number,
  outputMin: number,
  outputMax: number
) {
  const ratio = clamp((value - inputMin) / (inputMax - inputMin), 0, 1);
  return outputMin + (outputMax - outputMin) * ratio;
}

function roundMetric(value: number) {
  return Math.round(value * 100) / 100;
}

function roundToOneDecimal(value: number) {
  return Math.round(value * 10) / 10;
}
