"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  MessageCircle,
  Mic,
  Minus,
  OctagonAlert,
  Pause,
  RotateCcw,
  Settings,
  ShieldAlert,
  X,
  XCircle,
} from "lucide-react";
import { RainyDiveLogo, RainyDiveWordmark } from "./logo";
import { DiveWaveform } from "./waveform";

export type DiveMode = "offline" | "cloud_agent";
export type DiveAgentState = "ready" | "paused" | "awaiting_approval" | "running" | "completed" | "cancelled";

export type DivePending = {
  id: string;
  title_mn: string;
  detail_mn: string;
};

export type DiveCardState = {
  mode: DiveMode;
  listening: boolean;
  emergency_stopped: boolean;
  agent_state: DiveAgentState;
  pending_approval: DivePending | null;
  bars: number[];
};

export function RainyDiveMainCard({
  state,
  lastResult,
  onDismissResult,
  onMinimizeToPill,
  onOpenSettings,
  onToggleMode,
  onToggleListen,
  onRunCommand,
  onApprove,
  onCancelApproval,
  onEmergencyStop,
  onResetStop,
}: {
  state: DiveCardState;
  lastResult: string | null;
  onDismissResult: () => void;
  onMinimizeToPill: () => void;
  onOpenSettings: () => void;
  onToggleMode: () => void;
  onToggleListen: () => void;
  onRunCommand: (cmd: string) => Promise<void>;
  onApprove: (id: string) => Promise<void>;
  onCancelApproval: () => Promise<void>;
  onEmergencyStop: () => Promise<void>;
  onResetStop: () => Promise<void>;
}) {
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [chatMode, setChatMode] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const isOffline = state.mode === "offline";

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        const input = inputRef.current;
        if (!input || event.defaultPrevented) return;
        const bounds = input.getBoundingClientRect();
        if (bounds.bottom < 0 || bounds.top > window.innerHeight) return;
        event.preventDefault();
        input.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const headline = state.emergency_stopped
    ? "Яаралтай зогссон"
    : state.pending_approval
      ? "Зөвшөөрөл хүлээж байна"
      : busy
        ? "Бодож байна…"
        : state.listening
          ? "Сонсож байна…"
          : state.agent_state === "paused"
            ? "Түр зогссон"
            : "Бэлэн байна";

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || busy) return;
    setBusy(true);
    try {
      await onRunCommand(trimmed);
      setInput("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="frosted-card relative flex min-h-[420px] w-[380px] flex-col justify-between overflow-hidden rounded-[26px] p-5"
      data-rainydive-card
    >
      <div className="flex items-center justify-between select-none">
        <div className="flex items-center gap-2">
          <RainyDiveLogo variant="blue-circle" size={26} />
          <RainyDiveWordmark className="text-[13px]" />
          <button
            type="button"
            onClick={onToggleMode}
            title="Офлайн / Cloud горим солих"
            className="ml-0.5 inline-flex shrink-0 items-center gap-1 rounded-full border border-[#111827]/[0.08] bg-white/75 px-2 py-0.5 text-[10.5px] font-medium text-[#111827] hover:bg-white"
          >
            <span className={`h-1.5 w-1.5 rounded-full ${isOffline ? "bg-emerald-500" : "bg-[#1764FF]"}`} />
            <span>{isOffline ? "Офлайн" : "Cloud"}</span>
          </button>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setChatMode((value) => !value)}
            title="Монгол AI дуут ярилцах горим"
            className={`flex h-6 shrink-0 items-center gap-1 rounded-full border px-2 text-[10.5px] font-semibold ${
              chatMode
                ? "border-[#1764FF] bg-[#1764FF] text-white"
                : "border-[#111827]/[0.08] bg-white/75 text-[#111827] hover:bg-white"
            }`}
          >
            <MessageCircle className="h-3 w-3" />
            <span>Ярилцах</span>
          </button>
          <button
            type="button"
            onClick={onMinimizeToPill}
            title="Жижигрүүлэх (Рэйни капсул)"
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#8E8E93] hover:bg-[#111827]/[0.06] hover:text-[#111827]"
          >
            <Minus className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onMinimizeToPill}
            title="Нуух"
            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[#8E8E93] hover:bg-[#111827]/[0.06] hover:text-[#111827]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {chatMode ? (
        <div className="my-2 flex min-h-[185px] max-h-[215px] flex-1 flex-col">
          <div className="mb-1.5 flex items-center justify-between px-1">
            <span className="text-[11px] font-semibold text-[#1764FF]">{headline}</span>
          </div>
          <div className="flex h-full flex-col items-center justify-center px-4 text-center text-[11.5px] text-[#8E8E93]">
            <p className="font-medium text-[#111827]">RAINY-тэй монголоор ярилцаарай</p>
            <p className="mt-1">Микрофон дээр дарах эсвэл доор бичээд асуулт, команд өгнө үү.</p>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center space-y-2.5 py-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1764FF]/10 text-[#1764FF]">
            <Mic className="h-4 w-4 stroke-[2.2]" />
          </div>
          <DiveWaveform
            active={state.listening && !state.emergency_stopped && !state.pending_approval}
            bars={state.bars}
          />
          <h1 className="text-[22px] font-semibold tracking-tight text-[#111827]">{headline}</h1>
        </div>
      )}

      {state.emergency_stopped ? (
        <div className="mb-2.5 flex items-center justify-between gap-2 rounded-2xl border border-rose-500/25 bg-rose-500/10 px-3.5 py-2.5">
          <div className="flex items-center gap-2 text-xs font-medium text-rose-700">
            <OctagonAlert className="h-4 w-4 shrink-0" />
            <span>Яаралтай зогсоолт идэвхтэй</span>
          </div>
          <button
            type="button"
            onClick={() => void onResetStop()}
            className="flex items-center gap-1 rounded-xl bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-700"
          >
            <RotateCcw className="h-3 w-3" />
            <span>Сэргээх</span>
          </button>
        </div>
      ) : null}

      {!state.emergency_stopped && state.pending_approval ? (
        <div className="mb-2.5 space-y-2 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3">
          <div className="flex items-start gap-2">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#111827]">{state.pending_approval.title_mn}</div>
              <div className="break-all text-[11px] leading-snug text-[#4B5563]">{state.pending_approval.detail_mn}</div>
            </div>
          </div>
          <div className="flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={() => void onCancelApproval()}
              className="flex items-center gap-1 rounded-xl border border-[#111827]/10 bg-white/80 px-2.5 py-1 text-[11px] font-medium text-[#111827] hover:bg-white"
            >
              <XCircle className="h-3 w-3" />
              <span>Цуцлах</span>
            </button>
            <button
              type="button"
              onClick={() => void onApprove(state.pending_approval!.id)}
              className="flex items-center gap-1 rounded-xl bg-[#1764FF] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#1252D6]"
            >
              <CheckCircle2 className="h-3 w-3" />
              <span>Зөвшөөрөх</span>
            </button>
          </div>
        </div>
      ) : null}

      {!state.emergency_stopped && !state.pending_approval && lastResult ? (
        <div className="mb-2.5 flex items-center justify-between gap-2 rounded-2xl border border-[#111827]/[0.08] bg-white/80 px-3 py-2">
          <div className="flex min-w-0 items-center gap-2">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#1764FF]" />
            <span className="truncate text-[11.5px] text-[#111827]">{lastResult}</span>
          </div>
          <button type="button" onClick={onDismissResult} className="shrink-0 text-[#8E8E93] hover:text-[#111827]">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : null}

      <form onSubmit={(event) => void submit(event)} className="mb-4">
        <input
          ref={inputRef}
          value={input}
          onChange={(event) => setInput(event.target.value)}
          disabled={busy || state.emergency_stopped || !!state.pending_approval}
          placeholder={chatMode ? "RAINY-д бичих эсвэл ярих…" : "Тооны машинаа нээ"}
          aria-label="RAINYDIVE команд"
          className="h-11 w-full rounded-2xl border border-[#111827]/[0.09] bg-white/80 px-4 text-center text-[13.5px] text-[#111827] placeholder:text-[#8E8E93] focus:border-[#1764FF]/50 focus:bg-white focus:ring-4 focus:ring-[#1764FF]/10 focus:outline-none"
        />
      </form>

      <div className="flex items-center justify-center gap-6 pb-1">
        <button
          type="button"
          onClick={() => {
            if (state.listening) onToggleListen();
            else void onEmergencyStop();
          }}
          title={state.listening ? "Түр зогсоох" : "Яаралтай зогсоох (Ctrl+Alt+Pause)"}
          className={`flex h-12 w-12 items-center justify-center rounded-full border shadow-sm ${
            state.emergency_stopped
              ? "border-rose-500/35 bg-rose-500/15 text-rose-600"
              : "border-[#111827]/[0.08] bg-white/80 text-[#111827] hover:bg-white"
          }`}
        >
          {state.emergency_stopped ? (
            <OctagonAlert className="h-5 w-5" />
          ) : (
            <Pause className="h-4 w-4 fill-[#111827]" />
          )}
        </button>

        <button
          type="button"
          onClick={onToggleListen}
          title={state.listening ? "Сонсохоо зогсоох" : "Дуугаар удирдах"}
          className="flex h-16 w-16 items-center justify-center rounded-full bg-[#1764FF] text-white shadow-[0_12px_28px_-4px_rgba(23,100,255,0.55)] hover:bg-[#1356DF] active:scale-95"
        >
          <Mic className="h-6 w-6 stroke-[2.2]" />
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          title="Тохиргоо ба Хэрэгслүүд"
          className="flex h-12 w-12 items-center justify-center rounded-full border border-[#111827]/[0.08] bg-white/80 text-[#111827] shadow-sm hover:bg-white"
        >
          <Settings className="h-5 w-5 stroke-[1.9]" />
        </button>
      </div>
    </div>
  );
}
