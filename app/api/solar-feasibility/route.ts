import {
  calculateEnvironmentalFeasibility,
  findCuratedIndianLocation,
  type ClimateData,
  type MonthlyClimateValues,
  type ResolvedLocation,
  validateMonthlyClimateValues,
} from "@/lib/feasibilityScores";
import { getResidentialTariffModel } from "@/lib/tariffs";

const NASA_POWER_URL =
  "https://power.larc.nasa.gov/api/temporal/climatology/point";
const NOMINATIM_URL = "https://nominatim.openstreetmap.org/search";
const REQUEST_TIMEOUT_MS = 12000;

type NasaPowerResponse = {
  geometry?: {
    coordinates?: number[];
  };
  properties?: {
    parameter?: {
      ALLSKY_SFC_SW_DWN?: MonthlyClimateValues;
      T2M?: MonthlyClimateValues;
      PRECTOTCORR?: MonthlyClimateValues;
    };
  };
  header?: {
    range?: string;
    time_standard?: string;
    fill_value?: number;
  };
  parameters?: Record<string, { units?: string; longname?: string }>;
};

type NominatimResult = {
  lat?: string;
  lon?: string;
  display_name?: string;
  address?: {
    city?: string;
    town?: string;
    village?: string;
    state?: string;
    country?: string;
  };
};

export async function POST(req: Request): Promise<Response> {
  let body: unknown;

  try {
    body = await req.json();
  } catch {
    return Response.json(
      { error: "Invalid JSON body.", issues: ["Request body must be valid JSON."] },
      { status: 400 }
    );
  }

  const location = getLocationInput(body);

  if (!location) {
    return Response.json(
      {
        error: "Invalid location.",
        issues: ["location must be a non-empty string."],
      },
      { status: 400 }
    );
  }

  try {
    const resolvedLocation = await resolveIndianLocation(location);
    const nasa = await fetchNasaPowerClimate(resolvedLocation);
    const feasibility = calculateEnvironmentalFeasibility(nasa.climateData);
    const tariffModel = getResidentialTariffModel(resolvedLocation.state);

    return Response.json({
      location: resolvedLocation,
      tariffModel,
      annualGHI: feasibility.annualGHI,
      annualTemperature: feasibility.annualTemperature,
      monsoonGHI: feasibility.monsoonGHI,
      monsoonRatio: feasibility.monsoonRatio,
      monsoonPrecipitation: feasibility.monsoonPrecipitation,
      precipitation: nasa.climateData.precipitation,
      factors: feasibility.factors,
      environmentalScore: feasibility.environmentalScore,
      feasibilityScore: feasibility.feasibilityScore,
      solarProductionPerKWDay: feasibility.solarProductionPerKWDay,
      performanceRatio: feasibility.performanceRatio,
      nasa: {
        source: "NASA POWER",
        endpoint: "temporal/climatology/point",
        parameters: ["ALLSKY_SFC_SW_DWN", "T2M", "PRECTOTCORR"],
        units: nasa.units,
        range: nasa.range,
        timeStandard: nasa.timeStandard,
        coordinates: nasa.coordinates,
        monthly: nasa.climateData,
      },
    });
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Solar feasibility calculation failed.",
      },
      { status: 502 }
    );
  }
}

function getLocationInput(body: unknown) {
  if (!body || typeof body !== "object") {
    return "";
  }

  const location = (body as { location?: unknown }).location;
  return typeof location === "string" ? location.trim() : "";
}

async function resolveIndianLocation(query: string): Promise<ResolvedLocation> {
  const curated = findCuratedIndianLocation(query);

  if (curated) {
    return curated;
  }

  const params = new URLSearchParams({
    format: "json",
    q: query,
    countrycodes: "in",
    limit: "1",
    addressdetails: "1",
  });

  const response = await fetchWithTimeout(`${NOMINATIM_URL}?${params}`, {
    headers: {
      "User-Agent": "ZenithSolarFeasibilityDemo/1.0",
      Referer: "https://zenith.local",
    },
  });

  if (!response.ok) {
    throw new Error("Location lookup failed. Please try a more specific Indian location.");
  }

  const results = (await response.json()) as NominatimResult[];
  const firstResult = results[0];

  if (!firstResult?.lat || !firstResult.lon) {
    throw new Error("Could not resolve this location in India.");
  }

  const latitude = Number(firstResult.lat);
  const longitude = Number(firstResult.lon);

  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    throw new Error("Location lookup returned invalid coordinates.");
  }

  const address = firstResult.address ?? {};
  const city = address.city ?? address.town ?? address.village ?? query;

  return {
    query,
    name: firstResult.display_name ?? `${city}, India`,
    city,
    state: address.state ?? "",
    country: "India",
    latitude,
    longitude,
    source: "nominatim",
  };
}

async function fetchNasaPowerClimate(location: ResolvedLocation) {
  const params = new URLSearchParams({
    parameters: "ALLSKY_SFC_SW_DWN,T2M,PRECTOTCORR",
    community: "RE",
    longitude: String(location.longitude),
    latitude: String(location.latitude),
    format: "JSON",
  });

  const response = await fetchWithTimeout(`${NASA_POWER_URL}?${params}`);

  if (!response.ok) {
    throw new Error("NASA POWER climate data request failed.");
  }

  const data = (await response.json()) as NasaPowerResponse;
  const parameters = data.properties?.parameter;
  const climateData: ClimateData = {
    ghi: parameters?.ALLSKY_SFC_SW_DWN ?? {},
    temperature: parameters?.T2M ?? {},
    precipitation: parameters?.PRECTOTCORR ?? {},
  };

  if (
    !validateMonthlyClimateValues(climateData.ghi) ||
    !validateMonthlyClimateValues(climateData.temperature) ||
    !validateMonthlyClimateValues(climateData.precipitation)
  ) {
    throw new Error("NASA POWER returned incomplete climate data.");
  }

  return {
    climateData,
    range: data.header?.range ?? "",
    timeStandard: data.header?.time_standard ?? "",
    units: {
      ghi: data.parameters?.ALLSKY_SFC_SW_DWN?.units ?? "kW-hr/m^2/day",
      temperature: data.parameters?.T2M?.units ?? "C",
      precipitation: data.parameters?.PRECTOTCORR?.units ?? "mm/day",
    },
    coordinates: {
      longitude: data.geometry?.coordinates?.[0] ?? location.longitude,
      latitude: data.geometry?.coordinates?.[1] ?? location.latitude,
      elevation: data.geometry?.coordinates?.[2] ?? null,
    },
  };
}

async function fetchWithTimeout(url: string, init?: RequestInit) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
      cache: "no-store",
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("External data request timed out.");
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
