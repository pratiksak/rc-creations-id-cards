import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { LogOut } from "lucide-react";
import { BrandMark } from "@/components/BrandMark";
import { Button } from "@/components/ui/button";
import { apiGet } from "@/lib/api";
import { endSession } from "@/lib/session";
import type { Me } from "@/lib/types";

export function AdminNavbar() {
  const navigate = useNavigate();
  const { data } = useQuery({
    queryKey: ["me"],
    queryFn: () => apiGet<Me>("/auth/me"),
    retry: false,
    staleTime: 60_000,
  });

  const handleLogout = async () => {
    await endSession();
    navigate("/admin/login", { replace: true });
  };

  return (
    <header className="sticky top-0 z-20 border-b border-amber-600/40 bg-slate-950/95 text-white backdrop-blur">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-3 sm:h-16 sm:px-4">
        <BrandMark />
        <span className="ml-3 hidden rounded-full border border-white/15 px-3 py-0.5 text-[11px] font-semibold tracking-wider text-slate-300 uppercase md:inline">
          Admin console
        </span>
        <div className="ml-auto flex items-center gap-3">
          {data && (
            <span className="hidden text-sm text-slate-300 sm:block" data-testid="admin-username-label">
              Signed in as <span className="font-semibold text-white">{data.username}</span>
            </span>
          )}
          <Button
            size="sm"
            variant="ghost"
            className="text-white transition-colors hover:bg-white/10 hover:text-white"
            data-testid="logout-button"
            aria-label="Logout"
            onClick={handleLogout}
          >
            <LogOut className="size-4" /> <span className="hidden sm:inline">Logout</span>
          </Button>
        </div>
      </div>
      <div className="h-[2px] bg-gradient-to-r from-amber-700 via-amber-400 to-amber-700" aria-hidden="true" />
    </header>
  );
}
