import React, { useEffect, useState } from "react";
import { Pressable, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import {
  CalendarDays,
  ChartNoAxesColumnIncreasing,
  ClipboardCheck,
  Lock,
  Map,
  QrCode,
  Soup,
  Sparkles,
  TentTree,
} from "lucide-react-native";
import { useAppState } from "../../state/AppState";
import { Button } from "../../components/ui";
import { phaseLabel } from "../../services/camporeePhase";
import { DemoCamporeeSwitch } from "../CamporeeGate";
import type { Screen } from "../../types";

/** «2027-07-16» → «16/07/2027». */
const isoToDmy = (iso: string) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "";
};
/** «16/07/2027» → «2027-07-16» (o null si no es una fecha real). */
const dmyToIso = (dmy: string): string | null => {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(dmy.trim());
  if (!m) return null;
  const iso = `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  const d = new Date(`${iso}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== iso ? null : iso;
};
/** Mientras se escribe: agrega las barras solas (16072027 → 16/07/2027). */
const maskDmy = (raw: string) => {
  const digits = raw.replace(/\D/g, "").slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join("/");
};

const DAY_OPTIONS = [1, 2, 3, 4, 5, 6, 7];

/**
 * Organizador: anunciar el camporee de la asociación, fijar sus fechas (que deciden
 * cuándo existe el modo camporee) y entrar a las funciones del camporee.
 */
export function CamporeeSettingsPanel() {
  const { theme, camporee, camporeePhase, updateCamporeeInfo, saveCamporeeSchedule, navigate, user } = useAppState();
  const announced = camporee.announced !== false;

  const [name, setName] = useState(announced ? camporee.name : "");
  const [motto, setMotto] = useState(announced ? camporee.motto : "");
  const [venue, setVenue] = useState(announced ? camporee.location : "");
  const [start, setStart] = useState(announced ? isoToDmy(camporee.startIso) : "");
  const [days, setDays] = useState(announced ? camporee.totalDays : 4);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Si el camporee cambia (otra cuenta, recarga), el formulario lo sigue.
  useEffect(() => {
    if (camporee.announced === false) return;
    setName(camporee.name);
    setMotto(camporee.motto);
    setVenue(camporee.location);
    setStart(isoToDmy(camporee.startIso));
    setDays(camporee.totalDays);
  }, [camporee.id, camporee.announced, camporee.name, camporee.motto, camporee.location, camporee.startIso, camporee.totalDays]);

  const live = camporeePhase.phase === "live";
  const status = phaseLabel(camporeePhase, announced ? camporee.datesLabel : undefined);

  const save = async () => {
    setError("");
    const iso = dmyToIso(start);
    if (!name.trim()) return setError("Escribe el nombre del camporee.");
    if (!iso) return setError("Escribe la fecha de inicio como DD/MM/AAAA.");
    setSaving(true);
    const res = await saveCamporeeSchedule({ name, motto, venue, startDate: iso, totalDays: days });
    setSaving(false);
    if (!res.ok) setError(res.error ?? "No se pudo guardar.");
  };

  const tools: { screen: Screen; label: string; icon: typeof Map }[] = [
    { screen: "scanner", label: "Puerta", icon: QrCode },
    { screen: "organizer-eval", label: "Evaluar", icon: ClipboardCheck },
    { screen: "ranking", label: "Ranking", icon: ChartNoAxesColumnIncreasing },
    { screen: "map", label: "Mapa", icon: Map },
    { screen: "food", label: "Comidas", icon: Soup },
    { screen: "specialty-workshops", label: "Talleres", icon: Sparkles },
  ];

  return (
    <View style={{ gap: 14 }}>
      {/* Estado: decide si hay modo camporee */}
      <View style={[styles.status, { backgroundColor: live ? "#173F2F" : theme.surface, borderColor: live ? "#173F2F" : theme.line }]}>
        <TentTree size={20} color={live ? "#EFC43B" : theme.muted} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 10.5, fontWeight: "800", letterSpacing: 0.8, color: live ? "#EFC43B" : theme.muted }}>
            {live ? "MODO CAMPOREE ACTIVO" : announced ? "CAMPOREE ANUNCIADO" : "SIN CAMPOREE ANUNCIADO"}
          </Text>
          <Text style={{ fontSize: 14, fontWeight: "800", color: live ? "#F7F8F5" : theme.ink }} numberOfLines={2}>
            {announced ? `${camporee.name} · ${status}` : "Anuncia el próximo camporee de tu asociación"}
          </Text>
        </View>
      </View>

      {/* Datos y fechas */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
        <View style={styles.titleRow}>
          <CalendarDays size={16} color={theme.secondary} />
          <Text style={[styles.title, { color: theme.ink }]}>{announced ? "Datos y fechas del camporee" : "Anunciar camporee"}</Text>
        </View>
        <Text style={{ fontSize: 12, color: theme.muted, lineHeight: 17 }}>
          Las fechas deciden cuándo se activa el modo camporee: mapa, ranking, puntos y puerta solo funcionan esos días.
        </Text>

        <Text style={[styles.label, { color: theme.muted }]}>Nombre</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Ej. Camporee de Conquistadores 2027"
          placeholderTextColor={theme.muted}
          style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink }]}
        />
        <Text style={[styles.label, { color: theme.muted }]}>Lema</Text>
        <TextInput
          value={motto}
          onChangeText={setMotto}
          placeholder="Lema oficial"
          placeholderTextColor={theme.muted}
          style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink }]}
        />
        <Text style={[styles.label, { color: theme.muted }]}>Lugar</Text>
        <TextInput
          value={venue}
          onChangeText={setVenue}
          placeholder="Campamento, ciudad"
          placeholderTextColor={theme.muted}
          style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink }]}
        />
        <Text style={[styles.label, { color: theme.muted }]}>Fecha de inicio</Text>
        <TextInput
          value={start}
          onChangeText={(t) => setStart(maskDmy(t))}
          placeholder="DD/MM/AAAA"
          keyboardType="number-pad"
          maxLength={10}
          placeholderTextColor={theme.muted}
          style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink }]}
        />
        <Text style={[styles.label, { color: theme.muted }]}>Duración</Text>
        <View style={styles.chips}>
          {DAY_OPTIONS.map((d) => {
            const on = days === d;
            return (
              <Pressable
                key={d}
                onPress={() => setDays(d)}
                accessibilityRole="button"
                accessibilityState={{ selected: on }}
                style={[styles.chip, { backgroundColor: on ? theme.secondary : theme.bg, borderColor: on ? theme.secondary : theme.line }]}
              >
                <Text style={{ fontSize: 12.5, fontWeight: "800", color: on ? "#FFFFFF" : theme.ink }}>
                  {d} {d === 1 ? "día" : "días"}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {error ? <Text style={{ color: theme.danger, fontSize: 12.5, fontWeight: "600" }}>{error}</Text> : null}
        <Button fullWidth onPress={save} disabled={saving}>
          {saving ? "Guardando…" : announced ? "Guardar datos y fechas" : "Anunciar camporee"}
        </Button>

        {announced && (
          <View style={styles.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 13.5, fontWeight: "600", color: theme.ink }}>Inscripciones abiertas</Text>
              <Text style={{ fontSize: 11.5, color: theme.muted }}>Los directores pueden inscribir su club</Text>
            </View>
            <Switch
              value={Boolean(camporee.registrationsOpen)}
              onValueChange={(v) => {
                updateCamporeeInfo({ registrationsOpen: v });
              }}
            />
          </View>
        )}
      </View>

      {/* Funciones del modo camporee */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
        <View style={styles.titleRow}>
          <TentTree size={16} color={theme.secondary} />
          <Text style={[styles.title, { color: theme.ink }]}>Modo camporee</Text>
        </View>
        <Text style={{ fontSize: 12, color: theme.muted, lineHeight: 17 }}>
          {live
            ? "El camporee está en curso: estas funciones están activas para ti y para quienes entraron por la puerta."
            : "Se activan solas el día que empieza el camporee. Antes puedes preparar el mapa, las comidas y los talleres."}
        </Text>
        <View style={styles.tools}>
          {tools.map(({ screen, label, icon: Icon }) => {
            const locked = !live && (screen === "organizer-eval" || screen === "ranking");
            return (
              <Pressable
                key={screen}
                onPress={() => navigate(screen)}
                accessibilityRole="button"
                accessibilityLabel={locked ? `${label} (se activa con el camporee)` : label}
                style={[styles.tool, { backgroundColor: theme.bg, borderColor: theme.line, opacity: locked ? 0.55 : 1 }]}
              >
                {locked ? <Lock size={15} color={theme.muted} /> : <Icon size={16} color={theme.secondary} />}
                <Text numberOfLines={1} style={{ fontSize: 11.5, fontWeight: "700", color: theme.ink }}>
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {user.isDemoAccount && <DemoCamporeeSwitch />}
    </View>
  );
}

const styles = StyleSheet.create({
  status: { flexDirection: "row", alignItems: "center", gap: 12, padding: 14, borderRadius: 16, borderWidth: 1 },
  card: { borderRadius: 14, borderWidth: 1, padding: 14, gap: 8 },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  title: { fontSize: 14.5, fontWeight: "700" },
  label: { fontSize: 11.5, fontWeight: "700", marginTop: 4 },
  input: { minHeight: 42, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, fontSize: 13.5 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: 999, borderWidth: 1 },
  switchRow: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 6 },
  tools: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  tool: {
    flexGrow: 1,
    flexBasis: "30%",
    minHeight: 58,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
  },
});
