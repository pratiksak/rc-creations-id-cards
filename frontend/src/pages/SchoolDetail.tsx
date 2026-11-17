import { useState } from "react";
import { Link, Navigate, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Building2, ExternalLink, Pencil, Printer, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AdminNavbar } from "@/components/AdminNavbar";
import { CopyLinkBar } from "@/components/CopyLinkBar";
import { PrintPortal } from "@/components/id-card/PrintPortal";
import { formatDate, initials } from "@/components/id-card/IDCard";
import { SchoolFormModal } from "@/components/admin/SchoolFormModal";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ApiError, apiDelete, apiGet } from "@/lib/api";
import type { School, Student } from "@/lib/types";

export default function SchoolDetail() {
  const { id = "" } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [editOpen, setEditOpen] = useState(false);
  const [printStudent, setPrintStudent] = useState<Student | null>(null);

  const schoolQuery = useQuery({
    queryKey: ["school", id],
    queryFn: () => apiGet<School>(`/schools/${id}`),
    retry: false,
  });
  const studentsQuery = useQuery({
    queryKey: ["students", id],
    queryFn: () => apiGet<Student[]>(`/schools/${id}/students`),
    retry: false,
  });

  const deleteStudent = useMutation({
    mutationFn: (studentId: string) =>
      apiDelete<{ ok: boolean }>(`/schools/${id}/students/${studentId}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["students", id] });
      queryClient.invalidateQueries({ queryKey: ["schools"] });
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
  const students = studentsQuery.data ?? [];

  return (
    <div className="min-h-svh bg-slate-50">
      <AdminNavbar />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Link
          to="/admin"
          className="inline-flex items-center gap-1 text-sm text-blue-900 hover:underline"
          data-testid="back-to-schools-link"
        >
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
            <Card className="mt-4">
              <CardContent className="flex flex-wrap items-start gap-4">
                {school.logo ? (
                  <img src={school.logo} alt="" className="size-14 rounded-lg border object-cover" />
                ) : (
                  <div className="flex size-14 items-center justify-center rounded-lg bg-blue-900 text-white">
                    <Building2 className="size-6" />
                  </div>
                )}
                <div className="min-w-0">
                  <h1
                    className="font-heading text-2xl font-extrabold tracking-tight text-slate-900"
                    data-testid="school-detail-name"
                  >
                    {school.name}
                  </h1>
                  <p className="text-sm text-slate-500">{school.address || "No address added"}</p>
                  <p className="mt-1 flex flex-wrap gap-3 text-xs text-slate-500">
                    {school.phone && <span data-testid="school-detail-phone">{school.phone}</span>}
                    {school.email && <span data-testid="school-detail-email">{school.email}</span>}
                  </p>
                </div>
                <div className="ml-auto flex gap-2">
                  <Button variant="outline" size="sm" onClick={() => setEditOpen(true)} data-testid="edit-school-button">
                    <Pencil className="size-4" /> Edit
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
                    <Trash2 className="size-4" /> Delete
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="mt-4">
              <CardHeader>
                <CardTitle className="font-heading">Student fill link</CardTitle>
                <CardDescription>
                  Anyone with this link can submit student details and print ID cards — no login needed.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <CopyLinkBar code={school.link_code} testIdPrefix="copy-fill-link" />
                <a
                  href={`/fill/${school.link_code}`}
                  target="_blank"
                  rel="noreferrer"
                  data-testid="open-fill-page-link"
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  <ExternalLink className="size-4" /> Open fill page
                </a>
              </CardContent>
            </Card>

            <Card className="mt-4">
              <CardHeader>
                <CardTitle className="flex items-center gap-2 font-heading">
                  Students{" "}
                  <Badge variant="secondary" data-testid="students-count-badge">
                    {students.length}
                  </Badge>
                </CardTitle>
                <CardDescription>Entries submitted through the fill link.</CardDescription>
              </CardHeader>
              <CardContent>
                {studentsQuery.isLoading ? (
                  <p className="text-sm text-slate-500" data-testid="students-loading-state">
                    Loading students…
                  </p>
                ) : students.length === 0 ? (
                  <p className="text-sm text-slate-500" data-testid="students-empty-state">
                    No students yet — share the fill link to collect entries.
                  </p>
                ) : (
                  <Table data-testid="students-table">
                    <TableHeader>
                      <TableRow>
                        <TableHead>Student</TableHead>
                        <TableHead>Class</TableHead>
                        <TableHead>Roll no</TableHead>
                        <TableHead>Date of birth</TableHead>
                        <TableHead>Submitted</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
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
                                <div className="flex size-9 items-center justify-center rounded-full bg-blue-50 text-xs font-bold text-blue-900">
                                  {initials(s.name)}
                                </div>
                              )}
                              <span className="font-semibold text-slate-900">{s.name}</span>
                            </div>
                          </TableCell>
                          <TableCell>{s.class_name}</TableCell>
                          <TableCell>{s.roll_no}</TableCell>
                          <TableCell>{formatDate(s.dob)}</TableCell>
                          <TableCell className="text-slate-500">
                            {new Date(s.created_at).toLocaleDateString()}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              <Button
                                size="icon-sm"
                                variant="ghost"
                                onClick={() => setPrintStudent(s)}
                                data-testid={`print-id-card-btn-${s.id}`}
                                aria-label={`Print ID card for ${s.name}`}
                              >
                                <Printer className="size-4" />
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
                )}
              </CardContent>
            </Card>
          </>
        )}
      </main>
      {school && <SchoolFormModal open={editOpen} onOpenChange={setEditOpen} school={school} />}
      {school && <PrintPortal school={school} student={printStudent} onDone={() => setPrintStudent(null)} />}
    </div>
  );
}
