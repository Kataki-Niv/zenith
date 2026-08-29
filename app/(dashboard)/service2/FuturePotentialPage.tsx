"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, type Variants } from "framer-motion";
import {
  Area,
  AreaChart,
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  BarChart3,
  Briefcase,
  Building2,
  Calculator,
  Cpu,
  Download,
  Factory,
  FileSpreadsheet,
  Info,
  Landmark,
  PiggyBank,
  Sun,
  TrendingUp,
  Zap,
} from "lucide-react";
import { SERVICE_BY_ID } from "@/lib/services";
import { resolveJurisdiction } from "@/lib/jurisdictions";

const SERVICE1_STORAGE_KEY = "service1Data";
const SERVICE2_STORAGE_KEY = "service2Data";
const MODEL_YEARS = 20;
const TARIFF_ESCALATION_RATE = 0.03;
const PANEL_DEGRADATION_RATE = 0.005;
const MAINTENANCE_RATE = 0.01;
const MAINTENANCE_INFLATION_RATE = 0.04;
const INVERTER_REPLACEMENT_YEAR = 12;
const INVERTER_REPLACEMENT_RATE = 0.1;
const DISCOUNT_RATE = 0.08;

type SolarResult = {
  systemSizeKW?: number;
  installationCost?: number;
  annualSavings?: number;
  paybackYears?: number;
  solarProductionPerKWDay?: number;
};

type Service1StoredData = {
  source?: "The Payback Pulse";
  status?: "draft" | "completed";
  mode?: "user";
  inputSignature?: string;
  updatedAt?: number;
  location?: string;
  monthlyBill?: number | "";
  hasCalculated?: boolean;
  results?: SolarResult | null;
  feasibilityData?: {
    location?: {
      city?: string;
      state?: string;
      country?: string;
    };
    tariffModel?: {
      effectiveRatePerKWh?: number;
    };
  } | null;
};

type Service2StoredData = {
  source?: "The Subsidy Scout";
  status?: "draft" | "completed";
  mode?: "imported-payback-pulse" | "independent";
  downstreamReady?: boolean;
  inputSignature?: string;
  updatedAt?: number;
  hasCalculated?: boolean;
  location?: string;
  city?: string;
  state?: string;
  country?: string;
  jurisdiction?: string;
  systemSizeKW?: number;
  batteryKwh?: number;
  monthlyBill?: number;
  grossCost?: number;
  centralSubsidy?: number;
  stateSubsidy?: number;
  totalSubsidy?: number;
  netCost?: number;
  annualSavings?: number;
  tariff?: number;
  solarYield?: number;
  paybackYears?: number;
  inheritedFromService1?: boolean;
  service1GrossCost?: number;
  service1AnnualSavings?: number;
};

type ResidentialContext = {
  source: "service1-url" | "service1-storage" | "service2-storage" | "fallback-scenario";
  location: string;
  city?: string;
  state?: string;
  country: string;
  monthlyBill: number;
  systemSizeKW: number;
  grossCost: number;
  annualSavings: number;
  tariff: number;
  solarYield: number;
  preSubsidyPayback: number;
};

type SubsidyContext = {
  centralSubsidy: number;
  stateSubsidy: number;
  totalSubsidy: number;
  netCost: number;
  paybackYears: number;
  source: string;
};

type ProjectionRow = {
  year: string;
  yearNum: number;
  yearlyGrossSavings: number;
  maintenanceCost: number;
  inverterCost: number;
  annualNetSavings: number;
  cumulativeSavings: number;
  cumulativeProfit: number;
};

type ProjectionResult = {
  rows: ProjectionRow[];
  initialInvestment: number;
  investmentBasis: "gross" | "subsidy-adjusted";
  totalGrossSavings: number;
  totalMaintenance: number;
  totalInverterCost: number;
  totalNetSavings: number;
  projectedProfit: number;
  simplePayback: number;
  discountedValue: number;
};

type KpiCardProps = {
  title: string;
  value: string;
  subtitle?: string;
  icon: React.ReactNode;
  highlight?: boolean;
};

type TooltipPayloadItem = {
  payload?: ProjectionRow;
};

type TooltipProps = {
  active?: boolean;
  payload?: TooltipPayloadItem[];
  label?: string;
};

type ScenarioOption = {
  id: string;
  label: string;
  type: string;
  meta: string;
  icon: React.ReactNode;
  context: ResidentialContext;
  isPaybackPulse?: boolean;
};

const fallbackScenarios: ScenarioOption[] = [
  {
    id: "delhi-corporate-hq",
    label: "Delhi Residential Home",
    type: "Residential",
    meta: "7.5 Rs/kWh",
    icon: <Building2 className="h-4 w-4" />,
    context: {
      source: "fallback-scenario",
      location: "Delhi Residential Home",
      city: "Delhi",
      state: "Delhi",
      country: "India",
      monthlyBill: 3200,
      systemSizeKW: 3.5,
      grossCost: 235000,
      annualSavings: 33600,
      tariff: 7.5,
      solarYield: 4.4,
      preSubsidyPayback: 235000 / 33600,
    },
  },
  {
    id: "pune-manufacturing",
    label: "Pune Residential Home",
    type: "Residential",
    meta: "9.5 Rs/kWh",
    icon: <Factory className="h-4 w-4" />,
    context: {
      source: "fallback-scenario",
      location: "Pune Residential Home",
      city: "Pune",
      state: "Maharashtra",
      country: "India",
      monthlyBill: 4500,
      systemSizeKW: 4.5,
      grossCost: 285000,
      annualSavings: 43200,
      tariff: 9.5,
      solarYield: 4.8,
      preSubsidyPayback: 285000 / 43200,
    },
  },
  {
    id: "bangalore-tech-park",
    label: "Bangalore Residential Home",
    type: "Residential",
    meta: "8.2 Rs/kWh",
    icon: <Briefcase className="h-4 w-4" />,
    context: {
      source: "fallback-scenario",
      location: "Bangalore Residential Home",
      city: "Bangalore",
      state: "Karnataka",
      country: "India",
      monthlyBill: 3800,
      systemSizeKW: 4,
      grossCost: 260000,
      annualSavings: 37200,
      tariff: 8.2,
      solarYield: 4.7,
      preSubsidyPayback: 260000 / 37200,
    },
  },
];

const fallbackSolarYield = fallbackScenarios[0].context.solarYield;

function buildPaybackPulseScenario(context: ResidentialContext | null): ScenarioOption | null {
  if (!context) return null;
  const label = context.city || context.location;

  return {
    id: "payback-pulse",
    label: `${label} - User Location`,
    type: "The Payback Pulse",
    meta: `${round2(context.systemSizeKW)} kWp`,
    icon: <Sun className="h-4 w-4" />,
    context,
    isPaybackPulse: true,
  };
}

const scenarioLocationKey = (context: ResidentialContext) => {
  const value = `${context.city ?? ""} ${context.location} ${context.state ?? ""}`.toLowerCase();
  if (value.includes("delhi")) return "delhi";
  if (value.includes("pune")) return "pune";
  if (value.includes("bangalore") || value.includes("bengaluru")) return "bangalore";
  return value.replace(/[^a-z]/g, "");
};

const buildScenarioOptions = (paybackPulseScenario: ScenarioOption | null) => {
  if (!paybackPulseScenario) return fallbackScenarios;

  const paybackLocationKey = scenarioLocationKey(paybackPulseScenario.context);
  const remainingFallbacks = fallbackScenarios.filter(
    (scenario) => scenarioLocationKey(scenario.context) !== paybackLocationKey
  );

  return [paybackPulseScenario, ...remainingFallbacks];
};

const getScenarioSubtitle = (scenario: ScenarioOption) =>
  scenario.isPaybackPulse
    ? "Imported user context"
    : `${scenario.type} - ${scenario.meta}`;

const getScenarioDetail = (scenario: ScenarioOption) =>
  scenario.isPaybackPulse
    ? "Latest The Payback Pulse result"
    : `${round2(scenario.context.systemSizeKW)} kWp scenario`;

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

const parsePositiveParam = (params: URLSearchParams, key: string): number | null => {
  const value = params.get(key);
  if (!value) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

const formatINR = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Math.round(value));

const formatCompactINR = (value: number) => {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 100000) return `${sign}₹${(abs / 100000).toFixed(1)}L`;
  return `${sign}${formatINR(abs)}`;
};

const round1 = (value: number) => Number(value.toFixed(1));
const round2 = (value: number) => Number(value.toFixed(2));

const buildPaybackPulseInputSignature = (location: string, monthlyBill: number | "") =>
  `${location.trim().toLowerCase()}|${typeof monthlyBill === "number" ? monthlyBill : ""}`;

const isCompletedPaybackPulseData = (stored: Service1StoredData | null) =>
  stored?.source === "The Payback Pulse" &&
  stored.status === "completed" &&
  stored.mode === "user" &&
  stored.hasCalculated === true &&
  typeof stored.location === "string" &&
  stored.location.trim().length > 0 &&
  typeof stored.monthlyBill === "number" &&
  stored.monthlyBill > 0 &&
  stored.results !== null &&
  stored.results !== undefined &&
  stored.feasibilityData !== null &&
  stored.feasibilityData !== undefined &&
  stored.inputSignature === buildPaybackPulseInputSignature(stored.location, stored.monthlyBill);

const buildSubsidyScoutInputSignature = ({
  jurisdiction,
  kw,
  batteryKwh,
  sourceSignature,
}: {
  jurisdiction: string;
  kw: number;
  batteryKwh: number;
  sourceSignature?: string;
}) => `${jurisdiction}|${kw}|${batteryKwh}|${sourceSignature ?? "independent"}`;

const isCompletedSubsidyScoutData = (stored: Service2StoredData | null) => {
  if (
    stored?.source !== "The Subsidy Scout" ||
    stored.status !== "completed" ||
    stored.downstreamReady !== true ||
    stored.hasCalculated !== true ||
    (stored.mode !== "imported-payback-pulse" && stored.mode !== "independent") ||
    !stored.location ||
    !stored.jurisdiction ||
    !stored.systemSizeKW ||
    !stored.grossCost ||
    !stored.annualSavings ||
    !stored.tariff ||
    !stored.inputSignature
  ) {
    return false;
  }

  const sourceSignature =
    stored.mode === "imported-payback-pulse"
      ? `${stored.location}|${stored.systemSizeKW}`
      : undefined;

  return stored.inputSignature === buildSubsidyScoutInputSignature({
    jurisdiction: stored.jurisdiction,
    kw: stored.systemSizeKW,
    batteryKwh: stored.batteryKwh ?? 0,
    sourceSignature,
  });
};

function safeJson<T>(raw: string | null): T | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? (parsed as T) : null;
  } catch {
    return null;
  }
}

function contextFromUrl(params: URLSearchParams): ResidentialContext | null {
  const systemSizeKW = parsePositiveParam(params, "kw");
  const tariff = parsePositiveParam(params, "tariff");
  const solarYield = parsePositiveParam(params, "sun");
  const monthlyBill = parsePositiveParam(params, "bill");
  const grossCost = parsePositiveParam(params, "cost");
  const annualSavings = parsePositiveParam(params, "savings");
  const location = params.get("location")?.trim();

  if (!systemSizeKW || !tariff || !solarYield || !monthlyBill || !grossCost || !annualSavings || !location) {
    return null;
  }

  return {
    source: "service1-url",
    location,
    city: params.get("city")?.trim() || undefined,
    state: params.get("state")?.trim() || undefined,
    country: params.get("country")?.trim() || "India",
    monthlyBill,
    systemSizeKW,
    grossCost,
    annualSavings,
    tariff,
    solarYield,
    preSubsidyPayback: grossCost / annualSavings,
  };
}

function contextFromService1Storage(stored: Service1StoredData | null): ResidentialContext | null {
  if (!isCompletedPaybackPulseData(stored)) return null;

  const results = stored?.results;
  const monthlyBill = typeof stored?.monthlyBill === "number" ? stored.monthlyBill : null;
  const tariff = stored?.feasibilityData?.tariffModel?.effectiveRatePerKWh;

  if (
    !stored?.hasCalculated ||
    !stored.location ||
    !monthlyBill ||
    !results?.systemSizeKW ||
    !results.installationCost ||
    !results.annualSavings ||
    !results.solarProductionPerKWDay ||
    !tariff
  ) {
    return null;
  }

  return {
    source: "service1-storage",
    location: stored.location,
    city: stored.feasibilityData?.location?.city,
    state: stored.feasibilityData?.location?.state,
    country: stored.feasibilityData?.location?.country ?? "India",
    monthlyBill,
    systemSizeKW: results.systemSizeKW,
    grossCost: results.installationCost,
    annualSavings: results.annualSavings,
    tariff,
    solarYield: results.solarProductionPerKWDay,
    preSubsidyPayback: results.paybackYears ?? results.installationCost / results.annualSavings,
  };
}

function contextFromService2Storage(stored: Service2StoredData | null): ResidentialContext | null {
  if (!isCompletedSubsidyScoutData(stored)) return null;

  if (!stored?.hasCalculated || !stored.location || !stored.systemSizeKW || !stored.grossCost || !stored.annualSavings || !stored.tariff) {
    return null;
  }

  return {
    source: "service2-storage",
    location: stored.location,
    city: stored.city,
    state: stored.state,
    country: stored.country ?? "India",
    monthlyBill: stored.monthlyBill ?? 0,
    systemSizeKW: stored.systemSizeKW,
    grossCost: stored.grossCost,
    annualSavings: stored.annualSavings,
    tariff: stored.tariff,
    solarYield: stored.solarYield ?? fallbackSolarYield,
    preSubsidyPayback: stored.grossCost / stored.annualSavings,
  };
}

function hasMatchingSubsidy(base: ResidentialContext, subsidy: Service2StoredData | null) {
  if (!isCompletedSubsidyScoutData(subsidy)) return false;
  if (!subsidy?.hasCalculated || !subsidy.totalSubsidy || !subsidy.netCost || !subsidy.grossCost) return false;

  const subsidyGrossCost = subsidy.service1GrossCost ?? subsidy.grossCost;
  const subsidyAnnualSavings = subsidy.service1AnnualSavings ?? subsidy.annualSavings;
  const sameCost = Math.abs(subsidyGrossCost - base.grossCost) <= 2;
  const sameSize = subsidy.systemSizeKW ? Math.abs(subsidy.systemSizeKW - base.systemSizeKW) <= 0.11 : false;
  const sameSavings = subsidyAnnualSavings ? Math.abs(subsidyAnnualSavings - base.annualSavings) <= 2 : true;
  const samePlace =
    !subsidy.location ||
    subsidy.location.toLowerCase() === base.location.toLowerCase() ||
    Boolean(subsidy.city && base.city && subsidy.city.toLowerCase() === base.city.toLowerCase());
  const baseJurisdiction = resolveJurisdiction({
    location: base.location,
    city: base.city,
    state: base.state,
  });
  const subsidyJurisdiction = resolveJurisdiction({
    location: subsidy.location,
    city: subsidy.city,
    state: subsidy.jurisdiction,
  });
  const sameJurisdiction =
    baseJurisdiction.isSupported &&
    subsidyJurisdiction.isSupported &&
    baseJurisdiction.jurisdiction === subsidyJurisdiction.jurisdiction;

  return sameCost && sameSize && sameSavings && samePlace && sameJurisdiction;
}

function buildProjection(base: ResidentialContext, subsidy: SubsidyContext | null): ProjectionResult {
  const initialInvestment = subsidy ? subsidy.netCost : base.grossCost;
  const investmentBasis = subsidy ? "subsidy-adjusted" : "gross";
  const firstYearMaintenance = base.grossCost * MAINTENANCE_RATE;
  const firstYearGrossSavings = base.annualSavings + firstYearMaintenance;

  const rows: ProjectionRow[] = [];
  let cumulativeSavings = 0;

  for (let year = 1; year <= MODEL_YEARS; year += 1) {
    const tariffMultiplier = (1 + TARIFF_ESCALATION_RATE) ** (year - 1);
    const degradationMultiplier = (1 - PANEL_DEGRADATION_RATE) ** (year - 1);
    const yearlyGrossSavings = firstYearGrossSavings * tariffMultiplier * degradationMultiplier;
    const maintenanceCost = firstYearMaintenance * (1 + MAINTENANCE_INFLATION_RATE) ** (year - 1);
    const inverterCost = year === INVERTER_REPLACEMENT_YEAR ? base.grossCost * INVERTER_REPLACEMENT_RATE : 0;
    const annualNetSavings = yearlyGrossSavings - maintenanceCost - inverterCost;

    cumulativeSavings += annualNetSavings;

    rows.push({
      year: `Y${year}`,
      yearNum: year,
      yearlyGrossSavings: Math.round(yearlyGrossSavings),
      maintenanceCost: Math.round(maintenanceCost),
      inverterCost: Math.round(inverterCost),
      annualNetSavings: Math.round(annualNetSavings),
      cumulativeSavings: Math.round(cumulativeSavings),
      cumulativeProfit: Math.round(cumulativeSavings - initialInvestment),
    });
  }

  const totalGrossSavings = rows.reduce((sum, row) => sum + row.yearlyGrossSavings, 0);
  const totalMaintenance = rows.reduce((sum, row) => sum + row.maintenanceCost, 0);
  const totalInverterCost = rows.reduce((sum, row) => sum + row.inverterCost, 0);
  const totalNetSavings = rows.reduce((sum, row) => sum + row.annualNetSavings, 0);
  const projectedProfit = totalNetSavings - initialInvestment;
  const discountedValue =
    rows.reduce((sum, row) => sum + row.annualNetSavings / (1 + DISCOUNT_RATE) ** row.yearNum, 0) - initialInvestment;

  return {
    rows,
    initialInvestment,
    investmentBasis,
    totalGrossSavings,
    totalMaintenance,
    totalInverterCost,
    totalNetSavings,
    projectedProfit,
    simplePayback: initialInvestment / base.annualSavings,
    discountedValue,
  };
}

export default function FuturePotentialPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dashboardRef = useRef<HTMLDivElement | null>(null);
  const exportLock = useRef(false);
  const [isHydrated, setIsHydrated] = useState(false);
  const [service1Stored, setService1Stored] = useState<Service1StoredData | null>(null);
  const [service2Stored, setService2Stored] = useState<Service2StoredData | null>(null);
  const [isExportingPDF, setIsExportingPDF] = useState(false);
  const [isExplanationOpen, setIsExplanationOpen] = useState(false);
  const [selectedScenarioId, setSelectedScenarioId] = useState(fallbackScenarios[0].id);
  const hasSelectedScenario = useRef(false);

  useEffect(() => {
    setService1Stored(safeJson<Service1StoredData>(localStorage.getItem(SERVICE1_STORAGE_KEY)));
    setService2Stored(safeJson<Service2StoredData>(localStorage.getItem(SERVICE2_STORAGE_KEY)));
    setIsHydrated(true);
  }, []);

  const urlContext = useMemo(() => contextFromUrl(new URLSearchParams(searchParams.toString())), [searchParams]);
  const storedService1Context = useMemo(() => contextFromService1Storage(service1Stored), [service1Stored]);
  const storedService2Context = useMemo(() => contextFromService2Storage(service2Stored), [service2Stored]);
  const paybackPulseContext = storedService1Context ?? urlContext;
  const paybackPulseScenario = useMemo(() => buildPaybackPulseScenario(paybackPulseContext), [paybackPulseContext]);
  const scenarios = useMemo(
    () => buildScenarioOptions(paybackPulseScenario),
    [paybackPulseScenario]
  );

  useEffect(() => {
    if (!isHydrated) return;
    if (paybackPulseScenario && !hasSelectedScenario.current) {
      setSelectedScenarioId(paybackPulseScenario.id);
      return;
    }
    if (!scenarios.some((scenario) => scenario.id === selectedScenarioId)) {
      setSelectedScenarioId(fallbackScenarios[0].id);
    }
  }, [isHydrated, paybackPulseScenario, scenarios, selectedScenarioId]);

  const selectedScenario = scenarios.find((scenario) => scenario.id === selectedScenarioId) ?? fallbackScenarios[0];
  const baseContext = selectedScenario.context;
  const isFallbackScenario = isHydrated && baseContext.source === "fallback-scenario";
  const subsidyContext: SubsidyContext | null = useMemo(() => {
    if (!hasMatchingSubsidy(baseContext, service2Stored) || !service2Stored) {
      return null;
    }

    return {
      centralSubsidy: service2Stored.centralSubsidy ?? 0,
      stateSubsidy: service2Stored.stateSubsidy ?? 0,
      totalSubsidy: service2Stored.totalSubsidy ?? 0,
      netCost: service2Stored.netCost ?? baseContext.grossCost,
      paybackYears:
        service2Stored.paybackYears ??
        (service2Stored.netCost ?? baseContext.grossCost) / baseContext.annualSavings,
      source: service2Stored.source ?? "The Subsidy Scout",
    };
  }, [baseContext, service2Stored]);

  const projection = useMemo(() => buildProjection(baseContext, subsidyContext), [baseContext, subsidyContext]);
  const locationLabel = [baseContext.city || baseContext.location, baseContext.state, baseContext.country].filter(Boolean).join(", ");
  const annualGeneration = baseContext.systemSizeKW * baseContext.solarYield * 365;
  const lifetimeEnergy = annualGeneration * MODEL_YEARS;
  const co2OffsetKg = lifetimeEnergy * 0.82;
  const paybackLabel = subsidyContext ? `${round2(subsidyContext.paybackYears)} yrs` : `${round1(baseContext.preSubsidyPayback)} yrs`;
  const isPaybackPulseScenario =
    baseContext.source === "service1-url" || baseContext.source === "service1-storage";
  const baselineProvenanceLabel = isPaybackPulseScenario
    ? "The Payback Pulse baseline"
    : "Selected scenario baseline";
  const contextSourceText =
    baseContext.source === "service1-url"
      ? "Imported from The Payback Pulse URL context"
      : baseContext.source === "service1-storage"
        ? "Recovered from latest The Payback Pulse result"
        : baseContext.source === "service2-storage"
          ? "Recovered from latest The Subsidy Scout result"
          : "Selected fallback scenario";
  const investmentBasisText = subsidyContext
    ? "Using The Subsidy Scout net cost after estimated subsidy"
    : isPaybackPulseScenario
      ? "Using The Payback Pulse gross cost before subsidy"
      : "Using selected scenario gross cost before subsidy";

  const handleExportPDF = useCallback(async () => {
    if (!dashboardRef.current || exportLock.current) return;
    exportLock.current = true;
    setIsExportingPDF(true);
    try {
      const html2canvas = (await import("html2canvas")).default;
      const { jsPDF } = await import("jspdf");
      const canvas = await html2canvas(dashboardRef.current, { scale: 1.5, useCORS: true, backgroundColor: "#050808" });
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({ orientation: "landscape", unit: "px", format: [canvas.width, canvas.height] });
      pdf.addImage(imgData, "PNG", 0, 0, canvas.width, canvas.height);
      pdf.save(`Zenith_20_Year_Vision_${baseContext.location.replace(/\s/g, "_")}.pdf`);
    } catch {
      window.alert("Failed to export PDF. Try again after the page finishes rendering.");
    } finally {
      setIsExportingPDF(false);
      window.setTimeout(() => {
        exportLock.current = false;
      }, 1200);
    }
  }, [baseContext.location]);

  const handleExportCSV = useCallback(() => {
    const headers = ["Year", "Gross Bill Savings", "Maintenance", "Inverter Replacement", "Annual Net Savings", "Cumulative Savings", "Cumulative Profit"];
    const rows = projection.rows.map((row) => [
      row.year,
      row.yearlyGrossSavings,
      row.maintenanceCost,
      row.inverterCost,
      row.annualNetSavings,
      row.cumulativeSavings,
      row.cumulativeProfit,
    ]);
    const csvContent = `data:text/csv;charset=utf-8,${headers.join(",")}\n${rows.map((row) => row.join(",")).join("\n")}`;
    const link = document.createElement("a");
    link.href = encodeURI(csvContent);
    link.download = `Zenith_20_Year_Vision_${baseContext.location.replace(/\s/g, "_")}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }, [projection.rows, baseContext.location]);

  const explanation = [
    subsidyContext
      ? `The projection uses The Subsidy Scout net cost of ${formatINR(projection.initialInvestment)} after ${formatINR(subsidyContext.totalSubsidy)} in estimated incentives.`
      : isPaybackPulseScenario
        ? `The projection uses The Payback Pulse gross cost of ${formatINR(projection.initialInvestment)} before subsidy.`
        : `The projection uses selected scenario gross cost of ${formatINR(projection.initialInvestment)} before subsidy.`,
    isPaybackPulseScenario
      ? `The first-year savings baseline is ${formatINR(baseContext.annualSavings)}, matching The Payback Pulse result for ${baseContext.location}.`
      : `The first-year savings baseline is ${formatINR(baseContext.annualSavings)} from the selected scenario for ${baseContext.location}.`,
    `The 20-year result includes tariff escalation, solar degradation, maintenance inflation, and the modeled year-12 inverter replacement.`,
  ].join(" ");

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#050808] pb-20 font-sans text-[#F3F4F4] selection:bg-[#7EE081]/30 selection:text-[#7EE081]">
      <div className="fixed left-[-10%] top-[-20%] h-[50%] w-[50%] rounded-full bg-emerald-500/10 blur-[150px]" />
      <div className="fixed bottom-[-20%] right-[-10%] h-[50%] w-[50%] rounded-full bg-cyan-500/10 blur-[150px]" />

      <div ref={dashboardRef} className="relative z-10 mx-auto max-w-[1600px] px-4 md:px-8">
        <div className="mb-10 border-b border-slate-800/50 pb-8">
          <motion.div initial="hidden" animate="show" variants={fadeUp} className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(420px,0.9fr)] lg:items-center">
            <div>
              <div className="mb-4 flex w-max items-center gap-2 rounded-full border border-slate-700/50 bg-slate-800/50 px-3 py-1.5 shadow-lg backdrop-blur-md">
                <Cpu className="h-4 w-4 text-emerald-400" />
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">Zenith Enterprise OS v6.0</span>
              </div>
              <h1 className="mb-3 text-4xl font-black tracking-tight md:text-5xl">
                Portfolio{" "}
                <span className="block bg-gradient-to-r from-emerald-400 via-cyan-400 to-indigo-400 bg-clip-text text-transparent">Intelligence</span>
              </h1>
              <p className="max-w-md text-slate-400">
                Tax-shielded, debt-leveraged financial modeling &amp; dispatch simulation.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-2 shadow-2xl backdrop-blur-xl">
              <div className="grid gap-2 md:grid-cols-2">
                {scenarios.map((scenario) => {
                  const active = scenario.id === selectedScenarioId;
                  return (
                    <button
                      key={scenario.id}
                      type="button"
                      onClick={() => {
                        hasSelectedScenario.current = true;
                        setSelectedScenarioId(scenario.id);
                      }}
                      aria-pressed={active}
                      className={`flex min-h-[74px] flex-col items-start rounded-xl border px-4 py-3 text-left transition-all duration-300 ${
                        active
                          ? "border-emerald-500/50 bg-slate-800 shadow-[0_0_20px_rgba(16,185,129,0.15)]"
                          : "border-transparent bg-transparent hover:bg-slate-800/50"
                      }`}
                    >
                      <span className="mb-1 flex items-center gap-2 text-sm font-bold text-white">
                        <span className={active ? "text-emerald-400" : "text-slate-400"}>{scenario.icon}</span>
                        {scenario.label}
                      </span>
                      <span className="text-[10px] uppercase tracking-wider text-slate-400">
                        {getScenarioSubtitle(scenario)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        </div>

        {isFallbackScenario && !paybackPulseScenario && (
          <div className="mb-6 rounded-2xl border border-amber-500/20 bg-amber-950/20 p-4 text-sm text-amber-100">
            No The Payback Pulse result was found, so The 20-Year Vision is showing selectable fallback scenarios.
          </div>
        )}

        <div className="mb-6 flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/40 p-4 shadow-lg md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/20">
              <Activity className="h-5 w-5 text-emerald-400" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Residential Projection Active</h2>
              <p className="text-xs text-slate-400">{contextSourceText}. {investmentBasisText}.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            <button onClick={() => setIsExplanationOpen((value) => !value)} className="flex items-center justify-center gap-2 rounded-xl border border-emerald-900/50 bg-slate-800 px-4 py-2 text-sm font-bold text-emerald-400 transition-colors hover:bg-slate-700">
              <Info className="h-4 w-4" /> Explain
            </button>
            <button onClick={handleExportCSV} className="flex items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-sm font-bold text-white transition-colors hover:bg-slate-700">
              <FileSpreadsheet className="h-4 w-4" /> CSV
            </button>
            <button onClick={handleExportPDF} disabled={isExportingPDF} className="flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 py-2 text-sm font-bold text-slate-950 transition-colors hover:bg-emerald-400 disabled:opacity-70">
              {isExportingPDF ? <Activity className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} Deck
            </button>
          </div>
        </div>

        {isExplanationOpen && (
          <div className="mb-6 rounded-2xl border border-cyan-500/20 bg-cyan-950/20 p-5 text-sm leading-relaxed text-slate-200">
            <p className="mb-2 text-xs font-black uppercase tracking-[0.2em] text-cyan-300">Projection Explanation</p>
            {explanation}
          </div>
        )}

        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-5">
          <KpiCard title="Initial Investment" value={formatINR(projection.initialInvestment)} subtitle={projection.investmentBasis === "gross" ? "Before subsidy" : "After estimated subsidy"} icon={<Landmark className="text-emerald-400" />} highlight />
          <KpiCard title="20-Year Net Profit" value={formatINR(projection.projectedProfit)} subtitle="After cost recovery and modeled upkeep" icon={<TrendingUp className="text-cyan-400" />} highlight />
          <KpiCard title="Payback Period" value={paybackLabel} subtitle={subsidyContext ? "Post-subsidy basis" : "Pre-subsidy basis"} icon={<PiggyBank className="text-amber-400" />} />
          <KpiCard title="Year 1 Savings" value={formatINR(baseContext.annualSavings)} subtitle={baselineProvenanceLabel} icon={<Zap className="text-yellow-300" />} />
          <KpiCard title="Discounted Value" value={formatINR(projection.discountedValue)} subtitle="NPV at 8% discount rate" icon={<Calculator className="text-indigo-400" />} />
        </div>

        <div className="grid gap-6 lg:grid-cols-12">
          <section className="rounded-3xl border border-slate-800 bg-slate-900/60 p-6 shadow-2xl backdrop-blur-xl lg:col-span-4">
            <h3 className="mb-5 text-xl font-bold">Imported Residential Context</h3>
            <div className="space-y-4">
              <ContextLine label="Location" value={locationLabel} />
              <ContextLine label="Monthly Bill" value={baseContext.monthlyBill ? `${formatINR(baseContext.monthlyBill)}/mo` : "Recovered from subsidy context"} />
              <ContextLine label="System Size" value={`${round2(baseContext.systemSizeKW)} kWp`} />
              <ContextLine label="Gross System Cost" value={formatINR(baseContext.grossCost)} />
              <ContextLine label="Annual Savings Baseline" value={formatINR(baseContext.annualSavings)} />
              <ContextLine label="Tariff" value={`₹${round2(baseContext.tariff)}/kWh`} />
              <ContextLine label="Solar Yield" value={`${round2(baseContext.solarYield)} kWh/kW/day`} />
            </div>

            <div className="mt-6 rounded-2xl border border-emerald-500/20 bg-emerald-950/20 p-5">
              <p className="mb-3 text-xs font-black uppercase tracking-[0.2em] text-emerald-300">Cost Basis</p>
              {subsidyContext ? (
                <div className="space-y-3 text-sm text-slate-300">
                  <ContextLine label="Central Subsidy" value={formatINR(subsidyContext.centralSubsidy)} />
                  <ContextLine label="State Subsidy" value={formatINR(subsidyContext.stateSubsidy)} />
                  <ContextLine label="Total Subsidy" value={formatINR(subsidyContext.totalSubsidy)} />
                  <ContextLine label="Net Cost Used" value={formatINR(subsidyContext.netCost)} />
                  <ContextLine label="Pre-Subsidy Payback" value={`${round1(baseContext.preSubsidyPayback)} years`} />
                  <ContextLine label="Post-Subsidy Payback" value={`${round2(subsidyContext.paybackYears)} years`} />
                </div>
              ) : (
                <p className="text-sm leading-relaxed text-slate-300">
                  No matching The Subsidy Scout result is available, so the projection uses {isPaybackPulseScenario ? "The Payback Pulse gross cost" : "the selected scenario gross cost"} before subsidy.
                </p>
              )}
            </div>

            <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-950/60 p-5 text-sm leading-relaxed text-slate-400">
              <p className="mb-3 text-xs font-black uppercase tracking-[0.2em] text-cyan-300">Model Assumptions</p>
              <p>Year 1 starts from the {baselineProvenanceLabel}. Future years apply 3% tariff escalation and 0.5% solar degradation.</p>
              <p className="mt-3">Maintenance uses the same 1% gross-cost baseline as the active scenario, inflated at 4% per year. A year-12 inverter replacement is modeled at 10% of gross system cost.</p>
            </div>
          </section>

          <section className="flex flex-col gap-6 lg:col-span-8">
            <div className="rounded-3xl border border-slate-800 bg-slate-900/60 p-6 shadow-2xl backdrop-blur-xl md:p-8">
              <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                <h3 className="text-xl font-bold">{MODEL_YEARS}-Year Household Savings Projection</h3>
                <div className="flex flex-wrap gap-3 rounded-full border border-slate-800 bg-slate-950/80 px-4 py-2 text-[10px] font-bold uppercase tracking-wider">
                  <span className="flex items-center gap-1"><span className="h-2 w-2 rounded bg-emerald-500" /> Gross Savings</span>
                  <span className="flex items-center gap-1"><span className="h-2 w-2 rounded bg-amber-400" /> Upkeep</span>
                  <span className="flex items-center gap-1"><span className="h-3 w-1 rounded-full bg-cyan-400" /> Profit</span>
                </div>
              </div>
              <div className="h-[420px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={projection.rows} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid stroke="#1e293b" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="year" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `₹${(Number(value) / 100000).toFixed(0)}L`} />
                    <RechartsTooltip content={<CustomTooltip />} />
                    <Bar dataKey="yearlyGrossSavings" name="Gross Savings" fill="#10b981" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="maintenanceCost" name="Maintenance" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                    <Line type="monotone" dataKey="cumulativeProfit" name="Cumulative Profit" stroke="#22d3ee" strokeWidth={3} dot={{ fill: "#060913", strokeWidth: 2, r: 4 }} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
              <div className="rounded-3xl border border-slate-800 bg-slate-900/60 p-6 shadow-2xl backdrop-blur-xl">
                <h3 className="mb-1 flex items-center gap-2 text-sm font-bold">
                  <Sun className="h-4 w-4 text-amber-400" /> Savings Mix
                </h3>
                <p className="mb-4 text-xs text-slate-400">Modeled 20-year value after expected upkeep costs.</p>
                <div className="h-[230px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={projection.rows} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="grossSavings" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.45} />
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <XAxis dataKey="year" stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} interval={3} />
                      <YAxis stroke="#64748b" fontSize={9} tickLine={false} axisLine={false} />
                      <RechartsTooltip contentStyle={{ backgroundColor: "#0f172a", border: "1px solid #334155", fontSize: "12px" }} formatter={(value) => formatINR(Number(value))} />
                      <Area type="monotone" dataKey="annualNetSavings" stroke="#10b981" fill="url(#grossSavings)" name="Annual Net Savings" />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-3xl border border-slate-800 bg-slate-900/60 p-6 shadow-2xl backdrop-blur-xl">
                <h3 className="mb-4 flex items-center gap-2 text-sm font-bold">
                  <BarChart3 className="h-4 w-4 text-cyan-400" /> 20-Year Totals
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <MiniStat label="Gross Bill Savings" value={formatINR(projection.totalGrossSavings)} />
                  <MiniStat label="Maintenance" value={`-${formatINR(projection.totalMaintenance)}`} />
                  <MiniStat label="Inverter Reserve" value={`-${formatINR(projection.totalInverterCost)}`} />
                  <MiniStat label="Net Savings" value={formatINR(projection.totalNetSavings)} />
                  <MiniStat label="Energy Generated" value={`${Math.round(lifetimeEnergy).toLocaleString("en-IN")} kWh`} />
                  <MiniStat label="CO2 Avoided" value={`${Math.round(co2OffsetKg / 1000).toLocaleString("en-IN")} t`} />
                </div>
              </div>
            </div>
          </section>
        </div>

        <section className="mt-6 rounded-3xl border border-slate-800 bg-slate-900/60 p-6 shadow-2xl backdrop-blur-xl">
          <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <h3 className="text-xl font-bold">20-Year Projection Trail</h3>
            <span className="w-max rounded-full border border-slate-800 bg-slate-950 px-3 py-1 text-xs italic text-slate-500">
              Residential year-end estimates
            </span>
          </div>
          <div className="overflow-x-auto pb-2">
            <table className="w-full whitespace-nowrap text-left text-sm text-slate-400">
              <thead className="bg-slate-950/80 text-xs uppercase text-slate-500">
                <tr>
                  <th className="rounded-tl-lg px-4 py-4 font-bold">Year</th>
                  <th className="px-4 py-4 text-emerald-400/70">Gross Savings</th>
                  <th className="px-4 py-4 text-amber-300/70">Maintenance</th>
                  <th className="px-4 py-4 text-red-300/70">Inverter</th>
                  <th className="px-4 py-4 text-slate-200">Annual Net</th>
                  <th className="px-4 py-4">Cumulative Savings</th>
                  <th className="rounded-tr-lg px-4 py-4 text-cyan-400">Cumulative Profit</th>
                </tr>
              </thead>
              <tbody>
                {projection.rows.map((row) => (
                  <tr key={row.year} className="border-b border-slate-800/50 transition-colors hover:bg-slate-800/40">
                    <td className="px-4 py-3 font-medium text-slate-200">{row.year}</td>
                    <td className="px-4 py-3 font-mono text-emerald-400">{formatCompactINR(row.yearlyGrossSavings)}</td>
                    <td className="px-4 py-3 font-mono text-amber-300">-{formatCompactINR(row.maintenanceCost).replace("-", "")}</td>
                    <td className="px-4 py-3 font-mono text-red-300">{row.inverterCost ? `-${formatCompactINR(row.inverterCost).replace("-", "")}` : "₹0"}</td>
                    <td className="px-4 py-3 font-mono font-medium text-slate-200">{formatCompactINR(row.annualNetSavings)}</td>
                    <td className="px-4 py-3 font-mono">{formatCompactINR(row.cumulativeSavings)}</td>
                    <td className={`px-4 py-3 font-mono font-bold ${row.cumulativeProfit >= 0 ? "text-cyan-400" : "text-slate-500"}`}>
                      {formatCompactINR(row.cumulativeProfit)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-emerald-500/20 bg-emerald-950/20 p-5 shadow-lg md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-black uppercase tracking-[0.2em] text-emerald-300">
              Next Zenith Step
            </p>
            <h3 className="mt-2 text-xl font-bold text-white">Continue to Photon Hunter</h3>
            <p className="mt-1 text-sm text-slate-400">
              Analyze rooftop video independently or use valid The Payback Pulse context.
            </p>
          </div>
          <button
            type="button"
            onClick={() => router.push(SERVICE_BY_ID.service4.href)}
            className="flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-bold uppercase tracking-wide text-slate-950 transition-colors hover:bg-emerald-400"
          >
            Continue to Photon Hunter
          </button>
        </div>
      </div>
    </main>
  );
}

function CustomTooltip({ active, payload, label }: TooltipProps) {
  if (!active || !payload?.length) return null;
  const row = payload[0]?.payload;
  if (!row) return null;

  return (
    <div className="min-w-[240px] rounded-xl border border-slate-700 bg-slate-950/95 p-4 text-sm shadow-2xl backdrop-blur-md">
      <p className="mb-3 border-b border-slate-800 pb-2 text-xs font-black uppercase tracking-wider text-slate-200">{label} Projection</p>
      <div className="space-y-2">
        <TooltipLine label="Gross Bill Savings" value={formatINR(row.yearlyGrossSavings)} className="text-emerald-400" />
        <TooltipLine label="Maintenance" value={`-${formatINR(row.maintenanceCost)}`} className="text-amber-300" />
        {row.inverterCost > 0 && <TooltipLine label="Inverter Replacement" value={`-${formatINR(row.inverterCost)}`} className="text-red-300" />}
        <TooltipLine label="Annual Net Savings" value={formatINR(row.annualNetSavings)} className="text-cyan-300" />
        <TooltipLine label="Cumulative Profit" value={formatINR(row.cumulativeProfit)} className="text-white" />
      </div>
    </div>
  );
}

function TooltipLine({ label, value, className }: { label: string; value: string; className: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <span className={`text-xs font-semibold ${className}`}>{label}</span>
      <span className="font-mono text-slate-100">{value}</span>
    </div>
  );
}

function KpiCard({ title, value, subtitle, icon, highlight = false }: KpiCardProps) {
  return (
    <div className={`relative overflow-hidden rounded-2xl border p-5 ${highlight ? "border-slate-600 bg-slate-800/80 shadow-lg shadow-slate-900/50" : "border-slate-800 bg-slate-900/40"}`}>
      {highlight && <div className="absolute left-0 top-0 h-1 w-full bg-gradient-to-r from-emerald-400 via-cyan-400 to-indigo-400" />}
      <div className="mb-4 flex items-start justify-between gap-4">
        <p className="text-sm font-medium text-slate-400">{title}</p>
        <div className="rounded-lg border border-slate-800 bg-slate-950 p-2 shadow-inner">{icon}</div>
      </div>
      <p className="text-xl font-black tracking-tight text-slate-100 md:text-2xl">{value}</p>
      {subtitle && <p className="mt-2 text-xs leading-relaxed text-slate-500">{subtitle}</p>}
    </div>
  );
}

function ContextLine({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-slate-800/60 pb-3 last:border-b-0 last:pb-0">
      <span className="text-xs font-bold uppercase tracking-wider text-slate-500">{label}</span>
      <span className="text-right font-semibold text-slate-100">{value}</span>
    </div>
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-950/70 p-4">
      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{label}</p>
      <p className="mt-2 text-lg font-black text-slate-100">{value}</p>
    </div>
  );
}
