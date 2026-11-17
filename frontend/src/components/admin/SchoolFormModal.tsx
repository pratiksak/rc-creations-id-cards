import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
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
import type { School, SchoolInput } from "@/lib/types";

interface SchoolFormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  school: School | null; // null → create mode
}

const EMPTY: SchoolInput = { name: "", address: "", phone: "", email: "", logo: null };

export function SchoolFormModal({ open, onOpenChange, school }: SchoolFormModalProps) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<SchoolInput>(EMPTY);

  useEffect(() => {
    if (open) {
      setForm(
        school
          ? { name: school.name, address: school.address, phone: school.phone, email: school.email, logo: school.logo }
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
      toast.success(
        school ? "School updated" : "School added — copy its fill link to start collecting entries",
      );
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
      <DialogContent data-testid="school-form-modal">
        <DialogHeader>
          <DialogTitle className="font-heading">{school ? "Edit school" : "Add school"}</DialogTitle>
          <DialogDescription>
            This information appears on every ID card generated from the school's fill link.
          </DialogDescription>
        </DialogHeader>
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (form.name.trim()) mutation.mutate(form);
          }}
        >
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
          />
          <DialogFooter>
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
              {mutation.isPending ? "Saving…" : school ? "Save changes" : "Add school"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
