"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { AuthProvider, useAuthUser } from "@/components/auth/AuthProvider";

function InventoryShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { user, loadingUser, canManageSpecies } = useAuthUser();

  const handleLogout = () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("refresh_token");
    router.push("/");
  };

  const displayName = user
    ? user.first_name || user.username
    : loadingUser
      ? "Carregando..."
      : "Visitante";

  const displayRole = user
    ? user.roles.length > 0
      ? user.roles.join(" • ")
      : user.is_superuser
        ? "Superusuário"
        : "Usuário"
    : "Acesso Público";

  return (
    <div className="min-h-screen bg-background flex flex-col transition-colors duration-200">
      {/* HEADER CORPORATIVO GLOBAL */}
      <header className="sticky top-0 z-50 w-full border-b border-border bg-card/85 backdrop-blur-md shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Lado Esquerdo - Logotipo e Navegação */}
          <div className="flex items-center space-x-6">
            <Link href="/inventory" className="flex items-center space-x-3 group">
              <span className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center text-primary-foreground font-extrabold text-lg shadow-sm transition-transform group-hover:scale-105">
                C
              </span>
              <div className="flex flex-col">
                <span className="text-md font-bold tracking-tight text-foreground leading-none">
                  Codex Locus
                </span>
                <span className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider mt-0.5">
                  Gestão Arquivística
                </span>
              </div>
            </Link>

            {/* Selo de Status da API */}
            <div className="hidden sm:flex items-center space-x-1.5 px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 text-xs font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>API Conectada</span>
            </div>

            {/* Links de navegação administrativa */}
            <nav className="hidden md:flex items-center space-x-4 pl-4 border-l border-border">
              <Link
                href="/inventory"
                className="text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors"
              >
                Documentos
              </Link>
              {canManageSpecies && (
                <Link
                  href="/inventory/species"
                  className="text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors"
                >
                  Espécies & Metadados
                </Link>
              )}
            </nav>
          </div>

          {/* Lado Direito - Perfil do Servidor e Logout */}
          <div className="flex items-center space-x-4">
            {/* Avatar & Perfil Info */}
            <div className="hidden md:flex flex-col text-right">
              <span className="text-sm font-semibold text-foreground leading-none">
                {displayName}
              </span>
              <span className="text-xs text-muted-foreground mt-0.5">
                {displayRole}
              </span>
            </div>

            {/* Divisor Visual */}
            <div className="hidden md:block w-px h-6 bg-border"></div>

            {/* Botão de Logout */}
            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              className="text-xs font-semibold hover:bg-destructive/10 hover:text-destructive hover:border-destructive/30 transition-all border-border text-muted-foreground bg-background"
            >
              Sair do Sistema
            </Button>
          </div>
        </div>
      </header>

      {/* ÁREA DE CONTEÚDO PRINCIPAL */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  );
}

export default function InventoryLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <AuthProvider>
      <InventoryShell>{children}</InventoryShell>
    </AuthProvider>
  );
}
