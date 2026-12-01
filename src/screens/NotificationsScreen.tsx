import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  AlertTriangle,
  Bell,
  CalendarClock,
  CheckCheck,
  Megaphone,
  Trophy,
} from "lucide-react-native";
import { useAppState } from "../state/AppState";
import type { NotificationCategory } from "../types";
import { Button, Chip, PageHeader } from "../components/ui";

const CATS: ("Todas" | NotificationCategory)[] = [
  "Todas",
  "Horario",
  "Recordatorio",
  "Comunicado",
  "Resultado",
  "Alerta",
];

function NotifIcon({ cat, color }: { cat: NotificationCategory; color: string }) {
  switch (cat) {
    case "Horario":
      return <CalendarClock size={17} color={color} />;
    case "Resultado":
      return <Trophy size={17} color={color} />;
    case "Comunicado":
      return <Megaphone size={17} color={color} />;
    case "Alerta":
      return <AlertTriangle size={17} color={color} />;
    default:
      return <Bell size={17} color={color} />;
  }
}

export function NotificationsScreen() {
  const {
    theme,
    roleNotifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
    navigate,
  } = useAppState();
  const [filter, setFilter] = useState<"Todas" | NotificationCategory>("Todas");

  const filtered = useMemo(
    () => roleNotifications.filter((n) => filter === "Todas" || n.category === filter),
    [roleNotifications, filter],
  );

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <PageHeader
        title="Notificaciones"
        subtitle={
          unreadNotificationsCount > 0
            ? `${unreadNotificationsCount} sin leer`
            : "Estás al día"
        }
        back
        action={
          unreadNotificationsCount > 0 ? (
            <Button size="sm" variant="ghost" onPress={markAllNotificationsRead}>
              <CheckCheck size={15} color={theme.natural} />
              <Text style={{ fontSize: 12, fontWeight: "700", color: theme.natural }}>
                Leer todo
              </Text>
            </Button>
          ) : undefined
        }
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {CATS.map((c) => (
          <Chip key={c} label={c} active={filter === c} onPress={() => setFilter(c)} />
        ))}
      </ScrollView>

      <View style={{ gap: 10 }}>
        {filtered.map((n) => {
          const isAlert = n.important || n.category === "Alerta";
          const iconBg = isAlert
            ? theme.dangerSoft
            : !n.read
              ? theme.accentSoft
              : theme.bg;
          const iconColor = isAlert ? theme.danger : !n.read ? theme.amber : theme.muted;
          return (
            <Pressable
              key={n.id}
              onPress={() => {
                markNotificationRead(n.id);
                if (n.targetScreen) navigate(n.targetScreen);
              }}
              style={[
                styles.row,
                {
                  backgroundColor: theme.surface,
                  borderColor: !n.read ? theme.primary : theme.line,
                  opacity: n.read ? 0.78 : 1,
                },
              ]}
            >
              <View style={[styles.iconBox, { backgroundColor: iconBg }]}>
                <NotifIcon cat={n.category} color={iconColor} />
              </View>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <Text style={{ fontSize: 10, fontWeight: "700", color: theme.secondary }}>
                    {n.category.toUpperCase()}
                  </Text>
                  <Text style={{ fontSize: 11, color: theme.muted }}>{n.timeAgo}</Text>
                </View>
                <Text style={{ fontSize: 14, fontWeight: "700", color: theme.ink, marginTop: 2 }}>
                  {n.title}
                </Text>
                <Text style={{ fontSize: 12, color: theme.muted, marginTop: 3, lineHeight: 17 }}>
                  {n.body}
                </Text>
              </View>
              {!n.read && <View style={[styles.unreadDot, { backgroundColor: theme.accent }]} />}
            </Pressable>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 14, paddingBottom: 32 },
  row: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    padding: 13,
  },
  iconBox: { width: 36, height: 36, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  unreadDot: { width: 8, height: 8, borderRadius: 4, marginTop: 6 },
});
