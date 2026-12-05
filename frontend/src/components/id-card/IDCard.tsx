import { useLayoutEffect, useRef, useState } from "react";
import { GraduationCap } from "lucide-react";
import type { Orientation } from "@/lib/types";

// Screen twin of backend/lib/idcard_pdf.py — same CR80 proportions (85.6 x 53.98 mm), same
// zones: header in the school colour (logo top-left, name/address wrap to a 2nd line), gold
// security line, details area in the school's body colour with label/value colours,
// principal signature bottom-right. Optional fields are left off when empty.

export interface IdCardSchool {
  name: string;
  address: string;
  logo: string | null;
  card_color: string;
  orientation: Orientation;
  principal_name: string;
  principal_signature: string | null;
  body_color: string;
  label_color: string;
  value_color: string;
}

export interface IdCardStudent {
  name: string;
  class_name: string;
  roll_no: string;
  dob: string;
  photo: string | null;
  contact_no: string;
  address: string;
  blood_group: string;
}

export const SAMPLE_STUDENT: IdCardStudent = {
  name: "Student Name",
  class_name: "8 · A",
  roll_no: "001",
  dob: "2012-04-01",
  photo: null,
  contact_no: "+91 98765 43210",
  address: "12 Example Street, City",
  blood_group: "B+",
};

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
export const CARD_WIDTH: Record<Orientation, number> = { landscape: 400, portrait: 260 };

function Header({ school, accent, landscape }: { school: IdCardSchool; accent: string; landscape: boolean }) {
  const address = school.address.trim();
  return (
    <>
      <div
        className={`flex shrink-0 items-center gap-2.5 ${landscape ? "h-[70px] px-3.5" : "h-[78px] px-3"}`}
        style={{ backgroundColor: accent }}
        data-testid="id-card-header"
      >
        {school.logo ? (
          <img
            src={school.logo}
            alt="School logo"
            className={`${landscape ? "size-11" : "size-10"} shrink-0 rounded-full border-2 border-white/90 bg-white object-cover`}
          />
        ) : (
          <div
            className={`${landscape ? "size-11" : "size-10"} flex shrink-0 items-center justify-center rounded-full border-2 border-white/90 bg-amber-600 text-white`}
          >
            <GraduationCap className="size-1/2" />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p
            className={`line-clamp-2 font-heading ${landscape ? "text-[13px]" : "text-[11px]"} leading-[1.15] font-extrabold tracking-wide break-words text-white uppercase`}
            data-testid="id-card-school-name"
          >
            {school.name.trim() || "School Name"}
          </p>
          {address && (
            <p className={`mt-0.5 line-clamp-2 ${landscape ? "text-[9px]" : "text-[8px]"} leading-tight text-white/85`}>{address}</p>
          )}
        </div>
      </div>
      <div className="h-[3px] w-full shrink-0 bg-amber-600" aria-hidden="true" />
    </>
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

function ClassBadge({ text, accent }: { text: string; accent: string }) {
  return (
    <span
      className="inline-block max-w-full truncate rounded border bg-white px-2 py-0.5 text-[10px] font-extrabold"
      style={{ color: accent, borderColor: accent }}
    >
      {text}
    </span>
  );
}

function Details({ school, student, cols }: { school: IdCardSchool; student: IdCardStudent; cols: 1 | 2 }) {
  const short: [string, string][] = (
    [
      ["Roll No", student.roll_no.trim() || "—"],
      ["DOB", student.dob ? formatDate(student.dob) : "—"],
      ["Contact", student.contact_no.trim()],
      ["Blood Group", student.blood_group.trim()],
    ] as [string, string][]
  ).filter(([, v]) => v);
  const address = student.address.trim();
  const label = { color: school.label_color };
  const value = { color: school.value_color };
  return (
    <div className={`grid gap-x-3 gap-y-[3px] ${cols === 2 ? "grid-cols-2" : "grid-cols-1"}`} data-testid="id-card-details">
      {short.map(([l, v]) => (
        <p key={l} className="min-w-0 truncate text-[10.5px] leading-tight font-bold" style={value}>
          <span className="mr-1 text-[7.5px] font-bold tracking-wider uppercase" style={label}>
            {l}
          </span>
          {v}
        </p>
      ))}
      {address && (
        <p className={`line-clamp-2 text-[9.5px] leading-snug ${cols === 2 ? "col-span-2" : ""}`} style={value} data-testid="id-card-address">
          <span className="mr-1 text-[7.5px] font-bold tracking-wider uppercase" style={label}>
            Address
          </span>
          {address}
        </p>
      )}
    </div>
  );
}

function Signature({ school }: { school: IdCardSchool }) {
  return (
    <div className="absolute right-3 bottom-1.5 flex flex-col items-end">
      {school.principal_signature ? (
        <img src={school.principal_signature} alt="Principal signature" className="h-6 max-w-[90px] object-contain" />
      ) : (
        <div className="mb-1 h-5 w-20 border-b border-slate-400" />
      )}
      <p className="max-w-[120px] truncate text-[8px] leading-tight font-bold" style={{ color: school.value_color }}>
        {school.principal_name.trim() || "Principal"}
      </p>
      <p className="text-[6.5px] font-semibold tracking-widest uppercase" style={{ color: school.label_color }}>
        Principal
      </p>
    </div>
  );
}

export function IDCard({ school, student }: { school: IdCardSchool; student: IdCardStudent }) {
  const accent = school.card_color || "#1e3a8a";
  const landscape = school.orientation !== "portrait";
  const name = student.name.trim() || "Student Name";
  const cls = `Class ${student.class_name.trim() || "—"}`;

  return (
    <div
      className={`relative flex ${landscape ? "aspect-[85.6/53.98]" : "aspect-[53.98/85.6]"} w-full select-none flex-col overflow-hidden rounded-xl border border-slate-200 shadow-[0_18px_40px_-12px_rgba(15,23,42,0.35)]`}
      style={{ backgroundColor: school.body_color || "#ffffff" }}
      data-testid={landscape ? "id-card-landscape" : "id-card-portrait"}
    >
      <Header school={school} accent={accent} landscape={landscape} />
      {landscape ? (
        <div className="flex flex-1 gap-3.5 px-3.5 pt-2.5">
          <Photo student={student} accent={accent} className="w-[20%] self-start aspect-[15/19]" />
          <div className="min-w-0 flex-1 space-y-1">
            <p className="truncate font-heading text-[15px] leading-tight font-extrabold tracking-tight" style={{ color: school.value_color }}>
              {name}
            </p>
            <ClassBadge text={cls} accent={accent} />
            <Details school={school} student={student} cols={2} />
          </div>
        </div>
      ) : (
        <div className="flex flex-1 flex-col items-center gap-1 px-3.5 pt-2.5">
          <Photo student={student} accent={accent} className="w-[37%] aspect-[20/24.5]" />
          <p className="w-full truncate text-center font-heading text-[14px] font-extrabold tracking-tight" style={{ color: school.value_color }}>
            {name}
          </p>
          <ClassBadge text={cls} accent={accent} />
          <div className="mt-0.5 w-full">
            <Details school={school} student={student} cols={1} />
          </div>
        </div>
      )}
      <Signature school={school} />
    </div>
  );
}

// Renders the card at its design width, then scales it down to fit narrow containers (phones),
// so the layout is pixel-identical everywhere instead of reflowing and clipping.
export function SizedIDCard({
  school,
  student,
  testId,
  maxWidth,
}: {
  school: IdCardSchool;
  student: IdCardStudent;
  testId?: string;
  maxWidth?: number;
}) {
  const base = CARD_WIDTH[school.orientation];
  const ref = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => setScale(Math.min(1, el.clientWidth / base));
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, [base]);

  const height = base * (school.orientation === "portrait" ? 85.6 / 53.98 : 53.98 / 85.6);
  return (
    <div ref={ref} className="mx-auto w-full" style={{ maxWidth: Math.min(base, maxWidth ?? base) }} data-testid={testId}>
      <div className="relative overflow-hidden" style={{ height: height * scale }}>
        <div className="absolute top-0 left-0" style={{ width: base, transform: `scale(${scale})`, transformOrigin: "top left" }}>
          <IDCard school={school} student={student} />
        </div>
      </div>
    </div>
  );
}
