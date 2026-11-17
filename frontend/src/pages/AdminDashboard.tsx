import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, ExternalLink, Pencil, Plus, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { AdminNavbar } from "@/components/AdminNavbar";
import { CopyLinkBar } from "@/components/CopyLinkBar";
import { SchoolFormModal } from "@/components/admin/SchoolFormModal";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ApiError, apiDelete, apiGet } from "@/lib/api";
import type { Me, School } from "@/lib/types";

export default function AdminDashboard() {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<School | null>(null);

  const meQuery = useQuery({
    queryKey: ["me"],
    queryFn: () => apiGet<Me>("/auth/me"),
    retry: false,
  });
  const schoolsQuery = useQuery({
    queryKey: ["schools"],
    queryFn: () => apiGet<School[]>("/schools"),
  });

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

  const handleDelete = (school: School) => {
    if (window.confirm(`Delete ${school.name} and all its student entries?`)) {
      deleteSchool.mutate(school.id);
    }
  };

  return (
    <div className="min-h-svh bg-slate-50">
      <AdminNavbar />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-heading text-2xl font-extrabold tracking-tight text-slate-900">Schools</h1>
            <p className="text-sm text-slate-500">
              Create a school, share its fill link, collect ID card entries.
            </p>
          </div>
          <Button
            data-testid="add-school-button"
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
          >
            <Plus className="size-4" /> Add school
          </Button>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <Card size="sm">
            <CardContent className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-lg bg-blue-900 text-white">
                <Building2 className="size-5" />
              </div>
              <div>
                <p className="font-heading text-2xl font-extrabold text-slate-900" data-testid="metric-schools">
                  {schoolsQuery.isLoading ? "…" : schools.length}
                </p>
                <p className="text-xs text-slate-500">Schools</p>
              </div>
            </CardContent>
          </Card>
          <Card size="sm">
            <CardContent className="flex items-center gap-3">
              <div className="flex size-10 items-center justify-center rounded-lg bg-amber-600 text-white">
                <Users className="size-5" />
              </div>
              <div>
                <p className="font-heading text-2xl font-extrabold text-slate-900" data-testid="metric-students">
                  {schoolsQuery.isLoading ? "…" : totalStudents}
                </p>
                <p className="text-xs text-slate-500">Student entries</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {schoolsQuery.isError ? (
          <Card className="mt-6">
            <CardContent className="py-10 text-center text-sm text-slate-500" data-testid="schools-error-state">
              Could not load schools — the backend may be offline.
              <Button variant="outline" size="sm" className="ml-3" onClick={() => schoolsQuery.refetch()}>
                Retry
              </Button>
            </CardContent>
          </Card>
        ) : schoolsQuery.isLoading ? (
          <div className="mt-6 grid gap-4 md:grid-cols-2" data-testid="schools-loading-state">
            {[0, 1].map((i) => (
              <Card key={i} size="sm">
                <CardContent className="space-y-3">
                  <div className="h-12 w-2/3 animate-pulse rounded bg-slate-100" />
                  <div className="h-8 w-full animate-pulse rounded bg-slate-100" />
                </CardContent>
              </Card>
            ))}
          </div>
        ) : schools.length === 0 ? (
          <Card className="mt-6">
            <CardContent className="py-12 text-center" data-testid="schools-empty-state">
              <p className="font-heading font-bold text-slate-900">No schools yet</p>
              <p className="mt-1 text-sm text-slate-500">
                Add your first school to generate its student fill link.
              </p>
              <Button
                className="mt-4"
                data-testid="empty-add-school-button"
                onClick={() => {
                  setEditing(null);
                  setModalOpen(true);
                }}
              >
                <Plus className="size-4" /> Add school
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {schools.map((s) => (
              <Card key={s.id} data-testid={`school-card-${s.link_code}`}>
                <CardContent className="space-y-3">
                  <div className="flex items-start gap-3">
                    {s.logo ? (
                      <img src={s.logo} alt="" className="size-12 shrink-0 rounded-lg border object-cover" />
                    ) : (
                      <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-blue-900 text-white">
                        <Building2 className="size-6" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="truncate font-heading font-bold text-slate-900">{s.name}</h3>
                      <p className="truncate text-xs text-slate-500">{s.address || "No address added"}</p>
                    </div>
                    <Badge variant="secondary" className="ml-auto shrink-0" data-testid={`student-count-${s.link_code}`}>
                      <Users className="size-3" /> {s.student_count}
                    </Badge>
                  </div>
                  <CopyLinkBar code={s.link_code} testIdPrefix={`copy-fill-link-${s.link_code}`} />
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/admin/schools/${s.id}`}
                      data-testid={`open-roster-link-${s.link_code}`}
                      className={buttonVariants({ variant: "outline", size: "sm" })}
                    >
                      <Users className="size-4" /> Open roster
                    </Link>
                    <a
                      href={`/fill/${s.link_code}`}
                      target="_blank"
                      rel="noreferrer"
                      data-testid={`open-fill-page-${s.link_code}`}
                      className={buttonVariants({ variant: "ghost", size: "sm" })}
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
                      <Pencil className="size-4" /> Edit
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="ml-auto text-red-600 hover:text-red-700"
                      onClick={() => handleDelete(s)}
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
