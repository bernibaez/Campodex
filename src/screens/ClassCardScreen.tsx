import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Alert, Image, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { CheckSquare2, Clock, RefreshCw, ShieldAlert, ShieldCheck, Square } from "lucide-react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useAppState } from "../state/AppState";
import { Button, PageHeader } from "../components/ui";
import { ClassBadge } from "../components/ClassBadge";
import { ClassPicker, EvidencePicker, STATUS_LABEL, type DraftEvidence } from "../components/ClassUI";
import { classById, itemKey, previousClasses, totalItems, type ClassId } from "../data/clasesProgresivas";
import { classService, type ClassState } from "../services/classService";
import { useSocialCtx } from "../state/socialNav";

/** Estado de la clase del usuario, recargado cuando cambia. */
export function useMyClass() {
  const ctx = useSocialCtx();
  const [state, setState] = useState<ClassState | null>(null);
  const reload = useCallback(() => {
    classService.load(ctx).then(setState).catch(() => setState({ enrollment: null, progress: {} }));
  }, [ctx]);
  useEffect(() => {
    reload();
    return classService.onChange(reload);
  }, [reload]);
  return { ctx, state, setState };
}

function confirm(title: string, message: string, ok: () => void) {
  if (Platform.OS === "web") {
    // eslint-disable-next-line no-alert
    if (typeof window !== "undefined" && window.confirm(`${title}\n\n${message}`)) ok();
    return;
  }
  Alert.alert(title, message, [
    { text: "Cancelar", style: "cancel" },
    { text: "Sí, cambiar", style: "destructive", onPress: ok },
  ]);
}

export function ClassCardScreen() {
  const { theme } = useAppState();
  const { ctx, state, setState } = useMyClass();
  const [choosing, setChoosing] = useState(false);
  const [draftClass, setDraftClass] = useState<ClassId>("amigo");
  const [draftEvidence, setDraftEvidence] = useState<DraftEvidence[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [evidenceUrls, setEvidenceUrls] = useState<string[]>([]);

  const enrollment = state?.enrollment ?? null;
  const cls = classById(enrollment?.classId);

  useEffect(() => {
    let alive = true;
    if (!enrollment) return setEvidenceUrls([]);
    Promise.all(enrollment.evidence.map((e) => classService.evidenceUrl(ctx, e))).then(
      (urls) => alive && setEvidenceUrls(urls.filter(Boolean) as string[]),
    );
    return () => {
      alive = false;
    };
  }, [enrollment, ctx]);

  const done = useMemo(() => {
    if (!cls || !state) return 0;
    let n = 0;
    cls.sections.forEach((s, si) => s.items.forEach((_, ii) => state.progress[itemKey(cls.id, si, ii)] && n++));
    return n;
  }, [cls, state]);

  const saveClass = async (id: ClassId, ev: DraftEvidence[]) => {
    setSaving(true);
    setError("");
    try {
      await classService.setClass(ctx, id, ev);
      setChoosing(false);
      setDraftEvidence([]);
    } catch (e: any) {
      setError(e?.message ? `No se pudo guardar: ${e.message}` : "No se pudo guardar. Revisa tu conexión.");
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (key: string) => {
    if (!cls || !state) return;
    const isDone = !!state.progress[key];
    // Respuesta inmediata en pantalla; si falla, se revierte.
    const prev = state;
    const progress = { ...state.progress };
    if (isDone) delete progress[key];
    else progress[key] = new Date().toISOString();
    setState({ ...state, progress });
    try {
      await classService.toggleItem(ctx, cls.id, key, !isDone);
    } catch {
      setState(prev);
      setError("No se pudo guardar el punto. Revisa tu conexión.");
    }
  };

  if (!state) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 40 }}>
        <ActivityIndicator color={theme.secondary} />
      </View>
    );
  }

  // ---------- Elegir clase (primera vez o cambio) ----------
  if (!cls || choosing) {
    const needsEvidence = previousClasses(draftClass).length > 0;
    return (
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <PageHeader
          title="Mi tarjeta de clase"
          subtitle={cls ? "Cambiar de clase" : "¿Qué clase estás haciendo este año?"}
          back
          onBack={cls ? () => setChoosing(false) : undefined}
        />
        <ClassPicker
          value={draftClass}
          onChange={(id) => {
            if (id !== draftClass) setDraftEvidence([]);
            setDraftClass(id);
          }}
        />
        <EvidencePicker classId={draftClass} value={draftEvidence} onChange={setDraftEvidence} />
        {error ? <Text style={{ color: theme.danger, fontSize: 13 }}>{error}</Text> : null}
        <Button fullWidth disabled={saving} onPress={() => saveClass(draftClass, draftEvidence)}>
          {saving ? (
            <ActivityIndicator color={theme.primaryInk} />
          ) : (
            <Text style={{ color: theme.primaryInk, fontWeight: "700" }}>
              {needsEvidence && draftEvidence.length === 0 ? "Empezar y subir la evidencia después" : "Empezar mi tarjeta"}
            </Text>
          )}
        </Button>
      </ScrollView>
    );
  }

  // ---------- Tarjeta ----------
  const total = totalItems(cls);
  const pct = total ? Math.round((done / total) * 100) : 0;
  const status = enrollment ? STATUS_LABEL[enrollment.status] : null;
  const needsUpload = enrollment && (enrollment.status === "sin-evidencia" || enrollment.status === "rechazada");
  const StatusIcon = status?.tone === "ok" ? ShieldCheck : status?.tone === "info" ? Clock : ShieldAlert;
  const statusColor =
    status?.tone === "ok" ? "#2E7D32" : status?.tone === "info" ? theme.secondary : status?.tone === "bad" ? theme.danger : "#B26A00";

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <PageHeader title="Mi tarjeta de clase" subtitle="Tacha los puntos que vas completando" back />

      <View style={[styles.hero, { backgroundColor: cls.color }]}>
        <ClassBadge cls={cls} size={64} />
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ color: cls.ink, opacity: 0.8, fontSize: 11, fontWeight: "800", letterSpacing: 1 }}>
            TARJETA DE CLASE
          </Text>
          <Text style={{ color: cls.ink, fontSize: 24, fontWeight: "900" }}>{cls.name}</Text>
          <Text style={{ color: cls.ink, opacity: 0.85, fontSize: 12.5 }}>
            {done} de {total} puntos · {pct}%
          </Text>
          <View style={[styles.bar, { backgroundColor: "rgba(255,255,255,0.3)" }]}>
            <View style={[styles.barFill, { width: `${pct}%`, backgroundColor: cls.ink }]} />
          </View>
        </View>
      </View>

      {status && previousClasses(cls.id).length > 0 && (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <StatusIcon size={18} color={statusColor} />
            <Text style={{ color: statusColor, fontWeight: "800", flex: 1 }}>{status.text}</Text>
          </View>
          <Text style={{ color: theme.muted, fontSize: 12.5, lineHeight: 18 }}>
            Evidencia de {previousClasses(cls.id).map((p) => p.name).join(", ")}. La revisa el director de tu club.
          </Text>
          {evidenceUrls.length > 0 && (
            <View style={{ flexDirection: "row", gap: 10, flexWrap: "wrap" }}>
              {evidenceUrls.map((u, i) => (
                <Image key={`${u}-${i}`} source={{ uri: u }} style={[styles.thumb, { borderColor: theme.line }]} />
              ))}
            </View>
          )}
          {needsUpload && (
            <>
              <EvidencePicker classId={cls.id} value={draftEvidence} onChange={setDraftEvidence} />
              <Button
                fullWidth
                disabled={saving || draftEvidence.length === 0}
                onPress={() => saveClass(cls.id, [...enrollment!.evidence.map((e) => ({ kind: e.kind, uri: e.path })), ...draftEvidence])}
              >
                {saving ? (
                  <ActivityIndicator color={theme.primaryInk} />
                ) : (
                  <Text style={{ color: theme.primaryInk, fontWeight: "700" }}>Enviar evidencia</Text>
                )}
              </Button>
            </>
          )}
        </View>
      )}

      {error ? <Text style={{ color: theme.danger, fontSize: 13 }}>{error}</Text> : null}

      {cls.sections.map((section, si) => {
        const keys = section.items.map((_, ii) => itemKey(cls.id, si, ii));
        const sDone = keys.filter((k) => state.progress[k]).length;
        return (
          <Animated.View
            key={section.title}
            entering={FadeInDown.delay(si * 40).duration(220)}
            style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line, padding: 0, overflow: "hidden" }]}
          >
            <View style={[styles.sectionHead, { backgroundColor: cls.soft, borderBottomColor: theme.line }]}>
              <Text style={{ color: cls.color === "#E0A100" ? "#8A6300" : cls.color, fontWeight: "900", fontSize: 12, letterSpacing: 0.6, flex: 1 }}>
                {romano(si + 1)}. {section.title.toUpperCase()}
              </Text>
              <Text style={{ color: theme.muted, fontSize: 12, fontWeight: "700" }}>
                {sDone}/{keys.length}
              </Text>
            </View>
            {section.items.map((item, ii) => {
              const key = keys[ii];
              const when = state.progress[key];
              const Box = when ? CheckSquare2 : Square;
              return (
                <Pressable
                  key={key}
                  onPress={() => toggle(key)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: !!when }}
                  style={({ pressed }) => [
                    styles.item,
                    { borderTopColor: theme.line, borderTopWidth: ii === 0 ? 0 : StyleSheet.hairlineWidth, opacity: pressed ? 0.7 : 1 },
                  ]}
                >
                  <Box size={20} color={when ? cls.color === "#E0A100" ? "#B88400" : cls.color : theme.muted} />
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        color: when ? theme.muted : theme.ink,
                        fontSize: 13.5,
                        lineHeight: 19,
                        textDecorationLine: when ? "line-through" : "none",
                      }}
                    >
                      {ii + 1}. {item}
                    </Text>
                    {when ? (
                      <Text style={{ color: theme.muted, fontSize: 11, marginTop: 2 }}>
                        Completado el {new Date(when).toLocaleDateString("es-DO", { day: "numeric", month: "short", year: "numeric" })}
                      </Text>
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </Animated.View>
        );
      })}

      <Text style={{ color: theme.muted, fontSize: 11.5, lineHeight: 17 }}>
        Requisitos básicos resumidos de la tarjeta de la División Interamericana. Tu instructor firma la tarjeta
        oficial; aquí llevas tu propio control durante el año.
      </Text>

      <Pressable
        onPress={() =>
          confirm("¿Cambiar de clase?", "Tu progreso en esta tarjeta se reiniciará y tendrás que subir la evidencia de nuevo.", () => {
            setDraftClass(cls.id);
            setDraftEvidence([]);
            setChoosing(true);
          })
        }
        style={styles.change}
      >
        <RefreshCw size={14} color={theme.secondary} />
        <Text style={{ color: theme.secondary, fontWeight: "700", fontSize: 13 }}>Cambiar de clase</Text>
      </Pressable>
    </ScrollView>
  );
}

function romano(n: number) {
  return ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"][n - 1] ?? String(n);
}

const styles = StyleSheet.create({
  container: { padding: 18, paddingBottom: 120, gap: 14 },
  hero: { borderRadius: 22, padding: 16, flexDirection: "row", alignItems: "center", gap: 14 },
  bar: { height: 6, borderRadius: 999, marginTop: 6, overflow: "hidden" },
  barFill: { height: 6, borderRadius: 999 },
  card: { borderWidth: 1, borderRadius: 18, padding: 14, gap: 10 },
  sectionHead: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  item: { flexDirection: "row", gap: 10, paddingHorizontal: 14, paddingVertical: 11, alignItems: "flex-start" },
  thumb: { width: 72, height: 72, borderRadius: 12, borderWidth: 1 },
  change: { flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "center", padding: 10 },
});
