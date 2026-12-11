"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Mail } from "lucide-react";
import { getSupabase } from "@/lib/supabase/client";
import { Button, ErrorNote, cx, inputClass } from "@/components/ui";

type Mode = "signin" | "signup" | "magic";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [codeSent, setCodeSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const supabase = getSupabase();
  const redirectTo = () => `${window.location.origin}/auth/callback`;

  const go = () => {
    router.replace("/today");
    router.refresh();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        go();
      } else if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: redirectTo() },
        });
        if (error) throw error;
        if (data.session) go();
        else setInfo("Check your email to confirm your account, then sign in here.");
      } else if (!codeSent) {
        const { error } = await supabase.auth.signInWithOtp({
          email,
          options: { emailRedirectTo: redirectTo() },
        });
        if (error) throw error;
        setCodeSent(true);
        setInfo("We emailed you a sign-in link (and a code, if your email template includes one).");
      } else {
        const { error } = await supabase.auth.verifyOtp({ email, token: code.trim(), type: "email" });
        if (error) throw error;
        go();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  const tabs: { id: Mode; label: string }[] = [
    { id: "signin", label: "Sign in" },
    { id: "signup", label: "Create account" },
    { id: "magic", label: "Email link" },
  ];

  return (
    <main className="flex min-h-dvh items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <div className="sketch-blob mx-auto mb-3 flex h-16 w-16 -rotate-6 items-center justify-center border-[3px] border-cobalt bg-orange font-hand text-4xl font-bold text-canvas">
            ✓
          </div>
          <h1 className="font-hand text-5xl font-bold text-cobalt">
            Daily <span className="text-pink">Flow</span>
          </h1>
          <p className="mt-1 text-base text-muted">Habits, focus time and a little daily reflection.</p>
        </div>

        <div className="sketch marker-card p-5">
          <div className="sketch-sm mb-4 grid grid-cols-3 gap-1 border-2 border-cobalt/60 p-0.5 text-sm">
            {tabs.map((t) => (
              <button
                key={t.id}
                onClick={() => {
                  setMode(t.id);
                  setError(null);
                  setInfo(null);
                  setCodeSent(false);
                }}
                className={cx(
                  "sketch-sm px-2 py-1.5",
                  mode === t.id ? "bg-cobalt text-canvas" : "text-muted",
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="space-y-3">
            <input
              type="email"
              required
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
              disabled={mode === "magic" && codeSent}
            />
            {mode !== "magic" && (
              <input
                type="password"
                required
                minLength={6}
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                placeholder="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={inputClass}
              />
            )}
            {mode === "magic" && codeSent && (
              <input
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="6-digit code (optional)"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className={inputClass}
              />
            )}
            <ErrorNote message={error} />
            {info && <p className="text-sm text-cobalt">{info}</p>}
            <Button
              type="submit"
              variant="primary"
              disabled={busy || (mode === "magic" && codeSent && !code.trim())}
              className="w-full py-2.5"
            >
              {mode === "signin" && "Sign in"}
              {mode === "signup" && "Create account"}
              {mode === "magic" && !codeSent && (
                <>
                  <Mail size={15} /> Email me a sign-in link
                </>
              )}
              {mode === "magic" && codeSent && "Verify code"}
            </Button>
          </form>
        </div>
        <p className="mt-4 text-center text-xs text-faint">
          On iPhone, sign in with email and password inside the Home Screen app.
        </p>
      </div>
    </main>
  );
}
