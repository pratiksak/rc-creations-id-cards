import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { SizedIDCard } from "@/components/id-card/IDCard";
import { StudentFields, isStudentValid } from "@/components/StudentFields";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ApiError, apiPut } from "@/lib/api";
import type { School, Student, StudentInput } from "@/lib/types";

interface StudentEditDialogProps {
  school: School;
  student: Student | null; // null → closed
  onClose: () => void;
}

export function StudentEditDialog({ school, student, onClose }: StudentEditDialogProps) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState<StudentInput | null>(null);

  useEffect(() => {
    if (student) {
      setForm({
        name: student.name,
        class_name: student.class_name,
        roll_no: student.roll_no,
        dob: student.dob,
        photo: student.photo,
        submitted_by: student.submitted_by,
        contact_no: student.contact_no,
        address: student.address,
        blood_group: student.blood_group,
      });
    }
  }, [student]);

  const save = useMutation({
    mutationFn: (values: StudentInput) => apiPut<Student>(`/schools/${school.id}/students/${student!.id}`, values),
    onSuccess: (saved) => {
      queryClient.invalidateQueries({ queryKey: ["students", school.id] });
      queryClient.invalidateQueries({ queryKey: ["classes", school.id] });
      toast.success(`${saved.name}'s details updated`);
      onClose();
    },
    onError: (error) =>
      toast.error(
        error instanceof ApiError && error.status === 422
          ? "Please check the required fields and the date of birth"
          : "Could not save the changes",
      ),
  });

  const set = (patch: Partial<StudentInput>) => setForm((f) => (f ? { ...f, ...patch } : f));

  return (
    <Dialog open={student !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-4xl" data-testid="student-edit-dialog">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl">Edit student details</DialogTitle>
          <DialogDescription>Changes appear on the card and in every PDF generated afterwards.</DialogDescription>
        </DialogHeader>
        {form && (
          <form
            className="grid min-w-0 gap-6 md:grid-cols-[minmax(0,1fr)_auto]"
            onSubmit={(e) => {
              e.preventDefault();
              if (isStudentValid(form)) save.mutate(form);
            }}
          >
            <StudentFields form={form} set={set} />
            <div className="order-first md:order-none md:sticky md:top-0 md:self-start">
              <div className="rounded-xl bg-gradient-to-br from-slate-100 to-slate-50 p-4">
                <p className="mb-3 text-xs font-bold tracking-wider text-slate-500 uppercase">Card preview</p>
                <SizedIDCard school={school} student={form} testId="student-edit-preview" maxWidth={school.orientation === "portrait" ? 200 : 360} />
              </div>
            </div>
            <DialogFooter className="sticky -bottom-4 z-10 bg-white md:col-span-2">
              <Button type="button" variant="outline" onClick={onClose} data-testid="student-edit-cancel-button">
                Cancel
              </Button>
              <Button type="submit" disabled={!isStudentValid(form) || save.isPending} data-testid="student-edit-save-button">
                {save.isPending ? "Saving…" : "Save changes"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
