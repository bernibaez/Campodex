import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import {
  BookOpen,
  Check,
  CheckCircle2,
  Lock,
  Music,
  Pause,
  Play,
  Plus,
  Sparkles,
} from "lucide-react-native";
import { devotionalToday } from "../data";
import { reflexionDelDia } from "../data/reflexiones";
import { useAppState } from "../state/AppState";
import { Button, PageHeader, SectionTitle } from "../components/ui";

export function DevotionalScreen() {
  const {
    theme,
    devotionalCompleted,
    toggleDevotionalCompleted,
    prayers,
    addPrayer,
    togglePrayerAnswered,
    notify,
  } = useAppState();
  const [playing, setPlaying] = useState(false);
  const [prayerText, setPrayerText] = useState("");

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <PageHeader title="Espacio espiritual" subtitle={devotionalToday.dateLabel} back />

      <View style={styles.verseHero}>
        <View style={styles.verseBadge}>
          <Sparkles size={11} color="#102C36" />
          <Text style={{ fontSize: 10, fontWeight: "700", color: "#102C36", letterSpacing: 0.6 }}>
            VERSÍCULO DEL DÍA
          </Text>
        </View>
        <Text style={styles.verseText}>{reflexionDelDia().text}</Text>
        <Text style={styles.verseRef}>{reflexionDelDia().ref} · RVR1960</Text>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: theme.surface, borderColor: theme.line, gap: 10 },
        ]}
      >
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <BookOpen size={14} color={theme.secondary} />
            <Text style={{ fontSize: 10.5, fontWeight: "700", color: theme.secondary }}>
              {devotionalToday.readingTitle.toUpperCase()}
            </Text>
          </View>
          <Text style={{ fontSize: 11, color: theme.muted }}>{devotionalToday.readingMinutes}</Text>
        </View>
        <Text style={{ fontSize: 18, fontWeight: "700", color: theme.ink }}>
          {devotionalToday.title}
        </Text>
        {devotionalToday.reflection.map((p, i) => (
          <Text key={i} style={{ fontSize: 13.5, lineHeight: 21, color: theme.ink }}>
            {p}
          </Text>
        ))}
        <Button
          fullWidth
          variant={devotionalCompleted ? "soft" : "primary"}
          onPress={toggleDevotionalCompleted}
          style={{ marginTop: 6 }}
        >
          {devotionalCompleted ? (
            <>
              <CheckCircle2 size={15} color={theme.secondary} />
              <Text style={{ color: theme.secondary, fontWeight: "600" }}>Lectura completada</Text>
            </>
          ) : (
            "Marcar lectura como completada"
          )}
        </Button>
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: theme.surface, borderColor: theme.line, gap: 10 },
        ]}
      >
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1 }}>
            <View style={[styles.hymnIcon, { backgroundColor: theme.secondarySoft }]}>
              <Music size={17} color={theme.secondary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 10, fontWeight: "700", color: theme.secondary }}>
                HIMNO OFICIAL
              </Text>
              <Text style={{ fontSize: 14, fontWeight: "700", color: theme.ink }}>
                {devotionalToday.hymn.title}
              </Text>
            </View>
          </View>
          <Pressable
            onPress={() => {
              setPlaying((p) => !p);
              notify(!playing ? "Reproduciendo pista demostrativa" : "Audio pausado");
            }}
            style={styles.playBtn}
          >
            {playing ? <Pause size={16} color="#EFC43B" /> : <Play size={16} color="#EFC43B" />}
          </Pressable>
        </View>
        <View style={[styles.lyricsBox, { backgroundColor: theme.bg }]}>
          {devotionalToday.hymn.verses.map((v, i) => (
            <Text
              key={i}
              style={{
                fontSize: 13,
                lineHeight: 20,
                color: i === 1 ? theme.secondary : theme.ink,
                fontWeight: i === 1 ? "700" : "400",
                marginTop: i > 0 ? 10 : 0,
              }}
            >
              {v}
            </Text>
          ))}
        </View>
      </View>

      <SectionTitle title="Peticiones de oración" />
      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
        <Lock size={12} color={theme.secondary} />
        <Text style={{ fontSize: 12, color: theme.muted }}>
          Guardadas localmente solo en este dispositivo.
        </Text>
      </View>

      <View style={{ flexDirection: "row", gap: 8 }}>
        <TextInput
          value={prayerText}
          onChangeText={setPrayerText}
          placeholder="Escribe una petición o gratitud..."
          placeholderTextColor={theme.muted}
          style={[
            styles.input,
            { backgroundColor: theme.surface, borderColor: theme.line, color: theme.ink },
          ]}
        />
        <Button
          size="sm"
          onPress={() => {
            if (!prayerText.trim()) return;
            addPrayer(prayerText);
            setPrayerText("");
          }}
        >
          <Plus size={16} color={theme.primaryInk} />
        </Button>
      </View>

      {prayers.map((pr) => (
        <Pressable
          key={pr.id}
          onPress={() => togglePrayerAnswered(pr.id)}
          style={[styles.prayerRow, { backgroundColor: theme.surface, borderColor: theme.line }]}
        >
          <View
            style={[
              styles.checkCircle,
              {
                backgroundColor: pr.answered ? theme.secondary : theme.bg,
                borderColor: pr.answered ? theme.secondary : theme.line,
              },
            ]}
          >
            {pr.answered && <Check size={12} color="#F7F8F5" />}
          </View>
          <View style={{ flex: 1 }}>
            <Text
              style={{
                fontSize: 13,
                color: theme.ink,
                textDecorationLine: pr.answered ? "line-through" : "none",
                opacity: pr.answered ? 0.6 : 1,
              }}
            >
              {pr.text}
            </Text>
            <Text style={{ fontSize: 11, color: theme.muted, marginTop: 3 }}>
              {pr.createdAt} {pr.answered ? "· Respondida" : ""}
            </Text>
          </View>
        </Pressable>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 14, paddingBottom: 32 },
  verseHero: { backgroundColor: "#102C36", borderRadius: 18, padding: 18 },
  verseBadge: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "#EFC43B",
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  verseText: { color: "#F7F8F5", fontSize: 18, fontWeight: "600", lineHeight: 26, marginTop: 12 },
  verseRef: { color: "#EFC43B", fontSize: 12, fontWeight: "700", marginTop: 8 },
  card: { borderRadius: 16, borderWidth: 1, padding: 15 },
  hymnIcon: { width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  playBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#102C36",
    alignItems: "center",
    justifyContent: "center",
  },
  lyricsBox: { padding: 14, borderRadius: 12 },
  input: {
    flex: 1,
    minHeight: 42,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 13,
    fontSize: 13,
  },
  prayerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    padding: 13,
  },
  checkCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
});
