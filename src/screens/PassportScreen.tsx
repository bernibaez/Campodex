import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import {
  Award,
  Check,
  CheckCircle2,
  Compass,
  FileBadge,
  HeartHandshake,
  Lock,
  Medal,
  Sparkles,
  TentTree,
  Trophy,
} from "lucide-react-native";
import { camporeeInfo, pastCamporees } from "../data";
import { useAppState } from "../state/AppState";
import type { PassportBadge } from "../types";
import { Button, ListRow, PageHeader, ProgressBar, SectionTitle } from "../components/ui";

function BadgeIcon({ name, color }: { name: PassportBadge["iconName"]; color: string }) {
  switch (name) {
    case "compass":
      return <Compass size={20} color={color} />;
    case "heart":
      return <HeartHandshake size={20} color={color} />;
    case "trophy":
      return <Trophy size={20} color={color} />;
    case "tent":
      return <TentTree size={20} color={color} />;
    case "award":
      return <Award size={20} color={color} />;
    case "check":
      return <CheckCircle2 size={20} color={color} />;
  }
}

export function PassportScreen() {
  const {
    theme,
    badges,
    challenges,
    advanceChallenge,
    completedSpecialtiesCount,
    navigate,
  } = useAppState();

  const unlocked = badges.filter((b) => b.unlocked).length;
  const stampsTotal = 20;
  const stamps = 12 + unlocked;
  const pct = Math.min(100, Math.round((stamps / stampsTotal) * 100));

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <PageHeader
        title="Pasaporte digital"
        subtitle="Recorrido de aprendizaje, servicio y fe"
        back
      />

      <View style={styles.cover}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
          <View style={{ flex: 1 }}>
            <Text style={styles.coverEyebrow}>{camporeeInfo.name.toUpperCase()}</Text>
            <Text style={styles.coverTitle}>Tu aventura deja huella.</Text>
            <Text style={styles.coverSub}>
              {stamps} de {stampsTotal} sellos · {completedSpecialtiesCount} especialidades
            </Text>
          </View>
          <View style={styles.medalBox}>
            <Medal size={22} color="#EFC43B" />
          </View>
        </View>
        <View style={{ marginTop: 16 }}>
          <ProgressBar
            value={pct}
            label="Progreso general"
            tint="#EFC43B"
            trackColor="rgba(247,248,245,0.16)"
            labelColor="rgba(247,248,245,0.75)"
            percentColor="#EFC43B"
          />
        </View>
      </View>

      <SectionTitle title="Desafíos diarios" />
      <View style={{ gap: 10 }}>
        {challenges.map((ch) => (
          <View
            key={ch.id}
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.line, gap: 10 },
            ]}
          >
            <View style={{ flexDirection: "row", justifyContent: "space-between", gap: 10 }}>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                  <Sparkles size={11} color={theme.amber} />
                  <Text style={{ fontSize: 10, fontWeight: "700", color: theme.amber }}>
                    {ch.badgeName.toUpperCase()} · +{ch.xp} PTS
                  </Text>
                </View>
                <Text style={{ fontSize: 14.5, fontWeight: "700", color: theme.ink, marginTop: 3 }}>
                  {ch.title}
                </Text>
                <Text style={{ fontSize: 12, color: theme.muted, marginTop: 2 }}>
                  {ch.description}
                </Text>
              </View>
              {ch.completed ? (
                <View style={[styles.donePill, { backgroundColor: theme.secondarySoft }]}>
                  <Check size={12} color={theme.secondary} />
                  <Text style={{ fontSize: 11, fontWeight: "700", color: theme.secondary }}>Listo</Text>
                </View>
              ) : (
                <Button size="sm" variant="soft" onPress={() => advanceChallenge(ch.id)}>
                  Registrar
                </Button>
              )}
            </View>
            <ProgressBar
              value={(ch.current / ch.target) * 100}
              label={`${ch.current} de ${ch.target} completados`}
              showPercent={false}
            />
          </View>
        ))}
      </View>

      <SectionTitle title="Insignias y sellos" action={`${unlocked}/${badges.length}`} />
      <View style={styles.grid}>
        {badges.map((b) => (
          <View
            key={b.id}
            style={[
              styles.badgeCard,
              {
                backgroundColor: b.unlocked ? theme.surface : theme.bg,
                borderColor: b.unlocked ? theme.line : theme.line,
                opacity: b.unlocked ? 1 : 0.7,
              },
            ]}
          >
            <View
              style={[
                styles.badgeIcon,
                { backgroundColor: b.unlocked ? theme.accentSoft : theme.surface2 },
              ]}
            >
              {b.unlocked ? (
                <BadgeIcon name={b.iconName} color={theme.amber} />
              ) : (
                <Lock size={17} color={theme.muted} />
              )}
            </View>
            <Text style={{ fontSize: 13.5, fontWeight: "700", color: theme.ink, marginTop: 10 }}>
              {b.name}
            </Text>
            <Text style={{ fontSize: 11, color: theme.muted, marginTop: 3, lineHeight: 16 }}>
              {b.description}
            </Text>
            <Text
              style={{
                fontSize: 10,
                fontWeight: "600",
                color: b.unlocked ? theme.secondary : theme.muted,
                marginTop: 6,
              }}
            >
              {b.unlocked ? b.unlockedDate : "Bloqueado"}
            </Text>
          </View>
        ))}
      </View>

      <SectionTitle
        title="Certificados e historial"
        action="Ver todos"
        onAction={() => navigate("certificates")}
      />
      <View style={{ gap: 8 }}>
        <ListRow
          icon={<FileBadge size={17} color={theme.secondary} />}
          title="Mis certificados"
          detail="Participación y especialidades"
          onPress={() => navigate("certificates")}
        />
        {pastCamporees.map((camp) => (
          <ListRow
            key={camp.id}
            icon={<Award size={17} color={theme.secondary} />}
            title={camp.name}
            detail={`${camp.location} · ${camp.stamps} sellos`}
            onPress={() => navigate("certificates")}
          />
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 14, paddingBottom: 32 },
  cover: { backgroundColor: "#102C36", borderRadius: 18, padding: 18 },
  coverEyebrow: { color: "#EFC43B", fontSize: 10, fontWeight: "700", letterSpacing: 1.2 },
  coverTitle: { color: "#F7F8F5", fontSize: 21, fontWeight: "700", marginTop: 4 },
  coverSub: { color: "rgba(247,248,245,0.75)", fontSize: 12.5, marginTop: 4 },
  medalBox: {
    width: 44,
    height: 44,
    borderRadius: 13,
    backgroundColor: "rgba(239,196,59,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  card: { borderRadius: 14, borderWidth: 1, padding: 14 },
  donePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    alignSelf: "flex-start",
  },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  badgeCard: { width: "48.3%", borderRadius: 14, borderWidth: 1, padding: 14 },
  badgeIcon: {
    width: 40,
    height: 40,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
});
