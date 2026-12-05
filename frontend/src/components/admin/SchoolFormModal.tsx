import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Check, RectangleHorizontal, RectangleVertical } from "lucide-react";
import { toast } from "sonner";
import { SizedIDCard } from "@/components/id-card/IDCard";
import { PhotoInput } from "@/components/PhotoInput";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, apiPost, apiPut } from "@/lib/api";
import type { Orientation, School, SchoolInput } from "@/lib/types";

interface SchoolFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  school: School | null; // null → create mode
}

const PRESET_COLORS = [
  { hex: "#1e3a8a", name: "Royal navy" },
  { hex: "#7f1d1d", name: "Maroon" },
  { hex: "#14532d", name: "Forest green" },
  { hex: "#0f766e", name: "Teal" },
  { hex: "#581c87", name: "Royal purple" },
  { hex: "#0f172a", name: "Charcoal" },
  { hex: "#9a3412", name: "Burnt orange" },
  { hex: "#0369a1", name: "Sky blue" },
];

const EMPTY: SchoolInput = {
  name: "",
  address: "",
  phone: "",
  email: "",
  logo: null,
  card_color: "#1e3a8a",
  orientation: "landscape",
  principal_name: "",
  principal_signature: null,
};

const SAMPLE_STUDENT = { name: "Student Name", class_name: "8 · A", roll_no: "001", dob: "2012-04-01", photo: null };

function SectionTitle({ step, children }: { step: number; children: string }) {
  return (
    <div className="flex items-center gap-2 pt-2">
      <span className="flex size-5 items-center justify-center rounded-full bg-slate-900 text-[10px] font-bold text-amber-400">
        {step}
      </span>
      <p className="text-xs font-bold tracking-wider text-slate-700 uppercase">{children}</p>
    </div>
  );
}

export function SchoolFormModal({ open, onOpenChange, school }: SchoolFormModalProps) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<SchoolInput>(EMPTY);

  useEffect(() => {
    if (open) {
      setForm(
        school
          ? {
              name: school.name,
              address: school.address,
              phone: school.phone,
              email: school.email,
              logo: school.logo,
              card_color: school.card_color,
              orientation: school.orientation,
              principal_name: school.principal_name,
              principal_signature: school.principal_signature,
            }
          : EMPTY,
      );
    }
  }, [open, school]);

  const mutation = useMutation({
    mutationFn: (values: SchoolInput) =>
      school ? apiPut<School>(`/schools/${school.id}`, values) : apiPost<School>("/schools", values),
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ["schools"] });
      queryClient.invalidateQueries({ queryKey: ["school", saved.id] });
      toast.success(school ? "School updated" : "School created — its fill link is ready to share");
      onOpenChange(false);
    },
    onError: (error) => {
      toast.error(
        error instanceof ApiError ? `Could not save the school (error ${error.status})` : "Could not save the school",
      );
    },
  });

  const set = (patch: Partial<SchoolInput>) => setForm((f) => ({ ...f, ...patch }));
  const isPreset = PRESET_COLORS.some((c) => c.hex === form.card_color);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-5xl" data-testid="school-form-modal">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl font-bold">
            {school ? "Edit school & card design" : "New school & card design"}
          </DialogTitle>
          <DialogDescription>
            Set the school details and design the ID card. Saving generates the fill link for students, teachers and parents.
          </DialogDescription>
        </DialogHeader>
        <form
          className="grid gap-8 lg:grid-cols-[1fr_400px]"
          onSubmit={(e) => {
            e.preventDefault();
            if (form.name.trim()) mutation.mutate(form);
          }}
        >
          <div className="space-y-4">
            <SectionTitle step={1}>Card header colour</SectionTitle>
            <div className="flex flex-wrap items-center gap-2" data-testid="card-color-options">
              {PRESET_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  title={c.name}
                  aria-label={c.name}
                  onClick={() => set({ card_color: c.hex })}
                  data-testid={`card-color-${c.hex.slice(1)}`}
                  className={`flex size-9 items-center justify-center rounded-full border-2 transition-transform duration-150 hover:scale-110 ${
                    form.card_color === c.hex ? "border-amber-500 ring-2 ring-amber-500/30" : "border-white shadow"
                  }`}
                  style={{ backgroundColor: c.hex }}
                >
                  {form.card_color === c.hex && <Check className="size-4 text-white" />}
                </button>
              ))}
              <label
                className={`flex h-9 cursor-pointer items-center gap-2 rounded-full border-2 px-3 text-xs font-semibold text-slate-700 ${
                  !isPreset ? "border-amber-500" : "border-slate-200"
                }`}
              >
                <input
                  type="color"
                  value={form.card_color}
                  onChange={(e) => set({ card_color: e.target.value })}
                  className="size-5 cursor-pointer rounded-full border-0 bg-transparent p-0"
                  data-testid="card-color-custom-input"
                />
                Custom
              </label>
            </div>

            <SectionTitle step={2}>School details</SectionTitle>
            <div className="space-y-2">
              <Label htmlFor="school-name-input">School name *</Label>
              <Input
                id="school-name-input"
                value={form.name}
                onChange={(e) => set({ name: e.target.value })}
                placeholder="e.g. St. Xavier's Model High School"
                data-testid="school-name-input"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="school-address-input">Address</Label>
              <Input
                id="school-address-input"
                value={form.address}
                onChange={(e) => set({ address: e.target.value })}
                placeholder="Street, city, PIN"
                data-testid="school-address-input"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="school-phone-input">Phone</Label>
                <Input
                  id="school-phone-input"
                  value={form.phone}
                  onChange={(e) => set({ phone: e.target.value })}
                  placeholder="+91 …"
                  data-testid="school-phone-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="school-email-input">Email</Label>
                <Input
                  id="school-email-input"
                  type="email"
                  value={form.email}
                  onChange={(e) => set({ email: e.target.value })}
                  placeholder="office@school.edu"
                  data-testid="school-email-input"
                />
              </div>
            </div>
            <PhotoInput
              label="School logo (optional)"
              value={form.logo}
              onChange={(logo) => set({ logo })}
              testId="school-logo-input"
              maxSide={256}
              mime="image/png"
            />

            <SectionTitle step={3}>Card layout</SectionTitle>
            <div className="grid grid-cols-2 gap-3" data-testid="orientation-options">
              {(
                [
                  { value: "landscape", label: "Landscape", sub: "85.6 × 54 mm · 10 per A4", Icon: RectangleHorizontal },
                  { value: "portrait", label: "Portrait", sub: "54 × 85.6 mm · 9 per A4", Icon: RectangleVertical },
                ] as { value: Orientation; label: string; sub: string; Icon: typeof RectangleHorizontal }[]
              ).map(({ value, label, sub, Icon }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => set({ orientation: value })}
                  data-testid={`orientation-${value}-button`}
                  className={`flex items-center gap-3 rounded-lg border-2 px-3 py-2.5 text-left transition-colors duration-150 ${
                    form.orientation === value
                      ? "border-amber-500 bg-amber-50"
                      : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <Icon className={`size-6 shrink-0 ${form.orientation === value ? "text-amber-700" : "text-slate-400"}`} />
                  <span>
                    <span className="block text-sm font-bold text-slate-900">{label}</span>
                    <span className="block text-[11px] text-slate-500">{sub}</span>
                  </span>
                </button>
              ))}
            </div>

            <SectionTitle step={4}>Principal</SectionTitle>
            <div className="space-y-2">
              <Label htmlFor="principal-name-input">Principal name</Label>
              <Input
                id="principal-name-input"
                value={form.principal_name}
                onChange={(e) => set({ principal_name: e.target.value })}
                placeholder="e.g. Dr. Meenakshi Rao"
                data-testid="principal-name-input"
              />
            </div>
            <PhotoInput
              label="Principal signature"
              value={form.principal_signature}
              onChange={(principal_signature) => set({ principal_signature })}
              testId="principal-signature-input"
              maxSide={500}
              mime="image/png"
              wide
              hint="Sign on white paper and upload a photo or scan"
            />
          </div>

          {/* live card preview */}
          <div className="lg:sticky lg:top-0 lg:self-start">
            <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-100 to-slate-50 p-6">
              <p className="mb-4 text-xs font-bold tracking-wider text-slate-500 uppercase">Live card preview</p>
              <SizedIDCard
                school={{ ...form, name: form.name || "Your School Name" }}
                student={SAMPLE_STUDENT}
                testId="school-card-preview"
              />
              <p className="mt-4 text-center text-[11px] text-slate-500">
                Printed at the standard ID card size (CR80) on A4 sheets.
              </p>
            </div>
          </div>

          <DialogFooter className="lg:col-span-2">
            <Button
              type="button"
              variant="outline"
              data-testid="school-cancel-button"
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={!form.name.trim() || mutation.isPending}
              data-testid="school-submit-button"
            >
              {mutation.isPending ? "Saving…" : school ? "Save changes" : "Create school & generate link"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
