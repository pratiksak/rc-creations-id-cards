import { GraduationCap, Shield } from "lucide-react";

// The card mirrors the design guidelines' CR80 blueprint: navy header strip with the
// school identity, gold security stripe, photo + structured details, guilloche
// watermark, barcode footer. Width is set by the parent (w-full inside a sized box).

export interface IdCardSchool {
  name: string;
  address: string;
  logo: string | null;
}

export interface IdCardStudent {
  name: string;
  class_name: string;
  roll_no: string;
  dob: string;
  photo: string | null;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return parts
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

// DOB is stored ISO (YYYY-MM-DD); the card shows DD/MM/YYYY.
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-");
  return y && m && d ? `${d}/${m}/${y}` : iso;
}

// Decorative pseudo-barcode, deterministic per student so preview and print match.
function Barcode({ seed }: { seed: string }) {
  const source = seed.trim() || "scholarpass";
  const bars = Array.from({ length: 32 }, (_, i) => ((source.charCodeAt(i % source.length) + i * 13) % 3) + 1);
  return (
    <div className="flex h-6 items-end gap-[1.5px]" aria-hidden="true">
      {bars.map((w, i) => (
        <div key={i} className="h-full bg-slate-900" style={{ width: w }} />
      ))}
    </div>
  );
}

export function IDCard({ school, student }: { school: IdCardSchool; student: IdCardStudent }) {
  return (
    <div className="relative flex w-full select-none flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
      {/* 1. school header strip */}
      <div className="flex items-center gap-3 bg-blue-900 px-4 py-3">
        {school.logo ? (
          <img
            src={school.logo}
            alt="School logo"
            className="size-10 shrink-0 rounded-full border-2 border-amber-500/80 object-cover"
          />
        ) : (
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-amber-600 text-white">
            <GraduationCap className="size-5" />
          </div>
        )}
        <div className="min-w-0">
          <p className="truncate font-heading text-[13px] leading-tight font-extrabold tracking-wide text-white uppercase">
            {school.name.trim() || "School Name"}
          </p>
          <p className="truncate text-[9px] font-medium text-blue-300">{school.address.trim() || "School address"}</p>
        </div>
        <Shield className="ml-auto size-8 shrink-0 text-white/15" aria-hidden="true" />
      </div>

      {/* 2. security accent */}
      <div className="h-[3px] w-full shrink-0 bg-amber-600" aria-hidden="true" />

      {/* 3. core body */}
      <div className="relative flex flex-1 items-center gap-4 px-4 py-3">
        <Shield className="absolute -right-3 -bottom-4 size-28 text-blue-900/5" aria-hidden="true" />
        <div className="h-20 w-16 shrink-0 overflow-hidden rounded-md border-2 border-blue-900/20 bg-blue-50">
          {student.photo ? (
            <img src={student.photo} alt="Student photo" className="size-full object-cover" />
          ) : (
            <div className="flex size-full items-center justify-center font-heading text-xl font-extrabold text-blue-900">
              {initials(student.name)}
            </div>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-heading text-[14px] leading-tight font-bold tracking-tight text-slate-900">
            {student.name.trim() || "Student Name"}
          </p>
          <span className="mt-1 inline-block rounded border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-extrabold text-blue-900">
            Class {student.class_name.trim() || "—"}
          </span>
          <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5">
            <div>
              <p className="text-[9px] font-semibold tracking-wider text-slate-500 uppercase">Roll No</p>
              <p className="truncate text-[11px] font-bold text-slate-800">{student.roll_no.trim() || "—"}</p>
            </div>
            <div>
              <p className="text-[9px] font-semibold tracking-wider text-slate-500 uppercase">Date of Birth</p>
              <p className="truncate text-[11px] font-bold text-slate-800">{student.dob ? formatDate(student.dob) : "—"}</p>
            </div>
          </div>
        </div>
      </div>

      {/* 4. footer strip */}
      <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50 px-4 py-2">
        <Barcode seed={student.name + student.roll_no} />
        <p className="text-right text-[8px] font-semibold tracking-widest text-slate-400 uppercase">Student ID Card</p>
      </div>
    </div>
  );
}
