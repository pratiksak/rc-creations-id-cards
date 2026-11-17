import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { motion } from "motion/react";
import { ArrowRight, Building2, GraduationCap, Printer, Share2 } from "lucide-react";
import { toast } from "sonner";
import { IDCard } from "@/components/id-card/IDCard";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const DEMO_SCHOOL = {
  name: "Springfield Model High School",
  address: "12 Orchard Road, Mumbai 400001",
  logo: null,
};
const DEMO_STUDENT = {
  name: "Ananya Sharma",
  class_name: "10 · A",
  roll_no: "22B451",
  dob: "2010-06-15",
  photo: "https://images.unsplash.com/photo-1544717305-2782549b5136?crop=entropy&cs=srgb&fm=jpg&q=85&w=400",
};

const STEPS = [
  { icon: Building2, text: "Admin adds the school information" },
  { icon: Share2, text: "A private fill link is generated — share it with staff" },
  { icon: Printer, text: "Staff fill student details, preview, then print / save as PDF" },
];

export default function Home() {
  const navigate = useNavigate();
  const [code, setCode] = useState("");

  const go = () => {
    const trimmed = code.trim();
    if (!trimmed) {
      toast.error("Enter the fill link code you received from the school");
      return;
    }
    navigate(`/fill/${encodeURIComponent(trimmed)}`);
  };

  return (
    <div className="min-h-svh bg-slate-950 text-white">
      <div className="mx-auto grid min-h-svh max-w-6xl items-center gap-12 px-4 py-16 lg:grid-cols-2">
        <div>
          <div className="flex items-center gap-2">
            <div className="flex size-10 items-center justify-center rounded-lg bg-amber-600">
              <GraduationCap className="size-6" />
            </div>
            <span className="font-heading text-xl font-extrabold tracking-tight">ScholarPass</span>
          </div>
          <h1 className="mt-8 font-heading text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            Student ID cards,
            <br />
            from a single link.
          </h1>
          <p className="mt-4 max-w-md text-base text-slate-300">
            The admin registers the school and shares a private fill link. Staff submit student
            details, watch the card update live, and print it — or save as PDF — in one click.
          </p>
          <ul className="mt-6 space-y-3">
            {STEPS.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm text-slate-300">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-white/10">
                  <Icon className="size-4 text-amber-400" />
                </span>
                {text}
              </li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              to="/admin"
              data-testid="admin-login-link"
              className={buttonVariants({ size: "lg" })}
            >
              Admin login <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="mt-8 max-w-sm">
            <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
              Have a fill link code?
            </p>
            <div className="mt-2 flex gap-2">
              <Input
                value={code}
                onChange={(e) => setCode(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && go()}
                placeholder="Paste the code from your link"
                data-testid="fill-code-input"
                className="border-white/20 bg-white/10 text-white placeholder:text-slate-500"
              />
              <Button variant="secondary" onClick={go} data-testid="go-fill-button">
                Open
              </Button>
            </div>
          </div>
        </div>
        <div className="flex justify-center lg:justify-end">
          <motion.div
            animate={{ y: [0, -10, 0] }}
            transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
            className="w-[360px] max-w-full"
            data-testid="home-demo-card"
          >
            <IDCard school={DEMO_SCHOOL} student={DEMO_STUDENT} />
          </motion.div>
        </div>
      </div>
    </div>
  );
}
