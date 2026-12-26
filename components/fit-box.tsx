"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export function FitBox({
  width,
  height,
  children,
  className = "",
}: {
  width: number;
  height: number;
  children: ReactNode;
  className?: string;
}) {
  const host = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useEffect(() => {
    const node = host.current;
    if (!node) return;

    const update = () => {
      const parent = node.parentElement;
      const parentWidth = parent?.clientWidth ?? width;
      const viewportWidth = Math.max(1, window.innerWidth - 32);
      const available = Math.max(1, Math.min(parentWidth, viewportWidth));
      setScale(Math.min(1, available / width));
    };

    update();
    const observer = new ResizeObserver(update);
    if (node.parentElement) observer.observe(node.parentElement);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [width]);

  return (
    <div
      ref={host}
      className={className}
      style={{ width: width * scale, height: height * scale, maxWidth: "100%" }}
    >
      <div
        style={{
          width,
          height,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
        }}
      >
        {children}
      </div>
    </div>
  );
}
