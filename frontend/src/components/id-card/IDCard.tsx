import { GraduationCap, Shield } from "lucide-react";
import type { Orientation } from "@/lib/types";

// Screen twin of backend/lib/idcard_pdf.py — same CR80 proportions (85.6 x 53.98 mm),
// same zones: coloured header with school identity, gold security line, photo +
// details, footer with barcode and the principal's signature.

export interface IdCardSchool {
  name: string;
  address: string;
  logo: string | null;
  card_color: string;
  orientation: Orientation;
  principal_name: string;
  principal_signature: string | null;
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

// Width in px the card renders at for each orientation (keeps CR80 aspect via aspect-ratio).
export const CARD_WIDTH: Record<Orientation, number> = { landscape: 380, portrait: 250 };

function Barcode({ seed, count = 30 }: { seed: string; count?: number }) {
  const source = seed.trim() || "rccreations";
  const bars = Array.from({ length: count }, (_, i) => ((source.charCodeAt(i % source.length) + i * 13) % 3) + 1);
  return (
    <div className="flex h-6 items-end gap-[1.5px] overflow-hidden" aria-hidden="true">
      {bars.map((w, i) => (
        <div key={i} className="h-full shrink-0 bg-slate-900" style={{ width: w }} />
      ))}
    </div>
  );
}

function Logo({ school, size }: { school: IdCardSchool; size: string }) {
  return school.logo ? (
    <img
      src={school.logo}
      alt="School logo"
      className={`${size} shrink-0 rounded-full border-2 border-white/80 bg-white object-cover`}
    />
  ) : (
    <div className={`${size} flex shrink-0 items-center justify-center rounded-full border-2 border-white/80 bg-amber-600 text-white`}>
      <GraduationCap className="size-1/2" />
    </div>
  );
}

function Photo({ student, accent, className }: { student: IdCardStudent; accent: string; className: string }) {
  return (
    <div className={`${className} shrink-0 overflow-hidden rounded-[3px] border-2 bg-blue-50`} style={{ borderColor: accent }}>
      {student.photo ? (
        <img src={student.photo} alt="Student photo" className="size-full object-cover" />
      ) : (
        <div className="flex size-full items-center justify-center font-heading text-xl font-extrabold" style={{ color: accent }}>
          {initials(student.name)}
        </div>
      )}
    </div>
  );
}

function Signature({ school, align = "right" }: { school: IdCardSchool; align?: "right" | "center" }) {
  return (
    <div className={`flex min-w-0 flex-col ${align === "right" ? "items-end" : "items-center"}`}>
      {school.principal_signature ? (
        <img src={school.principal_signature} alt="Principal signature" className="h-6 max-w-[90px] object-contain" />
      ) : (
        <div className="h-6 w-20 border-b border-slate-400" />
      )}
      <p className="max-w-[110px] truncate text-[8px] leading-tight font-bold text-slate-900">
        {school.principal_name.trim() || "Principal"}
      </p>
      <p className="text-[6.5px] font-semibold tracking-widest text-slate-500 uppercase">Principal</p>
    </div>
  );
}

function SecurityLine() {
  return <div className="h-[3px] w-full shrink-0 bg-amber-600" aria-hidden="true" />;
}

function Field({ label, value, center = false }: { label: string; value: string; center?: boolean }) {
  return (
    <div className={`min-w-0 ${center ? "text-center" : ""}`}>
      <p className="text-[8px] font-semibold tracking-wider text-slate-500 uppercase">{label}</p>
      <p className="truncate text-[11px] font-bold text-slate-900">{value}</p>
    </div>
  );
}

export function IDCard({ school, student }: { school: IdCardSchool; student: IdCardStudent }) {
  const accent = school.card_color || "#1e3a8a";
  const schoolName = school.name.trim() || "School Name";
  const address = school.address.trim() || "School address";
  const name = student.name.trim() || "Student Name";
  const cls = `Class ${student.class_name.trim() || "—"}`;
  const roll = student.roll_no.trim() || "—";
  const dob = student.dob ? formatDate(student.dob) : "—";

  if (school.orientation === "portrait") {
    return (
      <div
        className="relative flex aspect-[53.98/85.6] w-full select-none flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_18px_40px_-12px_rgba(15,23,42,0.35)]"
        data-testid="id-card-portrait"
      >
        <div className="flex flex-col items-center gap-1 px-3 pt-3 pb-2 text-center" style={{ backgroundColor: accent }}>
          <Logo school={school} size="size-10" />
          <p className="w-full truncate font-heading text-[12px] leading-tight font-extrabold tracking-wide text-white uppercase">
            {schoolName}
          </p>
          <p className="w-full truncate text-[8px] text-white/75">{address}</p>
        </div>
        <SecurityLine />
        <div className="relative flex flex-1 flex-col items-center gap-1.5 px-3 pt-3">
          <Shield className="absolute right-2 bottom-2 size-20 text-slate-900/[0.04]" aria-hidden="true" />
          <Photo student={student} accent={accent} className="w-[42%] aspect-[22/27]" />
          <p className="w-full truncate text-center font-heading text-[14px] font-extrabold tracking-tight text-slate-900">{name}</p>
          <span
            className="max-w-full truncate rounded border border-blue-200 bg-blue-50 px-2 py-0.5 text-[9.5px] font-extrabold"
            style={{ color: accent }}
          >
            {cls}
          </span>
          <div className="mt-1 grid w-full grid-cols-2 gap-2">
            <Field label="Roll No" value={roll} center />
            <Field label="Date of Birth" value={dob} center />
          </div>
        </div>
        <div className="flex items-end justify-between gap-2 border-t border-slate-100 bg-slate-50 px-3 py-2">
          <div className="min-w-0">
            <Barcode seed={student.name + student.roll_no} count={18} />
            <p className="mt-0.5 text-[6.5px] font-semibold tracking-widest text-slate-400 uppercase">Student ID Card</p>
          </div>
          <Signature school={school} />
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative flex aspect-[85.6/53.98] w-full select-none flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[0_18px_40px_-12px_rgba(15,23,42,0.35)]"
      data-testid="id-card-landscape"
    >
      <div className="flex items-center gap-3 px-4 py-2.5" style={{ backgroundColor: accent }}>
        <Logo school={school} size="size-10" />
        <div className="min-w-0">
          <p className="truncate font-heading text-[13px] leading-tight font-extrabold tracking-wide text-white uppercase">
            {schoolName}
          </p>
          <p className="truncate text-[9px] text-white/75">{address}</p>
        </div>
      </div>
      <SecurityLine />
      <div className="relative flex flex-1 items-center gap-4 px-4">
        <Shield className="absolute -right-3 -bottom-4 size-28 text-slate-900/[0.04]" aria-hidden="true" />
        <Photo student={student} accent={accent} className="w-[21%] aspect-[15/19]" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-heading text-[14px] leading-tight font-extrabold tracking-tight text-slate-900">{name}</p>
          <span
            className="mt-1 inline-block max-w-full truncate rounded border border-blue-200 bg-blue-50 px-2 py-0.5 text-[10px] font-extrabold"
            style={{ color: accent }}
          >
            {cls}
          </span>
          <div className="mt-2 grid grid-cols-2 gap-x-3">
            <Field label="Roll No" value={roll} />
            <Field label="Date of Birth" value={dob} />
          </div>
        </div>
      </div>
      <div className="flex items-end justify-between gap-3 border-t border-slate-100 bg-slate-50 px-4 py-1.5">
        <Barcode seed={student.name + student.roll_no} />
        <Signature school={school} />
      </div>
    </div>
  );
}

// Sized wrapper so every page shows the card at the same, orientation-correct width.
export function SizedIDCard({
  school,
  student,
  testId,
}: {
  school: IdCardSchool;
  student: IdCardStudent;
  testId?: string;
}) {
  return (
    <div className="mx-auto max-w-full" style={{ width: CARD_WIDTH[school.orientation] }} data-testid={testId}>
      <IDCard school={school} student={student} />
    </div>
  );
}
