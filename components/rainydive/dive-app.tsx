"use client";

import { useEffect, useMemo, useState } from "react";
import { FitBox } from "@/components/fit-box";
import { lenisStore } from "@/lib/lenis-store";
import { RainyDiveMainCard, type DiveCardState, type DivePending } from "./main-card";
import { RainyDivePill } from "./pill";
import { RainyDiveSettingsWindow } from "./settings-window";

type WindowMode = "card" | "pill" | "settings";

const LIVE_BARS = [
  0.18, 0.25, 0.42, 0.58, 0.36, 0.72, 0.85, 0.64, 0.92, 0.78, 0.88, 0.62, 0.84, 0.71, 0.9, 0.66, 0.76,
  0.48, 0.6, 0.38, 0.44, 0.28, 0.22, 0.15,
];

function isRisky(command: string) {
  const value = command.trim().toLowerCase();
  return (
    value.includes("устга") ||
    value.includes("илгээ") ||
    value.includes("төлбөр") ||
    value.includes("унтраа") ||
    value.includes("delete") ||
    value.includes("send")
  );
}

function replyFor(command: string) {
  const value = command.trim().toLowerCase();
  if (value.includes("тооны машин") || value.includes("calc")) {
    return "Тооны машин амжилттай нээлээ (4 мс · Офлайн)";
  }
  if (value.includes("excel") || value.includes("эксел") || value.includes("нэгтгэ")) {
    return "Excel нэгтгэх самбар бэлэн боллоо — 3 файл, 184 мөр шалгагдлаа";
  }
  return `Офлайн команд гүйцэтгэлээ: «${command.trim()}»`;
}

export function RainyDiveApp({ compact = false }: { compact?: boolean }) {
  const [windowMode, setWindowMode] = useState<WindowMode>("card");
  const [lastResult, setLastResult] = useState<string | null>(null);
  const [state, setState] = useState<DiveCardState>({
    mode: "offline",
    listening: false,
    emergency_stopped: false,
    agent_state: "ready",
    pending_approval: null,
    bars: Array(24).fill(0),
  });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && windowMode === "settings") setWindowMode("card");
      if (event.ctrlKey && event.altKey && event.key === "Pause") {
        event.preventDefault();
        setState((prev) => ({
          ...prev,
          emergency_stopped: true,
          listening: false,
          agent_state: "cancelled",
          pending_approval: null,
          bars: Array(24).fill(0),
        }));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [windowMode]);

  useEffect(() => {
    if (windowMode !== "settings") return;
    const node = document.querySelector("[data-rainydive-settings]");
    if (node instanceof HTMLElement) {
      if (lenisStore.current) lenisStore.current.scrollTo(node, { offset: -128 });
      else node.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [windowMode]);

  const scaleClass = useMemo(() => {
    if (windowMode === "settings") return "dive-stage-settings origin-top";
    if (compact) return "origin-top scale-[0.86] sm:scale-100";
    return "";
  }, [compact, windowMode]);

  const toggleListen = () => {
    setState((prev) => {
      if (prev.emergency_stopped) return prev;
      const listening = !prev.listening;
      return {
        ...prev,
        listening,
        agent_state: listening ? "running" : "paused",
        bars: listening ? LIVE_BARS : Array(24).fill(0),
      };
    });
  };

  return (
    <div className={`dive-stage ${scaleClass}`} data-rainydive-app>
      {windowMode === "pill" ? (
        <FitBox width={320} height={60}>
          <RainyDivePill
            listening={state.listening}
            bars={state.bars}
            onExpandToCard={() => setWindowMode("card")}
            onToggleListen={(event) => {
              event.stopPropagation();
              toggleListen();
            }}
          />
        </FitBox>
      ) : null}

      {windowMode === "card" ? (
        <FitBox width={380} height={540}>
        <RainyDiveMainCard
          state={state}
          lastResult={lastResult}
          onDismissResult={() => setLastResult(null)}
          onMinimizeToPill={() => setWindowMode("pill")}
          onOpenSettings={() => setWindowMode("settings")}
          onToggleMode={() =>
            setState((prev) => ({
              ...prev,
              mode: prev.mode === "offline" ? "cloud_agent" : "offline",
            }))
          }
          onToggleListen={toggleListen}
          onRunCommand={async (command) => {
            if (state.emergency_stopped) {
              setLastResult("Яаралтай зогсоолт идэвхтэй байна. Эхлээд «Сэргээх» товчийг дарна уу.");
              return;
            }
            if (isRisky(command)) {
              const pending: DivePending = {
                id: "apr-demo",
                title_mn: command.toLowerCase().includes("устга")
                  ? "Файл эсвэл өгөгдөл устгах үйлдэл"
                  : "Эрсдэлтэй системийн үйлдэл",
                detail_mn: `Эрсдэлтэй үйлдэл илэрлээ: «${command.trim()}». Зөвшөөрөх үү?`,
              };
              setState((prev) => ({
                ...prev,
                agent_state: "awaiting_approval",
                pending_approval: pending,
              }));
              return;
            }
            setLastResult(replyFor(command));
            setState((prev) => ({ ...prev, agent_state: "completed", pending_approval: null }));
          }}
          onApprove={async () => {
            const title = state.pending_approval?.title_mn ?? "Зөвшөөрсөн үйлдэл";
            setState((prev) => ({ ...prev, pending_approval: null, agent_state: "completed" }));
            setLastResult(`Хэрэглэгчийн зөвшөөрлөөр гүйцэтгэлээ: ${title}`);
          }}
          onCancelApproval={async () => {
            const title = state.pending_approval?.title_mn ?? "Идэвхтэй үйлдэл";
            setState((prev) => ({ ...prev, pending_approval: null, agent_state: "cancelled" }));
            setLastResult(`Хэрэглэгч цуцаллаа: ${title}`);
          }}
          onEmergencyStop={async () => {
            setState((prev) => ({
              ...prev,
              emergency_stopped: true,
              listening: false,
              pending_approval: null,
              agent_state: "cancelled",
              bars: Array(24).fill(0),
            }));
          }}
          onResetStop={async () => {
            setState((prev) => ({
              ...prev,
              emergency_stopped: false,
              agent_state: "ready",
            }));
          }}
        />
        </FitBox>
      ) : null}

      {windowMode === "settings" ? (
        <FitBox width={960} height={640} className="dive-stage-settings">
          <RainyDiveSettingsWindow
            emergencyStopped={state.emergency_stopped}
            onCollapse={() => setWindowMode("card")}
            onEmergencyStop={() =>
              setState((prev) => ({
                ...prev,
                emergency_stopped: true,
                listening: false,
                pending_approval: null,
                agent_state: "cancelled",
              }))
            }
            onResetStop={() =>
              setState((prev) => ({ ...prev, emergency_stopped: false, agent_state: "ready" }))
            }
          />
        </FitBox>
      ) : null}
    </div>
  );
}
