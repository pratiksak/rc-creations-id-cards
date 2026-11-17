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
}

export function PhotoInput({ label, value, onChange, testId, maxSide = 480 }: PhotoInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      onChange(await fileToDataUrl(file, maxSide));
    } catch {
      toast.error("Could not read that image — please try another file");
    }
  };

  return (
    <div className="space-y-2">
      <Label htmlFor={testId}>{label}</Label>
      <div className="flex items-center gap-3">
        <div className="size-16 shrink-0 overflow-hidden rounded-md border border-border bg-muted">
          {value ? (
            <img src={value} alt="Preview" className="size-full object-cover" />
          ) : (
            <div className="flex size-full items-center justify-center text-muted-foreground">
              <Camera className="size-5" />
            </div>
          )}
        </div>
        <div className="flex flex-col gap-2">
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
