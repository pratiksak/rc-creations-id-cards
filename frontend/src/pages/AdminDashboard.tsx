import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, ExternalLink, FileDown, Layers, Pencil, Plus, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { AdminNavbar } from "@/components/AdminNavbar";
import { CopyLinkBar } from "@/components/CopyLinkBar";
import { PdfExportPanel } from "@/components/admin/PdfExportPanel";
import { SchoolFormModal } from "@/components/admin/SchoolFormModal";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ApiError, apiDelete, apiGet } from "@/lib/api";
import type { Me, School } from "@/lib/types";

function Metric({ icon: Icon, value, label, testId }: { icon: typeof Users; value: string | number; label: string; testId: string }) {
  return (
    <Card size="sm" className="border-slate-200/80">
      <CardContent className="flex flex-col items-start gap-2 px-3 sm:flex-row sm:items-center sm:gap-4 sm:px-4">
        <div className="flex size-9 items-center justify-center rounded-lg bg-slate-950 text-amber-400 sm:size-11">
          <Icon className="size-5" />
        </div>
        <div>
          <p className="font-display text-2xl leading-none font-bold text-slate-900 sm:text-3xl" data-testid={testId}>
            {value}
          </p>
          <p className="mt-1 text-[10px] leading-tight font-semibold tracking-wider text-slate-500 uppercase sm:text-xs">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}

export default function AdminDashboard() {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<School | null>(null);

  const meQuery = useQuery({ queryKey: ["me"], queryFn: () => apiGet<Me>("/auth/me"), retry: false });
  const schoolsQuery = useQuery({ queryKey: ["schools"], queryFn: () => apiGet<School[]>("/schools") });

  const deleteSchool = useMutation({
    mutationFn: (id: string) => apiDelete<{ ok: boolean }>(`/schools/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["schools"] });
      toast.success("School deleted");
    },
    onError: () => toast.error("Could not delete the school"),
  });

  if (meQuery.isError && meQuery.error instanceof ApiError && meQuery.error.status === 401) {
    return <Navigate to="/admin/login" replace />;
  }

  const schools = schoolsQuery.data ?? [];
  const totalStudents = schools.reduce((sum, s) => sum + s.student_count, 0);
  const loading = schoolsQuery.isLoading;
  const openCreate = () => {
    setEditing(null);
    setModalOpen(true);
  };

  return (
    <div className="min-h-svh bg-[#f6f5f1]">
      <AdminNavbar />
      <main className="mx-auto max-w-7xl px-3 py-6 sm:px-4 sm:py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-[0.25em] text-amber-700 uppercase">RC Creations · Admin</p>
            <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Schools & ID cards</h1>
            <p className="mt-1 text-sm text-slate-500">Design each school's card, share its link, export class-wise A4 PDFs.</p>
          </div>
          <Button size="lg" className="h-11 w-full sm:w-auto" data-testid="add-school-button" onClick={openCreate}>
            <Plus className="size-4" /> New school
          </Button>
        </div>

        <div className="mt-6 grid grid-cols-3 gap-2 sm:mt-8 sm:gap-4">
          <Metric icon={Building2} value={loading ? "…" : schools.length} label="Schools" testId="metric-schools" />
          <Metric icon={Users} value={loading ? "…" : totalStudents} label="Student entries" testId="metric-students" />
          <Metric
            icon={Layers}
            value={loading ? "…" : schools.filter((s) => s.student_count > 0).length}
            label="Schools with entries"
            testId="metric-active-schools"
          />
        </div>

        {schools.length > 0 && (
          <Card className="mt-6 border-amber-600/30 bg-white">
            <CardContent>
              <div className="mb-4 flex items-center gap-2">
                <FileDown className="size-5 text-amber-700" />
                <h2 className="font-display text-xl font-bold text-slate-900">Export ID cards to PDF</h2>
              </div>
              <PdfExportPanel schools={schools} />
            </CardContent>
          </Card>
        )}

        {schoolsQuery.isError ? (
          <Card className="mt-6">
            <CardContent className="py-10 text-center text-sm text-slate-500" data-testid="schools-error-state">
              Could not load schools — the backend may be offline.
              <Button variant="outline" size="sm" className="ml-3" onClick={() => schoolsQuery.refetch()}>
                Retry
              </Button>
            </CardContent>
          </Card>
        ) : loading ? (
          <div className="mt-6 grid gap-4 md:grid-cols-2" data-testid="schools-loading-state">
            {[0, 1].map((i) => (
              <Card key={i}>
                <CardContent className="space-y-3">
                  <div className="h-12 w-2/3 animate-pulse rounded bg-slate-100" />
                  <div className="h-8 w-full animate-pulse rounded bg-slate-100" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : schools.length === 0 ? (
          <Card className="mt-6">
            <CardContent className="py-14 text-center" data-testid="schools-empty-state">
              <p className="font-display text-2xl font-bold text-slate-900">No schools yet</p>
              <p className="mt-1 text-sm text-slate-500">Create your first school to design its card and generate the fill link.</p>
              <Button className="mt-5" data-testid="empty-add-school-button" onClick={openCreate}>
                <Plus className="size-4" /> New school
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            {schools.map((s) => (
              <Card key={s.id} className="overflow-hidden py-0 transition-shadow duration-200 hover:shadow-lg" data-testid={`school-card-${s.link_code}`}>
                <div className="h-2" style={{ backgroundColor: s.card_color }} aria-hidden="true" />
                <CardContent className="space-y-4 pb-5">
                  <div className="flex items-start gap-3">
                    {s.logo ? (
                      <img src={s.logo} alt="" className="size-12 shrink-0 rounded-lg border bg-white object-cover" />
                    ) : (
                      <div className="flex size-12 shrink-0 items-center justify-center rounded-lg text-white" style={{ backgroundColor: s.card_color }}>
                        <Building2 className="size-6" />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <h3 className="line-clamp-2 font-display text-xl leading-tight font-bold text-slate-900">{s.name}</h3>
                      <p className="truncate text-xs text-slate-500">{s.address || "No address added"}</p>
                      <div className="mt-2 flex flex-wrap gap-1.5 text-[11px] font-semibold">
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600 capitalize">{s.orientation}</span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">
                          {s.principal_name ? `Principal: ${s.principal_name}` : "No principal set"}
                        </span>
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="font-display text-3xl leading-none font-bold text-slate-900" data-testid={`student-count-${s.link_code}`}>
                        {s.student_count}
                      </p>
                      <p className="text-[10px] font-semibold tracking-wider text-slate-500 uppercase">entries</p>
                    </div>
                  </div>
                  <CopyLinkBar code={s.link_code} testIdPrefix={`copy-fill-link-${s.link_code}`} />
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/admin/schools/${s.id}`}
                      data-testid={`open-roster-link-${s.link_code}`}
                      className={buttonVariants({ size: "sm" })}
                    >
                      <Users className="size-4" /> Class-wise roster
                    </Link>
                    <a
                      href={`/fill/${s.link_code}`}
                      target="_blank"
                      rel="noreferrer"
                      data-testid={`open-fill-page-${s.link_code}`}
                      className={buttonVariants({ variant: "outline", size: "sm" })}
                    >
                      <ExternalLink className="size-4" /> Fill page
                    </a>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setEditing(s);
                        setModalOpen(true);
                      }}
                      data-testid={`edit-school-btn-${s.link_code}`}
                    >
                      <Pencil className="size-4" /> Edit school
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="ml-auto text-red-600 hover:text-red-700"
                      aria-label={`Delete ${s.name}`}
                      onClick={() => {
                        if (window.confirm(`Delete ${s.name} and all its student entries?`)) deleteSchool.mutate(s.id);
                      }}
                      data-testid={`delete-school-btn-${s.link_code}`}
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
      <SchoolFormModal open={modalOpen} onOpenChange={setModalOpen} school={editing} />
    </div>
  );
}
