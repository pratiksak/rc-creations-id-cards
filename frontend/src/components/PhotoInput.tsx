import { useRef } from "react";
import { Camera, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { fileToDataUrl } from "@/lib/image";

interface PhotoInputProps {
  label: string;
  value: string | null;
  onChange: (value: string | null) => void;
  testId: string;
  maxSide?: number;
  mime?: "image/jpeg" | "image/png";
  wide?: boolean; // signature-style wide preview box
  hint?: string;
}

export function PhotoInput({
  label,
  value,
  onChange,
  testId,
  maxSide = 480,
  mime = "image/jpeg",
  wide = false,
  hint,
}: PhotoInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      onChange(await fileToDataUrl(file, maxSide, mime));
    } catch {
      toast.error("Could not read that image — please try another file");
    }
  };

  return (
    <div className="space-y-2">
      <Label htmlFor={testId}>{label}</Label>
      <div className="flex items-center gap-3">
        <div
          className={`${wide ? "h-14 w-32" : "size-16"} shrink-0 overflow-hidden rounded-md border border-dashed border-slate-300 bg-white`}
        >
          {value ? (
            <img src={value} alt="Preview" className={`size-full ${wide ? "object-contain p-1" : "object-cover"}`} />
          ) : (
            <div className="flex size-full items-center justify-center text-slate-400">
              <Camera className="size-5" />
            </div>
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              data-testid={`${testId}-button`}
              onClick={() => inputRef.current?.click()}
            >
              <Camera className="size-4" /> {value ? "Change" : "Upload"}
            </Button>
            {value && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-red-600 hover:text-red-700"
                data-testid={`${testId}-remove-button`}
                onClick={() => onChange(null)}
              >
                <Trash2 className="size-4" /> Remove
              </Button>
            )}
          </div>
          {hint && <p className="text-xs text-slate-500">{hint}</p>}
        </div>
      </div>
      <input
        ref={inputRef}
        id={testId}
        type="file"
        accept="image/*"
        data-testid={testId}
        className="hidden"
        onChange={(e) => {
          void handleFile(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </div>
  );
}
