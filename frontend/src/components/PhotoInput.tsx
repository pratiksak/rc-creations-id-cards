import { useRef } from "react";
import { Camera, ImageUp, Trash2 } from "lucide-react";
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
  facing?: "user" | "environment"; // which phone camera "Take photo" opens
}

// Two sources: "Take photo" opens the phone camera directly (capture attribute);
// "Gallery / Files" opens the photo library or file picker. On desktop both open a file dialog.
export function PhotoInput({
  label,
  value,
  onChange,
  testId,
  maxSide = 480,
  mime = "image/jpeg",
  wide = false,
  hint,
  facing = "environment",
}: PhotoInputProps) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      onChange(await fileToDataUrl(file, maxSide, mime));
    } catch {
      toast.error("Could not read that image — please try another one");
    }
  };

  const onPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    void handleFile(e.target.files?.[0]);
    e.target.value = "";
  };

  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div className="flex items-center gap-3">
        <div
          className={`${wide ? "h-16 w-32" : "h-24 w-20"} shrink-0 overflow-hidden rounded-lg border border-dashed border-slate-300 bg-white`}
          data-testid={`${testId}-preview`}
        >
          {value ? (
            <img src={value} alt="Preview" className={`size-full ${wide ? "object-contain p-1" : "object-cover"}`} />
          ) : (
            <div className="flex size-full items-center justify-center text-slate-400">
              <Camera className="size-6" />
            </div>
          )}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-11 px-2"
              data-testid={`${testId}-camera-button`}
              onClick={() => cameraRef.current?.click()}
            >
              <Camera className="size-4 shrink-0" /> <span className="truncate">Take photo</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-11 px-2"
              data-testid={`${testId}-gallery-button`}
              onClick={() => galleryRef.current?.click()}
            >
              <ImageUp className="size-4 shrink-0" /> <span className="truncate">Gallery / Files</span>
            </Button>
          </div>
          {value && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="self-start text-red-600 hover:text-red-700"
              data-testid={`${testId}-remove-button`}
              onClick={() => onChange(null)}
            >
              <Trash2 className="size-4" /> Remove
            </Button>
          )}
          {hint && <p className="text-xs text-slate-500">{hint}</p>}
        </div>
      </div>
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture={facing}
        data-testid={`${testId}-camera`}
        className="hidden"
        onChange={onPick}
      />
      <input ref={galleryRef} type="file" accept="image/*" data-testid={testId} className="hidden" onChange={onPick} />
    </div>
  );
}
