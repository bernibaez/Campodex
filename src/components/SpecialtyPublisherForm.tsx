import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { AlertCircle, Plus, Sparkles } from "lucide-react-native";
import { useAppState } from "../state/AppState";
import type { SpecialtyCategory, SpecialtyDifficulty } from "../types";
import { Button } from "./ui";

const CATEGORIES: SpecialtyCategory[] = [
  "Naturaleza",
  "Salud y ciencia",
  "Actividades recreativas",
  "Artes y habilidades manuales",
  "Actividades misioneras",
  "Vocacionales",
  "Habilidades domésticas",
];

const DIFFICULTIES: SpecialtyDifficulty[] = ["Básica", "Intermedia", "Avanzada"];

interface SpecialtyPublisherFormProps {
  onPublished?: () => void;
}

export function SpecialtyPublisherForm({ onPublished }: SpecialtyPublisherFormProps) {
  const { theme, createSpecialty } = useAppState();

  const [name, setName] = useState("");
  const [category, setCategory] = useState<SpecialtyCategory>("Naturaleza");
  const [difficulty, setDifficulty] = useState<SpecialtyDifficulty>("Intermedia");
  const [instructor, setInstructor] = useState("");
  const [schedule, setSchedule] = useState("");
  const [location, setLocation] = useState("Estaciones de especialidades");
  const [spots, setSpots] = useState("40");
  const [description, setDescription] = useState("");
  const [materials, setMaterials] = useState("Cuaderno, Pañoleta, Lapicero");
  const [requirementsText, setRequirementsText] = useState(
    "Asistir al taller práctico completo\nDemostrar dominio de las técnicas clave\nPresentar evaluación final con el instructor",
  );
  const [error, setError] = useState("");

  const handlePublish = () => {
    const cleanName = name.trim();
    const cleanInstructor = instructor.trim();
    const cleanSchedule = schedule.trim();
    const totalSpots = Math.max(5, parseInt(spots, 10) || 35);

    if (cleanName.length < 3) {
      setError("Escribe el nombre de la especialidad (mínimo 3 caracteres).");
      return;
    }
    if (!cleanInstructor) {
      setError("Indica el instructor responsable.");
      return;
    }
    if (!cleanSchedule) {
      setError("Define el horario y pabellón (ej. Sáb 15:30 · Pabellón Roble).");
      return;
    }

    const reqList = requirementsText
      .split(/\n|;/)
      .map((s) => s.trim())
      .filter(Boolean);

    const matList = materials
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const ok = createSpecialty({
      name: cleanName,
      category,
      difficulty,
      description:
        description.trim() ||
        `Taller práctico oficial de ${cleanName} dirigido a acampantes y directores inscritos en el camporee.`,
      instructor: cleanInstructor,
      schedule: cleanSchedule,
      location: location.trim() || "Estaciones de especialidades",
      locationId: "specialties",
      spotsAvailable: totalSpots,
      totalSpots,
      materials: matList.length > 0 ? matList : ["Cuaderno", "Pañoleta"],
      requirementTexts:
        reqList.length > 0
          ? reqList
          : ["Participación activa en la estación", "Evaluación práctica aprobada"],
    });

    if (ok) {
      setName("");
      setInstructor("");
      setSchedule("");
      setDescription("");
      setSpots("40");
      setError("");
      onPublished?.();
    }
  };

  return (
    <View style={{ gap: 12 }}>
      {error.length > 0 && (
        <View style={[styles.errBox, { backgroundColor: theme.dangerSoft }]}>
          <AlertCircle size={15} color={theme.danger} />
          <Text style={{ flex: 1, fontSize: 12, fontWeight: "600", color: theme.danger }}>
            {error}
          </Text>
        </View>
      )}

      <View style={styles.field}>
        <Text style={[styles.label, { color: theme.ink }]}>Nombre de la especialidad *</Text>
        <TextInput
          value={name}
          onChangeText={(t) => {
            setName(t);
            if (error) setError("");
          }}
          placeholder="Ej. Primeros Auxilios Avanzados"
          placeholderTextColor={theme.muted}
          style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink }]}
        />
      </View>

      <View style={styles.field}>
        <Text style={[styles.label, { color: theme.ink }]}>Área / Categoría</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
          {CATEGORIES.map((c) => {
            const active = category === c;
            return (
              <Pressable
                key={c}
                onPress={() => setCategory(c)}
                style={[
                  styles.pill,
                  {
                    backgroundColor: active ? theme.primary : theme.bg,
                    borderColor: active ? theme.primary : theme.line,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 11.5,
                    fontWeight: "600",
                    color: active ? theme.primaryInk : theme.ink,
                  }}
                >
                  {c}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.field}>
        <Text style={[styles.label, { color: theme.ink }]}>Nivel de dificultad</Text>
        <View style={{ flexDirection: "row", gap: 8 }}>
          {DIFFICULTIES.map((d) => {
            const active = difficulty === d;
            return (
              <Pressable
                key={d}
                onPress={() => setDifficulty(d)}
                style={[
                  styles.diffBtn,
                  {
                    backgroundColor: active ? theme.secondarySoft : theme.bg,
                    borderColor: active ? theme.secondary : theme.line,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "600",
                    color: active ? theme.secondary : theme.ink,
                  }}
                >
                  {d}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={{ flexDirection: "row", gap: 10 }}>
        <View style={[styles.field, { flex: 1 }]}>
          <Text style={[styles.label, { color: theme.ink }]}>Instructor *</Text>
          <TextInput
            value={instructor}
            onChangeText={(t) => {
              setInstructor(t);
              if (error) setError("");
            }}
            placeholder="Ej. G.M. Laura Pérez"
            placeholderTextColor={theme.muted}
            style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink }]}
          />
        </View>
        <View style={[styles.field, { width: 92 }]}>
          <Text style={[styles.label, { color: theme.ink }]}>Cupos *</Text>
          <TextInput
            value={spots}
            onChangeText={setSpots}
            keyboardType="number-pad"
            placeholder="40"
            placeholderTextColor={theme.muted}
            style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink }]}
          />
        </View>
      </View>

      <View style={{ flexDirection: "row", gap: 10 }}>
        <View style={[styles.field, { flex: 1 }]}>
          <Text style={[styles.label, { color: theme.ink }]}>Horario *</Text>
          <TextInput
            value={schedule}
            onChangeText={(t) => {
              setSchedule(t);
              if (error) setError("");
            }}
            placeholder="Sáb 15:30 · Pabellón Pino"
            placeholderTextColor={theme.muted}
            style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink }]}
          />
        </View>
      </View>

      <View style={styles.field}>
        <Text style={[styles.label, { color: theme.ink }]}>Estación / Ubicación</Text>
        <TextInput
          value={location}
          onChangeText={setLocation}
          placeholder="Ej. Estaciones de especialidades · Pabellón Roble"
          placeholderTextColor={theme.muted}
          style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink }]}
        />
      </View>

      <View style={styles.field}>
        <Text style={[styles.label, { color: theme.ink }]}>Descripción</Text>
        <TextInput
          value={description}
          onChangeText={setDescription}
          multiline
          placeholder="Objetivo del taller y enfoque práctico..."
          placeholderTextColor={theme.muted}
          style={[
            styles.input,
            styles.multiline,
            { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink },
          ]}
        />
      </View>

      <View style={styles.field}>
        <Text style={[styles.label, { color: theme.ink }]}>Materiales (separados por coma)</Text>
        <TextInput
          value={materials}
          onChangeText={setMaterials}
          placeholder="Cuerda, Cuaderno, Pañoleta"
          placeholderTextColor={theme.muted}
          style={[styles.input, { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink }]}
        />
      </View>

      <View style={styles.field}>
        <Text style={[styles.label, { color: theme.ink }]}>
          Requisitos de aprobación (uno por línea)
        </Text>
        <TextInput
          value={requirementsText}
          onChangeText={setRequirementsText}
          multiline
          placeholder="Un requisito por línea..."
          placeholderTextColor={theme.muted}
          style={[
            styles.input,
            styles.multiline,
            { minHeight: 78, backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink },
          ]}
        />
      </View>

      <Button fullWidth onPress={handlePublish}>
        <Plus size={15} color={theme.primaryInk} />
        <Text style={{ color: theme.primaryInk, fontWeight: "700" }}>
          Publicar especialidad
        </Text>
      </Button>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6, justifyContent: "center" }}>
        <Sparkles size={12} color={theme.secondary} />
        <Text style={{ fontSize: 11.5, color: theme.muted }}>
          Visible al instante para acampantes y directores con cupos en vivo
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 5 },
  label: { fontSize: 12, fontWeight: "600" },
  input: {
    borderRadius: 11,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13.5,
  },
  multiline: {
    minHeight: 62,
    textAlignVertical: "top",
  },
  pill: {
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 7,
  },
  diffBtn: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
  },
  errBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 10,
    borderRadius: 10,
  },
});
