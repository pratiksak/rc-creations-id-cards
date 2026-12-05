// RC Creations brand mark — used on the landing page, admin navbar and login.
export function BrandMark({ tone = "light", size = "md" }: { tone?: "light" | "dark"; size?: "md" | "lg" }) {
  const box = size === "lg" ? "size-12 text-lg" : "size-9 text-sm";
  const title = size === "lg" ? "text-3xl" : "text-xl";
  return (
    <div className="flex items-center gap-3" data-testid="brand-mark">
      <div
        className={`${box} flex items-center justify-center rounded-md border border-amber-500/70 bg-gradient-to-br from-amber-500 to-amber-700 font-display font-bold tracking-wider text-white shadow-[0_6px_18px_-6px_rgba(217,119,6,0.7)]`}
      >
        RC
      </div>
      <div className="leading-none">
        <p className={`font-display ${title} font-bold tracking-wide ${tone === "light" ? "text-white" : "text-slate-900"}`}>
          RC Creations
        </p>
        <p
          className={`mt-1 text-[10px] font-semibold tracking-[0.25em] uppercase ${tone === "light" ? "text-amber-400" : "text-amber-700"}`}
        >
          School ID Card Studio
        </p>
      </div>
    </div>
  );
}
