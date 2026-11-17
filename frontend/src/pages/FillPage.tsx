import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, GraduationCap, Printer, RotateCcw, Send } from "lucide-react";
import { toast } from "sonner";
import { IDCard, initials } from "@/components/id-card/IDCard";
import { PrintPortal } from "@/components/id-card/PrintPortal";
import { PhotoInput } from "@/components/PhotoInput";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, apiGet, apiPost } from "@/lib/api";
import type { PublicSchool, Student, StudentInput } from "@/lib/types";

const EMPTY: StudentInput = { name: "", class_name: "", roll_no: "", dob: "", photo: null };

export default function FillPage() {
  const { code = "" } = useParams();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<StudentInput>(EMPTY);
  const [printStudent, setPrintStudent] = useState<StudentInput | null>(null);
  const [lastSubmitted, setLastSubmitted] = useState<StudentInput | null>(null);

  const schoolQuery = useQuery({
    queryKey: ["public-school", code],
    queryFn: () => apiGet<PublicSchool>(`/public/schools/${code}`),
    retry: false,
  });
  const studentsQuery = useQuery({
    queryKey: ["public-students", code],
    queryFn: () => apiGet<Student[]>(`/public/schools/${code}/students`),
    retry: false,
  });

  const submit = useMutation({
    mutationFn: (values: StudentInput) => apiPost<Student>(`/public/schools/${code}/students`, values),
    onSuccess: (student, values) => {
      queryClient.invalidateQueries({ queryKey: ["public-students", code] });
      setLastSubmitted(values);
      setForm(EMPTY);
      toast.success(`${student.name}'s entry was submitted`);
    },
    onError: (error) => {
      toast.error(
        error instanceof ApiError && error.status === 422
          ? "Please fill name, class, roll no and a valid date of birth"
          : "Could not submit — please try again",
      );
    },
  });

  const set = (patch: Partial<StudentInput>) => setForm((f) => ({ ...f, ...patch }));
  const valid = Boolean(form.name.trim() && form.class_name.trim() && form.roll_no.trim() && form.dob);

  const school = schoolQuery.data;
  const students = studentsQuery.data ?? [];
  const cardSchool = {
    name: school?.name ?? "School Name",
    address: school?.address ?? "",
    logo: school?.logo ?? null,
  };

  return (
    <div className="min-h-svh bg-slate-50">
      {/* School header — renders unconditionally, filling in as data arrives */}
      <header className="bg-blue-900 text-white">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-5">
          {school?.logo ? (
            <img src={school.logo} alt="" className="size-12 rounded-full border-2 border-amber-500/80 object-cover" />
          ) : (
            <div className="flex size-12 items-center justify-center rounded-full bg-amber-600">
              <GraduationCap className="size-6" />
            </div>
          )}
          <div className="min-w-0">
            <h1
              className="truncate font-heading text-lg font-extrabold tracking-tight"
              data-testid="fill-page-school-name"
            >
              {school?.name ?? (schoolQuery.isError ? "School link" : "School")}
            </h1>
            <p className="truncate text-xs text-blue-300">{school?.address ?? "\u00A0"}</p>
          </div>
          <Link to="/" className="ml-auto shrink-0 text-xs font-semibold text-blue-300 hover:text-white">
            ScholarPass
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        {schoolQuery.isError ? (
          <Card className="mx-auto mt-10 max-w-md">
            <CardContent className="py-12 text-center" data-testid="fill-link-error">
              <p className="font-heading text-lg font-bold text-slate-900">Link not found</p>
              <p className="mt-2 text-sm text-slate-500">
                This fill link is invalid or has been removed. Please ask the school office for a fresh link.
              </p>
              <Link
                to="/"
                className="mt-6 inline-block text-sm font-semibold text-blue-900 hover:underline"
                data-testid="fill-error-home-link"
              >
                Go to the home page
              </Link>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
              {/* form */}
              <Card>
                <CardHeader>
                  <CardTitle className="font-heading">Student details</CardTitle>
                  <CardDescription>Fill in once — the ID card preview updates live.</CardDescription>
                </CardHeader>
                <CardContent>
                  <form
                    className="space-y-4"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (valid) submit.mutate(form);
                    }}
                  >
                    <div className="space-y-2">
                      <Label htmlFor="student-name-input">Full name *</Label>
                      <Input
                        id="student-name-input"
                        value={form.name}
                        onChange={(e) => set({ name: e.target.value })}
                        placeholder="e.g. Ananya Sharma"
                        data-testid="student-name-input"
                      />
                    </div>
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="student-class-input">Class / Grade *</Label>
                        <Input
                          id="student-class-input"
                          value={form.class_name}
                          onChange={(e) => set({ class_name: e.target.value })}
                          placeholder="e.g. 10 · A"
                          data-testid="student-class-input"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="student-roll-input">Roll number *</Label>
                        <Input
                          id="student-roll-input"
                          value={form.roll_no}
                          onChange={(e) => set({ roll_no: e.target.value })}
                          placeholder="e.g. 22B451"
                          data-testid="student-roll-input"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="student-dob-input">Date of birth *</Label>
                      <Input
                        id="student-dob-input"
                        type="date"
                        value={form.dob}
                        onChange={(e) => set({ dob: e.target.value })}
                        data-testid="student-dob-input"
                      />
                    </div>
                    <PhotoInput
                      label="Student photo (optional)"
                      value={form.photo}
                      onChange={(photo) => set({ photo })}
                      testId="student-photo-input"
                      maxSide={480}
                    />
                    <div className="flex flex-wrap gap-2 pt-2">
                      <Button
                        type="submit"
                        disabled={!valid || submit.isPending}
                        data-testid="submit-student-button"
                      >
                        <Send className="size-4" />
                        {submit.isPending ? "Submitting…" : "Submit entry"}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        data-testid="reset-form-button"
                        onClick={() => setForm(EMPTY)}
                      >
                        <RotateCcw className="size-4" /> Reset
                      </Button>
                    </div>
                    {!valid && (
                      <p className="text-xs text-slate-500">Name, class, roll no and date of birth are required.</p>
                    )}
                  </form>

                  {lastSubmitted && (
                    <div
                      className="mt-4 flex flex-wrap items-center gap-3 rounded-lg border border-green-200 bg-green-50 px-4 py-3"
                      data-testid="submit-success-panel"
                    >
                      <CheckCircle2 className="size-5 shrink-0 text-green-600" />
                      <p className="text-sm text-green-800">
                        Submitted! Print the ID card or add another student.
                      </p>
                      <Button
                        size="sm"
                        className="ml-auto"
                        onClick={() => setPrintStudent(lastSubmitted)}
                        data-testid="print-submitted-card-btn"
                      >
                        <Printer className="size-4" /> Print / Save PDF
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* live preview */}
              <div className="space-y-3 lg:sticky lg:top-6 lg:self-start">
                <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">Live preview</p>
                <div className="mx-auto w-[360px] max-w-full" data-testid="id-card-preview">
                  <IDCard school={cardSchool} student={form} />
                </div>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => setPrintStudent(form)}
                  data-testid="print-id-card-btn"
                >
                  <Printer className="size-4" /> Print / Save PDF
                </Button>
                <p className="text-center text-xs text-slate-400">
                  Opens the print dialog — choose “Save as PDF”.
                </p>
              </div>
            </div>

            {/* submitted roster */}
            <section className="mt-10">
              <h2 className="flex items-center gap-2 font-heading text-lg font-bold text-slate-900">
                Submitted students{" "}
                <Badge variant="secondary" data-testid="submitted-count-badge">
                  {students.length}
                </Badge>
              </h2>
              {studentsQuery.isLoading ? (
                <p className="mt-3 text-sm text-slate-500" data-testid="submitted-loading-state">
                  Loading entries…
                </p>
              ) : students.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500" data-testid="submitted-empty-state">
                  No entries yet — submissions appear here.
                </p>
              ) : (
                <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {students.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center gap-3 rounded-lg border bg-white px-3 py-2"
                      data-testid={`submitted-student-${s.id}`}
                    >
                      {s.photo ? (
                        <img src={s.photo} alt="" className="size-9 shrink-0 rounded-full border object-cover" />
                      ) : (
                        <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-900">
                          {initials(s.name)}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">{s.name}</p>
                        <p className="truncate text-xs text-slate-500">
                          Class {s.class_name} · Roll {s.roll_no}
                        </p>
                      </div>
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        className="ml-auto shrink-0"
                        onClick={() => setPrintStudent(s)}
                        data-testid={`submitted-print-btn-${s.id}`}
                        aria-label={`Print ID card for ${s.name}`}
                      >
                        <Printer className="size-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>

      <PrintPortal school={cardSchool} student={printStudent} onDone={() => setPrintStudent(null)} />
    </div>
  );
}
