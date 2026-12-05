import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { RectangleHorizontal, RectangleVertical } from "lucide-react";
import { toast } from "sonner";
import { ColorField } from "@/components/ColorField";
import { SAMPLE_STUDENT, SizedIDCard } from "@/components/id-card/IDCard";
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
  body_color: "#ffffff",
  label_color: "#475569",
  value_color: "#0f172a",
};

const BODY_COLORS = [
  { hex: "#ffffff", name: "White" },
  { hex: "#f8fafc", name: "Pearl grey" },
  { hex: "#fffbeb", name: "Ivory" },
  { hex: "#eff6ff", name: "Ice blue" },
  { hex: "#f0fdf4", name: "Mint" },
  { hex: "#fdf2f8", name: "Blush" },
  { hex: "#fef3c7", name: "Wheat" },
];

const LABEL_COLORS = [
  { hex: "#475569", name: "Slate" },
  { hex: "#64748b", name: "Grey" },
  { hex: "#1e3a8a", name: "Navy" },
  { hex: "#7f1d1d", name: "Maroon" },
  { hex: "#b45309", name: "Gold" },
  { hex: "#14532d", name: "Green" },
];

const VALUE_COLORS = [
  { hex: "#0f172a", name: "Ink" },
  { hex: "#000000", name: "Black" },
  { hex: "#1e3a8a", name: "Navy" },
  { hex: "#7f1d1d", name: "Maroon" },
  { hex: "#14532d", name: "Green" },
  { hex: "#581c87", name: "Purple" },
];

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
              body_color: school.body_color,
              label_color: school.label_color,
              value_color: school.value_color,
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

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[94svh] overflow-y-auto sm:max-w-5xl" data-testid="school-form-modal">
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
          <div className="sticky -top-4 z-10 -mx-4 border-b border-slate-200 bg-white/95 px-4 py-2 backdrop-blur lg:hidden">
            <SizedIDCard
              school={{ ...form, name: form.name || "Your School Name" }}
              student={SAMPLE_STUDENT}
              testId="school-card-preview-mobile"
              maxWidth={form.orientation === "portrait" ? 150 : 270}
            />
          </div>
          <div className="space-y-4">
            <SectionTitle step={1}>Card header colour</SectionTitle>
            <ColorField label="Header background" value={form.card_color} onChange={(card_color) => set({ card_color })} presets={PRESET_COLORS} testId="card-color" />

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

            <SectionTitle step={4}>Details area colours</SectionTitle>
            <ColorField label="Details background" value={form.body_color} onChange={(body_color) => set({ body_color })} presets={BODY_COLORS} testId="body-color" />
            <ColorField label="Field names (Roll No, DOB…)" value={form.label_color} onChange={(label_color) => set({ label_color })} presets={LABEL_COLORS} testId="label-color" />
            <ColorField label="Field data (student name & values)" value={form.value_color} onChange={(value_color) => set({ value_color })} presets={VALUE_COLORS} testId="value-color" />

            <SectionTitle step={5}>Principal</SectionTitle>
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
          <div className="hidden lg:sticky lg:top-0 lg:block lg:self-start">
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

          <DialogFooter className="sticky -bottom-4 z-10 bg-white lg:col-span-2">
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
