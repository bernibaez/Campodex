import React from "react";
import { ActivityIndicator, ImageBackground, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { CalendarDays, ChevronRight, Images, MapPin, Users } from "lucide-react-native";
import { useAppState } from "../state/AppState";
import { PageHeader, SectionTitle } from "../components/ui";
import { HERO_IMAGE } from "../data";
import {
  camporeeStatus,
  formatCamporeeDates,
  formatCampers,
  useCamporees,
} from "../services/camporeeService";
import type { Camporee } from "../types";

/** Camporees de la asociación del usuario (más los nacionales), del más reciente al más antiguo. */
export function CamporeesScreen() {
  const { theme, user, openCamporee } = useAppState();
  const { all, live, upcoming, pending, past, loading } = useCamporees(user.associationId);

  const Row = ({ c }: { c: Camporee }) => {
    const status = camporeeStatus(c);
    const campers = formatCampers(c);
    return (
      <Pressable
        onPress={() => openCamporee(c.id)}
        style={[styles.row, { backgroundColor: theme.surface, borderColor: theme.line }]}
        accessibilityRole="button"
        accessibilityLabel={c.title}
      >
        <ImageBackground
          source={c.cover_url ? { uri: c.cover_url } : HERO_IMAGE}
          style={styles.yearBox}
          imageStyle={{ borderRadius: 12 }}
          resizeMode="cover"
        >
          <View style={[styles.yearShade, status !== "past" && { backgroundColor: "rgba(16,44,54,0.35)" }]}>
            <Text style={styles.year}>{c.start_date.slice(0, 4)}</Text>
          </View>
        </ImageBackground>
        <View style={{ flex: 1, gap: 3 }}>
          <View style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}>
            {c.scope !== "Asociación" && (
              <Text style={[styles.tag, { color: theme.amber, backgroundColor: theme.accentSoft }]}>
                {c.scope.toUpperCase()}
              </Text>
            )}
            {c.club_type ? (
              <Text style={[styles.tag, { color: theme.secondary, backgroundColor: theme.secondarySoft }]}>
                {c.club_type.toUpperCase()}
              </Text>
            ) : null}
          </View>
          {/* Nombre del camporee en grande; debajo, qué camporee fue (p. ej. "Camporee de Conquistadores ACD 2023") */}
          <Text style={{ fontSize: 18, fontWeight: "800", color: theme.ink, letterSpacing: -0.3 }} numberOfLines={2}>
            {c.theme ?? c.title}
          </Text>
          {c.theme ? (
            <Text style={{ fontSize: 12.5, fontWeight: "600", color: theme.muted }} numberOfLines={2}>
              {c.title}
            </Text>
          ) : null}
          <View style={styles.metaRow}>
            <CalendarDays size={12} color={theme.muted} />
            <Text style={[styles.meta, { color: theme.muted }]}>{formatCamporeeDates(c)}</Text>
            {campers ? (
              <>
                <Users size={12} color={theme.muted} />
                <Text style={[styles.meta, { color: theme.muted }]}>{campers}</Text>
              </>
            ) : null}
            {c.album_url ? <Images size={12} color={theme.secondary} /> : null}
          </View>
          {c.venue ? (
            <View style={styles.metaRow}>
              <MapPin size={12} color={theme.muted} />
              <Text style={[styles.meta, { color: theme.muted }]} numberOfLines={1}>
                {c.venue}
              </Text>
            </View>
          ) : null}
        </View>
        <ChevronRight size={17} color={theme.muted} />
      </Pressable>
    );
  };

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <PageHeader
        title="Camporees"
        subtitle={`${user.associationName || "Tu asociación"} y camporees nacionales`}
        back
      />

      {loading && all.length === 0 ? <ActivityIndicator color={theme.secondary} /> : null}

      {live && (
        <>
          <SectionTitle title="En curso" />
          <Row c={live} />
        </>
      )}

      <SectionTitle title="Próximo" />
      {upcoming ? (
        <Row c={upcoming} />
      ) : (
        <View style={[styles.empty, { backgroundColor: theme.surface, borderColor: theme.line }]}>
          <Text style={{ fontSize: 13, color: theme.muted, lineHeight: 19 }}>
            Tu asociación todavía no ha anunciado su próximo camporee. Aparecerá aquí en cuanto se publique.
          </Text>
        </View>
      )}

      {pending.length > 0 && (
        <>
          <SectionTitle title="Este año · fecha por confirmar" />
          {pending.map((c) => (
            <Row key={c.id} c={c} />
          ))}
        </>
      )}

      <SectionTitle title={`Anteriores (${past.length})`} />
      {past.map((c) => (
        <Row key={c.id} c={c} />
      ))}
      {past.length === 0 && !loading && (
        <Text style={{ fontSize: 13, color: theme.muted }}>Aún no hay camporees registrados.</Text>
      )}

      <Text style={{ fontSize: 11.5, color: theme.muted, lineHeight: 17, marginTop: 6 }}>
        Datos recopilados de las webs oficiales de las asociaciones y de la prensa dominicana. Cada camporee
        enlaza a su fuente.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 10, paddingBottom: 32 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  yearBox: { width: 64, height: 64, borderRadius: 12, overflow: "hidden", backgroundColor: "#102C36" },
  yearShade: {
    flex: 1,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "flex-end",
    paddingBottom: 6,
    backgroundColor: "rgba(16,44,54,0.5)",
  },
  year: { fontSize: 14, fontWeight: "800", letterSpacing: -0.3, color: "#F7F8F5" },
  tag: {
    fontSize: 9.5,
    fontWeight: "800",
    letterSpacing: 0.6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    overflow: "hidden",
  },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 5, flexWrap: "wrap" },
  meta: { fontSize: 11.5, marginRight: 6 },
  empty: { padding: 14, borderRadius: 14, borderWidth: 1 },
});
