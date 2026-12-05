import { PhotoInput } from "@/components/PhotoInput";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BLOOD_GROUPS, type StudentInput } from "@/lib/types";

const NONE = "none";

export function isStudentValid(form: StudentInput): boolean {
  return Boolean(form.name.trim() && form.class_name.trim() && form.roll_no.trim() && form.dob);
}

// Shared by the public fill page and the admin's edit-student dialog.
export function StudentFields({ form, set }: { form: StudentInput; set: (patch: Partial<StudentInput>) => void }) {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="student-name-input">Student full name *</Label>
        <Input id="student-name-input" value={form.name} onChange={(e) => set({ name: e.target.value })} placeholder="e.g. Ananya Sharma" data-testid="student-name-input" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="student-class-input">Class / Section *</Label>
          <Input id="student-class-input" value={form.class_name} onChange={(e) => set({ class_name: e.target.value })} placeholder="e.g. 10 · A" data-testid="student-class-input" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="student-roll-input">Roll number *</Label>
          <Input id="student-roll-input" value={form.roll_no} onChange={(e) => set({ roll_no: e.target.value })} placeholder="e.g. 22B451" data-testid="student-roll-input" />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="student-dob-input">Date of birth *</Label>
          <Input id="student-dob-input" type="date" value={form.dob} onChange={(e) => set({ dob: e.target.value })} data-testid="student-dob-input" />
        </div>
        <div className="space-y-2">
          <Label>Blood group</Label>
          <Select value={form.blood_group || NONE} onValueChange={(v) => set({ blood_group: v === NONE ? "" : v })}>
            <SelectTrigger className="w-full" data-testid="student-blood-group-select">
              <SelectValue>{(v) => (v === NONE ? "Not specified" : (v as string))}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NONE}>Not specified</SelectItem>
              {BLOOD_GROUPS.map((g) => (
                <SelectItem key={g} value={g}>
                  {g}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="student-contact-input">Contact number</Label>
        <Input
          id="student-contact-input"
          type="tel"
          maxLength={20}
          value={form.contact_no}
          onChange={(e) => set({ contact_no: e.target.value })}
          placeholder="e.g. +91 98765 43210"
          data-testid="student-contact-input"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="student-address-input">Address</Label>
        <Input
          id="student-address-input"
          maxLength={200}
          value={form.address}
          onChange={(e) => set({ address: e.target.value })}
          placeholder="House no, street, area, city"
          data-testid="student-address-input"
        />
      </div>
      <p className="text-xs text-slate-500">Contact, blood group and address are optional — empty ones are left off the card.</p>
      <PhotoInput
        label="Student photo (passport style)"
        value={form.photo}
        onChange={(photo) => set({ photo })}
        testId="student-photo-input"
        maxSide={480}
        hint="Plain background, face clearly visible"
      />
    </div>
  );
}
