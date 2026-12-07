import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { CheckSquare2, DoorOpen, QrCode, Square, TentTree } from "lucide-react-native";
import { useAppState } from "../../state/AppState";
import { Button, PageHeader, SearchInput } from "../../components/ui";
import { useCamporees } from "../../services/camporeeService";
import type { Camporee } from "../../types";
import { camporeeRosterService, type CampRosterRow } from "../../services/camporeeRosterService";
import { membershipService } from "../../services/membershipService";
import { useSocialCtx } from "../../state/socialNav";

const CRED_LABEL: Record<string, string> = {
  active: "QR activo",
  pending: "QR pendiente",
  inactive: "Inactivo",
  rejected: "Rechazado",
  no_club: "Sin club",
};

/**
 * Director: «Miembros inscritos para camporee». Marca quiénes de su club van;
 * en la puerta solo escanean el QR del director y entra todo el grupo.
 */
export function CamporeeRosterScreen() {
  const { theme, user, camporee, navigate, notify, participatingClubIds, registrations } = useAppState();
  const ctx = useSocialCtx();
  const camps = useCamporees(user.associationId);

  // Camporees a los que se puede inscribir: primero el que opera la app (el de la puerta),
  // luego el que está en curso, los próximos y los por anunciar.
  const options = useMemo(() => {
    const list: { id: string; title: string }[] = [];
    const add = (id: string, title: string) => !list.some((x) => x.id === id) && list.push({ id, title });
    if (camporee.id) add(camporee.id, camporee.name);
    const all: Camporee[] = camps.all;
    if (camps.live) add(camps.live.id, camps.live.title);
    for (const c of all) if (!camps.past.includes(c)) add(c.id, c.title);
    return list;
  }, [camps, camporee.id, camporee.name]);

  const [campId, setCampId] = useState<string | null>(null);
  useEffect(() => {
    if (!campId && options[0]) setCampId(options[0].id);
  }, [options, campId]);
  const campTitle = options.find((c) => c.id === campId)?.title ?? "Camporee";

  const [rows, setRows] = useState<CampRosterRow[] | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [query, setQuery] = useState("");

  const load = useCallback(() => {
    if (!campId) return;
    camporeeRosterService
      .list(ctx.live, campId)
      .then((r) => {
        setRows(r);
        setError("");
        setSelected(new Set(r.filter((x) => x.enrolled).map((x) => x.id)));
        setDirty(false);
      })
      .catch((e) => setError(e?.message ?? "No se pudo cargar la lista."));
  }, [ctx.live, campId]);

  useEffect(() => {
    setRows(null);
    load();
    const a = camporeeRosterService.onChange(load);
    const b = membershipService.onChange(load);
    return () => {
      a();
      b();
    };
  }, [load]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (rows ?? []).filter((r) => !q || r.fullName.toLowerCase().includes(q) || r.uniqueCode.toLowerCase().includes(q));
  }, [rows, query]);
  const activeRows = (rows ?? []).filter((r) => r.credential === "active");
  const inside = (rows ?? []).filter((r) => r.enrolled && r.present === "in").length;

  const toggle = (r: CampRosterRow) => {
    if (r.credential !== "active" && !selected.has(r.id)) return;
    const next = new Set(selected);
    if (next.has(r.id)) next.delete(r.id);
    else next.add(r.id);
    setSelected(next);
    setDirty(true);
  };

  const allActiveSelected = activeRows.length > 0 && activeRows.every((r) => selected.has(r.id));
  const toggleAll = () => {
    const next = new Set(selected);
    if (allActiveSelected) activeRows.forEach((r) => next.delete(r.id));
    else activeRows.forEach((r) => next.add(r.id));
    setSelected(next);
    setDirty(true);
  };

  const save = async () => {
    if (!campId) return;
    setSaving(true);
    try {
      // Solo se guardan los que tienen el QR activo.
      const ids = [...selected].filter((id) => rows?.find((r) => r.id === id)?.credential === "active");
      await camporeeRosterService.save(ctx.live, campId, ids);
      notify(`Lista guardada: ${ids.length} inscrito${ids.length === 1 ? "" : "s"}`);
    } catch (e: any) {
      notify(e?.message ?? "No se pudo guardar la lista.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <PageHeader title="Inscritos para camporee" subtitle={`Miembros de ${user.clubName} que van`} back />

        <View style={[styles.hero, { backgroundColor: "#102C36" }]}>
          <DoorOpen size={22} color="#EFC43B" />
          <View style={{ flex: 1 }}>
            <Text style={{ color: "#F7F8F5", fontWeight: "800", fontSize: 14 }}>En la puerta solo escanean tu QR</Text>
            <Text style={{ color: "rgba(247,248,245,0.75)", fontSize: 12, lineHeight: 17, marginTop: 2 }}>
              Entras tú con los {selected.size} inscrito{selected.size === 1 ? "" : "s"} de la lista. Quien no tenga el QR
              activo ese día no entra.
            </Text>
          </View>
        </View>
        <Pressable onPress={() => navigate("credential")} style={[styles.qrBtn, { borderColor: theme.line, backgroundColor: theme.surface }]}>
          <QrCode size={16} color={theme.secondary} />
          <Text style={{ color: theme.secondary, fontWeight: "700", fontSize: 13 }}>Mostrar mi QR de director</Text>
        </Pressable>

        {options.length > 1 && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {options.map((c) => {
              const on = c.id === campId;
              return (
                <Pressable
                  key={c.id}
                  onPress={() => {
                    if (dirty) notify("Cambios sin guardar descartados");
                    setCampId(c.id);
                  }}
                  style={[styles.chip, { borderColor: on ? theme.primary : theme.line, backgroundColor: on ? theme.primary : theme.surface }]}
                >
                  <TentTree size={13} color={on ? theme.primaryInk : theme.muted} />
                  <Text numberOfLines={1} style={{ maxWidth: 200, fontSize: 12, fontWeight: "700", color: on ? theme.primaryInk : theme.ink }}>
                    {c.title}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}
        <Text style={{ color: theme.ink, fontWeight: "800", fontSize: 15 }}>{campTitle}</Text>
        {campId === camporee.id && !participatingClubIds.includes(user.clubId) && (
          <View style={[styles.notice, { backgroundColor: theme.accentSoft, borderColor: theme.line }]}>
            <Text style={{ color: theme.ink, fontWeight: "800", fontSize: 13 }}>Tu club todavía no está inscrito en este camporee</Text>
            <Text style={{ color: theme.muted, fontSize: 12, lineHeight: 17 }}>
              {registrations.some((r) => r.camporeeId === camporee.id && r.clubId === user.clubId && r.status === "pending")
                ? "La inscripción está pendiente de aprobación de la organización."
                : "Envía la inscripción del club."}{" "}
              Puedes preparar la lista, pero en la puerta solo entran los clubes con la inscripción aprobada.
            </Text>
          </View>
        )}
        {inside > 0 && <Text style={{ color: "#2E7D32", fontSize: 12.5, fontWeight: "700" }}>{inside} ya dentro del camporee</Text>}

        <SearchInput value={query} onChangeText={setQuery} placeholder="Buscar miembro" />

        {error ? <Text style={{ color: theme.danger, fontSize: 13 }}>{error}</Text> : null}
        {!rows && !error && <ActivityIndicator color={theme.secondary} />}

        {rows && rows.length > 0 && (
          <Pressable onPress={toggleAll} style={styles.allRow}>
            {allActiveSelected ? <CheckSquare2 size={18} color={theme.secondary} /> : <Square size={18} color={theme.muted} />}
            <Text style={{ color: theme.ink, fontWeight: "700", fontSize: 13 }}>
              {allActiveSelected ? "Quitar a todos" : `Seleccionar a todos los activos (${activeRows.length})`}
            </Text>
          </Pressable>
        )}
        {rows && rows.length === 0 && (
          <Text style={{ color: theme.muted, fontSize: 13 }}>Tu club todavía no tiene miembros aprobados.</Text>
        )}

        <View style={[styles.list, { backgroundColor: theme.surface, borderColor: theme.line }]}>
          {filtered.map((r, i) => {
            const on = selected.has(r.id);
            const can = r.credential === "active";
            const Box = on ? CheckSquare2 : Square;
            return (
              <Pressable
                key={r.id}
                onPress={() => toggle(r)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: on, disabled: !can && !on }}
                style={[styles.row, { borderTopColor: theme.line, borderTopWidth: i === 0 ? 0 : StyleSheet.hairlineWidth, opacity: can || on ? 1 : 0.55 }]}
              >
                <Box size={20} color={on ? theme.secondary : theme.muted} />
                <View style={{ flex: 1 }}>
                  <Text style={{ color: theme.ink, fontWeight: "700", fontSize: 14 }}>{r.fullName}</Text>
                  <Text style={{ color: theme.muted, fontSize: 11.5 }}>
                    {r.uniqueCode} · {r.position}
                  </Text>
                </View>
                <View style={{ alignItems: "flex-end", gap: 2 }}>
                  <Text style={{ fontSize: 11, fontWeight: "800", color: can ? "#2E7D32" : "#B26A00" }}>
                    {CRED_LABEL[r.credential] ?? r.credential}
                  </Text>
                  {r.enrolled && r.present === "in" ? (
                    <Text style={{ fontSize: 10.5, color: theme.secondary, fontWeight: "700" }}>Dentro</Text>
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>
        <Text style={{ color: theme.muted, fontSize: 11.5, lineHeight: 17 }}>
          Solo puedes inscribir a miembros con el QR activo. Si alguien está pendiente, revisa su solicitud y su
          evidencia en «Solicitudes del club».
        </Text>
      </ScrollView>

      {dirty && (
        <View style={[styles.saveBar, { backgroundColor: theme.bg, borderTopColor: theme.line }]}>
          <Button fullWidth disabled={saving} onPress={save}>
            {saving ? (
              <ActivityIndicator color={theme.primaryInk} />
            ) : (
              <Text style={{ color: theme.primaryInk, fontWeight: "800" }}>Guardar lista ({selected.size})</Text>
            )}
          </Button>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  notice: { borderWidth: 1, borderRadius: 14, padding: 12, gap: 4 },
  container: { padding: 18, paddingBottom: 160, gap: 12 },
  hero: { borderRadius: 18, padding: 14, flexDirection: "row", gap: 12, alignItems: "center" },
  qrBtn: { flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", borderWidth: 1, borderRadius: 14, paddingVertical: 10 },
  chip: { flexDirection: "row", gap: 6, alignItems: "center", borderWidth: 1, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
  allRow: { flexDirection: "row", gap: 10, alignItems: "center", paddingVertical: 4 },
  list: { borderWidth: 1, borderRadius: 18, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingHorizontal: 14, paddingVertical: 12 },
  saveBar: { position: "absolute", left: 0, right: 0, bottom: 84, padding: 14, borderTopWidth: StyleSheet.hairlineWidth },
});
