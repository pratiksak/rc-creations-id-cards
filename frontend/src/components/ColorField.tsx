import { Check } from "lucide-react";
import { Label } from "@/components/ui/label";

interface ColorFieldProps {
  label: string;
  value: string;
  onChange: (hex: string) => void;
  presets: { hex: string; name: string }[];
  testId: string;
}

// Swatch row + "Custom" native colour picker. Used for every card colour option.
export function ColorField({ label, value, onChange, presets, testId }: ColorFieldProps) {
  const isPreset = presets.some((c) => c.hex.toLowerCase() === value.toLowerCase());
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div className="flex flex-wrap items-center gap-2" data-testid={`${testId}-options`}>
        {presets.map((c) => {
          const selected = c.hex.toLowerCase() === value.toLowerCase();
          return (
            <button
              key={c.hex}
              type="button"
              title={c.name}
              aria-label={c.name}
              onClick={() => onChange(c.hex)}
              data-testid={`${testId}-${c.hex.slice(1)}`}
              className={`flex size-8 items-center justify-center rounded-full border-2 transition-transform duration-150 hover:scale-110 ${
                selected ? "border-amber-500 ring-2 ring-amber-500/30" : "border-slate-200 shadow-sm"
              }`}
              style={{ backgroundColor: c.hex }}
            >
              {selected && <Check className="size-4 mix-blend-difference text-white" />}
            </button>
          );
        })}
        <label
          className={`flex h-8 cursor-pointer items-center gap-2 rounded-full border-2 px-3 text-xs font-semibold text-slate-700 ${
            !isPreset ? "border-amber-500" : "border-slate-200"
          }`}
        >
          <input
            type="color"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className="size-5 cursor-pointer rounded-full border-0 bg-transparent p-0"
            data-testid={`${testId}-custom-input`}
          />
          Custom
        </label>
      </div>
    </div>
  );
}
