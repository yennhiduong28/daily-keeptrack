import type { ButtonHTMLAttributes, ReactNode } from "react";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function Card({
  children,
  className,
  alt,
}: {
  children: ReactNode;
  className?: string;
  /** Use the mirrored wobble so stacked cards don't look identical. */
  alt?: boolean;
}) {
  return (
    <section className={cx("marker-card p-4 sm:p-5", alt ? "sketch-alt" : "sketch", className)}>
      {children}
    </section>
  );
}

export function CardTitle({
  icon,
  children,
  right,
}: {
  icon?: ReactNode;
  children: ReactNode;
  right?: ReactNode;
}) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <h2 className="flex items-center gap-2 font-hand text-[1.6rem] font-bold leading-none text-cobalt">
        {icon && <span className="text-orange">{icon}</span>}
        {children}
      </h2>
      {right}
    </div>
  );
}

type Variant = "primary" | "secondary" | "ghost" | "danger";

export function Button({
  variant = "secondary",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  const styles: Record<Variant, string> = {
    primary:
      "bg-cobalt text-canvas border-2 border-cobalt shadow-[3px_3px_0_var(--color-orange)] hover:-translate-y-px hover:shadow-[4px_4px_0_var(--color-orange)] active:translate-y-px active:shadow-[1px_1px_0_var(--color-orange)]",
    secondary: "bg-canvas text-cobalt border-2 border-cobalt hover:bg-orange-soft",
    ghost: "text-muted hover:bg-hover hover:text-cobalt border-2 border-transparent",
    danger: "bg-canvas text-danger border-2 border-danger hover:bg-pink-soft",
  };
  return (
    <button
      {...props}
      className={cx(
        "sketch-sm inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-[15px] transition-all disabled:cursor-not-allowed disabled:opacity-50",
        styles[variant],
        className,
      )}
    />
  );
}

export function IconButton({
  className,
  label,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      aria-label={label}
      title={label}
      {...props}
      className={cx(
        "sketch-blob inline-flex h-8 w-8 items-center justify-center text-cobalt transition-colors hover:bg-orange-soft disabled:opacity-30",
        className,
      )}
    />
  );
}

export function ProgressBar({ value, className }: { value: number; className?: string }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div
      className={cx(
        "sketch-pill h-3.5 w-full overflow-hidden border-2 border-cobalt bg-canvas",
        className,
      )}
    >
      <div
        className="sketch-pill h-full bg-orange transition-[width] duration-500 ease-out"
        style={{
          width: `${pct}%`,
          backgroundImage:
            "repeating-linear-gradient(-55deg, transparent 0 5px, rgba(255,255,255,.28) 5px 8px)",
        }}
      />
    </div>
  );
}

export function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="sketch-sm border-2 border-dashed border-cobalt/50 bg-canvas px-3 py-2.5">
      <div className="text-xs text-muted">{label}</div>
      <div className="tabular mt-0.5 font-hand text-[1.7rem] font-bold leading-none text-cobalt">
        {value}
      </div>
      {sub && <div className="mt-0.5 text-xs text-faint">{sub}</div>}
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: ReactNode;
  right?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-hand text-[2.6rem] font-bold leading-none text-cobalt sm:text-5xl">
          <span className="scribble">{title}</span>
        </h1>
        {subtitle && <p className="mt-2 text-[15px] text-muted">{subtitle}</p>}
      </div>
      {right}
    </header>
  );
}

export function ErrorNote({ message }: { message: string | null | undefined }) {
  if (!message) return null;
  return (
    <p className="sketch-sm border-2 border-danger bg-pink-soft px-3 py-2 text-sm text-danger">
      {message}
    </p>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cx("sketch animate-pulse border-2 border-dashed border-cobalt/30 bg-soft", className)}
    />
  );
}

export const inputClass =
  "sketch-sm w-full border-2 border-cobalt/70 bg-canvas px-3 py-2 text-ink placeholder:text-faint outline-none focus:border-cobalt focus:shadow-[2px_2px_0_var(--color-orange)]";

/** Selected / unselected look for chips and toggle buttons. */
export const chipOn = "border-cobalt bg-cobalt text-canvas";
export const chipOff = "border-cobalt/60 bg-canvas text-cobalt hover:bg-orange-soft";
