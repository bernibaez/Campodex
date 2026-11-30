import React from "react";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";
import { ShieldAlert } from "lucide-react-native";
import { useAppState } from "../state/AppState";
import type { Screen, UserRole } from "../types";
import { Button } from "../components/ui";
import { usePermissions } from "./PermissionProvider";
import {
  getDefaultHomeForRole,
  ROLE_LABELS,
  type Permission,
  type ResourceScope,
} from "./permissions";

export function RoleGuard({
  allow,
  fallback = null,
  children,
}: {
  allow: UserRole[];
  fallback?: ReactNode;
  children: ReactNode;
}) {
  const { role } = usePermissions();
  if (!allow.includes(role)) return <>{fallback}</>;
  return <>{children}</>;
}

export function PermissionGuard({
  permission,
  scope,
  fallback = null,
  children,
}: {
  permission: Permission;
  scope?: ResourceScope;
  fallback?: ReactNode;
  children: ReactNode;
}) {
  const { can } = usePermissions();
  if (!can(permission, scope)) return <>{fallback}</>;
  return <>{children}</>;
}

export function ProtectedRoute({
  screen,
  children,
}: {
  screen: Screen;
  children: ReactNode;
}) {
  const { theme, navigate } = useAppState();
  const { canAccess, role } = usePermissions();

  if (!canAccess(screen)) {
    return (
      <View style={[styles.wrap, { backgroundColor: theme.bg }]}>
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.line },
          ]}
        >
          <View style={[styles.iconBox, { backgroundColor: theme.dangerSoft }]}>
            <ShieldAlert size={24} color={theme.danger} />
          </View>
          <Text style={[styles.title, { color: theme.ink }]}>Acceso restringido</Text>
          <Text style={[styles.desc, { color: theme.muted }]}>
            Tu rol actual ({ROLE_LABELS[role]}) no cuenta con autorización para acceder a este módulo.
          </Text>
          <Button
            fullWidth
            style={{ marginTop: 14 }}
            onPress={() => navigate(getDefaultHomeForRole(role))}
          >
            Volver a mi panel
          </Button>
        </View>
      </View>
    );
  }

  return <>{children}</>;
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  card: {
    width: "100%",
    maxWidth: 340,
    borderRadius: 18,
    borderWidth: 1,
    padding: 22,
    alignItems: "center",
  },
  iconBox: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: "700",
    textAlign: "center",
  },
  desc: {
    fontSize: 13,
    textAlign: "center",
    lineHeight: 19,
    marginTop: 6,
  },
});
