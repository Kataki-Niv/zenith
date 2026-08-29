export type JurisdictionKey =
  | "Andaman & Nicobar Islands"
  | "Andhra Pradesh"
  | "Arunachal Pradesh"
  | "Assam"
  | "Bihar"
  | "Chandigarh"
  | "Chhattisgarh"
  | "Dadra & Nagar Haveli and Daman & Diu"
  | "Delhi (NCT)"
  | "Goa"
  | "Gujarat"
  | "Haryana"
  | "Himachal Pradesh"
  | "Jammu & Kashmir"
  | "Jharkhand"
  | "Karnataka"
  | "Kerala"
  | "Ladakh"
  | "Lakshadweep"
  | "Madhya Pradesh"
  | "Maharashtra"
  | "Manipur"
  | "Meghalaya"
  | "Mizoram"
  | "Nagaland"
  | "Odisha"
  | "Puducherry"
  | "Punjab"
  | "Rajasthan"
  | "Sikkim"
  | "Tamil Nadu"
  | "Telangana"
  | "Uttar Pradesh"
  | "Uttarakhand"
  | "West Bengal"
  | "Other / Generic India";

export const STATE_UT_JURISDICTIONS: readonly JurisdictionKey[] = [
  "Andaman & Nicobar Islands",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Dadra & Nagar Haveli and Daman & Diu",
  "Delhi (NCT)",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu & Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Lakshadweep",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Other / Generic India",
];

const JURISDICTION_ALIASES: Record<string, JurisdictionKey> = {
  delhi: "Delhi (NCT)",
  "delhi nct": "Delhi (NCT)",
  "nct delhi": "Delhi (NCT)",
  "nct of delhi": "Delhi (NCT)",
  "national capital territory of delhi": "Delhi (NCT)",
  "andaman and nicobar": "Andaman & Nicobar Islands",
  "andaman and nicobar islands": "Andaman & Nicobar Islands",
  "dadra and nagar haveli": "Dadra & Nagar Haveli and Daman & Diu",
  "daman and diu": "Dadra & Nagar Haveli and Daman & Diu",
  "dadra and nagar haveli and daman and diu": "Dadra & Nagar Haveli and Daman & Diu",
  jammu: "Jammu & Kashmir",
  kashmir: "Jammu & Kashmir",
  "jammu and kashmir": "Jammu & Kashmir",
  orissa: "Odisha",
  pondicherry: "Puducherry",
  tamilnadu: "Tamil Nadu",
  telengana: "Telangana",
  uttarpradesh: "Uttar Pradesh",
};

const CITY_TO_STATE: Record<string, JurisdictionKey> = {
  agra: "Uttar Pradesh",
  ahmedabad: "Gujarat",
  allahabad: "Uttar Pradesh",
  arrah: "Bihar",
  bangalore: "Karnataka",
  bengaluru: "Karnataka",
  bhubaneswar: "Odisha",
  chandigarh: "Chandigarh",
  chennai: "Tamil Nadu",
  coimbatore: "Tamil Nadu",
  cuttack: "Odisha",
  delhi: "Delhi (NCT)",
  guwahati: "Assam",
  hyderabad: "Telangana",
  jaipur: "Rajasthan",
  kanpur: "Uttar Pradesh",
  kolkata: "West Bengal",
  lucknow: "Uttar Pradesh",
  madurai: "Tamil Nadu",
  mangalore: "Karnataka",
  mangaluru: "Karnataka",
  mumbai: "Maharashtra",
  mysore: "Karnataka",
  mysuru: "Karnataka",
  nagpur: "Maharashtra",
  nashik: "Maharashtra",
  nasik: "Maharashtra",
  noida: "Uttar Pradesh",
  patna: "Bihar",
  prayagraj: "Uttar Pradesh",
  pune: "Maharashtra",
  rourkela: "Odisha",
  thane: "Maharashtra",
  tiruchirappalli: "Tamil Nadu",
  trichy: "Tamil Nadu",
  varanasi: "Uttar Pradesh",
};

export type JurisdictionResolution = {
  jurisdiction: JurisdictionKey;
  isSupported: boolean;
  source: "state" | "address" | "city_fallback" | "generic";
};

export function normalizeJurisdictionText(value: string) {
  return value
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

export function mapStateToJurisdiction(state?: string): JurisdictionKey | null {
  const normalized = normalizeJurisdictionText(state ?? "");
  if (!normalized) return null;

  const alias = JURISDICTION_ALIASES[normalized];
  if (alias) return alias;

  return (
    STATE_UT_JURISDICTIONS.find(
      (jurisdiction) => normalizeJurisdictionText(jurisdiction) === normalized
    ) ?? null
  );
}

export function resolveJurisdiction(
  input: { state?: string; city?: string; location?: string } | string
): JurisdictionResolution {
  const state =
    typeof input === "string" ? undefined : input.state;
  const city =
    typeof input === "string" ? undefined : input.city;
  const location =
    typeof input === "string" ? input : input.location;

  const stateJurisdiction = mapStateToJurisdiction(state);
  if (stateJurisdiction) {
    return { jurisdiction: stateJurisdiction, isSupported: true, source: "state" };
  }

  const normalizedLocation = normalizeJurisdictionText(
    [location, city].filter(Boolean).join(" ")
  );

  const addressJurisdiction = STATE_UT_JURISDICTIONS.find(
    (jurisdiction) =>
      jurisdiction !== "Other / Generic India" &&
      normalizedLocation.includes(normalizeJurisdictionText(jurisdiction))
  );

  if (addressJurisdiction) {
    return { jurisdiction: addressJurisdiction, isSupported: true, source: "address" };
  }

  const cityJurisdiction = Object.entries(CITY_TO_STATE).find(([cityName]) =>
    normalizedLocation.includes(normalizeJurisdictionText(cityName))
  )?.[1];

  if (cityJurisdiction) {
    return { jurisdiction: cityJurisdiction, isSupported: true, source: "city_fallback" };
  }

  return {
    jurisdiction: "Other / Generic India",
    isSupported: false,
    source: "generic",
  };
}
