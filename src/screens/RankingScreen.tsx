import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  ChevronRight,
  Medal,
  Minus,
  Sparkles,
  Trophy,
} from "lucide-react-native";
import { useAppState } from "../state/AppState";
import type { RankedClub } from "../types";
import { BottomSheet } from "../components/BottomSheet";
import { Button, Chip, PageHeader, ProgressBar, SectionTitle } from "../components/ui";

const COMPETITIONS = [
  "Todas",
  "Marchas y orden cerrado",
  "Inspección de campamento",
  "Biblia en acción",
  "Nudos y pionerismo",
];

export function RankingScreen() {
  const { theme, rankedClubs, user, role, navigate, camporeePhase } = useAppState();
  const [compFilter, setCompFilter] = useState("Todas");
  const [selectedClubId, setSelectedClubId] = useState<string | null>(null);

  const sorted = useMemo(() => {
    return [...rankedClubs]
      .filter(
        (c) =>
          compFilter === "Todas" || c.evaluations.some((ev) => ev.competition === compFilter),
      )
      .sort((a, b) => b.score - a.score);
  }, [rankedClubs, compFilter]);

  const top3 = sorted.slice(0, 3);
  const selectedClub: RankedClub | null = selectedClubId
    ? rankedClubs.find((c) => c.id === selectedClubId) || null
    : null;

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <PageHeader
        title="Competencias y ranking"
        subtitle={
          camporeePhase.phase === "live"
            ? `Solo clubes inscritos · Día ${camporeePhase.day} de ${camporeePhase.total}`
            : "Resultados finales · clubes inscritos"
        }
        back
      />

      {top3.length >= 3 && (
        <View style={styles.podiumRow}>
          <Pressable
            onPress={() => setSelectedClubId(top3[1].id)}
            style={[
              styles.podiumSide,
              { backgroundColor: theme.surface, borderColor: theme.line },
            ]}
          >
            <View style={[styles.rankDot, { backgroundColor: theme.bg }]}>
              <Text style={{ fontWeight: "700", color: theme.ink }}>2</Text>
            </View>
            <Text style={[styles.podName, { color: theme.ink }]} numberOfLines={2}>
              {top3[1].name}
            </Text>
            <Text style={{ fontSize: 12.5, fontWeight: "700", color: theme.secondary, marginTop: 4 }}>
              {top3[1].score} pts
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setSelectedClubId(top3[0].id)}
            style={styles.podiumFirst}
          >
            <View style={styles.firstTrophy}>
              <Trophy size={18} color="#102C36" />
            </View>
            <Text style={[styles.podName, { color: "#F7F8F5" }]} numberOfLines={2}>
              {top3[0].name}
            </Text>
            <Text style={{ fontSize: 14.5, fontWeight: "700", color: "#EFC43B", marginTop: 4 }}>
              {top3[0].score} pts
            </Text>
          </Pressable>

          <Pressable
            onPress={() => setSelectedClubId(top3[2].id)}
            style={[
              styles.podiumSide,
              { backgroundColor: theme.surface, borderColor: theme.line },
            ]}
          >
            <View style={[styles.rankDot, { backgroundColor: theme.bg }]}>
              <Text style={{ fontWeight: "700", color: theme.ink }}>3</Text>
            </View>
            <Text style={[styles.podName, { color: theme.ink }]} numberOfLines={2}>
              {top3[2].name}
            </Text>
            <Text style={{ fontSize: 12.5, fontWeight: "700", color: theme.secondary, marginTop: 4 }}>
              {top3[2].score} pts
            </Text>
          </Pressable>
        </View>
      )}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {COMPETITIONS.map((c) => (
          <Chip key={c} label={c} active={compFilter === c} onPress={() => setCompFilter(c)} />
        ))}
      </ScrollView>

      <SectionTitle title="Clasificación general" />
      {sorted.length === 0 && (
        <Text style={{ fontSize: 13, color: theme.muted, lineHeight: 19 }}>
          {rankedClubs.length === 0
            ? "Todavía no hay clubes con la inscripción aprobada en este camporee."
            : "Ningún club tiene resultados en esta competencia."}
        </Text>
      )}
      <View style={{ gap: 8 }}>
        {sorted.map((club, index) => {
          const rank = index + 1;
          const delta = club.previousRank - rank;
          const isMine = club.name === user.clubName;
          return (
            <Pressable
              key={club.id}
              onPress={() => setSelectedClubId(club.id)}
              style={[
                styles.row,
                {
                  backgroundColor: isMine ? theme.secondarySoft : theme.surface,
                  borderColor: isMine ? theme.secondary : theme.line,
                },
              ]}
            >
              <View style={{ width: 26, alignItems: "center" }}>
                <Text
                  style={{
                    fontSize: 15,
                    fontWeight: "700",
                    color: rank === 1 ? theme.amber : theme.ink,
                  }}
                >
                  {rank}
                </Text>
                {delta > 0 ? (
                  <ArrowUp size={11} color={theme.secondary} />
                ) : delta < 0 ? (
                  <ArrowDown size={11} color={theme.danger} />
                ) : (
                  <Minus size={10} color={theme.muted} />
                )}
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: "700", color: theme.ink }}>
                  {club.name} {isMine ? "· Tu club" : ""}
                </Text>
                <Text style={{ fontSize: 12, color: theme.muted }}>
                  {club.association} · {club.category}
                </Text>
              </View>
              <View style={{ alignItems: "flex-end" }}>
                <Text style={{ fontSize: 14.5, fontWeight: "700", color: theme.ink }}>
                  {club.score}
                </Text>
                <Text style={{ fontSize: 10, color: theme.muted }}>
                  {club.medals.gold}O · {club.medals.silver}P · {club.medals.bronze}B
                </Text>
              </View>
              <ChevronRight size={15} color={theme.muted} />
            </Pressable>
          );
        })}
      </View>

      {role === "organizer" && (
        <Button fullWidth onPress={() => navigate("organizer-eval")}>
          <Sparkles size={15} color={theme.primaryInk} />
          <Text style={{ color: theme.primaryInk, fontWeight: "600" }}>
            Registrar nueva evaluación
          </Text>
        </Button>
      )}

      <BottomSheet
        open={Boolean(selectedClub)}
        onClose={() => setSelectedClubId(null)}
        title={selectedClub?.name}
        subtitle={
          selectedClub ? `${selectedClub.association} · ${selectedClub.score} pts` : ""
        }
      >
        {selectedClub && (
          <View style={{ gap: 14 }}>
            {selectedClub.evaluations.map((ev) => (
              <View
                key={ev.id}
                style={[
                  styles.evalCard,
                  { backgroundColor: theme.surface, borderColor: theme.line },
                ]}
              >
                <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 11, fontWeight: "600", color: theme.secondary }}>
                      {ev.dateLabel}
                    </Text>
                    <Text style={{ fontSize: 15, fontWeight: "700", color: theme.ink }}>
                      {ev.competition}
                    </Text>
                    <Text style={{ fontSize: 11.5, color: theme.muted }}>
                      Evaluador: {ev.evaluator}
                    </Text>
                  </View>
                  <View style={{ alignItems: "flex-end" }}>
                    <Text style={{ fontSize: 17, fontWeight: "700", color: theme.ink }}>
                      {ev.totalScore}/{ev.maxScore}
                    </Text>
                    {ev.medal && (
                      <View style={[styles.medalPill, { backgroundColor: theme.accentSoft }]}>
                        <Medal size={11} color={theme.amber} />
                        <Text style={{ fontSize: 10, fontWeight: "700", color: theme.amber }}>
                          {ev.medal}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>

                <View style={{ gap: 8, marginTop: 10 }}>
                  {ev.criteria.map((cr) => (
                    <ProgressBar
                      key={cr.label}
                      value={(cr.score / cr.max) * 100}
                      label={`${cr.label} (${cr.score}/${cr.max})`}
                      showPercent={false}
                    />
                  ))}
                </View>

                {ev.penalty > 0 && (
                  <View style={[styles.penBox, { backgroundColor: theme.dangerSoft }]}>
                    <AlertTriangle size={14} color={theme.danger} />
                    <Text style={{ flex: 1, fontSize: 12, color: theme.danger }}>
                      Penalización −{ev.penalty} pts: {ev.penaltyReason}
                    </Text>
                  </View>
                )}
              </View>
            ))}
          </View>
        )}
      </BottomSheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 14, paddingBottom: 32 },
  podiumRow: { flexDirection: "row", alignItems: "flex-end", gap: 8, paddingTop: 6 },
  podiumSide: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    alignItems: "center",
  },
  podiumFirst: {
    flex: 1.12,
    backgroundColor: "#102C36",
    borderRadius: 16,
    padding: 14,
    paddingVertical: 18,
    alignItems: "center",
  },
  rankDot: { width: 26, height: 26, borderRadius: 13, alignItems: "center", justifyContent: "center" },
  firstTrophy: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#EFC43B",
    alignItems: "center",
    justifyContent: "center",
  },
  podName: { fontSize: 12, fontWeight: "600", textAlign: "center", marginTop: 8 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    padding: 13,
  },
  evalCard: { borderRadius: 14, borderWidth: 1, padding: 14 },
  medalPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    marginTop: 4,
  },
  penBox: {
    flexDirection: "row",
    gap: 8,
    padding: 10,
    borderRadius: 10,
    marginTop: 10,
    alignItems: "center",
  },
});
