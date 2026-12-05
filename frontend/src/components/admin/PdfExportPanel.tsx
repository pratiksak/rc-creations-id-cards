import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { FileDown, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ApiError, apiDownload, apiGet } from "@/lib/api";
import type { ClassSummary, School } from "@/lib/types";

const ALL = "__all__";

interface PdfExportPanelProps {
  schools: School[];
  fixedSchoolId?: string; // on the school page the school is already chosen
}

// Select school → class → download the A4 PDF of standard-size ID cards.
export function PdfExportPanel({ schools, fixedSchoolId }: PdfExportPanelProps) {
  const [schoolId, setSchoolId] = useState(
    fixedSchoolId ?? (schools.find((s) => s.student_count > 0) ?? schools[0])?.id ?? "",
  );
  const [className, setClassName] = useState(ALL);
  const [busy, setBusy] = useState(false);
  const activeId = fixedSchoolId ?? schoolId;
  const school = schools.find((s) => s.id === activeId);

  const classesQuery = useQuery({
    queryKey: ["classes", activeId],
    queryFn: () => apiGet<ClassSummary[]>(`/schools/${activeId}/classes`),
    enabled: Boolean(activeId),
  });
  const classes = classesQuery.data ?? [];
  const count = className === ALL ? classes.reduce((n, c) => n + c.count, 0) : (classes.find((c) => c.class_name === className)?.count ?? 0);
  const perPage = school?.orientation === "portrait" ? 9 : 10;
  const pages = Math.max(1, Math.ceil(count / perPage));

  const download = async () => {
    if (!activeId) return;
    setBusy(true);
    try {
      const query = className === ALL ? "" : `?class_name=${encodeURIComponent(className)}`;
      await apiDownload(`/schools/${activeId}/pdf${query}`, "id-cards.pdf");
      toast.success(`PDF ready — ${count} card${count === 1 ? "" : "s"} on ${pages} A4 page${pages === 1 ? "" : "s"}`);
    } catch (error) {
      toast.error(
        error instanceof ApiError && error.status === 404
          ? "No student entries for this selection yet"
          : "Could not generate the PDF — please try again",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap items-end gap-3" data-testid="pdf-export-panel">
      {!fixedSchoolId && (
        <div className="w-full space-y-1.5 sm:w-auto sm:min-w-56 sm:flex-1">
          <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">School</p>
          <Select
            value={schoolId}
            onValueChange={(v) => {
              setSchoolId(v);
              setClassName(ALL);
            }}
          >
            <SelectTrigger className="w-full bg-white" data-testid="pdf-school-select">
              <SelectValue>{(v) => schools.find((s) => s.id === v)?.name ?? "Choose a school"}</SelectValue>
            </SelectTrigger>
            <SelectContent>
              {schools.map((s) => (
                <SelectItem key={s.id} value={s.id}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      <div className="w-full space-y-1.5 sm:w-auto sm:min-w-44 sm:flex-1">
        <p className="text-[11px] font-bold tracking-wider text-slate-500 uppercase">Class</p>
        <Select value={className} onValueChange={setClassName}>
          <SelectTrigger className="w-full bg-white" data-testid="pdf-class-select">
            <SelectValue>{(v) => (v === ALL ? "All classes" : `Class ${v as string}`)}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>All classes</SelectItem>
            {classes.map((c) => (
              <SelectItem key={c.class_name} value={c.class_name}>
                Class {c.class_name} ({c.count})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <Button className="h-11 w-full sm:h-9 sm:w-auto" onClick={download} disabled={busy || !activeId || count === 0} data-testid="generate-pdf-button">
        {busy ? <Loader2 className="size-4 animate-spin" /> : <FileDown className="size-4" />}
        {busy ? "Generating…" : "Generate A4 PDF"}
      </Button>
      <p className="w-full text-xs text-slate-500" data-testid="pdf-export-summary">
        {count} card{count === 1 ? "" : "s"} · {school?.orientation ?? "landscape"} · {perPage} per A4 page → {count ? pages : 0}{" "}
        page{pages === 1 ? "" : "s"}
      </p>
    </div>
  );
}
