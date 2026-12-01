import React, { createContext, useContext, useMemo } from "react";
import type { ReactNode } from "react";
import { useAppState } from "../state/AppState";
import type { Screen, UserRole } from "../types";
import {
  canAccessScreen,
  createAuthContext,
  hasPermission,
  type AuthorizationContext,
  type Permission,
  type ResourceScope,
} from "./permissions";

export interface PermissionContextValue {
  context: AuthorizationContext;
  role: UserRole;
  can: (permission: Permission, scope?: ResourceScope) => boolean;
  canAny: (permissions: Permission[], scope?: ResourceScope) => boolean;
  canAccess: (screen: Screen) => boolean;
  isRole: (...roles: UserRole[]) => boolean;
}

const PermissionContext = createContext<PermissionContextValue | null>(null);

export function PermissionProvider({ children }: { children: ReactNode }) {
  const { user, role } = useAppState();

  const value = useMemo<PermissionContextValue>(() => {
    const context = createAuthContext(user, role);
    return {
      context,
      role,
      can: (permission, scope) => hasPermission(context, permission, scope),
      canAny: (permissions, scope) =>
        permissions.some((perm) => hasPermission(context, perm, scope)),
      canAccess: (screen) => canAccessScreen(context, screen),
      isRole: (...roles) => roles.includes(role),
    };
  }, [user, role]);

  return (
    <PermissionContext.Provider value={value}>
      {children}
    </PermissionContext.Provider>
  );
}

export function usePermissions(): PermissionContextValue {
  const ctx = useContext(PermissionContext);
  if (!ctx) {
    throw new Error("usePermissions must be used inside PermissionProvider");
  }
  return ctx;
}
