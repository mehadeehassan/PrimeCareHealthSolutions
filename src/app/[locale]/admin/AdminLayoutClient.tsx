"use client";

import { type ReactNode, useEffect } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { AuthProvider, useAuth } from "@/components/auth-provider";
import { AdminShell } from "@/components/admin/AdminShell";
import { LoadingState } from "@/components/shared/States";

export default function AdminLayoutClient({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <AdminLayoutContent>{children}</AdminLayoutContent>
    </AuthProvider>
  );
}

function AdminLayoutContent({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const isLoginPage =
    pathname.endsWith("/admin/login") || pathname.endsWith("/admin/login/");

  useEffect(() => {
    if (!isLoading && !user && !isLoginPage) {
      router.replace("/admin/login");
    }
  }, [isLoading, user, isLoginPage, router]);

  if (isLoginPage) return <>{children}</>;

  if (isLoading || !user) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <LoadingState />
      </div>
    );
  }

  return <AdminShell>{children}</AdminShell>;
}
