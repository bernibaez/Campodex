import React from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import { Camera, CheckCircle2, FileBadge, ImagePlus, X } from "lucide-react-native";
import { useAppState } from "../state/AppState";
import { ClassBadge } from "./ClassBadge";
import { PATHFINDER_CLASSES, classById, previousClasses, type ClassId } from "../data/clasesProgresivas";
import type { EvidenceKind } from "../services/classService";

export interface DraftEvidence {
  kind: EvidenceKind;
  uri: string;
}

/** Cuadrícula con las 6 clases, su emblema y su color. */
export function ClassPicker({ value, onChange }: { value: ClassId | null; onChange: (id: ClassId) => void }) {
  const { theme } = useAppState();
  return (
    <View style={styles.grid}>
      {PATHFINDER_CLASSES.map((c) => {
        const on = value === c.id;
        return (
          <Pressable
            key={c.id}
            onPress={() => onChange(c.id)}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`Clase ${c.name}`}
            style={[
              styles.cell,
              {
                backgroundColor: on ? c.soft : theme.surface,
                borderColor: on ? c.color : theme.line,
                borderWidth: on ? 2 : 1,
              },
            ]}
          >
            <ClassBadge cls={c} size={46} />
            <Text style={{ color: theme.ink, fontWeight: "800", fontSize: 13.5, marginTop: 6 }}>{c.name}</Text>
            <Text style={{ color: theme.muted, fontSize: 11 }}>{c.age}</Text>
            {on && (
              <View style={styles.check}>
                <CheckCircle2 size={16} color={c.color} />
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * Pide la evidencia de las clases anteriores: foto de la tarjeta firmada
 * o del certificado de graduación.
 */
export function EvidencePicker({
  classId,
  value,
  onChange,
}: {
  classId: ClassId;
  value: DraftEvidence[];
  onChange: (v: DraftEvidence[]) => void;
}) {
  const { theme } = useAppState();
  const cls = classById(classId)!;
  const prev = previousClasses(classId);
  if (prev.length === 0) {
    return (
      <View style={[styles.note, { backgroundColor: cls.soft, borderColor: cls.color }]}>
        <Text style={{ color: theme.ink, fontSize: 13, lineHeight: 19 }}>
          Amigo es la primera clase: no necesitas demostrar clases anteriores. ¡Bienvenido!
        </Text>
      </View>
    );
  }
  const last = prev[prev.length - 1];

  const pick = async (kind: EvidenceKind, camera: boolean) => {
    const opts: ImagePicker.ImagePickerOptions = { quality: 0.6, mediaTypes: ["images"] };
    let res: ImagePicker.ImagePickerResult;
    if (camera) {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return;
      res = await ImagePicker.launchCameraAsync(opts);
    } else {
      res = await ImagePicker.launchImageLibraryAsync(opts);
    }
    if (res.canceled || !res.assets?.[0]) return;
    onChange([...value, { kind, uri: res.assets[0].uri }]);
  };

  const Option = ({ kind, title, desc }: { kind: EvidenceKind; title: string; desc: string }) => (
    <View style={[styles.option, { backgroundColor: theme.surface, borderColor: theme.line }]}>
      <View style={{ flexDirection: "row", gap: 10, alignItems: "center" }}>
        <FileBadge size={18} color={cls.color} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: theme.ink, fontWeight: "700", fontSize: 13.5 }}>{title}</Text>
          <Text style={{ color: theme.muted, fontSize: 11.5 }}>{desc}</Text>
        </View>
      </View>
      <View style={{ flexDirection: "row", gap: 8, marginTop: 10 }}>
        <Pressable onPress={() => pick(kind, false)} style={[styles.pickBtn, { borderColor: cls.color }]}>
          <ImagePlus size={14} color={cls.color} />
          <Text style={{ color: cls.color, fontWeight: "700", fontSize: 12 }}>Galería</Text>
        </Pressable>
        <Pressable onPress={() => pick(kind, true)} style={[styles.pickBtn, { borderColor: cls.color }]}>
          <Camera size={14} color={cls.color} />
          <Text style={{ color: cls.color, fontWeight: "700", fontSize: 12 }}>Cámara</Text>
        </Pressable>
      </View>
    </View>
  );

  return (
    <View style={{ gap: 10 }}>
      <View style={[styles.note, { backgroundColor: cls.soft, borderColor: cls.color }]}>
        <Text style={{ color: theme.ink, fontSize: 13, lineHeight: 19 }}>
          Para hacer <Text style={{ fontWeight: "800" }}>{cls.name}</Text> debes haber completado{" "}
          <Text style={{ fontWeight: "800" }}>{prev.map((p) => p.name).join(", ")}</Text>. Sube una foto de la
          tarjeta de {last.name} firmada o de tu certificado de graduación. Tu director la revisará.
        </Text>
      </View>
      <Option kind="tarjeta" title={`Tarjeta de ${last.name} firmada`} desc="Foto clara con las firmas visibles" />
      <Option kind="certificado" title="Certificado de graduación" desc={`De ${last.name} o de tu última investidura`} />
      {value.length > 0 && (
        <View style={styles.thumbs}>
          {value.map((e, i) => (
            <View key={`${e.uri}-${i}`} style={{ alignItems: "center", gap: 3 }}>
              <Image source={{ uri: e.uri }} style={[styles.thumb, { borderColor: theme.line }]} />
              <Text style={{ fontSize: 10.5, color: theme.muted }}>{e.kind === "tarjeta" ? "Tarjeta" : "Certificado"}</Text>
              <Pressable
                onPress={() => onChange(value.filter((_, j) => j !== i))}
                style={styles.remove}
                accessibilityLabel="Quitar foto"
              >
                <X size={12} color="#FFFFFF" />
              </Pressable>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

export const STATUS_LABEL: Record<string, { text: string; tone: "ok" | "warn" | "bad" | "info" }> = {
  aprobada: { text: "Evidencia aprobada", tone: "ok" },
  pendiente: { text: "Evidencia en revisión", tone: "info" },
  "sin-evidencia": { text: "Falta subir la evidencia", tone: "warn" },
  rechazada: { text: "Evidencia rechazada · sube otra", tone: "bad" },
};

const styles = StyleSheet.create({
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  cell: {
    width: "31%",
    flexGrow: 1,
    alignItems: "center",
    paddingVertical: 12,
    borderRadius: 16,
  },
  check: { position: "absolute", top: 6, right: 6 },
  note: { borderWidth: 1, borderRadius: 14, padding: 12 },
  option: { borderWidth: 1, borderRadius: 14, padding: 12 },
  pickBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderWidth: 1.5,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  thumbs: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
  thumb: { width: 76, height: 76, borderRadius: 12, borderWidth: 1 },
  remove: {
    position: "absolute",
    top: -6,
    right: -6,
    backgroundColor: "#C62828",
    borderRadius: 999,
    padding: 3,
  },
});
