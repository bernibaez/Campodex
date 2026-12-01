import React from "react";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Bell,
  CalendarDays,
  CloudOff,
  Compass,
  Home,
  LayoutGrid,
  Map,
  QrCode,
  ShieldCheck,
  UserRound,
  Users,
} from "lucide-react-native";
import { StatusBar } from "expo-status-bar";
import Animated, { FadeInDown, FadeOutDown } from "react-native-reanimated";
import { useAppState } from "../state/AppState";
import { getDefaultHomeForRole, ROLE_LABELS } from "../permissions";
import type { Screen, UserRole } from "../types";
import { ScreenTransition } from "../components/Motion";
import { AchievementUnlockModal, BrandMark } from "../components/ui";

interface NavItem {
  target: Screen;
  label: string;
  icon: typeof Home;
  matches: Screen[];
}

const ROLE_NAV_ITEMS: Record<UserRole, NavItem[]> = {
  organizer: [
    { target: "organizer", label: "Inicio", icon: Home, matches: ["organizer", "home"] },
    { target: "org-events", label: "Eventos", icon: CalendarDays, matches: ["org-events", "agenda"] },
    { target: "scanner", label: "Escanear", icon: QrCode, matches: ["scanner"] },
    {
      target: "org-manage",
      label: "Gestión",
      icon: LayoutGrid,
      matches: ["org-manage", "organizer-roster", "organizer-content", "organizer-eval", "map"],
    },
    { target: "profile", label: "Perfil", icon: UserRound, matches: ["profile", "settings"] },
  ],
  club_director: [
    { target: "director", label: "Inicio", icon: Home, matches: ["director", "home"] },
    {
      target: "director-club",
      label: "Mi club",
      icon: Users,
      matches: ["director-club", "club"],
    },
    { target: "agenda", label: "Agenda", icon: CalendarDays, matches: ["agenda"] },
    {
      target: "director-manage",
      label: "Gestión",
      icon: LayoutGrid,
      matches: ["director-manage", "food", "map", "ranking"],
    },
    { target: "profile", label: "Perfil", icon: UserRound, matches: ["profile", "settings"] },
  ],
  camper: [
    { target: "home", label: "Inicio", icon: Home, matches: ["home"] },
    { target: "agenda", label: "Agenda", icon: CalendarDays, matches: ["agenda"] },
    { target: "map", label: "Mapa", icon: Map, matches: ["map"] },
    {
      target: "explore",
      label: "Explorar",
      icon: Compass,
      matches: [
        "explore",
        "specialties",
        "ranking",
        "passport",
        "master-guide",
        "community",
        "food",
        "devotional",
        "lost",
        "certificates",
        "emergency",
        "club",
      ],
    },
    {
      target: "profile",
      label: "Perfil",
      icon: UserRound,
      matches: ["profile", "credential", "attendance", "settings"],
    },
  ],
};

export function RoleBasedNavigation() {
  const { theme, screen, role, navigate } = useAppState();
  const insets = useSafeAreaInsets();
  const items = ROLE_NAV_ITEMS[role];

  return (
    <View
      style={[
        styles.tabBar,
        {
          backgroundColor: theme.surface,
          borderTopColor: theme.line,
          paddingBottom: Math.max(10, insets.bottom),
        },
      ]}
    >
      {items.map(({ target, label, icon: Icon, matches }) => {
        const isActive = screen === target || matches.includes(screen);
        return (
          <Pressable
            key={target}
            onPress={() => navigate(target)}
            accessibilityLabel={label}
            accessibilityRole="tab"
            accessibilityState={{ selected: isActive }}
            style={styles.tabItem}
          >
            <View style={styles.tabIconWrap}>
              <Icon
                size={20}
                color={isActive ? theme.primary : theme.muted}
                strokeWidth={isActive ? 2.2 : 1.7}
              />
              {isActive && (
                <View style={[styles.activeDot, { backgroundColor: theme.accent }]} />
              )}
            </View>
            <Text
              style={[
                styles.tabLabel,
                {
                  color: isActive ? theme.primary : theme.muted,
                  fontWeight: isActive ? "700" : "500",
                },
              ]}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function RoleBasedLayout({
  children,
  hideNav = false,
  hideTopBar = false,
}: {
  children: ReactNode;
  hideNav?: boolean;
  hideTopBar?: boolean;
}) {
  const {
    theme,
    dark,
    screen,
    role,
    offlineMode,
    offlineQueue,
    unreadNotificationsCount,
    navigate,
    toast,
  } = useAppState();
  const insets = useSafeAreaInsets();
  const pendingSync = offlineQueue.filter((o) => o.status === "pending").length;

  return (
    <SafeAreaView
      edges={hideTopBar ? ["bottom"] : ["top"]}
      style={[styles.root, { backgroundColor: hideTopBar ? "#0B191F" : theme.bg }]}
    >
      <StatusBar style={hideTopBar || dark ? "light" : "dark"} />

      {!hideTopBar && (
        <View style={[styles.topbar, { backgroundColor: theme.bg }]}>
          <Pressable onPress={() => navigate(getDefaultHomeForRole(role))}>
            <BrandMark />
          </Pressable>

          <View style={styles.topActions}>
            {role !== "camper" && (
              <Pressable
                onPress={() => navigate(getDefaultHomeForRole(role))}
                style={[styles.rolePill, { backgroundColor: theme.secondarySoft }]}
              >
                <ShieldCheck size={12} color={theme.secondary} />
                <Text style={[styles.rolePillText, { color: theme.secondary }]}>
                  {role === "organizer" ? "Organizador" : "Director"}
                </Text>
              </Pressable>
            )}

            {(offlineMode || pendingSync > 0) && (
              <Pressable
                onPress={() => navigate("settings")}
                style={[styles.offlinePill, { backgroundColor: theme.accentSoft }]}
              >
                <CloudOff size={12} color={theme.amber} />
                <Text style={[styles.offlinePillText, { color: theme.amber }]}>
                  {offlineMode ? "Offline" : `${pendingSync} pend.`}
                </Text>
              </Pressable>
            )}

            <Pressable
              onPress={() => navigate("notifications")}
              accessibilityLabel={`Notificaciones de ${ROLE_LABELS[role]}`}
              style={[
                styles.bellBtn,
                { backgroundColor: theme.surface, borderColor: theme.line },
              ]}
            >
              <Bell size={18} color={theme.ink} strokeWidth={1.9} />
              {unreadNotificationsCount > 0 && (
                <View style={[styles.badgeDot, { backgroundColor: theme.accent }]}>
                  <Text style={styles.badgeDotText}>
                    {unreadNotificationsCount > 9 ? "9+" : unreadNotificationsCount}
                  </Text>
                </View>
              )}
            </Pressable>
          </View>
        </View>
      )}

      <View style={styles.content}>
        <ScreenTransition screenKey={screen}>{children}</ScreenTransition>
      </View>

      {!hideNav && <RoleBasedNavigation />}

      {toast.length > 0 && (
        <Animated.View
          entering={FadeInDown.duration(180)}
          exiting={FadeOutDown.duration(160)}
          pointerEvents="none"
          style={[styles.toastWrap, { bottom: hideNav ? 28 : 76 + insets.bottom }]}
        >
          <View
            style={[
              styles.toast,
              { backgroundColor: dark ? "#F7F8F5" : "#102C36" },
            ]}
          >
            <Text style={[styles.toastText, { color: dark ? "#102C36" : "#F7F8F5" }]}>
              {toast}
            </Text>
          </View>
        </Animated.View>
      )}

      <AchievementUnlockModal />
    </SafeAreaView>
  );
}

/** Alias retrocompatible */
export const AppShell = RoleBasedLayout;

const styles = StyleSheet.create({
  root: { flex: 1 },
  topbar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  topActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  rolePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  rolePillText: {
    fontSize: 11,
    fontWeight: "700",
  },
  offlinePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 999,
  },
  offlinePillText: {
    fontSize: 10.5,
    fontWeight: "700",
  },
  bellBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeDot: {
    position: "absolute",
    top: 4,
    right: 4,
    minWidth: 15,
    height: 15,
    borderRadius: 8,
    paddingHorizontal: 3,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeDotText: {
    color: "#102C36",
    fontSize: 9,
    fontWeight: "800",
  },
  content: { flex: 1 },
  tabBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 8,
    paddingHorizontal: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    paddingVertical: 2,
  },
  tabIconWrap: {
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
    width: 28,
    height: 24,
  },
  activeDot: {
    position: "absolute",
    top: -3,
    right: 0,
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  tabLabel: {
    fontSize: 10,
    letterSpacing: 0.1,
  },
  toastWrap: {
    position: "absolute",
    left: 20,
    right: 20,
    alignItems: "center",
    zIndex: 100,
  },
  toast: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 12,
  },
  toastText: {
    fontSize: 12.5,
    fontWeight: "600",
    textAlign: "center",
  },
});
