import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, FileDown, GraduationCap, Loader2, RotateCcw, Send } from "lucide-react";
import { toast } from "sonner";
import { SizedIDCard, initials } from "@/components/id-card/IDCard";
import { PhotoInput } from "@/components/PhotoInput";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, apiDownload, apiGet, apiPost } from "@/lib/api";
import { SUBMITTED_BY_LABEL, type PublicSchool, type Student, type StudentInput, type SubmittedBy } from "@/lib/types";

const EMPTY: StudentInput = { name: "", class_name: "", roll_no: "", dob: "", photo: null, submitted_by: "student" };

export default function FillPage() {
  const { code = "" } = useParams();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<StudentInput>(EMPTY);
  const [lastSubmitted, setLastSubmitted] = useState<Student | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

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
    onSuccess: (student) => {
      queryClient.invalidateQueries({ queryKey: ["public-students", code] });
      setLastSubmitted(student);
      setForm((f) => ({ ...EMPTY, submitted_by: f.submitted_by }));
      toast.success(`${student.name}'s details were submitted`);
    },
    onError: (error) => {
      toast.error(
        error instanceof ApiError && error.status === 422
          ? "Please fill name, class, roll no and a valid date of birth"
          : "Could not submit — please try again",
      );
    },
  });

  const downloadCard = async (s: Student) => {
    setDownloadingId(s.id);
    try {
      await apiDownload(`/public/schools/${code}/students/${s.id}/pdf`, "id-card.pdf");
    } catch {
      toast.error("Could not generate the PDF — please try again");
    } finally {
      setDownloadingId(null);
    }
  };

  const set = (patch: Partial<StudentInput>) => setForm((f) => ({ ...f, ...patch }));
  const valid = Boolean(form.name.trim() && form.class_name.trim() && form.roll_no.trim() && form.dob);

  const school = schoolQuery.data;
  const students = studentsQuery.data ?? [];
  const accent = school?.card_color ?? "#1e3a8a";
  const cardSchool = {
    name: school?.name ?? "School Name",
    address: school?.address ?? "",
    logo: school?.logo ?? null,
    card_color: accent,
    orientation: school?.orientation ?? "landscape",
    principal_name: school?.principal_name ?? "",
    principal_signature: school?.principal_signature ?? null,
  };

  return (
    <div className="min-h-svh bg-[#f6f5f1]">
      {/* School header in the school's own card colour */}
      <header className="text-white" style={{ backgroundColor: accent }}>
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-6">
          {school?.logo ? (
            <img src={school.logo} alt="" className="size-14 rounded-full border-2 border-white/80 bg-white object-cover" />
          ) : (
            <div className="flex size-14 items-center justify-center rounded-full border-2 border-white/70 bg-amber-600">
              <GraduationCap className="size-7" />
            </div>
          )}
          <div className="min-w-0">
            <p className="text-[11px] font-semibold tracking-[0.25em] text-white/70 uppercase">Student ID card registration</p>
            <h1 className="truncate font-display text-3xl font-bold tracking-tight" data-testid="fill-page-school-name">
              {school?.name ?? (schoolQuery.isError ? "School link" : "Loading…")}
            </h1>
            <p className="truncate text-xs text-white/75">{school?.address ?? "\u00A0"}</p>
          </div>
          <Link to="/" className="ml-auto hidden shrink-0 text-right sm:block" data-testid="fill-brand-link">
            <span className="block text-[10px] tracking-widest text-white/60 uppercase">Powered by</span>
            <span className="font-display text-lg font-bold">RC Creations</span>
          </Link>
        </div>
        <div className="h-[3px] bg-gradient-to-r from-amber-700 via-amber-400 to-amber-700" aria-hidden="true" />
      </header>

      <main className="mx-auto max-w-7xl px-4 py-10">
        {schoolQuery.isError ? (
          <Card className="mx-auto mt-10 max-w-md">
            <CardContent className="py-12 text-center" data-testid="fill-link-error">
              <p className="font-display text-2xl font-bold text-slate-900">Link not found</p>
              <p className="mt-2 text-sm text-slate-500">
                This fill link is invalid or has been removed. Please ask the school office for a fresh link.
              </p>
              <Link to="/" className="mt-6 inline-block text-sm font-semibold text-amber-700 hover:underline" data-testid="fill-error-home-link">
                Go to the home page
              </Link>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="grid gap-8 lg:grid-cols-[1fr_440px]">
              <Card>
                <CardHeader>
                  <CardTitle className="font-display text-2xl">Student details</CardTitle>
                  <CardDescription>Fill in once — the ID card preview updates as you type.</CardDescription>
                </CardHeader>
                <CardContent>
                  <form
                    className="space-y-5"
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (valid) submit.mutate(form);
                    }}
                  >
                    <div className="space-y-2">
                      <Label>I am submitting as</Label>
                      <div className="grid grid-cols-3 gap-2" data-testid="submitted-by-options">
                        {(Object.keys(SUBMITTED_BY_LABEL) as SubmittedBy[]).map((role) => (
                          <button
                            key={role}
                            type="button"
                            onClick={() => set({ submitted_by: role })}
                            data-testid={`submitted-by-${role}`}
                            className={`rounded-lg border-2 px-3 py-2 text-sm font-semibold transition-colors duration-150 ${
                              form.submitted_by === role
                                ? "border-amber-500 bg-amber-50 text-amber-900"
                                : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                            }`}
                          >
                            {SUBMITTED_BY_LABEL[role]}
                          </button>
                        ))}
                      </div>
                    </div>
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
                    <div className="space-y-2">
                      <Label htmlFor="student-dob-input">Date of birth *</Label>
                      <Input id="student-dob-input" type="date" value={form.dob} onChange={(e) => set({ dob: e.target.value })} data-testid="student-dob-input" />
                    </div>
                    <PhotoInput
                      label="Student photo (passport style)"
                      value={form.photo}
                      onChange={(photo) => set({ photo })}
                      testId="student-photo-input"
                      maxSide={480}
                      hint="Plain background, face clearly visible"
                    />
                    <div className="flex flex-wrap gap-2 pt-2">
                      <Button type="submit" size="lg" disabled={!valid || submit.isPending} data-testid="submit-student-button">
                        <Send className="size-4" />
                        {submit.isPending ? "Submitting…" : "Submit details"}
                      </Button>
                      <Button type="button" size="lg" variant="outline" data-testid="reset-form-button" onClick={() => setForm(EMPTY)}>
                        <RotateCcw className="size-4" /> Reset
                      </Button>
                    </div>
                    {!valid && <p className="text-xs text-slate-500">Name, class, roll no and date of birth are required.</p>}
                  </form>

                  {lastSubmitted && (
                    <div className="mt-5 flex flex-wrap items-center gap-3 rounded-lg border border-green-200 bg-green-50 px-4 py-3" data-testid="submit-success-panel">
                      <CheckCircle2 className="size-5 shrink-0 text-green-600" />
                      <p className="text-sm text-green-800">
                        <span className="font-semibold">{lastSubmitted.name}</span> is registered. Download the card or add another student.
                      </p>
                      <Button size="sm" className="ml-auto" onClick={() => downloadCard(lastSubmitted)} disabled={downloadingId !== null} data-testid="download-submitted-card-btn">
                        {downloadingId === lastSubmitted.id ? <Loader2 className="size-4 animate-spin" /> : <FileDown className="size-4" />}
                        Download ID card PDF
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>

              <div className="lg:sticky lg:top-6 lg:self-start">
                <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-200/70 to-slate-50 p-6">
                  <p className="mb-4 text-xs font-bold tracking-wider text-slate-500 uppercase">Live ID card preview</p>
                  <SizedIDCard school={cardSchool} student={form} testId="id-card-preview" />
                  <p className="mt-4 text-center text-[11px] text-slate-500">
                    Printed at the standard ID card size · {cardSchool.orientation} layout
                  </p>
                </div>
              </div>
            </div>

            <section className="mt-12">
              <h2 className="flex items-center gap-2 font-display text-2xl font-bold text-slate-900">
                Registered students
                <span className="rounded-full bg-slate-950 px-2.5 py-0.5 font-sans text-xs text-amber-400" data-testid="submitted-count-badge">
                  {students.length}
                </span>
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
                    <div key={s.id} className="flex items-center gap-3 rounded-lg border bg-white px-3 py-2.5" data-testid={`submitted-student-${s.id}`}>
                      {s.photo ? (
                        <img src={s.photo} alt="" className="size-10 shrink-0 rounded-full border object-cover" />
                      ) : (
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-700">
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
                        onClick={() => downloadCard(s)}
                        disabled={downloadingId === s.id}
                        data-testid={`submitted-download-btn-${s.id}`}
                        aria-label={`Download ID card PDF for ${s.name}`}
                      >
                        {downloadingId === s.id ? <Loader2 className="size-4 animate-spin" /> : <FileDown className="size-4" />}
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
