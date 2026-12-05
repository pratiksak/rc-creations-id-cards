import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowRight, Building2, FileDown, Palette, Share2 } from "lucide-react";
import { toast } from "sonner";
import { BrandMark } from "@/components/BrandMark";
import { IDCard } from "@/components/id-card/IDCard";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const DEMO_LANDSCAPE = {
  name: "Springfield Model High School",
  address: "12 Orchard Road, Mumbai 400001",
  logo: null,
  card_color: "#1e3a8a",
  orientation: "landscape" as const,
  principal_name: "Dr. Meenakshi Rao",
  principal_signature: null,
};
const DEMO_PORTRAIT = { ...DEMO_LANDSCAPE, name: "Royal Heritage Academy", card_color: "#7f1d1d", orientation: "portrait" as const };
const STUDENT_A = {
  name: "Ananya Sharma",
  class_name: "10 · A",
  roll_no: "22B451",
  dob: "2010-06-15",
  photo: "https://images.unsplash.com/photo-1578933301026-3e5e901126dc?crop=entropy&cs=srgb&fm=jpg&q=85&w=400",
};
const STUDENT_B = {
  name: "Kabir Verma",
  class_name: "8 · C",
  roll_no: "24C112",
  dob: "2012-11-02",
  photo: "https://images.unsplash.com/photo-1610533289180-9d90161eba40?crop=entropy&cs=srgb&fm=jpg&q=85&w=400",
};

const STEPS = [
  { icon: Building2, title: "Register the school", text: "Name, logo, principal and signature" },
  { icon: Palette, title: "Design the card", text: "Header colour, landscape or portrait" },
  { icon: Share2, title: "Share one link", text: "Students, teachers or parents submit details" },
  { icon: FileDown, title: "Print-ready PDFs", text: "School- or class-wise, standard size on A4" },
];

export default function Home() {
  const navigate = useNavigate();
  const [code, setCode] = useState("");

  const go = () => {
    const trimmed = code.trim().split("/").filter(Boolean).pop() ?? "";
    if (!trimmed) {
      toast.error("Enter the fill link code you received from the school");
      return;
    }
    navigate(`/fill/${encodeURIComponent(trimmed)}`);
  };

  return (
    <div className="relative min-h-svh overflow-hidden bg-slate-950 text-white">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "repeating-linear-gradient(45deg, #d97706 0 1px, transparent 1px 22px), repeating-linear-gradient(-45deg, #d97706 0 1px, transparent 1px 22px)",
        }}
        aria-hidden="true"
      />
      <div className="pointer-events-none absolute -top-40 -right-40 size-[520px] rounded-full bg-blue-900/40 blur-3xl" aria-hidden="true" />

      <header className="relative mx-auto flex max-w-7xl items-center justify-between px-6 py-6">
        <BrandMark />
        <Link to="/admin" className="text-sm font-semibold text-slate-300 transition-colors hover:text-amber-400" data-testid="header-admin-link">
          Admin console →
        </Link>
      </header>

      <main className="relative mx-auto grid max-w-7xl items-center gap-14 px-6 pt-6 pb-20 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <p className="text-xs font-bold tracking-[0.3em] text-amber-400 uppercase" data-testid="home-firm-label">
            RC Creations presents
          </p>
          <h1 className="mt-4 font-display text-5xl leading-[1.05] font-bold tracking-tight sm:text-6xl" data-testid="home-title">
            Distinguished school ID cards,
            <span className="block text-amber-400 italic">crafted from a single link.</span>
          </h1>
          <p className="mt-6 max-w-lg text-base leading-relaxed text-slate-300">
            RC Creations designs each school's card — colour, layout and principal's signature — then shares one secure
            link. Families and staff submit details with a live preview, and the office receives print-ready A4 sheets.
          </p>

          <div className="mt-8 grid max-w-xl gap-3 sm:grid-cols-2">
            {STEPS.map(({ icon: Icon, title, text }, i) => (
              <div key={title} className="flex gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-3 backdrop-blur">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-amber-600/15 text-amber-400">
                  <Icon className="size-4" />
                </span>
                <div>
                  <p className="text-sm font-semibold">
                    <span className="mr-1 text-amber-500">0{i + 1}</span> {title}
                  </p>
                  <p className="text-xs text-slate-400">{text}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to="/admin" data-testid="admin-login-link" className={buttonVariants({ size: "lg", className: "bg-amber-600 hover:bg-amber-700" })}>
              Admin login <ArrowRight className="size-4" />
            </Link>
          </div>

          <div className="mt-8 max-w-md rounded-xl border border-white/10 bg-white/[0.04] p-4">
            <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">Received a school link?</p>
            <div className="mt-2 flex gap-2">
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && go()}
                placeholder="Paste the link or code"
                data-testid="fill-code-input"
                className="border-white/20 bg-white/10 text-white placeholder:text-slate-500"
              />
              <Button variant="secondary" onClick={go} data-testid="go-fill-button">
                Open
              </Button>
            </div>
          </div>
        </div>

        <div className="relative flex min-h-[460px] items-center justify-center" data-testid="home-demo-card">
          <motion.div
            initial={{ opacity: 0, rotate: -8, x: -20 }}
            animate={{ opacity: 1, rotate: -6, x: 0, y: [0, -8, 0] }}
            transition={{ duration: 0.8, y: { duration: 7, repeat: Infinity, ease: "easeInOut" } }}
            className="absolute top-4 left-0 w-[250px] max-w-[60%] sm:left-6"
          >
            <IDCard school={DEMO_PORTRAIT} student={STUDENT_B} />
          </motion.div>
          <motion.div
            initial={{ opacity: 0, rotate: 6, y: 20 }}
            animate={{ opacity: 1, rotate: 3, y: [0, -10, 0] }}
            transition={{ duration: 0.8, delay: 0.15, y: { duration: 6, repeat: Infinity, ease: "easeInOut" } }}
            className="relative z-10 mt-40 ml-auto w-[380px] max-w-[85%]"
          >
            <IDCard school={DEMO_LANDSCAPE} student={STUDENT_A} />
          </motion.div>
        </div>
      </main>

      <footer className="relative border-t border-white/10 py-6 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} RC Creations · School ID Card Studio
      </footer>
    </div>
  );
}
