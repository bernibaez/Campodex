import React from "react";
import type { ReactNode } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { ChartNoAxesColumnIncreasing, DoorOpen, Map, PackageSearch, QrCode, Soup, Sparkles, TentTree } from "lucide-react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useAppState } from "../state/AppState";
import { useCamporeeMode } from "../state/camporeeMode";
import { Button, PageHeader } from "../components/ui";
import type { Screen } from "../types";
import { phaseLabel } from "../services/camporeePhase";
import { camporeeModeService } from "../services/camporeeModeService";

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

/** Aviso en Inicio y Explorar: si estás en el camporee (con accesos), si falta o cómo se activa. */
export function CamporeeModeBanner() {
  const { theme, navigate, role, camporee, user } = useAppState();
  const mode = useCamporeeMode();
  const organizer = role === "organizer";
  if (!mode.loaded && !organizer) return null;
  const demoSim = user.isDemoAccount ? <DemoCamporeeSwitch /> : null;

  if (mode.unlocked) {
    const buttons = organizer
      ? ([
          ["scanner", "Puerta", QrCode],
          ["ranking", "Ranking", ChartNoAxesColumnIncreasing],
          ["map", "Mapa", Map],
        ] as const)
      : ([
          ["map", "Mapa", Map],
          ["ranking", "Ranking", ChartNoAxesColumnIncreasing],
          ["food", "Comidas", Soup],
        ] as const);
    return (
      <Animated.View entering={FadeInDown.duration(220)} style={[styles.banner, { backgroundColor: "#173F2F" }]}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <TentTree size={20} color="#EFC43B" />
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerEyebrow}>
              MODO CAMPOREE ACTIVO · {phaseLabel(mode.phase).toUpperCase()}
            </Text>
            <Text style={styles.bannerTitle} numberOfLines={1}>
              {organizer ? camporee.name : (mode.title ?? camporee.name)}
            </Text>
          </View>
        </View>
        <View style={{ flexDirection: "row", gap: 8 }}>
          {buttons.map(([s, label, Icon]) => (
            <Pressable key={s} onPress={() => navigate(s)} style={styles.bannerBtn}>
              <Icon size={15} color="#F7F8F5" />
              <Text style={{ color: "#F7F8F5", fontWeight: "800", fontSize: 12.5 }}>{label}</Text>
            </Pressable>
          ))}
        </View>
        {demoSim}
      </Animated.View>
    );
  }

  const p = mode.phase;
  const title =
    p.phase === "live"
      ? "Modo camporee apagado"
      : p.phase === "upcoming"
        ? `${camporee.name} · ${phaseLabel(p)}`
        : p.phase === "finished"
          ? `${camporee.name} terminó`
          : "No hay ningún camporee anunciado";
  const body =
    p.phase === "live"
      ? "El camporee está en curso: se activa cuando te escanean en la entrada."
      : p.phase === "upcoming"
        ? `${camporee.datesLabel}. El mapa, el ranking y los puntos se activan cuando empiece el camporee${organizer ? "" : " y te escaneen en la entrada"}.`
        : p.phase === "finished"
          ? "El modo camporee se apagó. Aquí verás el próximo cuando la asociación lo anuncie."
          : "Cuando la asociación anuncie uno, aquí verás la fecha. Hasta entonces nadie está en modo camporee.";

  return (
    <View style={{ gap: 8 }}>
      <Pressable
        onPress={() => navigate(organizer ? "camporees" : "map")}
        style={[styles.offCard, { backgroundColor: theme.surface, borderColor: theme.line }]}
        accessibilityRole="button"
      >
        <TentTree size={18} color={theme.muted} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 13.5, fontWeight: "800", color: theme.ink }}>{title}</Text>
          <Text style={{ fontSize: 12, color: theme.muted, lineHeight: 16 }}>{body}</Text>
        </View>
      </Pressable>
      {demoSim}
    </View>
  );
}

/**
 * Solo cuentas demo (cualquier rol): un botón pone la cuenta en modo camporee
 * para ver cómo funciona sin esperar la fecha real ni pasar por la puerta.
 * Simula un día del camporee y, si no eres organizador, marca tu entrada.
 */
export function DemoCamporeeSwitch() {
  const { camporeePhase, simulateCamporeeDay, theme, user, role, camporee, notify } = useAppState();
  const mode = useCamporeeMode();
  const [busy, setBusy] = React.useState(false);
  if (!user.isDemoAccount) return null;
  const organizer = role === "organizer";
  const on = camporeePhase.simulated && (organizer || mode.inCamp);
  const days = Array.from({ length: camporeePhase.total }, (_, i) => i + 1);

  const presence = (inCamp: boolean) =>
    organizer || !user.uniqueCode
      ? Promise.resolve()
      : camporeeModeService
          .setPresence({ live: false, code: user.uniqueCode, camporeeId: camporee.id, title: camporee.name, inCamp })
          .then(() => undefined);

  const toggle = async () => {
    if (busy) return;
    if (!on && camporeePhase.phase === "none") {
      notify("Primero la organización tiene que anunciar un camporee");
      return;
    }
    setBusy(true);
    try {
      if (on) {
        await presence(false);
        simulateCamporeeDay(null);
      } else {
        simulateCamporeeDay(camporeePhase.simulated ? camporeePhase.day : 1);
        await presence(true);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={[styles.demoClock, { borderColor: theme.line, backgroundColor: theme.surface }]}>
      <Text style={{ fontSize: 11, fontWeight: "800", color: theme.muted }}>DEMOSTRACIÓN · MODO CAMPOREE</Text>
      <Text style={{ fontSize: 12, color: theme.muted, lineHeight: 17 }}>
        {on
          ? "Estás viendo la app como si el camporee estuviera en curso. Cambia de día o vuelve a la fecha real."
          : organizer
            ? "Mira cómo funciona el camporee en curso: puerta, evaluación, ranking y mapa."
            : "Entra al camporee como si te hubieran escaneado en la puerta y mira el mapa, el ranking y las comidas."}
      </Text>
      <Pressable
        onPress={toggle}
        disabled={busy}
        accessibilityRole="button"
        style={[styles.demoBtn, { backgroundColor: on ? theme.bg : theme.secondary, borderColor: on ? theme.line : theme.secondary }]}
      >
        <TentTree size={15} color={on ? theme.ink : "#FFFFFF"} />
        <Text style={{ fontSize: 13, fontWeight: "800", color: on ? theme.ink : "#FFFFFF" }}>
          {on ? "Salir del modo camporee" : "Probar modo camporee"}
        </Text>
      </Pressable>
      {on && (
        <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
          {days.map((d) => (
            <Pressable
              key={d}
              onPress={() => simulateCamporeeDay(d)}
              style={[
                styles.demoChip,
                { backgroundColor: camporeePhase.day === d ? theme.secondary : theme.bg, borderColor: theme.line },
              ]}
            >
              <Text style={{ fontSize: 12, fontWeight: "800", color: camporeePhase.day === d ? "#fff" : theme.ink }}>
                Día {d}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

function CamporeeLocked({ title }: { title: string }) {
  const { theme, navigate, user, role, camporee } = useAppState();
  const mode = useCamporeeMode();
  const p = mode.phase;
  const organizer = role === "organizer";
  const heroText =
    p.phase === "none"
      ? "Tu asociación todavía no ha anunciado ningún camporee. Cuando lo haga, esto se activará durante sus días."
      : p.phase === "upcoming"
        ? `${camporee.name} (${camporee.datesLabel}) todavía no empieza: ${phaseLabel(p).toLowerCase()}. ${organizer ? "Se activará ese día." : "Ese día, en la puerta, un organizador escanea tu credencial y tu app entra en «modo camporee»."}`
        : p.phase === "finished"
          ? `${camporee.name} ya terminó. Se activará de nuevo en el próximo camporee.`
          : "Esto se activa cuando llegas a un camporee. En la puerta, un organizador escanea tu credencial y tu app entra en «modo camporee».";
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
        <Text style={styles.heroText}>{heroText}</Text>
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

      <DemoCamporeeSwitch />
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
  demoClock: { borderWidth: 1, borderRadius: 14, padding: 10, gap: 8 },
  demoBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: 40,
    borderRadius: 12,
    borderWidth: 1,
  },
  demoChip: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  offCard: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 16, borderWidth: 1, borderStyle: "dashed" },
});
