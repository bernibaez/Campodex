import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { MapPin, Plus } from "lucide-react-native";
import { useAppState } from "../state/AppState";
import type { LostItem } from "../types";
import { BottomSheet } from "../components/BottomSheet";
import { Button, Chip, PageHeader, SearchInput } from "../components/ui";

const CATS: ("Todas" | LostItem["category"])[] = [
  "Todas",
  "Mochilas",
  "Botellas",
  "Biblias",
  "Documentos",
  "Accesorios",
  "Otros",
];

export function LostFoundScreen() {
  const { theme, lostItems, addLostItem, user, openOnMap } = useAppState();
  const [tab, setTab] = useState<"found" | "lost">("found");
  const [cat, setCat] = useState<"Todas" | LostItem["category"]>("Todas");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const [status, setStatus] = useState<"found" | "lost">("found");
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("Recepción central");
  const [desc, setDesc] = useState("");
  const [err, setErr] = useState("");

  const filtered = useMemo(
    () =>
      lostItems.filter((i) => {
        if (i.status !== tab) return false;
        if (cat !== "Todas" && i.category !== cat) return false;
        if (query.trim()) {
          const q = query.toLowerCase();
          return i.title.toLowerCase().includes(q) || i.location.toLowerCase().includes(q);
        }
        return true;
      }),
    [lostItems, tab, cat, query],
  );

  const submit = () => {
    if (title.trim().length < 3 || desc.trim().length < 5) {
      return setErr("Completa el nombre y una breve descripción.");
    }
    addLostItem({
      status,
      title: title.trim(),
      category: "Accesorios",
      description: desc.trim(),
      location: location.trim() || "Recepción central",
      locationId: "reception",
      reporter: `${user.fullName} · ${user.clubName}`,
      contactPoint: "Validar en Recepción central",
    });
    setTitle("");
    setDesc("");
    setErr("");
    setTab(status);
    setOpen(false);
  };

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <PageHeader
        title="Objetos perdidos"
        subtitle="Encontrados y reportes del campamento"
        back
        action={
          <Button size="sm" onPress={() => setOpen(true)}>
            <Plus size={14} color={theme.primaryInk} />
            <Text style={{ color: theme.primaryInk, fontWeight: "600", fontSize: 12 }}>
              Reportar
            </Text>
          </Button>
        }
      />

      <View style={[styles.seg, { backgroundColor: theme.surface2 }]}>
        {(
          [
            ["found", `Encontrados (${lostItems.filter((i) => i.status === "found").length})`],
            ["lost", `Extraviados (${lostItems.filter((i) => i.status === "lost").length})`],
          ] as const
        ).map(([k, lbl]) => (
          <Pressable
            key={k}
            onPress={() => setTab(k)}
            style={[styles.segBtn, tab === k && { backgroundColor: theme.surface }]}
          >
            <Text style={{ fontSize: 12.5, fontWeight: "700", color: tab === k ? theme.ink : theme.muted }}>
              {lbl}
            </Text>
          </Pressable>
        ))}
      </View>

      <SearchInput value={query} onChangeText={setQuery} placeholder="Buscar mochila, Biblia..." />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {CATS.map((c) => (
          <Chip key={c} label={c} active={cat === c} onPress={() => setCat(c)} />
        ))}
      </ScrollView>

      <View style={{ gap: 10 }}>
        {filtered.map((item) => (
          <View
            key={item.id}
            style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
              <Text style={{ fontSize: 10.5, fontWeight: "800", color: theme.natural }}>
                {item.status === "found" ? "ENCONTRADO" : "EXTRAVIADO"} · {item.category.toUpperCase()}
              </Text>
              <Text style={{ fontSize: 11, color: theme.muted }}>{item.reportedAt}</Text>
            </View>
            <Text style={{ fontSize: 15, fontWeight: "700", color: theme.ink, marginTop: 4 }}>
              {item.title}
            </Text>
            <Text style={{ fontSize: 12.5, color: theme.muted, marginTop: 4, lineHeight: 18 }}>
              {item.description}
            </Text>
            <Pressable
              onPress={() => openOnMap(item.locationId || "reception")}
              style={{ flexDirection: "row", alignItems: "center", gap: 5, marginTop: 10 }}
            >
              <MapPin size={14} color={theme.natural} />
              <Text style={{ fontSize: 12, fontWeight: "700", color: theme.natural }}>
                {item.location}
              </Text>
            </Pressable>
          </View>
        ))}
      </View>

      <BottomSheet
        open={open}
        onClose={() => setOpen(false)}
        title="Reportar objeto"
        subtitle="Entregas validadas en Recepción central"
      >
        <View style={{ gap: 12 }}>
          {err.length > 0 && (
            <Text style={{ color: theme.danger, fontSize: 12, fontWeight: "600" }}>{err}</Text>
          )}
          <View style={{ flexDirection: "row", gap: 8 }}>
            {(
              [
                ["found", "Encontré"],
                ["lost", "Extravié"],
              ] as const
            ).map(([k, lbl]) => (
              <Button
                key={k}
                size="sm"
                variant={status === k ? "primary" : "secondary"}
                style={{ flex: 1 }}
                onPress={() => setStatus(k)}
              >
                {lbl}
              </Button>
            ))}
          </View>
          <TextInput
            value={title}
            onChangeText={setTitle}
            placeholder="Nombre del objeto"
            placeholderTextColor={theme.muted}
            style={[styles.input, { backgroundColor: theme.surface2, borderColor: theme.line, color: theme.ink }]}
          />
          <TextInput
            value={location}
            onChangeText={setLocation}
            placeholder="Lugar del hallazgo o extravío"
            placeholderTextColor={theme.muted}
            style={[styles.input, { backgroundColor: theme.surface2, borderColor: theme.line, color: theme.ink }]}
          />
          <TextInput
            value={desc}
            onChangeText={setDesc}
            multiline
            numberOfLines={3}
            placeholder="Descripción y señas particulares..."
            placeholderTextColor={theme.muted}
            style={[styles.textArea, { backgroundColor: theme.surface2, borderColor: theme.line, color: theme.ink }]}
          />
          <Button fullWidth onPress={submit}>
            Publicar reporte
          </Button>
        </View>
      </BottomSheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 14, paddingBottom: 32 },
  seg: { flexDirection: "row", padding: 3, borderRadius: 12 },
  segBtn: { flex: 1, minHeight: 36, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  card: { borderRadius: 14, borderWidth: 1, padding: 14 },
  input: { minHeight: 44, borderRadius: 12, borderWidth: 1, paddingHorizontal: 12, fontSize: 13.5 },
  textArea: { minHeight: 84, borderRadius: 12, borderWidth: 1, padding: 12, fontSize: 13, textAlignVertical: "top" },
});
