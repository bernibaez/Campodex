import React from "react";
import type { ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { ChartNoAxesColumnIncreasing, DoorOpen, Map, PackageSearch, QrCode, Soup, Sparkles, TentTree } from "lucide-react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useAppState } from "../state/AppState";
import { useCamporeeMode } from "../state/camporeeMode";
import { Button, PageHeader } from "../components/ui";
import type { Screen } from "../types";

const TITLES: Partial<Record<Screen, string>> = {
  map: "Mapa del camporee",
  ranking: "Ranking de clubes",
  food: "Comidas del club",
  lost: "Objetos perdidos",
  "specialty-workshops": "Talleres del camporee",
};

/** Muestra la pantalla solo si está disponible; si es del camporee y no estás dentro, explica cómo activarla. */
export function CamporeeGate({ screen, children }: { screen: Screen; children: ReactNode }) {
  const mode = useCamporeeMode();
  if (mode.allows(screen)) return <>{children}</>;
  return <CamporeeLocked title={TITLES[screen] ?? "Función del camporee"} />;
}

/** Aviso en Inicio y Explorar: si estás en el camporee (con accesos) o cómo se activa. */
export function CamporeeModeBanner() {
  const { theme, navigate, role } = useAppState();
  const mode = useCamporeeMode();
  if (!mode.loaded && role !== "organizer") return null;
  if (mode.inCamp) {
    return (
      <Animated.View entering={FadeInDown.duration(220)} style={[styles.banner, { backgroundColor: "#173F2F" }]}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <TentTree size={20} color="#EFC43B" />
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerEyebrow}>MODO CAMPOREE ACTIVO</Text>
            <Text style={styles.bannerTitle} numberOfLines={1}>
              {mode.title ?? "Estás en el camporee"}
            </Text>
          </View>
        </View>
        <View style={{ flexDirection: "row", gap: 8 }}>
          {([
            ["map", "Mapa", Map],
            ["ranking", "Ranking", ChartNoAxesColumnIncreasing],
            ["food", "Comidas", Soup],
          ] as const).map(([s, label, Icon]) => (
            <Pressable key={s} onPress={() => navigate(s)} style={styles.bannerBtn}>
              <Icon size={15} color="#F7F8F5" />
              <Text style={{ color: "#F7F8F5", fontWeight: "800", fontSize: 12.5 }}>{label}</Text>
            </Pressable>
          ))}
        </View>
      </Animated.View>
    );
  }
  if (role === "organizer") return null;
  return (
    <Pressable
      onPress={() => navigate("map")}
      style={[styles.offCard, { backgroundColor: theme.surface, borderColor: theme.line }]}
      accessibilityRole="button"
    >
      <TentTree size={18} color={theme.muted} />
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 13.5, fontWeight: "800", color: theme.ink }}>Modo camporee apagado</Text>
        <Text style={{ fontSize: 12, color: theme.muted, lineHeight: 16 }}>
          El mapa y el ranking se activan cuando te escanean en la entrada del camporee.
        </Text>
      </View>
    </Pressable>
  );
}

function CamporeeLocked({ title }: { title: string }) {
  const { theme, navigate, user } = useAppState();
  const features = [
    { icon: Map, label: "Mapa del campamento y cómo llegar a cada zona" },
    { icon: ChartNoAxesColumnIncreasing, label: "Ranking de clubes y resultados de los eventos" },
    { icon: Soup, label: "Menú de comidas de tu club" },
    { icon: PackageSearch, label: "Objetos perdidos" },
    { icon: Sparkles, label: "Talleres de especialidades" },
  ];
  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <PageHeader title={title} back />
      <Animated.View entering={FadeInDown.duration(220)} style={styles.hero}>
        <View style={styles.heroIcon}>
          <TentTree size={30} color="#EFC43B" />
        </View>
        <Text style={styles.heroTitle}>Disponible en el camporee</Text>
        <Text style={styles.heroText}>
          Esto se activa cuando llegas a un camporee. En la puerta, un organizador escanea tu credencial y tu app entra en
          «modo camporee».
        </Text>
      </Animated.View>

      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
        <Text style={{ fontSize: 15, fontWeight: "800", color: theme.ink }}>Se activa en el camporee</Text>
        {features.map(({ icon: Icon, label }) => (
          <View key={label} style={styles.row}>
            <Icon size={17} color={theme.secondary} />
            <Text style={{ flex: 1, color: theme.ink, fontSize: 13.5 }}>{label}</Text>
          </View>
        ))}
      </View>

      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
        <View style={styles.row}>
          <DoorOpen size={17} color={theme.secondary} />
          <Text style={{ flex: 1, color: theme.ink, fontSize: 13.5, lineHeight: 19 }}>
            Al llegar, ten lista tu credencial digital para que la escaneen en la entrada.
          </Text>
        </View>
        <Button variant="soft" onPress={() => navigate("credential")}>
          <QrCode size={16} color={theme.secondary} />
          <Text style={{ color: theme.secondary, fontWeight: "800" }}>Abrir mi credencial</Text>
        </Button>
      </View>

      {user.isDemoAccount && (
        <Text style={{ fontSize: 12, color: theme.muted, lineHeight: 17, textAlign: "center" }}>
          En la demo: entra como Organizador › Escanear › Puerta › «Llega al camporee» y escanea a Daniel. Luego vuelve a esta
          cuenta.
        </Text>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 14, paddingBottom: 40 },
  hero: { backgroundColor: "#102C36", borderRadius: 20, padding: 20, gap: 8, alignItems: "center" },
  heroIcon: { width: 60, height: 60, borderRadius: 30, backgroundColor: "rgba(239,196,59,0.14)", alignItems: "center", justifyContent: "center" },
  heroTitle: { color: "#F7F8F5", fontSize: 20, fontWeight: "800", textAlign: "center" },
  heroText: { color: "rgba(247,248,245,0.75)", fontSize: 13.5, lineHeight: 19, textAlign: "center" },
  card: { borderWidth: 1, borderRadius: 18, padding: 14, gap: 12 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  banner: { borderRadius: 18, padding: 14, gap: 12 },
  bannerEyebrow: { color: "#EFC43B", fontSize: 10, fontWeight: "800", letterSpacing: 1 },
  bannerTitle: { color: "#F7F8F5", fontSize: 16, fontWeight: "800" },
  bannerBtn: { flex: 1, flexDirection: "row", gap: 6, alignItems: "center", justifyContent: "center", minHeight: 38, borderRadius: 12, backgroundColor: "rgba(247,248,245,0.12)" },
  offCard: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 16, borderWidth: 1, borderStyle: "dashed" },
});
