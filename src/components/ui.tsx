"use client";
import {
  useEffect,
  useRef,
  type ReactNode,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";

export function Card({
  children,
  className = "",
  ...rest
}: { children: ReactNode; className?: string } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={`card fade-in ${className}`} {...rest}>
      {children}
    </div>
  );
}

export function Button({
  variant = "default",
  size,
  className = "",
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "default" | "primary" | "danger"; size?: "sm" }) {
  const v = variant === "primary" ? "btn-primary" : variant === "danger" ? "btn-danger" : "";
  return <button type="button" {...p} className={`btn ${v} ${size === "sm" ? "btn-sm" : ""} ${className}`} />;
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block text-sm mb-3">
      <span className="block mb-1 font-medium">{label}</span>
      {children}
      {hint && (
        <span className="block text-xs mt-1" style={{ color: "var(--muted)" }}>
          {hint}
        </span>
      )}
    </label>
  );
}
export const Input = (p: InputHTMLAttributes<HTMLInputElement>) => (
  <input {...p} className={`inp ${p.className ?? ""}`} />
);
export const Textarea = (p: TextareaHTMLAttributes<HTMLTextAreaElement>) => (
  <textarea rows={3} {...p} className={`inp ${p.className ?? ""}`} />
);
export const Select = (p: SelectHTMLAttributes<HTMLSelectElement>) => (
  <select {...p} className={`inp ${p.className ?? ""}`} />
);

export function PageTitle({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold">{title}</h1>
        {subtitle && <p style={{ color: "var(--muted)" }}>{subtitle}</p>}
      </div>
      <div className="flex gap-2 flex-wrap">{actions}</div>
    </div>
  );
}

export function Progress({
  value,
  label,
  color = "var(--accent)",
}: {
  value: number;
  label?: string;
  color?: string;
}) {
  const v = Math.max(0, Math.min(100, value));
  return (
    <div
      role="progressbar"
      aria-valuenow={v}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? "Прогресс"}
      className="h-2.5 rounded-full overflow-hidden"
      style={{ background: "var(--surface-2)" }}
    >
      <div className="h-full rounded-full transition-all" style={{ width: `${v}%`, background: color }} />
    </div>
  );
}

export function Badge({ children, color = "var(--muted)" }: { children: ReactNode; color?: string }) {
  return (
    <span
      className="inline-block text-xs px-2 py-0.5 rounded-full border"
      style={{ color, borderColor: color }}
    >
      {children}
    </span>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return (
    <p className="text-sm py-4 text-center" style={{ color: "var(--muted)" }}>
      {children}
    </p>
  );
}

export function Modal({
  title,
  onClose,
  children,
  wide,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const el = ref.current;
    el?.querySelector<HTMLElement>("input,textarea,select,button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "Tab" && el) {
        const f = el.querySelectorAll<HTMLElement>("a[href],button:not([disabled]),input,textarea,select");
        if (!f.length) return;
        const first = f[0],
          last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      prev?.focus();
    };
  }, [onClose]);
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      style={{ background: "rgba(0,0,0,.45)" }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`card w-full ${wide ? "sm:max-w-3xl" : "sm:max-w-xl"} max-h-[92vh] overflow-y-auto rounded-b-none sm:rounded-b-[14px]`}
      >
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xl font-semibold">{title}</h2>
          <Button size="sm" aria-label="Закрыть" onClick={onClose}>
            ✕
          </Button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function ConfirmModal({
  message,
  onYes,
  onNo,
  yesLabel = "Да, удалить",
}: {
  message: string;
  onYes: () => void;
  onNo: () => void;
  yesLabel?: string;
}) {
  return (
    <Modal title="Подтвердите действие" onClose={onNo}>
      <p className="mb-4">{message}</p>
      <div className="flex gap-2 justify-end">
        <Button onClick={onNo}>Отмена</Button>
        <Button variant="danger" onClick={onYes}>
          {yesLabel}
        </Button>
      </div>
    </Modal>
  );
}

export function Tabs<T extends string>({
  value,
  onChange,
  items,
}: {
  value: T;
  onChange: (v: T) => void;
  items: [T, string][];
}) {
  return (
    <div role="tablist" className="flex gap-1 flex-wrap mb-4">
      {items.map(([k, label]) => (
        <button
          key={k}
          role="tab"
          type="button"
          aria-selected={value === k}
          onClick={() => onChange(k)}
          className={`btn btn-sm ${value === k ? "btn-primary" : ""}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function Stars({
  value,
  onChange,
  max = 10,
  label,
}: {
  value: number;
  onChange: (n: number) => void;
  max?: number;
  label: string;
}) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-1 flex-wrap">
      {Array.from({ length: max }, (_, i) => i + 1).map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${label}: ${n}`}
          onClick={() => onChange(n)}
          className={`btn btn-sm ${value === n ? "btn-primary" : ""}`}
          style={{ minWidth: "2rem" }}
        >
          {n}
        </button>
      ))}
    </div>
  );
}
