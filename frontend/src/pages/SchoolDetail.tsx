import { useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Building2, Eye, FileDown, Loader2, Pencil, Trash2, UserPen } from "lucide-react";
import { toast } from "sonner";
import { AdminNavbar } from "@/components/AdminNavbar";
import { CopyLinkBar } from "@/components/CopyLinkBar";
import { PdfExportPanel } from "@/components/admin/PdfExportPanel";
import { SchoolFormModal } from "@/components/admin/SchoolFormModal";
import { StudentEditDialog } from "@/components/admin/StudentEditDialog";
import { SAMPLE_STUDENT, SizedIDCard, formatDate, initials } from "@/components/id-card/IDCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ApiError, apiDelete, apiDownload, apiGet } from "@/lib/api";
import { SUBMITTED_BY_LABEL, type ClassSummary, type School, type Student } from "@/lib/types";
import { useIsTablet } from "@/lib/useMediaQuery";

const ALL = "__all__";

export default function SchoolDetail() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isTablet = useIsTablet();
  const [editOpen, setEditOpen] = useState(false);
  const [classFilter, setClassFilter] = useState(ALL);
  const [previewStudent, setPreviewStudent] = useState<Student | null>(null);
  const [editStudent, setEditStudent] = useState<Student | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const schoolQuery = useQuery({
    queryKey: ["school", id],
    queryFn: () => apiGet<School>(`/schools/${id}`),
    retry: false,
  });
  const classesQuery = useQuery({
    queryKey: ["classes", id],
    queryFn: () => apiGet<ClassSummary[]>(`/schools/${id}/classes`),
    retry: false,
  });
  const studentsQuery = useQuery({
    queryKey: ["students", id],
    queryFn: () => apiGet<Student[]>(`/schools/${id}/students`),
    retry: false,
  });

  const invalidateRoster = () => {
    queryClient.invalidateQueries({ queryKey: ["students", id] });
    queryClient.invalidateQueries({ queryKey: ["classes", id] });
    queryClient.invalidateQueries({ queryKey: ["school", id] });
    queryClient.invalidateQueries({ queryKey: ["schools"] });
  };

  const deleteStudent = useMutation({
    mutationFn: (studentId: string) => apiDelete<{ ok: boolean }>(`/schools/${id}/students/${studentId}`),
    onSuccess: () => {
      invalidateRoster();
      toast.success("Student entry deleted");
    },
    onError: () => toast.error("Could not delete the entry"),
  });

  const deleteSchool = useMutation({
    mutationFn: () => apiDelete<{ ok: boolean }>(`/schools/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["schools"] });
      toast.success("School deleted");
      navigate("/admin");
    },
    onError: () => toast.error("Could not delete the school"),
  });

  if (schoolQuery.isError && schoolQuery.error instanceof ApiError && schoolQuery.error.status === 401) {
    return <Navigate to="/admin/login" replace />;
  }

  const school = schoolQuery.data;
  const classes = classesQuery.data ?? [];
  const allStudents = studentsQuery.data ?? [];
  const students = classFilter === ALL ? allStudents : allStudents.filter((s) => s.class_name === classFilter);

  const downloadOne = async (s: Student) => {
    setDownloadingId(s.id);
    try {
      await apiDownload(`/schools/${id}/pdf?student_id=${encodeURIComponent(s.id)}`, "id-card.pdf");
    } catch {
      toast.error("Could not generate the PDF");
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="min-h-svh bg-[#f6f5f1]">
      <AdminNavbar />
      <main className="mx-auto max-w-7xl px-3 py-5 sm:px-4 sm:py-8">
        <Link to="/admin" className="inline-flex items-center gap-1 text-sm font-semibold text-slate-700 hover:text-amber-700" data-testid="back-to-schools-link">
          <ArrowLeft className="size-4" /> All schools
        </Link>

        {schoolQuery.isError ? (
          <Card className="mt-6">
            <CardContent className="py-10 text-center text-sm text-slate-500" data-testid="school-not-found">
              {schoolQuery.error instanceof ApiError && schoolQuery.error.status === 404
                ? "School not found — it may have been deleted."
                : "Could not load this school — the backend may be offline."}
            </CardContent>
          </Card>
        ) : !school ? (
          <p className="mt-6 text-sm text-slate-500" data-testid="school-loading-state">
            Loading school…
          </p>
        ) : (
          <>
            <Card className="mt-4 overflow-hidden py-0">
              <div className="h-2" style={{ backgroundColor: school.card_color }} aria-hidden="true" />
              <CardContent className="grid grid-cols-1 gap-5 px-4 py-5 sm:px-6 sm:py-6 lg:grid-cols-[minmax(0,1fr)_auto]">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  {school.logo ? (
                    <img src={school.logo} alt="" className="size-16 rounded-lg border bg-white object-cover" />
                  ) : (
                    <div className="flex size-16 items-center justify-center rounded-lg text-white" style={{ backgroundColor: school.card_color }}>
                      <Building2 className="size-7" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <h1 className="font-display text-2xl leading-tight font-bold tracking-tight break-words text-slate-900 sm:text-4xl" data-testid="school-detail-name">
                      {school.name}
                    </h1>
                    <p className="text-sm text-slate-500">{school.address || "No address added"}</p>
                    <p className="mt-1 flex flex-wrap gap-3 text-xs text-slate-500">
                      {school.phone && <span data-testid="school-detail-phone">{school.phone}</span>}
                      {school.email && <span data-testid="school-detail-email">{school.email}</span>}
                      <span className="capitalize" data-testid="school-detail-orientation">{school.orientation} card</span>
                      {school.principal_name && <span data-testid="school-detail-principal">Principal: {school.principal_name}</span>}
                    </p>
                    <div className="mt-4 max-w-xl">
                      <CopyLinkBar code={school.link_code} testIdPrefix="copy-fill-link" />
                    </div>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button variant="outline" size="sm" onClick={() => setEditOpen(true)} data-testid="edit-school-button">
                        <Pencil className="size-4" /> Edit details & design
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-red-600 hover:text-red-700"
                        onClick={() => {
                          if (window.confirm(`Delete ${school.name} and all its student entries?`)) deleteSchool.mutate();
                        }}
                        data-testid="delete-school-button"
                      >
                        <Trash2 className="size-4" /> Delete school
                      </Button>
                    </div>
                  </div>
                </div>
                <div className="rounded-xl bg-gradient-to-br from-slate-100 to-slate-50 p-4">
                  <SizedIDCard
                    school={school}
                    student={SAMPLE_STUDENT}
                    testId="school-design-preview"
                  />
                </div>
              </CardContent>
            </Card>

            <Card className="mt-6 border-amber-600/30">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 font-display text-xl">
                  <FileDown className="size-5 text-amber-700" /> Generate A4 PDF
                </CardTitle>
                <CardDescription>Standard ID-card size, packed on A4 — extra pages are added automatically.</CardDescription>
              </CardHeader>
              <CardContent>
                <PdfExportPanel schools={[school]} fixedSchoolId={school.id} />
              </CardContent>
            </Card>

            <Card className="mt-6">
              <CardHeader>
                <CardTitle className="font-display text-xl">Class-wise students</CardTitle>
                <CardDescription>Entries submitted by students, teachers and parents through the fill link.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 sm:flex-wrap sm:overflow-visible" data-testid="class-filter-chips">
                  {[{ class_name: ALL, count: allStudents.length }, ...classes].map((c) => (
                    <button
                      key={c.class_name}
                      type="button"
                      onClick={() => setClassFilter(c.class_name)}
                      data-testid={`class-chip-${c.class_name === ALL ? "all" : c.class_name.replace(/[^a-zA-Z0-9]+/g, "-")}`}
                      className={`shrink-0 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors duration-150 sm:py-1 ${
                        classFilter === c.class_name
                          ? "border-slate-950 bg-slate-950 text-white"
                          : "border-slate-200 bg-white text-slate-700 hover:border-slate-400"
                      }`}
                    >
                      {c.class_name === ALL ? "All classes" : `Class ${c.class_name}`}
                      <span className={`ml-1.5 ${classFilter === c.class_name ? "text-amber-400" : "text-slate-400"}`}>{c.count}</span>
                    </button>
                  ))}
                </div>

                {studentsQuery.isLoading ? (
                  <p className="text-sm text-slate-500" data-testid="students-loading-state">
                    Loading students…
                  </p>
                ) : students.length === 0 ? (
                  <p className="py-8 text-center text-sm text-slate-500" data-testid="students-empty-state">
                    No students yet — share the fill link to collect entries.
                  </p>
                ) : (
                  isTablet ? (
                  <Table data-testid="students-table">
                    <TableHeader>
                      <TableRow>
                        <TableHead>Student</TableHead>
                        <TableHead>Class</TableHead>
                        <TableHead>Roll no</TableHead>
                        <TableHead>Date of birth</TableHead>
                        <TableHead>Contact</TableHead>
                        <TableHead>Blood</TableHead>
                        <TableHead>Submitted by</TableHead>
                        <TableHead className="text-right">Card</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {students.map((s) => (
                        <TableRow key={s.id} data-testid={`student-row-${s.id}`}>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              {s.photo ? (
                                <img src={s.photo} alt="" className="size-9 rounded-full border object-cover" />
                              ) : (
                                <div className="flex size-9 items-center justify-center rounded-full bg-slate-100 text-xs font-bold text-slate-700">
                                  {initials(s.name)}
                                </div>
                              )}
                              <span className="font-semibold text-slate-900">{s.name}</span>
                            </div>
                          </TableCell>
                          <TableCell>{s.class_name}</TableCell>
                          <TableCell>{s.roll_no}</TableCell>
                          <TableCell>{formatDate(s.dob)}</TableCell>
                          <TableCell className="text-slate-600">{s.contact_no || "—"}</TableCell>
                          <TableCell className="text-slate-600">{s.blood_group || "—"}</TableCell>
                          <TableCell>
                            <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                              {SUBMITTED_BY_LABEL[s.submitted_by] ?? "Student"}
                            </span>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              <Button size="icon-sm" variant="ghost" onClick={() => setEditStudent(s)} data-testid={`edit-student-btn-${s.id}`} aria-label={`Edit ${s.name}'s details`}>
                                <UserPen className="size-4" />
                              </Button>
                              <Button size="icon-sm" variant="ghost" onClick={() => setPreviewStudent(s)} data-testid={`preview-card-btn-${s.id}`} aria-label={`Preview ID card for ${s.name}`}>
                                <Eye className="size-4" />
                              </Button>
                              <Button size="icon-sm" variant="ghost" onClick={() => downloadOne(s)} disabled={downloadingId === s.id} data-testid={`download-card-btn-${s.id}`} aria-label={`Download ID card PDF for ${s.name}`}>
                                {downloadingId === s.id ? <Loader2 className="size-4 animate-spin" /> : <FileDown className="size-4" />}
                              </Button>
                              <Button
                                size="icon-sm"
                                variant="ghost"
                                className="text-red-600 hover:text-red-700"
                                onClick={() => {
                                  if (window.confirm(`Delete ${s.name}'s entry?`)) deleteStudent.mutate(s.id);
                                }}
                                data-testid={`delete-student-btn-${s.id}`}
                                aria-label={`Delete ${s.name}'s entry`}
                              >
                                <Trash2 className="size-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  ) : (
                  <div className="space-y-2.5" data-testid="students-mobile-list">
                    {students.map((s) => (
                      <div key={s.id} className="rounded-xl border bg-white p-3" data-testid={`student-row-${s.id}`}>
                        <div className="flex items-center gap-3">
                          {s.photo ? (
                            <img src={s.photo} alt="" className="size-12 shrink-0 rounded-full border object-cover" />
                          ) : (
                            <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-700">
                              {initials(s.name)}
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-semibold text-slate-900">{s.name}</p>
                            <p className="truncate text-xs text-slate-500">
                              Class {s.class_name} · Roll {s.roll_no} · {formatDate(s.dob)}
                            </p>
                            <p className="mt-1 flex flex-wrap gap-1.5 text-[11px]">
                              <span className="rounded-full bg-amber-50 px-2 py-0.5 font-semibold text-amber-800">
                                {SUBMITTED_BY_LABEL[s.submitted_by] ?? "Student"}
                              </span>
                              {s.blood_group && <span className="rounded-full bg-red-50 px-2 py-0.5 font-semibold text-red-700">{s.blood_group}</span>}
                              {s.contact_no && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">{s.contact_no}</span>}
                            </p>
                          </div>
                        </div>
                        <div className="mt-3 grid grid-cols-4 gap-2">
                          <Button variant="outline" className="h-10" onClick={() => setEditStudent(s)} data-testid={`edit-student-btn-${s.id}`} aria-label={`Edit ${s.name}'s details`}>
                            <UserPen className="size-4" />
                          </Button>
                          <Button variant="outline" className="h-10" onClick={() => setPreviewStudent(s)} data-testid={`preview-card-btn-${s.id}`} aria-label={`Preview ID card for ${s.name}`}>
                            <Eye className="size-4" />
                          </Button>
                          <Button variant="outline" className="h-10" onClick={() => downloadOne(s)} disabled={downloadingId === s.id} data-testid={`download-card-btn-${s.id}`} aria-label={`Download ID card PDF for ${s.name}`}>
                            {downloadingId === s.id ? <Loader2 className="size-4 animate-spin" /> : <FileDown className="size-4" />}
                          </Button>
                          <Button
                            variant="outline"
                            className="h-10 text-red-600 hover:text-red-700"
                            onClick={() => {
                              if (window.confirm(`Delete ${s.name}'s entry?`)) deleteStudent.mutate(s.id);
                            }}
                            data-testid={`delete-student-btn-${s.id}`}
                            aria-label={`Delete ${s.name}'s entry`}
                          >
                            <Trash2 className="size-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                  )
                )}
              </CardContent>
            </Card>
          </>
        )}
      </main>

      {school && <SchoolFormModal open={editOpen} onOpenChange={setEditOpen} school={school} />}
      {school && <StudentEditDialog school={school} student={editStudent} onClose={() => setEditStudent(null)} />}
      <Dialog open={previewStudent !== null} onOpenChange={(open) => !open && setPreviewStudent(null)}>
        <DialogContent className="sm:max-w-lg" data-testid="card-preview-dialog">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl">{previewStudent?.name}</DialogTitle>
            <DialogDescription>ID card preview — exactly as it prints.</DialogDescription>
          </DialogHeader>
          {school && previewStudent && (
            <div className="rounded-xl bg-slate-100 p-6">
              <SizedIDCard school={school} student={previewStudent} />
            </div>
          )}
          {previewStudent && (
            <div className="grid gap-2 sm:grid-cols-2">
              <Button
                variant="outline"
                onClick={() => {
                  setEditStudent(previewStudent);
                  setPreviewStudent(null);
                }}
                data-testid="preview-edit-student-button"
              >
                <UserPen className="size-4" /> Edit details
              </Button>
            <Button onClick={() => downloadOne(previewStudent)} disabled={downloadingId !== null} data-testid="preview-download-pdf-button">
              <FileDown className="size-4" /> Download PDF
            </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
