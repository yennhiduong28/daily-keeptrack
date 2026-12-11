"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
  BarChart3,
  BookHeart,
  CalendarHeart,
  CheckSquare,
  ListChecks,
  LogOut,
  Timer,
} from "lucide-react";
import { getSupabase } from "@/lib/supabase/client";
import { TimerProvider, useTimer, MODE_LABEL } from "@/lib/timer";
import { SelectedDateProvider } from "@/lib/selected-date";
import { cx } from "@/components/ui";

const NAV = [
  { href: "/today", label: "Today", icon: CheckSquare },
  { href: "/focus", label: "Focus", icon: Timer },
  { href: "/journal", label: "Journal", icon: BookHeart },
  { href: "/countdown", label: "Countdown", icon: CalendarHeart },
  { href: "/week", label: "Week", icon: BarChart3 },
  { href: "/habits", label: "Habits", icon: ListChecks },
];

function MiniTimer() {
  const t = useTimer();
  const pathname = usePathname();
  if (t.status === "idle" || pathname === "/focus") return null;
  const m = Math.floor(t.secondsLeft / 60);
  const s = String(t.secondsLeft % 60).padStart(2, "0");
  return (
    <Link
      href="/focus"
      className="tabular sketch-pill flex items-center gap-2 border-2 border-cobalt bg-canvas px-3 py-1.5 text-sm text-cobalt shadow-[3px_3px_0_var(--color-pink)]"
    >
      <span
        className={cx(
          "h-2 w-2 rounded-full",
          t.status === "running" ? "animate-pulse bg-pink" : "bg-faint",
        )}
      />
      {MODE_LABEL[t.mode]} · {m}:{s}
    </Link>
  );
}

function Logo({ className }: { className?: string }) {
  return (
    <div className={cx("flex items-center gap-2", className)}>
      <div className="sketch-blob flex h-9 w-9 -rotate-6 items-center justify-center border-[2.5px] border-cobalt bg-orange font-hand text-xl font-bold text-canvas">
        ✓
      </div>
      <span className="font-hand text-[1.9rem] font-bold leading-none text-cobalt">
        Daily <span className="text-pink">Flow</span>
      </span>
    </div>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [email, setEmail] = useState<string | null>(null);

  useEffect(() => {
    const supabase = getSupabase();
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email ?? null));
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") router.replace("/login");
    });
    return () => sub.subscription.unsubscribe();
  }, [router]);

  const signOut = async () => {
    await getSupabase().auth.signOut();
    router.replace("/login");
    router.refresh();
  };

  return (
    <div className="flex min-h-dvh">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r-[2.5px] border-cobalt px-3 py-5 md:flex">
        <Logo className="mb-7 px-2" />
        <nav className="flex flex-col gap-1.5">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cx(
                "sketch-sm flex items-center gap-2.5 border-2 px-2.5 py-1.5 text-base transition-all",
                pathname === href
                  ? "border-cobalt bg-orange text-canvas shadow-[2px_3px_0_var(--color-cobalt)]"
                  : "border-transparent text-cobalt hover:border-cobalt/40 hover:bg-orange-soft",
              )}
            >
              <Icon size={18} strokeWidth={2.2} />
              {label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto space-y-2 px-2">
          {email && <p className="truncate text-xs text-faint">{email}</p>}
          <button
            onClick={signOut}
            className="flex items-center gap-2 text-sm text-muted hover:text-pink"
          >
            <LogOut size={14} /> Sign out
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile top bar */}
        <div className="pt-safe sticky top-0 z-20 border-b-[2.5px] border-cobalt bg-paper/95 backdrop-blur md:hidden">
          <div className="flex h-14 items-center justify-between px-4">
            <Logo />
            <button onClick={signOut} aria-label="Sign out" className="text-cobalt">
              <LogOut size={18} />
            </button>
          </div>
        </div>

        <main className="mx-auto w-full max-w-3xl flex-1 px-4 pb-28 pt-5 sm:px-6 md:pb-12 md:pt-10">
          {children}
        </main>

        <div className="fixed bottom-20 right-4 z-30 md:bottom-6 md:right-6">
          <MiniTimer />
        </div>

        {/* Mobile tab bar */}
        <nav className="pb-safe fixed inset-x-0 bottom-0 z-20 border-t-[2.5px] border-cobalt bg-paper/95 backdrop-blur md:hidden">
          <div className="grid grid-cols-6 px-1 pt-1">
            {NAV.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className={cx(
                  "flex flex-col items-center gap-0.5 py-1.5 text-[11px] leading-tight",
                  pathname === href ? "text-cobalt" : "text-faint",
                )}
              >
                <span
                  className={cx(
                    "sketch-blob flex h-8 w-10 items-center justify-center border-2 transition-colors",
                    pathname === href ? "border-cobalt bg-orange text-canvas" : "border-transparent",
                  )}
                >
                  <Icon size={19} strokeWidth={pathname === href ? 2.4 : 2} />
                </span>
                {label}
              </Link>
            ))}
          </div>
        </nav>
      </div>
    </div>
  );
}

/**
 * Client-only shell. Everything renders after mount so "today" and the timer
 * always use the device's local time and storage (no server/client mismatch).
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  if (!mounted) {
    return (
      <div className="flex min-h-dvh items-center justify-center font-hand text-2xl text-cobalt">
        Loading…
      </div>
    );
  }
  return (
    <SelectedDateProvider>
      <TimerProvider>
        <Shell>{children}</Shell>
      </TimerProvider>
    </SelectedDateProvider>
  );
}
