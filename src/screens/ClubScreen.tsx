import React from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  BadgeCheck,
  Building2,
  CalendarDays,
  Camera,
  ChevronRight,
  MapPin,
  ShieldCheck,
  Trophy,
  Users,
  Utensils,
} from "lucide-react-native";
import { clubsCatalog, resolveCampImage } from "../data";
import { useAppState } from "../state/AppState";
import { currentDayId } from "../services/camporeePhase";
import { agendaDays } from "../data/mockData";
import { Button, PageHeader, SectionTitle } from "../components/ui";

export function ClubScreen() {
  const {
    theme,
    user,
    rankedClubs,
    roster,
    activities,
    clubCampSites,
    clubMenus,
    clubAnnouncements,
    navigate,
    openOnMap,
    camporeePhase,
  } = useAppState();
  const club = clubsCatalog.find((c) => c.id === user.clubId) || clubsCatalog[0];
  const rankIdx = rankedClubs.findIndex((c) => c.name === club.name);
  const rankedClub = rankIdx >= 0 ? rankedClubs[rankIdx] : null;
  const members = roster.filter((p) => p.club === club.name);
  const myAnnouncements = clubAnnouncements.filter((a) => a.clubId === club.id);

  const myCampSite =
    clubCampSites.find((s) => s.clubId === user.clubId) || clubCampSites[0];
  const todayMeals = clubMenus.filter(
    (m) => (m.clubId === user.clubId || m.clubId === "cl-leones") && m.dayId === currentDayId(camporeePhase),
  );

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <PageHeader
        title={club.name}
        subtitle={[user.zoneName ?? user.districtName, user.associationName].filter(Boolean).join(" · ")}
        back
      />

      <View style={styles.hero}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
              <ShieldCheck size={12} color="#EFC43B" />
              <Text style={styles.heroEyebrow}>CLUB AUTORIZADO · {club.foundedYear}</Text>
            </View>
            <Text style={styles.heroName}>{club.name}</Text>
            <Text style={styles.heroMotto}>“{club.motto}”</Text>
          </View>
          <View style={styles.heroIcon}>
            <Users size={19} color="#EFC43B" />
          </View>
        </View>

        <View style={styles.kpiRow}>
          <View style={styles.kpiCell}>
            <Text style={styles.kpiVal}>
              {club.presentCount}/{club.memberCount}
            </Text>
            <Text style={styles.kpiLbl}>Presentes</Text>
          </View>
          <View style={styles.kpiCell}>
            <Text style={styles.kpiVal}>{rankIdx >= 0 ? `${rankIdx + 1}.º` : "—"}</Text>
            <Text style={styles.kpiLbl}>Ranking camporee</Text>
          </View>
          <View style={styles.kpiCell}>
            <Text style={[styles.kpiVal, { color: "#EFC43B" }]}>{rankedClub ? rankedClub.score : "—"}</Text>
            <Text style={styles.kpiLbl}>Puntos camporee</Text>
          </View>
        </View>
      </View>

      {/* Director & Camp Parcel Location + Photos */}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
          <View>
            <Text style={{ fontSize: 11, color: theme.muted }}>Dirección del club</Text>
            <Text style={{ fontSize: 14.5, fontWeight: "700", color: theme.ink }}>{club.director}</Text>
          </View>
          <Button
            size="sm"
            variant="secondary"
            onPress={() => openOnMap(myCampSite?.id || "clubs")}
          >
            <MapPin size={13} color={theme.secondary} />
            <Text style={{ color: theme.ink, fontWeight: "600", fontSize: 12 }}>
              {myCampSite ? `Parcela ${myCampSite.parcelCode}` : "Sector B-14"}
            </Text>
          </Button>
        </View>
        <View style={[styles.churchRow, { borderTopColor: theme.line }]}>
          <Building2 size={13} color={theme.secondary} />
          <Text style={{ fontSize: 12, color: theme.muted, flex: 1 }}>
            {[user.churchName, user.unionName].filter(Boolean).join(" · ")}
          </Text>
        </View>

        {myCampSite && myCampSite.photos.length > 0 && (
          <View style={{ marginTop: 12, gap: 8 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                <Camera size={13} color={theme.secondary} />
                <Text style={{ fontSize: 12, fontWeight: "700", color: theme.ink }}>
                  Fotos del campamento ({myCampSite.photos.length})
                </Text>
              </View>
              <Pressable onPress={() => openOnMap(myCampSite.id)}>
                <Text style={{ fontSize: 11.5, fontWeight: "600", color: theme.secondary }}>
                  Abrir en mapa
                </Text>
              </Pressable>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {myCampSite.photos.map((photo) => (
                <Pressable
                  key={photo.id}
                  onPress={() => openOnMap(myCampSite.id)}
                  style={[styles.campPhotoBox, { borderColor: theme.line }]}
                >
                  <Image
                    source={resolveCampImage(photo.imageUri, photo.useLocalHero, "setup")}
                    style={styles.campPhoto}
                    resizeMode="cover"
                  />
                </Pressable>
              ))}
            </ScrollView>
          </View>
        )}
      </View>

      {/* Club Announcements from Director */}
      {myAnnouncements.length > 0 && (
        <View style={{ gap: 8 }}>
          <SectionTitle title="Anuncios del club" action={`${myAnnouncements.length}`} />
          {myAnnouncements.slice(0, 2).map((ann) => (
            <View
              key={ann.id}
              style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}
            >
              <Text style={{ fontSize: 14, fontWeight: "700", color: theme.ink }}>{ann.title}</Text>
              <Text style={{ fontSize: 12.5, color: theme.muted, marginTop: 3, lineHeight: 18 }}>
                {ann.body}
              </Text>
              <Text style={{ fontSize: 11, color: theme.secondary, marginTop: 6 }}>
                {ann.authorName} · {ann.createdAt}
              </Text>
            </View>
          ))}
        </View>
      )}

      {/* Club Food Menu Today Shortcut */}
      <SectionTitle
        title="Menú de comida del club"
        action="Ver menú completo"
        onAction={() => navigate("food")}
      />
      <Pressable
        onPress={() => navigate("food")}
        style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line, gap: 10 }]}
      >
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <View style={[styles.badgeIcon, { backgroundColor: theme.secondarySoft }]}>
              <Utensils size={15} color={theme.secondary} />
            </View>
            <View>
              <Text style={{ fontSize: 14, fontWeight: "700", color: theme.ink }}>
                {camporeePhase.phase === "live" ? "Hoy" : "Primer día"} ·{" "}
                {(agendaDays.find((d) => d.id === currentDayId(camporeePhase)) ?? agendaDays[0]).fullLabel.split(" · ")[0]}
              </Text>
              <Text style={{ fontSize: 11.5, color: theme.muted }}>
                {myCampSite?.kitchenArea || "Cocina del club"}
              </Text>
            </View>
          </View>
          <ChevronRight size={16} color={theme.muted} />
        </View>
        <View style={{ gap: 6 }}>
          {todayMeals.slice(0, 3).map((meal) => (
            <View key={meal.id} style={styles.mealPreviewRow}>
              <Text style={{ fontSize: 11.5, fontWeight: "700", color: theme.secondary, width: 72 }}>
                {meal.type}
              </Text>
              <Text style={{ fontSize: 12, color: theme.ink, flex: 1 }} numberOfLines={1}>
                {meal.dishes[0]}
              </Text>
              <Text style={{ fontSize: 11, color: theme.muted }}>{meal.time.split(" – ")[0]}</Text>
            </View>
          ))}
        </View>
      </Pressable>

      <SectionTitle
        title="Puntuaciones del camporee"
        action={rankedClub ? "Ver ranking" : undefined}
        onAction={rankedClub ? () => navigate("ranking") : undefined}
      />
      {!rankedClub && (
        <Text style={{ fontSize: 12.5, color: theme.muted, lineHeight: 18 }}>
          {camporeePhase.phase === "live" || camporeePhase.phase === "finished"
            ? "Tu club no compite en este camporee."
            : "El ranking y las puntuaciones aparecen cuando empiece el camporee."}
        </Text>
      )}
      {(rankedClub?.evaluations || []).slice(0, 3).map((ev) => (
        <View
          key={ev.id}
          style={[styles.row, { backgroundColor: theme.surface, borderColor: theme.line }]}
        >
          <View style={[styles.badgeIcon, { backgroundColor: theme.accentSoft }]}>
            <Trophy size={15} color={theme.amber} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14, fontWeight: "600", color: theme.ink }}>
              {ev.competition}
            </Text>
            <Text style={{ fontSize: 11.5, color: theme.muted }}>{ev.dateLabel}</Text>
          </View>
          <Text style={{ fontSize: 14.5, fontWeight: "700", color: theme.ink }}>
            {ev.totalScore}/{ev.maxScore}
          </Text>
        </View>
      ))}

      <SectionTitle title="Participantes autorizados" action={`${members.length}`} />
      {members.map((m) => (
        <View
          key={m.id}
          style={[styles.row, { backgroundColor: theme.surface, borderColor: theme.line }]}
        >
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14, fontWeight: "600", color: theme.ink }}>{m.name}</Text>
            <Text style={{ fontSize: 12, color: theme.muted }}>
              {m.category} · {m.role}
            </Text>
          </View>
          <View
            style={[
              styles.statusPill,
              { backgroundColor: m.checkedIn ? theme.secondarySoft : theme.bg },
            ]}
          >
            {m.checkedIn && <BadgeCheck size={12} color={theme.secondary} />}
            <Text
              style={{
                fontSize: 11,
                fontWeight: "600",
                color: m.checkedIn ? theme.secondary : theme.muted,
              }}
            >
              {m.checkedIn ? "Presente" : "En campo"}
            </Text>
          </View>
        </View>
      ))}

      <SectionTitle
        title="Próximas actividades"
        action="Agenda"
        onAction={() => navigate("agenda")}
      />
      {activities
        .filter((a) => a.status !== "completed")
        .slice(0, 2)
        .map((a) => (
          <View
            key={a.id}
            style={[styles.row, { backgroundColor: theme.surface, borderColor: theme.line }]}
          >
            <CalendarDays size={16} color={theme.secondary} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 14, fontWeight: "600", color: theme.ink }}>{a.title}</Text>
              <Text style={{ fontSize: 12, color: theme.muted }}>
                {a.dayLabel} · {a.time} · {a.place}
              </Text>
            </View>
          </View>
        ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 14, paddingBottom: 32 },
  hero: { backgroundColor: "#102C36", borderRadius: 18, padding: 18 },
  heroEyebrow: { color: "#EFC43B", fontSize: 10, fontWeight: "700", letterSpacing: 1 },
  heroName: { color: "#F7F8F5", fontSize: 21, fontWeight: "700", marginTop: 6 },
  heroMotto: { color: "rgba(247,248,245,0.75)", fontSize: 12.5, fontStyle: "italic", marginTop: 4 },
  heroIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "rgba(239,196,59,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  kpiRow: {
    flexDirection: "row",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(247,248,245,0.14)",
    marginTop: 14,
    paddingTop: 12,
  },
  kpiCell: { flex: 1, alignItems: "center" },
  kpiVal: { color: "#F7F8F5", fontSize: 17, fontWeight: "700" },
  kpiLbl: { color: "rgba(247,248,245,0.65)", fontSize: 10.5 },
  card: { borderRadius: 14, borderWidth: 1, padding: 14 },
  churchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: 12,
    paddingTop: 10,
  },
  campPhotoBox: {
    width: 112,
    height: 74,
    borderRadius: 10,
    overflow: "hidden",
    borderWidth: 1,
  },
  campPhoto: { width: "100%", height: "100%" },
  mealPreviewRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    padding: 13,
  },
  badgeIcon: { width: 34, height: 34, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
});
