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
  Map,
  ShieldCheck,
  UserRound,
} from "lucide-react-native";
import { StatusBar } from "expo-status-bar";
import Animated, { FadeInDown, FadeOutDown } from "react-native-reanimated";
import { useAppState } from "../state/AppState";
import type { Tab } from "../types";
import { ScreenTransition } from "../components/Motion";
import { AchievementUnlockModal, BrandMark } from "../components/ui";

const NAV_ITEMS: { id: Tab; label: string; icon: typeof Home }[] = [
  { id: "home", label: "Inicio", icon: Home },
  { id: "agenda", label: "Agenda", icon: CalendarDays },
  { id: "map", label: "Mapa", icon: Map },
  { id: "explore", label: "Explorar", icon: Compass },
  { id: "profile", label: "Perfil", icon: UserRound },
];

export function AppShell({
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
    tab,
    role,
    offlineMode,
    unreadNotificationsCount,
    navigate,
    toast,
  } = useAppState();
  const insets = useSafeAreaInsets();

  return (
    <SafeAreaView
      edges={hideTopBar ? ["bottom"] : ["top"]}
      style={[styles.root, { backgroundColor: hideTopBar ? "#0B191F" : theme.bg }]}
    >
      <StatusBar style={hideTopBar || dark ? "light" : "dark"} />

      {!hideTopBar && (
        <View style={[styles.topbar, { backgroundColor: theme.bg }]}>
          <Pressable onPress={() => navigate(role === "organizer" ? "organizer" : "home")}>
            <BrandMark />
          </Pressable>

          <View style={styles.topActions}>
            {role === "organizer" && (
              <Pressable
                onPress={() => navigate("organizer")}
                style={[styles.orgPill, { backgroundColor: theme.secondarySoft }]}
              >
                <ShieldCheck size={13} color={theme.secondary} />
                <Text style={[styles.orgPillText, { color: theme.secondary }]}>Organizador</Text>
              </Pressable>
            )}

            {offlineMode && (
              <Pressable
                onPress={() => navigate("settings")}
                style={[styles.offlinePill, { backgroundColor: theme.accentSoft }]}
              >
                <CloudOff size={13} color={theme.amber} />
                <Text style={[styles.offlinePillText, { color: theme.amber }]}>Offline</Text>
              </Pressable>
            )}

            <Pressable
              onPress={() => navigate("notifications")}
              accessibilityLabel="Notificaciones"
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

      {!hideNav && (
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
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive =
              (id === "home" && (screen === "home" || screen === "organizer")) ||
              screen === id ||
              (tab === id &&
                screen !== "home" &&
                screen !== "organizer" &&
                NAV_ITEMS.every((n) => n.id !== screen));
            return (
              <Pressable
                key={id}
                onPress={() =>
                  navigate(id === "home" && role === "organizer" ? "organizer" : id)
                }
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
      )}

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
  orgPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  orgPillText: {
    fontSize: 11,
    fontWeight: "700",
  },
  offlinePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  offlinePillText: {
    fontSize: 11,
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
