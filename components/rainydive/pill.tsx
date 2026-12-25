"use client";

import type { MouseEvent } from "react";
import { Maximize2, Pause, Play } from "lucide-react";
import { RainyDiveLogo } from "./logo";
import { DiveWaveform } from "./waveform";

export function RainyDivePill({
  listening,
  bars,
  onExpandToCard,
  onToggleListen,
}: {
  listening: boolean;
  bars?: number[];
  onExpandToCard: () => void;
  onToggleListen: (event: MouseEvent) => void;
}) {
  return (
    <div
      className="dark-pill flex h-[60px] w-[320px] items-center justify-between gap-2.5 rounded-full px-3.5 select-none"
      data-rainydive-pill
    >
      <button
        type="button"
        onClick={onExpandToCard}
        title="Дарж Rainydive картыг нээнэ үү"
        className="flex shrink-0 items-center gap-2 rounded-full px-1.5 py-1 hover:bg-white/10"
      >
        <RainyDiveLogo variant="white-drop" size={24} />
        <span className="h-4 w-px bg-white/15" />
        <span className="text-[13.5px] font-medium tracking-tight text-white">Рэйни</span>
      </button>

      <div className="flex h-full flex-1 items-center justify-center overflow-hidden">
        <DiveWaveform active={listening} compact bars={bars} />
      </div>

      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={onExpandToCard}
          title="Карт нээх"
          className="flex h-7 w-7 items-center justify-center rounded-full bg-white/5 text-white/80 hover:bg-white/15 hover:text-white"
        >
          <Maximize2 className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onToggleListen}
          title={listening ? "Түр зогсоох" : "Сонсож эхлэх"}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
        >
          {listening ? (
            <Pause className="h-3.5 w-3.5 fill-white" />
          ) : (
            <Play className="ml-0.5 h-3.5 w-3.5 fill-white" />
          )}
        </button>
      </div>
    </div>
  );
}
