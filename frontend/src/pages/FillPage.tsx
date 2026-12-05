import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Eye, FileDown, GraduationCap, Loader2, RotateCcw, Send } from "lucide-react";
import { toast } from "sonner";
import { SizedIDCard, initials } from "@/components/id-card/IDCard";
import { StudentFields, isStudentValid } from "@/components/StudentFields";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ApiError, apiDownload, apiGet, apiPost } from "@/lib/api";
import { SUBMITTED_BY_LABEL, type PublicSchool, type Student, type StudentInput, type SubmittedBy } from "@/lib/types";
import { useIsDesktop } from "@/lib/useMediaQuery";

const EMPTY: StudentInput = {
  name: "",
  class_name: "",
  roll_no: "",
  dob: "",
  photo: null,
  submitted_by: "student",
  contact_no: "",
  address: "",
  blood_group: "",
};

export default function FillPage() {
  const { code = "" } = useParams();
  const queryClient = useQueryClient();
  const isDesktop = useIsDesktop();
  const [form, setForm] = useState<StudentInput>(EMPTY);
  const [lastSubmitted, setLastSubmitted] = useState<Student | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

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
      setPreviewOpen(false);
      setForm((f) => ({ ...EMPTY, submitted_by: f.submitted_by }));
      toast.success(`${student.name}'s details were submitted`);
      window.scrollTo({ top: 0, behavior: "smooth" });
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
  const valid = isStudentValid(form);
  const doSubmit = () => {
    if (!valid) {
      toast.error("Name, class, roll no and date of birth are required");
      return;
    }
    submit.mutate(form);
  };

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
    body_color: school?.body_color ?? "#ffffff",
    label_color: school?.label_color ?? "#475569",
    value_color: school?.value_color ?? "#0f172a",
  };

  return (
    <div className="min-h-svh bg-[#f6f5f1]">
      {/* School header in the school's own card colour */}
      <header className="text-white" style={{ backgroundColor: accent }}>
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-4 sm:gap-4 sm:py-6">
          {school?.logo ? (
            <img src={school.logo} alt="" className="size-12 shrink-0 rounded-full border-2 border-white/80 bg-white object-cover sm:size-14" />
          ) : (
            <div className="flex size-12 shrink-0 items-center justify-center rounded-full border-2 border-white/70 bg-amber-600 sm:size-14">
              <GraduationCap className="size-6 sm:size-7" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-semibold tracking-[0.2em] text-white/70 uppercase sm:text-[11px]">ID card registration</p>
            <h1 className="line-clamp-2 font-display text-xl leading-tight font-bold tracking-tight sm:text-3xl" data-testid="fill-page-school-name">
              {school?.name ?? (schoolQuery.isError ? "School link" : "Loading…")}
            </h1>
            {school?.address && <p className="mt-0.5 line-clamp-1 text-xs text-white/75">{school.address}</p>}
          </div>
          <Link to="/" className="ml-auto hidden shrink-0 text-right sm:block" data-testid="fill-brand-link">
            <span className="block text-[10px] tracking-widest text-white/60 uppercase">Powered by</span>
            <span className="font-display text-lg font-bold">RC Creations</span>
          </Link>
        </div>
        <div className="h-[3px] bg-gradient-to-r from-amber-700 via-amber-400 to-amber-700" aria-hidden="true" />
      </header>

      <main className={`mx-auto max-w-7xl px-3 py-5 sm:px-4 sm:py-10 ${isDesktop ? "" : "pb-28"}`}>
        {schoolQuery.isError ? (
          <Card className="mx-auto mt-6 max-w-md">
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
            {lastSubmitted && (
              <div className="mb-5 rounded-xl border border-green-200 bg-green-50 p-4" data-testid="submit-success-panel">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-green-600" />
                  <p className="text-sm text-green-800">
                    <span className="font-semibold">{lastSubmitted.name}</span> is registered. Download the ID card or add another student below.
                  </p>
                </div>
                <Button
                  className="mt-3 h-11 w-full sm:w-auto"
                  onClick={() => downloadCard(lastSubmitted)}
                  disabled={downloadingId !== null}
                  data-testid="download-submitted-card-btn"
                >
                  {downloadingId === lastSubmitted.id ? <Loader2 className="size-4 animate-spin" /> : <FileDown className="size-4" />}
                  Download ID card PDF
                </Button>
              </div>
            )}

            <div className="grid gap-8 lg:grid-cols-[1fr_440px]">
              <Card className="gap-4 py-5 sm:py-6">
                <CardHeader className="px-4 sm:px-6">
                  <CardTitle className="font-display text-2xl">Student details</CardTitle>
                  <CardDescription>
                    {isDesktop ? "The ID card preview updates as you type." : "Tap “Preview card” anytime to see the ID card."}
                  </CardDescription>
                </CardHeader>
                <CardContent className="px-4 sm:px-6">
                  <form
                    className="space-y-5"
                    onSubmit={(e) => {
                      e.preventDefault();
                      doSubmit();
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
                            className={`h-11 rounded-lg border-2 px-2 text-sm font-semibold transition-colors duration-150 ${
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
                    <StudentFields form={form} set={set} />
                    {isDesktop && (
                      <div className="flex flex-wrap gap-2 pt-2">
                        <Button type="submit" size="lg" disabled={!valid || submit.isPending} data-testid="submit-student-button">
                          <Send className="size-4" />
                          {submit.isPending ? "Submitting…" : "Submit details"}
                        </Button>
                        <Button type="button" size="lg" variant="outline" data-testid="reset-form-button" onClick={() => setForm(EMPTY)}>
                          <RotateCcw className="size-4" /> Reset
                        </Button>
                      </div>
                    )}
                  </form>
                </CardContent>
              </Card>

              {isDesktop && (
                <div className="lg:sticky lg:top-6 lg:self-start">
                  <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-200/70 to-slate-50 p-6">
                    <p className="mb-4 text-xs font-bold tracking-wider text-slate-500 uppercase">Live ID card preview</p>
                    <SizedIDCard school={cardSchool} student={form} testId="id-card-preview" />
                    <p className="mt-4 text-center text-[11px] text-slate-500">
                      Printed at the standard ID card size · {cardSchool.orientation} layout
                    </p>
                  </div>
                </div>
              )}
            </div>

            <section className="mt-10">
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
                <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {students.map((s) => (
                    <div key={s.id} className="flex items-center gap-3 rounded-xl border bg-white px-3 py-2.5" data-testid={`submitted-student-${s.id}`}>
                      {s.photo ? (
                        <img src={s.photo} alt="" className="size-11 shrink-0 rounded-full border object-cover" />
                      ) : (
                        <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-700">
                          {initials(s.name)}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-900">{s.name}</p>
                        <p className="truncate text-xs text-slate-500">
                          Class {s.class_name} · Roll {s.roll_no}
                        </p>
                      </div>
                      <Button
                        size="icon"
                        variant="outline"
                        className="size-10 shrink-0"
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

      {/* Phone action bar: always-reachable preview + submit */}
      {!isDesktop && !schoolQuery.isError && (
        <div
          className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-3 pt-3 backdrop-blur"
          style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
          data-testid="mobile-action-bar"
        >
          <div className="mx-auto grid max-w-lg grid-cols-2 gap-2">
            <Button variant="outline" className="h-12 text-base" onClick={() => setPreviewOpen(true)} data-testid="mobile-preview-button">
              <Eye className="size-5" /> Preview card
            </Button>
            <Button className="h-12 text-base" onClick={doSubmit} disabled={submit.isPending} data-testid="submit-student-button">
              {submit.isPending ? <Loader2 className="size-5 animate-spin" /> : <Send className="size-5" />}
              {submit.isPending ? "Submitting…" : "Submit"}
            </Button>
          </div>
        </div>
      )}

      <Sheet open={previewOpen} onOpenChange={setPreviewOpen}>
        <SheetContent side="bottom" className="max-h-[92svh] overflow-y-auto rounded-t-2xl" data-testid="mobile-preview-sheet">
          <SheetHeader className="pb-0">
            <SheetTitle className="font-display text-2xl">ID card preview</SheetTitle>
            <SheetDescription>This is how the card will print.</SheetDescription>
          </SheetHeader>
          <div className="px-4">
            <div className="rounded-2xl bg-gradient-to-br from-slate-200/70 to-slate-50 p-4">
              <SizedIDCard school={cardSchool} student={form} testId="id-card-preview" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 px-4 pb-6">
            <Button variant="outline" className="h-12" onClick={() => setPreviewOpen(false)} data-testid="preview-continue-editing-button">
              Keep editing
            </Button>
            <Button className="h-12" onClick={doSubmit} disabled={submit.isPending} data-testid="preview-submit-button">
              <Send className="size-4" /> Submit
            </Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}
