import React, { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import {
  Bell,
  MessageCircle,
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
import { useSocialBadge, useSocialCtx } from "../state/socialNav";
import { classService } from "../services/classService";
import { useCamporeeModeSync } from "../state/camporeeMode";
import { missionService } from "../services/missionService";
import Animated, {
  FadeInDown,
  FadeOutDown,
  useAnimatedStyle,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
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
    { target: "scanner", label: "Escanear", icon: QrCode, matches: ["scanner", "honor-award"] },
    {
      target: "org-manage",
      label: "Gestión",
      icon: LayoutGrid,
      matches: ["org-manage", "organizer-roster", "organizer-content", "organizer-eval", "map", "org-clubs"],
    },
    { target: "profile", label: "Perfil", icon: UserRound, matches: ["profile", "settings"] },
  ],
  // El director tiene todo lo del acampante más «Mi club» con sus funciones de director.
  club_director: [
    { target: "home", label: "Inicio", icon: Home, matches: ["home", "agenda"] },
    {
      target: "director",
      label: "Mi club",
      icon: ShieldCheck,
      matches: [
        "director",
        "director-club",
        "director-manage",
        "club-requests",
        "camporee-roster",
        "club",
        "scanner",
        "honor-award",
      ],
    },
    { target: "social", label: "Social", icon: Users, matches: ["social", "person", "chat"] },
    {
      target: "explore",
      label: "Explorar",
      icon: Compass,
      matches: [
        "explore",
        "ranks",
        "class-card",
        "specialties",
        "specialty-workshops",
        "ranking",
        "passport",
        "master-guide",
        "community",
        "food",
        "map",
        "devotional",
        "lost",
        "certificates",
        "emergency",
      ],
    },
    {
      target: "profile",
      label: "Perfil",
      icon: UserRound,
      matches: ["profile", "credential", "attendance", "settings"],
    },
  ],
  camper: [
    { target: "home", label: "Inicio", icon: Home, matches: ["home"] },
    { target: "agenda", label: "Agenda", icon: CalendarDays, matches: ["agenda"] },
    { target: "social", label: "Social", icon: Users, matches: ["social", "person", "chat"] },
    {
      target: "explore",
      label: "Explorar",
      icon: Compass,
      matches: [
        "explore",
        "ranks",
        "class-card",
        "specialties",
        "specialty-workshops",
        "ranking",
        "passport",
        "master-guide",
        "community",
        "food",
        "map",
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

/** Índice de la pestaña a la que pertenece una pantalla (-1 si no es de la barra). */
export function navIndexFor(role: UserRole, screen: Screen): number {
  return ROLE_NAV_ITEMS[role].findIndex((n) => n.target === screen || n.matches.includes(screen));
}

/**
 * Barra inferior flotante: una píldora de color se desliza hasta la pestaña activa,
 * que muestra su nombre; el ícono rebota levemente al tocarlo.
 */
export function RoleBasedNavigation() {
  const { theme, screen, role, navigate } = useAppState();
  const insets = useSafeAreaInsets();
  const items = ROLE_NAV_ITEMS[role];
  // Mensajes sin leer y solicitudes recibidas: el número va sobre la pestaña Social.
  const social = useSocialBadge();
  const activeIndex = Math.max(0, navIndexFor(role, screen));
  const [barWidth, setBarWidth] = useState(0);
  const slot = barWidth > 0 ? (barWidth - 12) / items.length : 0;
  const x = useSharedValue(0);

  useEffect(() => {
    if (slot > 0) x.value = withSpring(activeIndex * slot, { damping: 18, stiffness: 180, mass: 0.7 });
  }, [activeIndex, slot, x]);

  const pillStyle = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View style={[styles.tabWrap, { paddingBottom: Math.max(12, insets.bottom) }]}>
      <View
        onLayout={(e) => setBarWidth(e.nativeEvent.layout.width)}
        style={[
          styles.tabBar,
          {
            backgroundColor: theme.isDark ? "#132830" : "#0E2026",
            borderColor: theme.isDark ? "rgba(255,255,255,0.08)" : "rgba(14,32,38,0.12)",
            shadowColor: "#081419",
          },
        ]}
      >
        {slot > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[styles.tabPill, { width: slot, backgroundColor: theme.accent }, pillStyle]}
          />
        )}
        {items.map(({ target, label, icon }, i) => (
          <TabButton
            key={target}
            label={label}
            icon={icon}
            active={i === activeIndex && navIndexFor(role, screen) >= 0}
            badge={target === "social" ? social.total : 0}
            badgeLabel={
              target === "social" && social.total > 0
                ? `${social.unread} mensajes sin leer, ${social.requests} solicitudes`
                : undefined
            }
            onPress={() => navigate(target)}
          />
        ))}
      </View>
    </View>
  );
}

function TabButton({
  label,
  icon: Icon,
  active,
  onPress,
  badge = 0,
  badgeLabel,
}: {
  label: string;
  icon: typeof Home;
  active: boolean;
  onPress: () => void;
  badge?: number;
  badgeLabel?: string;
}) {
  const { theme } = useAppState();
  const scale = useSharedValue(1);
  const iconStyle = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return (
    <Pressable
      onPress={() => {
        scale.value = withSequence(withTiming(0.84, { duration: 85 }), withSpring(1, { damping: 9, stiffness: 260 }));
        onPress();
      }}
      accessibilityLabel={badgeLabel ? `${label}, ${badgeLabel}` : label}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      style={styles.tabItem}
    >
      <Animated.View style={iconStyle}>
        <Icon
          size={19}
          color={active ? "#0E2026" : "rgba(255,255,255,0.62)"}
          strokeWidth={active ? 2.3 : 1.8}
        />
        {badge > 0 && (
          <View
            style={[
              styles.badgeDot,
              styles.tabBadge,
              {
                backgroundColor: active ? "#0E2026" : theme.accent,
                borderColor: active ? theme.accent : "#0E2026",
              },
            ]}
          >
            <Text style={[styles.badgeDotText, active && { color: "#FFFFFF" }]}>
              {badge > 9 ? "9+" : badge}
            </Text>
          </View>
        )}
      </Animated.View>
      <Text
        numberOfLines={1}
        style={[
          styles.tabLabel,
          {
            color: active ? "#0E2026" : "rgba(255,255,255,0.58)",
            fontWeight: active ? "800" : "500",
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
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
  // Celulares angostos (≤ 360 px): la etiqueta del rol se reduce al ícono para que quepan los botones.
  const { width } = useWindowDimensions();
  const narrow = width <= 360;
  const {
    theme,
    user,
    dark,
    screen,
    role,
    offlineMode,
    offlineQueue,
    unreadNotificationsCount,
    navigate,
    toast,
    notify,
  } = useAppState();
  const insets = useSafeAreaInsets();
  useCamporeeModeSync();
  // Si en el registro eligió clase y fotos de evidencia, se suben al entrar.
  const socialCtx = useSocialCtx();
  const hasSocialTab = ROLE_NAV_ITEMS[role].some((i) => i.target === "social");
  const social = useSocialBadge();
  useEffect(() => {
    classService.flushPending(socialCtx, user.email);
  }, [socialCtx, user.email]);
  // Aviso cuando se cumple una misión diaria.
  useEffect(() => missionService.onChange((c) => c && notify(`Misión cumplida · +${c.xp} XP`)), [notify]);
  const pendingSync = offlineQueue.filter((o) => o.status === "pending").length;

  // Dirección del deslizamiento: hacia la derecha si la nueva pestaña está a la derecha,
  // y "entrar" desde la derecha al abrir una pantalla de detalle.
  const prevScreen = useRef(screen);
  const direction = useRef<"forward" | "back">("forward");
  if (prevScreen.current !== screen) {
    const from = navIndexFor(role, prevScreen.current);
    const to = navIndexFor(role, screen);
    direction.current = from >= 0 && to >= 0 && to < from ? "back" : "forward";
    prevScreen.current = screen;
  }

  return (
    <SafeAreaView
      edges={hideTopBar ? ["bottom"] : ["top"]}
      style={[styles.root, { backgroundColor: hideTopBar ? "#0B191F" : theme.bg }]}
    >
      <StatusBar style={hideTopBar || dark ? "light" : "dark"} />

      {!hideTopBar && (
        <View style={[styles.topbar, { backgroundColor: theme.bg, borderBottomColor: theme.line }, narrow && { paddingHorizontal: 14 }]}>
          <Pressable onPress={() => navigate(getDefaultHomeForRole(role))}>
            <BrandMark />
          </Pressable>

          <View style={styles.topActions}>
            {role !== "camper" && (
              <Pressable
                onPress={() => navigate(getDefaultHomeForRole(role))}
                accessibilityLabel={role === "organizer" ? "Organizador" : "Director"}
                style={[styles.rolePill, { backgroundColor: theme.secondarySoft }]}
              >
                <ShieldCheck size={12} color={theme.secondary} />
                {!narrow && (
                  <Text style={[styles.rolePillText, { color: theme.secondary }]}>
                    {role === "organizer" ? "Organizador" : "Director"}
                  </Text>
                )}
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

            {/* Solo para roles sin pestaña Social abajo (organizador); los demás ven el aviso en la barra inferior. */}
            {!hasSocialTab && screen !== "social" && (
              <Pressable
                onPress={() => navigate("social")}
                accessibilityLabel={social.total ? `Mensajes, ${social.total} sin ver` : "Mensajes"}
                style={[styles.bellBtn, { backgroundColor: theme.surface2, borderColor: "transparent" }]}
              >
                <MessageCircle size={18} color={theme.ink} strokeWidth={1.9} />
                {social.total > 0 && (
                  <View style={[styles.badgeDot, { backgroundColor: theme.accent }]}>
                    <Text style={styles.badgeDotText}>{social.total > 9 ? "9+" : social.total}</Text>
                  </View>
                )}
              </Pressable>
            )}

            <Pressable
              onPress={() => navigate("notifications")}
              accessibilityLabel={`Notificaciones de ${ROLE_LABELS[role]}`}
              style={[
                styles.bellBtn,
                { backgroundColor: theme.surface2, borderColor: "transparent" },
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
        <ScreenTransition screenKey={screen} direction={direction.current}>
          {children}
        </ScreenTransition>
      </View>

      {!hideNav && <RoleBasedNavigation />}

      {toast.length > 0 && (
        <Animated.View
          entering={FadeInDown.duration(180)}
          exiting={FadeOutDown.duration(160)}
          pointerEvents="none"
          style={[styles.toastWrap, { bottom: hideNav ? 28 : 92 + insets.bottom }]}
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
    paddingVertical: 11,
    borderBottomWidth: StyleSheet.hairlineWidth,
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
  tabBadge: { top: -7, right: -11, borderWidth: 1.5 },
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
  tabWrap: { paddingHorizontal: 18, paddingTop: 6 },
  tabBar: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 6,
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.22,
    shadowRadius: 24,
    elevation: 12,
  },
  tabPill: {
    position: "absolute",
    left: 6,
    top: 6,
    bottom: 6,
    borderRadius: 999,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    paddingVertical: 8,
    borderRadius: 999,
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
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 999,
  },
  toastText: {
    fontSize: 12.5,
    fontWeight: "600",
    textAlign: "center",
  },
});
