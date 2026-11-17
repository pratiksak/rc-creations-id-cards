import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { GraduationCap, KeyRound, Sparkles, User } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError, apiGet, apiPost } from "@/lib/api";
import { beginSession } from "@/lib/session";
import type { Me } from "@/lib/types";

export default function AdminLogin() {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");

  const meQuery = useQuery({
    queryKey: ["me"],
    queryFn: () => apiGet<Me>("/auth/me"),
    retry: false,
  });

  const login = useMutation({
    mutationFn: (creds: { username: string; password: string }) => apiPost<Me>("/auth/login", creds),
    onSuccess: async (me) => {
      await beginSession();
      toast.success(`Welcome back, ${me.username}`);
      navigate("/admin", { replace: true });
    },
    onError: (error) => {
      if (error instanceof ApiError && error.status === 401) {
        toast.error("Invalid username or password");
      } else {
        toast.error("Could not sign in — please try again");
      }
    },
  });

  if (meQuery.data) {
    return <Navigate to="/admin" replace />;
  }

  const submit = (u: string, p: string) => {
    if (!u.trim() || !p) {
      toast.error("Enter username and password");
      return;
    }
    login.mutate({ username: u.trim(), password: p });
  };

  return (
    <div className="flex min-h-svh items-center justify-center bg-slate-950 px-4 py-10">
      <Card className="w-full max-w-md overflow-hidden border-slate-200/10 bg-white">
        <div className="flex flex-col items-center gap-2 bg-blue-900 px-6 py-8 text-white">
          <div className="flex size-14 items-center justify-center rounded-full border-2 border-amber-500 bg-blue-950">
            <GraduationCap className="size-7 text-amber-400" />
          </div>
          <h1 className="font-heading text-xl font-extrabold tracking-tight">ScholarPass</h1>
          <p className="text-xs text-blue-300">Admin sign in — manage schools and ID cards</p>
        </div>
        <CardContent className="pt-6">
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              submit(username, password);
            }}
          >
            <div className="space-y-2">
              <Label htmlFor="login-username-input">Username</Label>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id="login-username-input"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin"
                  autoComplete="username"
                  className="pl-9"
                  data-testid="login-username-input"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="login-password-input">Password</Label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
                <Input
                  id="login-password-input"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className="pl-9"
                  data-testid="login-password-input"
                />
              </div>
            </div>
            <Button
              type="submit"
              className="w-full"
              size="lg"
              disabled={login.isPending}
              data-testid="login-submit-button"
            >
              {login.isPending ? "Signing in…" : "Sign in"}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              size="lg"
              data-testid="demo-credentials-button"
              onClick={() => {
                setUsername("admin");
                setPassword("admin123");
                submit("admin", "admin123");
              }}
            >
              <Sparkles className="size-4 text-amber-600" /> Use demo credentials (admin / admin123)
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
