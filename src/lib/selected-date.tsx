"use client";

import { createContext, useContext, useState } from "react";
import { todayKey } from "@/lib/dates";

type Ctx = { date: string; setDate: (d: string) => void };
const SelectedDateContext = createContext<Ctx | null>(null);

/** The day being viewed on Today/Journal, shared so switching tabs keeps it. */
export function SelectedDateProvider({ children }: { children: React.ReactNode }) {
  const [date, setDate] = useState(todayKey);
  return (
    <SelectedDateContext.Provider value={{ date, setDate }}>{children}</SelectedDateContext.Provider>
  );
}

export function useSelectedDate() {
  const ctx = useContext(SelectedDateContext);
  if (!ctx) throw new Error("useSelectedDate must be used inside SelectedDateProvider");
  return ctx;
}
