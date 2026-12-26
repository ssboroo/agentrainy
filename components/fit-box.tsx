"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export function FitBox({
  width,
  height,
  fill = false,
  children,
  className = "",
}: {
  width: number;
  height?: number;
  fill?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  const [measuredHeight, setMeasuredHeight] = useState(height ?? 0);

  useEffect(() => {
    const node = host.current;
    if (!node) return;

    const update = () => {
      const parent = node.parentElement;
      const viewport = Math.max(1, window.innerWidth - 40);
      const parentWidth = parent?.clientWidth ?? width;
      const available = Math.max(1, Math.min(parentWidth, viewport));
      const next = available / width;
      setScale(fill ? next : Math.min(1, next));
      if (height == null && inner.current) {
        setMeasuredHeight(inner.current.scrollHeight);
      }
    };

    update();
    const observer = new ResizeObserver(update);
    if (node.parentElement) observer.observe(node.parentElement);
    if (inner.current) observer.observe(inner.current);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [width, height, fill]);

  const boxHeight = height ?? measuredHeight;

  return (
    <div
      ref={host}
      className={className}
      style={{ width: width * scale, height: boxHeight * scale, maxWidth: "100%" }}
    >
      <div
        ref={inner}
        style={{
          width,
          height: height ?? "auto",
          transform: `scale(${scale})`,
          transformOrigin: "top left",
        }}
      >
        {children}
      </div>
    </div>
  );
}
