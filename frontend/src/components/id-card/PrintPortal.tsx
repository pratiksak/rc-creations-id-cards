import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { IDCard, type IdCardSchool, type IdCardStudent } from "./IDCard";

interface PrintPortalProps {
  school: IdCardSchool;
  student: IdCardStudent | null;
  onDone: () => void;
}

// Renders the card into #print-root (invisible on screen). While printing, the
// @media print rules in index.css hide the whole app and show only this card.
export function PrintPortal({ school, student, onDone }: PrintPortalProps) {
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    if (!student) return;
    const timer = window.setTimeout(() => window.print(), 150);
    // Safety net for browsers that never fire afterprint (headless, some webviews).
    const fallback = window.setTimeout(() => doneRef.current(), 15_000);
    const handleAfterPrint = () => doneRef.current();
    window.addEventListener("afterprint", handleAfterPrint);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(fallback);
      window.removeEventListener("afterprint", handleAfterPrint);
    };
  }, [student]);

  if (!student) return null;
  return createPortal(
    <div id="printable-id-card" className="w-[360px]">
      <IDCard school={school} student={student} />
    </div>,
    document.getElementById("print-root")!,
  );
}
