import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ChevronRight, ClipboardList, LayoutDashboard, ShieldCheck, UserPlus } from "lucide-react-native";
import { useAppState } from "../../state/AppState";
import { usePendingRequestCount } from "./ClubRequestsScreen";

/** En el Inicio del director: acceso a lo que solo él tiene, encima de lo del acampante. */
export function DirectorHomeCard() {
  const { user, navigate } = useAppState();
  const pending = usePendingRequestCount();
  const actions = [
    { label: "Panel del club", icon: LayoutDashboard, screen: "director" as const, badge: 0 },
    { label: "Solicitudes", icon: UserPlus, screen: "club-requests" as const, badge: pending },
    { label: "Inscritos camporee", icon: ClipboardList, screen: "camporee-roster" as const, badge: 0 },
  ];
  return (
    <View style={styles.card}>
      <Pressable onPress={() => navigate("director")} style={styles.head}>
        <ShieldCheck size={14} color="#EFC43B" />
        <Text style={styles.eyebrow}>DIRECTOR · {user.clubName.toUpperCase()}</Text>
        <ChevronRight size={16} color="rgba(247,248,245,0.6)" />
      </Pressable>
      <View style={styles.row}>
        {actions.map(({ label, icon: Icon, screen, badge }) => (
          <Pressable key={label} onPress={() => navigate(screen)} style={styles.btn} accessibilityRole="button">
            <View>
              <Icon size={20} color="#EFC43B" />
              {badge > 0 && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{badge}</Text>
                </View>
              )}
            </View>
            <Text style={styles.btnText} numberOfLines={2}>
              {label}
            </Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: "#102C36", borderRadius: 20, padding: 14, gap: 12 },
  head: { flexDirection: "row", alignItems: "center", gap: 6 },
  eyebrow: { flex: 1, color: "#EFC43B", fontSize: 11, fontWeight: "800", letterSpacing: 0.8 },
  row: { flexDirection: "row", gap: 8 },
  btn: {
    flex: 1,
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(247,248,245,0.08)",
    borderRadius: 14,
    paddingVertical: 12,
    paddingHorizontal: 6,
  },
  btnText: { color: "#F7F8F5", fontSize: 11.5, fontWeight: "700", textAlign: "center" },
  badge: {
    position: "absolute",
    top: -6,
    right: -12,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#E5484D",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  badgeText: { color: "#FFFFFF", fontSize: 10.5, fontWeight: "800" },
});
