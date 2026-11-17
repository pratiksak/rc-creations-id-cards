import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { GraduationCap, LogOut } from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
    <header className="sticky top-0 z-20 border-b border-blue-950/40 bg-blue-900 text-white">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
        <div className="flex items-center gap-2">
          <div className="flex size-8 items-center justify-center rounded-md bg-amber-600">
            <GraduationCap className="size-5" />
          </div>
          <span className="font-heading text-lg font-extrabold tracking-tight">ScholarPass</span>
        </div>
        <Badge variant="outline" className="ml-2 hidden border-white/30 text-blue-100 sm:inline-flex">
          Admin console
        </Badge>
        <div className="ml-auto flex items-center gap-2">
          {data && (
            <span className="hidden text-sm text-blue-200 sm:block" data-testid="admin-username-label">
              {data.username}
            </span>
          )}
          <Button
            size="sm"
            variant="ghost"
            className="text-white hover:bg-white/10 hover:text-white"
            data-testid="logout-button"
            onClick={handleLogout}
          >
            <LogOut className="size-4" /> Logout
          </Button>
        </div>
      </div>
    </header>
  );
}
