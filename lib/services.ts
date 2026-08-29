export type ZenithService = {
  id: "service1" | "service2" | "service3" | "service4" | "service5";
  name: string;
  shortName: string;
  href: `/${ZenithService["id"]}`;
  description: string;
  image: string;
  imageAlt: string;
  cta: string;
};

export const ZENITH_SERVICES: ZenithService[] = [
  {
    id: "service1",
    name: "The Payback Pulse",
    shortName: "Payback Pulse",
    href: "/service1",
    description: "Solar feasibility, sizing, savings, and payback.",
    image: "/images/service1.jpg",
    imageAlt: "Solar feasibility dashboard preview",
    cta: "Start Feasibility",
  },
  {
    id: "service2",
    name: "The Subsidy Scout",
    shortName: "Subsidy Scout",
    href: "/service2",
    description: "Residential subsidy and policy-benefit estimation.",
    image: "/images/service3.jpg",
    imageAlt: "Solar subsidy eligibility preview",
    cta: "Check Eligibility",
  },
  {
    id: "service3",
    name: "The 20-Year Vision",
    shortName: "20-Year Vision",
    href: "/service3",
    description: "Long-term solar finance and cash-flow modeling.",
    image: "/images/service2.jpg",
    imageAlt: "Long-term solar financial projection preview",
    cta: "View Projection",
  },
  {
    id: "service4",
    name: "The Photon Hunter",
    shortName: "Photon Hunter",
    href: "/service4",
    description: "Rooftop video analysis and modeled roof-fit sizing.",
    image: "/images/service4.jpg",
    imageAlt: "Rooftop feasibility analysis preview",
    cta: "Analyze Rooftop",
  },
  {
    id: "service5",
    name: "The Grid Guardian",
    shortName: "Grid Guardian",
    href: "/service5",
    description: "Neighborhood energy optimization and sharing simulation.",
    image: "/images/service5.jpg",
    imageAlt: "Neighborhood grid optimization preview",
    cta: "Optimize Grid",
  },
];

export const SERVICE_BY_ID = Object.fromEntries(
  ZENITH_SERVICES.map((service) => [service.id, service])
) as Record<ZenithService["id"], ZenithService>;
