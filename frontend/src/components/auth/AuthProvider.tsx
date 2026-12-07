"use client";

import * as React from "react";
import { api, CurrentUser } from "@/lib/api";

interface AuthContextValue {
  user: CurrentUser | null;
  loadingUser: boolean;
  hasPermission: (perm: string) => boolean;
  hasRole: (role: string) => boolean;
  canAddDocument: boolean;
  canEditDocument: boolean;
  canDeleteDocument: boolean;
  canHomologate: boolean;
  canChangeAccessLevel: boolean;
  canManageSpecies: boolean;
  refreshUser: () => Promise<void>;
}

const AuthContext = React.createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = React.useState<CurrentUser | null>(null);
  const [loadingUser, setLoadingUser] = React.useState(true);

  const fetchUser = React.useCallback(async () => {
    const token =
      typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
    if (!token) {
      await Promise.resolve();
      setUser(null);
      setLoadingUser(false);
      return;
    }
    try {
      const response = await api.get<CurrentUser>("api/accounts/me/");
      setUser(response.data);
    } catch {
      setUser(null);
    } finally {
      setLoadingUser(false);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    const load = async () => {
      const token =
        typeof window !== "undefined" ? localStorage.getItem("access_token") : null;
      if (!token) {
        if (active) {
          setUser(null);
          setLoadingUser(false);
        }
        return;
      }
      try {
        const response = await api.get<CurrentUser>("api/accounts/me/");
        if (active) setUser(response.data);
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setLoadingUser(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const hasPermission = React.useCallback(
    (perm: string) => {
      if (!user) return false;
      if (user.is_superuser) return true;
      return user.permissions.includes(perm);
    },
    [user]
  );

  const hasRole = React.useCallback(
    (role: string) => {
      if (!user) return false;
      if (user.is_superuser) return true;
      return user.roles.includes(role);
    },
    [user]
  );

  const value: AuthContextValue = React.useMemo(
    () => ({
      user,
      loadingUser,
      hasPermission,
      hasRole,
      canAddDocument: hasPermission("inventory.add_document"),
      canEditDocument: hasPermission("inventory.change_document"),
      canDeleteDocument: hasPermission("inventory.delete_document"),
      canHomologate: hasPermission("inventory.can_homologate_document"),
      canChangeAccessLevel: hasPermission("inventory.can_change_access_level"),
      canManageSpecies: Boolean(
        user?.is_superuser ||
          user?.is_staff ||
          hasPermission("inventory.add_documentspecies") ||
          hasPermission("inventory.change_documentspecies")
      ),
      refreshUser: fetchUser,
    }),
    [user, loadingUser, hasPermission, hasRole, fetchUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthUser() {
  const context = React.useContext(AuthContext);
  if (!context) {
    throw new Error("useAuthUser deve ser usado dentro de AuthProvider");
  }
  return context;
}
