"use client";

interface RangeFilterProps {
  min: number;
  max: number;
  step: number;
  value: [number, number];
  onChange: (value: [number, number]) => void;
  /** Fired when the customer lets go of a thumb or finishes a key press. */
  onCommit: () => void;
  minLabel: string;
  maxLabel: string;
}

/** Dual-thumb slider made of two native range inputs (keyboard accessible). */
export function RangeFilter({
  min,
  max,
  step,
  value,
  onChange,
  onCommit,
  minLabel,
  maxLabel,
}: RangeFilterProps) {
  const [low, high] = value;
  const percent = (n: number) => ((n - min) / (max - min)) * 100;

  return (
    <div className="relative h-6">
      <div className="absolute top-1/2 right-0 left-0 h-1 -translate-y-1/2 rounded-full bg-slate-200" />
      <div
        className="absolute top-1/2 h-1 -translate-y-1/2 rounded-full bg-blue-600"
        style={{ left: `${percent(low)}%`, right: `${100 - percent(high)}%` }}
      />
      <input
        type="range"
        aria-label={minLabel}
        min={min}
        max={max}
        step={step}
        value={low}
        onChange={(e) => onChange([Math.min(Number(e.target.value), high - step), high])}
        onPointerUp={onCommit}
        onKeyUp={onCommit}
        onBlur={onCommit}
        className="range-input absolute inset-0 w-full"
        style={{ zIndex: low > max - (max - min) / 10 ? 5 : 3 }}
      />
      <input
        type="range"
        aria-label={maxLabel}
        min={min}
        max={max}
        step={step}
        value={high}
        onChange={(e) => onChange([low, Math.max(Number(e.target.value), low + step)])}
        onPointerUp={onCommit}
        onKeyUp={onCommit}
        onBlur={onCommit}
        className="range-input absolute inset-0 w-full"
        style={{ zIndex: 4 }}
      />
    </div>
  );
}
