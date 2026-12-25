"use client";

import { useState } from "react";
import {
  Activity,
  Grid3X3,
  Minimize2,
  Minus,
  OctagonAlert,
  RotateCcw,
  Settings2,
  Sparkles,
  X,
} from "lucide-react";
import { RainyDiveLogo, RainyDiveWordmark } from "./logo";

type Tab = "settings" | "personal" | "tools" | "agent";

const TABS: { id: Tab; label: string; icon: typeof Settings2 }[] = [
  { id: "settings", label: "Тохиргоо ба Нууцлал", icon: Settings2 },
  { id: "personal", label: "Миний хэллэг", icon: Sparkles },
  { id: "tools", label: "Хэрэгслүүд", icon: Grid3X3 },
  { id: "agent", label: "Агент ба Журнал", icon: Activity },
];

const PHRASES = [
  { name: "Өглөөний тайлан", trigger: "өглөөний тайлан", action: "Excel файлуудыг нэгтгэ" },
  { name: "Тооцоо бодох", trigger: "тооцоо бодъё", action: "Тооны машин нээ" },
  { name: "Гэрээнүүд харах", trigger: "гэрээнүүдээ харъя", action: "PDF файлуудыг жагсаа" },
];

const FILES = [
  "2026_01_Борлуулалт.xlsx",
  "2026_02_Борлуулалт.xlsx",
  "2026_03_Борлуулалт.xlsx",
  "Хамтын_ажиллагааны_гэрээ.pdf",
  "Улирлын_тайлан_төсөл.docx",
  "Диаграм_хураангуй.png",
];

const GRID = [
  "Дээд зүүн",
  "Дээд дунд",
  "Дээд баруун",
  "Дунд зүүн",
  "Төв",
  "Дунд баруун",
  "Доод зүүн",
  "Доод дунд",
  "Доод баруун",
];

const PHASES = ["Ажиглах", "Төлөвлөх", "Эрсдэл", "Гүйцэтгэх", "Баталгаажуулах"];

export function RainyDiveSettingsWindow({
  emergencyStopped,
  onCollapse,
  onEmergencyStop,
  onResetStop,
}: {
  emergencyStopped: boolean;
  onCollapse: () => void;
  onEmergencyStop: () => void;
  onResetStop: () => void;
}) {
  const [tab, setTab] = useState<Tab>("settings");
  const [offline, setOffline] = useState(true);
  const [autostart, setAutostart] = useState(true);
  const [dryRun, setDryRun] = useState(false);

  return (
    <div
      className="frosted-card flex h-[640px] w-[960px] flex-col overflow-hidden rounded-[24px]"
      data-rainydive-settings
    >
      <header className="flex h-16 shrink-0 items-center justify-between gap-2 border-b border-[#111827]/[0.07] bg-white/55 px-4 select-none">
        <div className="flex shrink-0 items-center gap-2.5">
          <RainyDiveLogo variant="blue-circle" size={28} />
          <div className="leading-tight">
            <RainyDiveWordmark className="block text-[14px]" />
            <span className="text-[10.5px] text-[#8E8E93]">Тохиргоо ба Хэрэгслүүд</span>
          </div>
        </div>

        <nav className="flex min-w-0 items-center gap-1 overflow-x-auto rounded-2xl bg-[#111827]/[0.045] p-1">
          {TABS.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                type="button"
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-[11.5px] font-medium whitespace-nowrap ${
                  active ? "bg-white text-[#1764FF] shadow-sm" : "text-[#8E8E93] hover:text-[#111827]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          {emergencyStopped ? (
            <button
              type="button"
              onClick={onResetStop}
              className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Сэргээх</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onEmergencyStop}
              title="Яаралтай зогсоох (Ctrl+Alt+Pause)"
              className="flex items-center gap-1.5 rounded-xl border border-rose-500/25 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-500/15"
            >
              <OctagonAlert className="h-3.5 w-3.5" />
              <span>Зогсоох</span>
            </button>
          )}
          <button
            type="button"
            onClick={onCollapse}
            title="Жижиг карт руу хумих (Esc)"
            className="flex items-center gap-1.5 rounded-xl border border-[#111827]/10 bg-white px-3 py-1.5 text-xs font-semibold text-[#111827] shadow-sm hover:bg-[#F5F7FA]"
          >
            <Minimize2 className="h-3.5 w-3.5 text-[#1764FF]" />
            <span>Хумих</span>
          </button>
          <div className="flex items-center gap-1 border-l border-[#111827]/10 pl-1">
            <button
              type="button"
              onClick={onCollapse}
              title="Цонхыг багасгах"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-[#8E8E93] hover:bg-[#111827]/[0.06] hover:text-[#111827]"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onCollapse}
              title="Хаах"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-[#8E8E93] hover:bg-rose-500/10 hover:text-rose-600"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </header>

      <main className="min-h-0 flex-1 overflow-y-auto bg-[#F5F7FA]/45 px-5 py-4">
        {tab === "settings" ? (
          <div className="space-y-3">
            <div className="studio-surface flex items-center justify-between gap-3 rounded-2xl px-4 py-3">
              <div>
                <h2 className="text-[13px] font-semibold text-[#111827]">Офлайн тэргүүн нууцлалын бамбай</h2>
                <p className="mt-0.5 text-[11.5px] leading-snug text-[#8E8E93]">
                  Офлайн горимд ямар ч аудио, дэлгэцийн зураг эсвэл текст гадаад сервер рүү илгээгдэхгүй.
                  «Рэйни» сэрээх үг эхлээд дотооддоо шүүгдэнэ.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOffline((value) => !value)}
                className={`shrink-0 rounded-xl border px-3.5 py-1.5 text-xs font-semibold ${
                  offline
                    ? "border-emerald-500/25 bg-emerald-500/10 text-emerald-700"
                    : "border-[#1764FF] bg-[#1764FF] text-white"
                }`}
              >
                {offline ? "Офлайн горим (Идэвхтэй)" : "Cloud Агент горим"}
              </button>
            </div>
            <div className="grid gap-3 md:grid-cols-12">
              <div className="studio-surface space-y-2 rounded-2xl p-4 md:col-span-7">
                <h3 className="text-[13px] font-semibold text-[#111827]">Микрофон ба Офлайн загвар</h3>
                <p className="text-[11px] text-[#8E8E93]">Микрофон бэлэн</p>
                <div className="rounded-xl border border-[#111827]/[0.06] bg-[#F5F7FA]/90 px-3 py-2 text-xs">
                  <span className="font-semibold">ggml-small.bin</span>
                  <span className="ml-2 rounded bg-[#1764FF]/10 px-1.5 py-0.5 text-[10px] font-medium text-[#1764FF]">
                    Зөвлөмж
                  </span>
                  <span className="ml-2 text-[#8E8E93]">Олон хэлт Whisper Small · ~488 MB</span>
                </div>
                <div className="rounded-xl border border-[#111827]/[0.06] bg-[#F5F7FA]/90 px-3 py-2 text-xs">
                  <span className="font-semibold">ggml-tiny.bin</span>
                  <span className="ml-2 rounded bg-[#111827]/[0.06] px-1.5 py-0.5 text-[10px] text-[#8E8E93]">
                    Хурдан
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-[#111827]/[0.06] bg-[#F5F7FA]/90 px-3 py-1.5 text-[11.5px]">
                  <span>Whisper хөдөлгүүр</span>
                  <span className="rounded-md border border-[#1764FF]/25 bg-white px-2 py-0.5 text-[10.5px] font-semibold text-[#1764FF]">
                    Шалгах
                  </span>
                </div>
              </div>
              <div className="studio-surface space-y-2 rounded-2xl p-3.5 md:col-span-5">
                <h3 className="text-[13px] font-semibold text-[#111827]">Систем ба Товчлуур</h3>
                <button
                  type="button"
                  onClick={() => setAutostart((value) => !value)}
                  className="flex w-full items-center justify-between rounded-xl border border-[#111827]/[0.06] bg-[#F5F7FA] px-3 py-2 text-xs"
                >
                  <span>Windows асахтай зэрэгцэж ажиллах</span>
                  <span className={`h-5 w-9 rounded-full p-0.5 ${autostart ? "bg-[#1764FF]" : "bg-[#111827]/15"}`}>
                    <span className={`block h-4 w-4 rounded-full bg-white ${autostart ? "ml-auto" : ""}`} />
                  </span>
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-xl border border-[#111827]/[0.06] bg-[#F5F7FA] px-2.5 py-1.5">
                    <div className="text-[10.5px] text-[#8E8E93]">Дуудах товч</div>
                    <kbd className="mt-1 inline-block rounded-md border border-[#111827]/10 bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-[#1764FF]">
                      Alt+Space
                    </kbd>
                  </div>
                  <div className="rounded-xl border border-[#111827]/[0.06] bg-[#F5F7FA] px-2.5 py-1.5">
                    <div className="text-[10.5px] text-[#8E8E93]">Яаралтай зогсоох</div>
                    <kbd className="mt-1 inline-block rounded-md border border-rose-500/20 bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-rose-600">
                      Ctrl+Alt+Pause
                    </kbd>
                  </div>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-[#111827]/[0.06] bg-[#F5F7FA] px-2.5 py-1.5 text-[11.5px]">
                  <span>Дуут хариу (TTS)</span>
                  <span className="rounded-md border border-[#1764FF]/25 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#1764FF]">
                    Турших
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-xl border border-[#111827]/[0.06] bg-[#F5F7FA] px-2.5 py-1.5 text-[11.5px]">
                  <span>«Рэйни» дуудах үгээр сэрээх</span>
                  <span className="h-[18px] w-8 rounded-full bg-[#1764FF] p-0.5">
                    <span className="ml-auto block h-3.5 w-3.5 rounded-full bg-white" />
                  </span>
                </div>
              </div>
            </div>
            <div className="studio-surface rounded-2xl p-4">
              <h3 className="text-[13px] font-semibold text-[#111827]">API түлхүүрийн сан (DPAPI)</h3>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                {["Groq", "OpenAI", "Gemini"].map((provider) => (
                  <div key={provider} className="rounded-xl border border-[#111827]/[0.06] bg-[#F5F7FA]/90 p-2.5">
                    <div className="text-[11.5px] font-semibold text-[#111827]">{provider}</div>
                    <div className="mt-1 h-7 rounded-lg border border-[#111827]/10 bg-white" />
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {tab === "personal" ? (
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="studio-surface space-y-3 rounded-2xl p-5 lg:col-span-7">
              <h2 className="text-sm font-semibold text-[#111827]">Миний хэллэг ({PHRASES.length})</h2>
              {PHRASES.map((phrase) => (
                <div
                  key={phrase.name}
                  className="rounded-xl border border-[#111827]/[0.06] bg-[#F5F7FA]/90 px-3.5 py-2.5"
                >
                  <div className="text-xs font-semibold text-[#111827]">{phrase.name}</div>
                  <div className="mt-0.5 text-[11px] text-[#8E8E93]">
                    «{phrase.trigger}» → <span className="font-medium text-[#1764FF]">{phrase.action}</span>
                  </div>
                </div>
              ))}
            </div>
            <div className="studio-surface space-y-3 rounded-2xl p-5 lg:col-span-5">
              <h2 className="text-sm font-semibold text-[#111827]">Миний хоолой</h2>
              <p className="text-[11.5px] leading-relaxed text-[#8E8E93]">
                Өөрийн хоолойн 3 дээж бүртгэснээр өрөөнд өөр хүн «Рэйни» гэж дуудахад андуурч ажиллахаас сэргийлнэ.
              </p>
              <p className="text-xs font-semibold text-[#111827]">5 / 3 бичлэг</p>
            </div>
          </div>
        ) : null}

        {tab === "tools" ? (
          <div className="grid gap-4 lg:grid-cols-12">
            <div className="studio-surface space-y-3 rounded-2xl p-5 lg:col-span-7">
              <h2 className="text-sm font-semibold text-[#111827]">Файл шүүлтүүр ба Excel нэгтгэл</h2>
              <div className="flex flex-wrap gap-1.5">
                {["Бүгд", "Excel", "PDF", "Word", "Зураг"].map((label, index) => (
                  <span
                    key={label}
                    className={`rounded-full px-3 py-1 text-xs font-medium ${
                      index === 0 ? "bg-[#1764FF] text-white" : "bg-[#F5F7FA] text-[#8E8E93]"
                    }`}
                  >
                    {label}
                  </span>
                ))}
              </div>
              {FILES.map((file) => (
                <div
                  key={file}
                  className="rounded-xl border border-[#111827]/[0.05] bg-[#F5F7FA]/90 px-3 py-2 text-xs font-medium text-[#111827]"
                >
                  {file}
                </div>
              ))}
              <button
                type="button"
                className="rounded-xl bg-[#1764FF] px-3.5 py-1.5 text-xs font-semibold text-white"
              >
                Excel нэгтгэх
              </button>
            </div>
            <div className="studio-surface space-y-3 rounded-2xl p-5 lg:col-span-5">
              <h2 className="text-sm font-semibold text-[#111827]">3×3 Дуут тор (Voice Grid)</h2>
              <p className="text-xs leading-relaxed text-[#8E8E93]">
                «Тор харуул → 5 дээр дар» гэж хэлээд хулгана хүрэлгүйгээр дэлгэцийн аль ч бүсэд нарийвчлан дарна.
              </p>
              <div className="grid grid-cols-3 gap-2">
                {GRID.map((label, index) => (
                  <div
                    key={label}
                    className={`flex h-16 flex-col items-center justify-center rounded-xl border ${
                      index === 4
                        ? "border-[#1764FF]/45 bg-[#1764FF]/10 text-[#1764FF]"
                        : "border-[#111827]/[0.07] bg-[#F5F7FA] text-[#111827]"
                    }`}
                  >
                    <span className="font-mono text-base font-bold">{index + 1}</span>
                    <span className="text-[10px] text-[#8E8E93]">{label}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}

        {tab === "agent" ? (
          <div className="space-y-3">
            <div>
              <h2 className="text-sm font-semibold text-[#111827]">Ухаалаг агент ба Журнал</h2>
              <p className="text-xs text-[#8E8E93]">
                Ажиглах → Төлөвлөх → Эрсдэл → Гүйцэтгэх → Баталгаажуулах. Өндөр эрсдэлтэй алхам таны зөвшөөрөлгүйгээр хийгдэхгүй.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {PHASES.map((phase) => (
                <span
                  key={phase}
                  className="rounded-full bg-[#1764FF]/10 px-2.5 py-1 text-[11px] font-medium text-[#1764FF]"
                >
                  {phase}
                </span>
              ))}
              <button
                type="button"
                onClick={() => setDryRun((value) => !value)}
                className={`rounded-xl border px-3 py-1 text-xs ${
                  dryRun
                    ? "border-amber-500/35 bg-amber-500/15 text-amber-700"
                    : "border-[#111827]/10 bg-white text-[#111827]"
                }`}
              >
                Туршилт (Dry-Run){dryRun ? ": Асаалттай" : ""}
              </button>
            </div>
            <div className="studio-surface rounded-2xl p-4 text-xs text-[#111827]">
              <p>Rainydive v2 офлайн хөдөлгүүр амжилттай аслаа (Whisper MN бэлэн)</p>
              <p className="mt-2">Офлайн команд гүйцэтгэлээ: Тооны машин нээх (&lt; 6 мс, сүлжээ ашиглаагүй)</p>
            </div>
          </div>
        ) : null}
      </main>
    </div>
  );
}
