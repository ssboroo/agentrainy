export type PeriodId = "1m" | "6m" | "1y";
export type PlanId = "lens" | "dive" | "bundle" | "business" | "corporate";

export type Period = {
  id: PeriodId;
  label: string;
  hint?: string;
};

export type Plan = {
  id: PlanId;
  name: string;
  badge: string;
  summary: string;
  features: string[];
  prices: Record<PeriodId, number>;
  highlighted?: boolean;
  ebarimt?: boolean;
  fulfillment: "download" | "preorder" | "mixed" | "contract";
};

export const PERIODS: Period[] = [
  { id: "1m", label: "1 сар" },
  { id: "6m", label: "6 сар", hint: "~15% хэмнэлт" },
  { id: "1y", label: "1 жил", hint: "~25–28% хэмнэлт" },
];

export const PLANS: Plan[] = [
  {
    id: "lens",
    name: "RAINY LENS",
    badge: "v1.0.0 · Бэлэн",
    summary: "Windows UI дээр монгол шошго тавина.",
    features: [
      "Шууд татах .exe",
      "Офлайн UI орчуулга",
      "Ctrl+Alt+O эх текст",
      "Нууц үгийн талбар алгасна",
    ],
    prices: { "1m": 29000, "6m": 149000, "1y": 259000 },
    fulfillment: "download",
  },
  {
    id: "dive",
    name: "RAINYDIVE",
    badge: "v2.1.0 · Урьдчилсан захиалга",
    summary: "Офлайн монгол дуут агент.",
    features: [
      "Урьдчилсан захиалга",
      "«Рэйни» сэрээх үг",
      "whisper.cpp офлайн танилт",
      "5 үе шаттай агент",
    ],
    prices: { "1m": 39000, "6m": 199000, "1y": 349000 },
    fulfillment: "preorder",
  },
  {
    id: "bundle",
    name: "RAINY Bundle",
    badge: "Хоёулаа · Шилдэг сонголт",
    summary: "LENS шууд, DIVE урьдчилсан захиалга.",
    features: [
      "RAINY LENS + RAINYDIVE",
      "Нэг лиценз багц",
      "Хамгийн өндөр хэмнэлт",
      "Нэг QPay төлбөр",
    ],
    prices: { "1m": 54000, "6m": 275000, "1y": 479000 },
    highlighted: true,
    fulfillment: "mixed",
  },
  {
    id: "business",
    name: "Business",
    badge: "5 ком · E-barimt",
    summary: "Хоёр программ, таван компьютер.",
    features: [
      "5 компьютерийн лиценз",
      "RAINY LENS + RAINYDIVE",
      "E-barimt баримт",
      "Байгууллагын нэхэмжлэх",
    ],
    prices: { "1m": 199000, "6m": 990000, "1y": 1690000 },
    ebarimt: true,
    fulfillment: "contract",
  },
  {
    id: "corporate",
    name: "Corporate",
    badge: "15+ ком · SLA",
    summary: "Гэрээ, толь тохируулга, SLA.",
    features: [
      "15+ компьютерийн лиценз",
      "Толь тохируулга",
      "SLA дэмжлэг",
      "Гэрээ + E-barimt",
    ],
    prices: { "1m": 499000, "6m": 2490000, "1y": 4290000 },
    ebarimt: true,
    fulfillment: "contract",
  },
];

export function getPlan(id: PlanId): Plan {
  const plan = PLANS.find((item) => item.id === id);
  if (!plan) {
    throw new Error(`Unknown plan: ${id}`);
  }
  return plan;
}

export function getPeriod(id: PeriodId): Period {
  const period = PERIODS.find((item) => item.id === id);
  if (!period) {
    throw new Error(`Unknown period: ${id}`);
  }
  return period;
}

export function formatMnt(amount: number): string {
  return `${amount.toLocaleString("en-US")}₮`;
}

export function isPlanId(value: string): value is PlanId {
  return PLANS.some((plan) => plan.id === value);
}

export function isPeriodId(value: string): value is PeriodId {
  return PERIODS.some((period) => period.id === value);
}
