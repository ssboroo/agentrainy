export const LENS_LANGS = [
  { code: "EN", name: "English" },
  { code: "RU", name: "Орос" },
  { code: "ZH", name: "Хятад" },
  { code: "JA", name: "Япон" },
  { code: "KO", name: "Солонгос" },
] as const;

export const LENS_MODES = ["Auto", "Hover", "Region"] as const;
export type LensMode = (typeof LENS_MODES)[number];

export const LENS_CAPTIONS: { en: string; mn: string }[] = [
  { en: "File", mn: "Файл" },
  { en: "Home", mn: "Нүүр" },
  { en: "Insert", mn: "Оруулах" },
  { en: "Draw", mn: "Зурах" },
  { en: "Design", mn: "Загвар" },
  { en: "Layout", mn: "Байрлал" },
  { en: "References", mn: "Эшлэл" },
  { en: "Mailings", mn: "Илгээмж" },
  { en: "Review", mn: "Хяналт" },
  { en: "View", mn: "Харах" },
  { en: "Help", mn: "Тусламж" },
  { en: "Share", mn: "Хуваалцах" },
  { en: "Paste", mn: "Буулгах" },
  { en: "Cut", mn: "Хайчлах" },
  { en: "Copy", mn: "Хуулах" },
  { en: "Save", mn: "Хадгалах" },
  { en: "Save As", mn: "Нэр өгч хадгалах" },
  { en: "Print", mn: "Хэвлэх" },
  { en: "Settings", mn: "Тохиргоо" },
];
