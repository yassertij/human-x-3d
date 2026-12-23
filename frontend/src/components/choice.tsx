"use client";

import { cn } from "cn";

/** A row of buttons where exactly one is chosen. An option is [value, text, accessible name if the text is short]. */
export function Choice<T extends string>({ label, value, options, onChange, className }: {
  label: string;
  value: T;
  options: readonly (readonly [T, string, string?])[];
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cn("inline-flex rounded-lg bg-secondary p-0.5", className)}>
      {options.map(([id, text, name]) => (
        <button
          key={id} type="button" aria-pressed={id === value} aria-label={name} onClick={() => onChange(id)}
          className="flex-1 rounded-md px-3 py-1 font-heading text-sm font-medium whitespace-nowrap text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:bg-primary aria-pressed:text-primary-foreground"
        >
          {text}
        </button>
      ))}
    </div>
  );
}
