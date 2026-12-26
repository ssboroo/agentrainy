"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { PeriodId, PlanId } from "@/lib/pricing";

type CheckoutState = {
  open: boolean;
  planId: PlanId;
  periodId: PeriodId;
  openCheckout: (planId?: PlanId) => void;
  closeCheckout: () => void;
  setPeriodId: (periodId: PeriodId) => void;
};

const CheckoutContext = createContext<CheckoutState | null>(null);

export function CheckoutProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [planId, setPlanId] = useState<PlanId>("bundle");
  const [periodId, setPeriodId] = useState<PeriodId>("1y");

  const openCheckout = useCallback((nextPlan: PlanId = "bundle") => {
    setPlanId(nextPlan);
    setOpen(true);
  }, []);

  const closeCheckout = useCallback(() => setOpen(false), []);

  useEffect(() => {
    const onOpen = () => openCheckout();
    window.addEventListener("rainy:open-checkout", onOpen);
    return () => window.removeEventListener("rainy:open-checkout", onOpen);
  }, [openCheckout]);

  const value = useMemo(
    () => ({
      open,
      planId,
      periodId,
      openCheckout,
      closeCheckout,
      setPeriodId,
    }),
    [open, planId, periodId, openCheckout, closeCheckout],
  );

  return (
    <CheckoutContext.Provider value={value}>{children}</CheckoutContext.Provider>
  );
}

export function useCheckout() {
  const ctx = useContext(CheckoutContext);
  if (!ctx) {
    throw new Error("useCheckout must be used within CheckoutProvider");
  }
  return ctx;
}
