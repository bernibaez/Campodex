import React, { useRef } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  Award,
  Bookmark,
  ChevronRight,
  Heart,
  Map,
  MapPin,
  Navigation,
  QrCode,
  Sparkles,
  Trophy,
  Users,
  CalendarDays,
} from "lucide-react-native";
import { HERO_IMAGE, resolveCampImage } from "../data";
import { useCountdown } from "../hooks/useCamporeeHooks";
import { useAppState } from "../state/AppState";
import { FadeInView, PulseDot } from "../components/Motion";
import { ProgressRing, SectionTitle } from "../components/ui";
import { useCamporeeMode } from "../state/camporeeMode";
import { CamporeeModeBanner } from "./CamporeeGate";
import { DirectorHomeCard } from "./director/DirectorHomeCard";
import { MissionsCard, ReflectionCard } from "../components/DailyUI";
import {
  camporeeDay,
  camporeeStatus,
  formatCamporeeDates,
  formatCampers,
  useCamporees,
} from "../services/camporeeService";

const WEEKDAYS = ["DOMINGO", "LUNES", "MARTES", "MIÉRCOLES", "JUEVES", "VIERNES", "SÁBADO"];
const MONTHS = ["ENERO", "FEBRERO", "MARZO", "ABRIL", "MAYO", "JUNIO", "JULIO", "AGOSTO", "SEPTIEMBRE", "OCTUBRE", "NOVIEMBRE", "DICIEMBRE"];

export function HomeScreen() {
  const {
    theme,
    user,
    role,
    navigate,
    openOnMap,
    attendedCount,
    totalTrackedAttendance,
    activities,
    specialties,
    rankedClubs,
    posts,
    toggleLikePost,
    toggleSavePost,
  } = useAppState();
  const camp = useCamporeeMode();
  const homeScroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const reflectionY = useRef(0);

  // Camporee destacado de la asociación del usuario: en curso, próximo o el último realizado.
  const { featured } = useCamporees(user.associationId);
  const status = featured ? camporeeStatus(featured) : null;
  const { day, total } = featured ? camporeeDay(featured) : { day: 0, total: null };
  const countdown = useCountdown(featured ? `${featured.start_date}T00:00:00` : new Date().toISOString());
  const today = new Date();
  const todayLabel = `${WEEKDAYS[today.getDay()]} ${today.getDate()} DE ${MONTHS[today.getMonth()]}`;
  const heroPill =
    status === "live"
      ? `EN VIVO${total ? ` · DÍA ${day} DE ${total}` : ""}`
      : status === "upcoming"
        ? "PRÓXIMO CAMPOREE"
        : status === "tbd"
          ? "ESTE AÑO · FECHA POR CONFIRMAR"
          : "ÚLTIMO CAMPOREE · PRÓXIMO POR ANUNCIAR";
  const currentActivity =
    activities.find((a) => a.status === "now") ||
    activities.find((a) => a.status === "upcoming") ||
    activities[0];

  const myClubRank = rankedClubs.findIndex((c) => c.name === user.clubName) + 1;
  const inProgressSpecialties = specialties.filter(
    (s) => s.enrolled && s.validationStatus !== "validated",
  ).length;
  const featuredPost = posts[0];
  const remaining = Math.max(0, totalTrackedAttendance - attendedCount);
  const isNow = currentActivity.status === "now";
  // Antes del camporee la tarjeta anuncia su primera actividad; si no hay camporee o ya terminó, no se muestra.
  const showActivity = camp.phase.phase === "live" || camp.phase.phase === "upcoming";
  const activityEyebrow =
    camp.phase.phase === "live"
      ? `${isNow ? "EN CURSO" : "PRÓXIMA"} · ${currentActivity.time} – ${currentActivity.endTime}`
      : `AL EMPEZAR EL CAMPOREE · ${currentActivity.dayLabel.toUpperCase()} · ${currentActivity.time}`;

  return (
    <ScrollView
      ref={homeScroll}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* Minimal Greeting */}
      <View style={styles.greetingRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.eyebrow, { color: theme.secondary }]}>
            {status === "live" && total ? `DÍA ${day} DE ${total} · ` : ""}
            {todayLabel}
          </Text>
          <Text style={[styles.hello, { color: theme.ink }]}>
            Hola, {user.firstName}
          </Text>
          <Text style={[styles.greetingSub, { color: theme.muted }]}>
            {user.clubName} · {user.category}
          </Text>
        </View>
        <Pressable
          onPress={() => navigate("profile")}
          style={[
            styles.avatar,
            { backgroundColor: theme.primary },
          ]}
        >
          <Text style={[styles.avatarText, { color: theme.primaryInk }]}>
            {user.avatarInitials}
          </Text>
        </Pressable>
      </View>

      {/* Camporee destacado de la asociación: toca para ver todos */}
      <FadeInView delay={30}>
        <Pressable
          onPress={() => navigate("camporees")}
          accessibilityRole="button"
          accessibilityLabel="Ver los camporees de mi asociación"
          style={styles.hero}
        >
          <Image
            source={featured?.cover_url ? { uri: featured.cover_url } : HERO_IMAGE}
            defaultSource={HERO_IMAGE}
            style={styles.heroImg}
            resizeMode="cover"
          />
          <View style={styles.heroShade} />

          {/* En pantallas pequeñas las pastillas no caben: se deslizan a la izquierda para leerlas completas. */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.heroTop}
            contentContainerStyle={styles.heroTopRow}
          >
            <Pressable onPress={() => navigate("camporees")} style={styles.livePill}>
              <PulseDot color="#EFC43B" size={6} />
              <Text style={styles.livePillText} numberOfLines={1}>
                {featured ? heroPill : "CAMPOREES"}
              </Text>
            </Pressable>
            <Pressable onPress={() => navigate("camporees")} style={styles.livePill}>
              <Text style={styles.livePillText} numberOfLines={1}>
                VER TODOS
              </Text>
              <ChevronRight size={12} color="#F7F8F5" />
            </Pressable>
          </ScrollView>

          <View style={styles.heroCopy}>
            <Text style={styles.heroEvent} numberOfLines={2}>
              {featured ? featured.title : "Camporees de tu asociación"}
            </Text>
            <Text style={styles.heroMotto} numberOfLines={1}>
              {featured?.theme ? `«${featured.theme}»` : featured ? formatCamporeeDates(featured) : "Cargando…"}
            </Text>

            {featured && status === "upcoming" ? (
              <View style={styles.countdownRow}>
                {[
                  ["Días", countdown.days],
                  ["Horas", countdown.hours],
                  ["Min", countdown.minutes],
                  ["Seg", countdown.seconds],
                ].map(([label, val]) => (
                  <View key={String(label)} style={styles.countdownCell}>
                    <Text style={styles.countdownVal}>{String(val).padStart(2, "0")}</Text>
                    <Text style={styles.countdownLbl}>{label}</Text>
                  </View>
                ))}
              </View>
            ) : featured ? (
              <View style={styles.heroLocationRow}>
                <View style={styles.locInline}>
                  <MapPin size={12} color="#EFC43B" />
                  <Text style={styles.heroLocText} numberOfLines={1}>
                    {featured.venue ?? formatCamporeeDates(featured)}
                  </Text>
                </View>
                <Text style={styles.heroClubsText}>
                  {formatCampers(featured) ? `${formatCampers(featured)} acampantes` : formatCamporeeDates(featured)}
                </Text>
              </View>
            ) : null}
          </View>
        </Pressable>
      </FadeInView>

      {/* Primary Digital Credential Bar (#102C36) */}
      <Pressable
        onPress={() => navigate("credential")}
        style={[
          styles.passCard,
          { backgroundColor: theme.isDark ? "#142E38" : "#102C36" },
        ]}
      >
        <View style={styles.passIcon}>
          <QrCode size={19} color="#EFC43B" strokeWidth={2} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.passTitle}>Credencial digital</Text>
          <Text style={styles.passSub}>
            {user.uniqueCode} ·{" "}
            {user.credentialStatus === "active"
              ? "Pase QR activo"
              : user.credentialStatus === "pending"
                ? "QR pendiente de aprobación"
                : user.credentialStatus === "no_club"
                  ? "Sin club · QR inactivo"
                  : "QR inactivo · revisar"}
          </Text>
        </View>
        <ChevronRight size={18} color="rgba(247,248,245,0.65)" />
      </Pressable>

      {/* Current / Next Activity — Clean Light Surface */}
      {showActivity && (
      <View
        style={[
          styles.activityCard,
          { backgroundColor: theme.surface, borderColor: theme.line },
        ]}
      >
        <View
          style={[
            styles.accentStripe,
            { backgroundColor: isNow ? theme.accent : theme.secondary },
          ]}
        />
        <View style={{ flex: 1, gap: 6 }}>
          <View style={styles.rowBetween}>
            <View style={styles.statusInline}>
              <View
                style={[
                  styles.miniDot,
                  { backgroundColor: isNow ? theme.accent : theme.secondary },
                ]}
              />
              <Text
                style={[
                  styles.activityEyebrow,
                  { color: isNow ? theme.amber : theme.secondary },
                ]}
              >
                {activityEyebrow}
              </Text>
            </View>
            {camp.unlocked && (
            <Pressable
              onPress={() => openOnMap(currentActivity.locationId)}
              style={[styles.mapLink, { backgroundColor: theme.bg }]}
              hitSlop={6}
            >
              <Navigation size={11} color={theme.secondary} />
              <Text style={[styles.mapLinkText, { color: theme.secondary }]}>Mapa</Text>
            </Pressable>
            )}
          </View>

          <Pressable onPress={() => navigate("agenda")}>
            <Text style={[styles.activityTitle, { color: theme.ink }]} numberOfLines={2}>
              {currentActivity.title}
            </Text>
            <Text style={[styles.activityMeta, { color: theme.muted }]} numberOfLines={1}>
              {currentActivity.place} · {currentActivity.leader}
            </Text>
          </Pressable>
        </View>
      </View>
      )}

      {role === "club_director" && <DirectorHomeCard />}

      <CamporeeModeBanner />

      {/* Reflexión del día y misiones diarias */}
      <View onLayout={(e) => (reflectionY.current = e.nativeEvent.layout.y)}>
        <ReflectionCard />
      </View>
      <MissionsCard onReflection={() => homeScroll.current?.scrollTo({ y: Math.max(0, reflectionY.current - 12), animated: true })} />

      {/* Compact Attendance Progress */}
      <Pressable
        onPress={() => navigate("attendance")}
        style={[
          styles.attendanceRow,
          { backgroundColor: theme.surface, borderColor: theme.line },
        ]}
      >
        <ProgressRing value={attendedCount} max={totalTrackedAttendance} size={56} strokeWidth={5} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.attendanceTitle, { color: theme.ink }]}>
            {remaining === 0 ? "Asistencia completa" : "Progreso de asistencia"}
          </Text>
          <Text style={[styles.attendanceSub, { color: theme.muted }]}>
            {remaining === 0
              ? "Todas las actividades registradas."
              : `${remaining === 1 ? "Falta 1 actividad" : `Faltan ${remaining} actividades`} para tu meta.`}
          </Text>
        </View>
        <ChevronRight size={17} color={theme.muted} />
      </Pressable>

      {/* Quick Access Grid */}
      <View style={{ gap: 10 }}>
        <SectionTitle title="Accesos rápidos" action="Explorar" onAction={() => navigate("explore")} />
        <View style={styles.quickGrid}>
          {[
            {
              screen: "specialties" as const,
              title: "Especialidades",
              sub: `${inProgressSpecialties} en progreso`,
              icon: Sparkles,
              accent: false,
            },
            // En el camporee: mapa y ranking. Fuera: social y agenda.
            ...(camp.unlocked
              ? [
                  { screen: "map" as const, title: "Mapa", sub: "Zonas del camporee", icon: Map, accent: false },
                  { screen: "ranking" as const, title: "Ranking", sub: myClubRank ? `Tu club: ${myClubRank}.º lugar` : "Tu club no compite", icon: Trophy, accent: true },
                ]
              : [
                  { screen: "social" as const, title: "Social", sub: "Amigos y mensajes", icon: Users, accent: false },
                  { screen: "agenda" as const, title: "Agenda", sub: "Lo que viene", icon: CalendarDays, accent: true },
                ]),
            {
              screen: "passport" as const,
              title: "Logros",
              sub: "Insignias desbloqueadas",
              icon: Award,
              accent: true,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <Pressable
                key={item.screen}
                onPress={() => navigate(item.screen)}
                style={[
                  styles.quickCell,
                  { backgroundColor: theme.surface, borderColor: theme.line },
                ]}
              >
                <View
                  style={[
                    styles.quickIconBox,
                    { backgroundColor: item.accent ? theme.accentSoft : theme.secondarySoft },
                  ]}
                >
                  <Icon
                    size={17}
                    color={item.accent ? theme.amber : theme.secondary}
                    strokeWidth={2}
                  />
                </View>
                <View style={{ marginTop: 12 }}>
                  <Text style={[styles.quickTitle, { color: theme.ink }]}>{item.title}</Text>
                  <Text style={[styles.quickSub, { color: theme.muted }]} numberOfLines={1}>
                    {item.sub}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Clean Featured Post */}
      {featuredPost && (
        <View style={{ gap: 10 }}>
          <SectionTitle
            title="Comunidad"
            action="Ver todo"
            onAction={() => navigate("community")}
          />
          <View
            style={[
              styles.newsCard,
              { backgroundColor: theme.surface, borderColor: theme.line },
            ]}
          >
            <Pressable onPress={() => navigate("community")}>
              <Image
                source={resolveCampImage(featuredPost.image, featuredPost.useLocalHero, "stageTeam")}
                style={styles.newsImg}
                resizeMode="cover"
              />
            </Pressable>
            <View style={styles.newsBody}>
              <Text style={[styles.newsEyebrow, { color: theme.secondary }]}>
                {featuredPost.type.toUpperCase()} · {featuredPost.timeAgo}
              </Text>
              <Pressable onPress={() => navigate("community")}>
                <Text style={[styles.newsTitle, { color: theme.ink }]}>
                  {featuredPost.title}
                </Text>
                <Text numberOfLines={2} style={[styles.newsExcerpt, { color: theme.muted }]}>
                  {featuredPost.body}
                </Text>
              </Pressable>
              <View style={[styles.newsActions, { borderTopColor: theme.line }]}>
                <Pressable
                  onPress={() => toggleLikePost(featuredPost.id)}
                  style={styles.actionPill}
                >
                  <Heart
                    size={15}
                    color={featuredPost.likedByMe ? theme.danger : theme.muted}
                    fill={featuredPost.likedByMe ? theme.danger : "none"}
                  />
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "600",
                      color: featuredPost.likedByMe ? theme.danger : theme.muted,
                    }}
                  >
                    {featuredPost.likes}
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => toggleSavePost(featuredPost.id)}
                  style={styles.actionPill}
                >
                  <Bookmark
                    size={15}
                    color={featuredPost.savedByMe ? theme.secondary : theme.muted}
                    fill={featuredPost.savedByMe ? theme.secondary : "none"}
                  />
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: "600",
                      color: featuredPost.savedByMe ? theme.secondary : theme.muted,
                    }}
                  >
                    {featuredPost.savedByMe ? "Guardado" : "Guardar"}
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 16, paddingBottom: 32 },
  greetingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  eyebrow: { fontSize: 10, fontWeight: "700", letterSpacing: 1.1 },
  hello: { fontSize: 24, fontWeight: "700", letterSpacing: -0.5, marginTop: 2 },
  greetingSub: { fontSize: 13, marginTop: 1 },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontWeight: "700", fontSize: 14 },

  hero: {
    height: 200,
    borderRadius: 18,
    overflow: "hidden",
    backgroundColor: "#102C36",
  },
  heroImg: { width: "100%", height: "100%" },
  heroShade: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(16,44,54,0.62)",
  },
  heroTop: { position: "absolute", top: 14, left: 0, right: 0 },
  heroTopRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingHorizontal: 14 },
  livePill: {
    flexShrink: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(16,44,54,0.72)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(247,248,245,0.22)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  livePillText: { fontSize: 10, fontWeight: "700", color: "#F7F8F5", letterSpacing: 0.7 },
  heroCopy: { position: "absolute", left: 16, right: 16, bottom: 16 },
  heroEvent: { color: "#EFC43B", fontSize: 11.5, fontWeight: "700", letterSpacing: 0.3 },
  heroMotto: {
    color: "#F7F8F5",
    fontSize: 23,
    fontWeight: "700",
    lineHeight: 27,
    letterSpacing: -0.5,
    marginTop: 3,
  },
  heroLocationRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 8,
  },
  locInline: { flexDirection: "row", alignItems: "center", gap: 4, flex: 1 },
  heroLocText: { color: "rgba(247,248,245,0.82)", fontSize: 11.5 },
  heroClubsText: { color: "rgba(247,248,245,0.85)", fontSize: 11.5, fontWeight: "600" },
  countdownRow: {
    flexDirection: "row",
    gap: 8,
    marginTop: 10,
    backgroundColor: "rgba(16,44,54,0.58)",
    padding: 8,
    borderRadius: 12,
  },
  countdownCell: { flex: 1, alignItems: "center" },
  countdownVal: { color: "#EFC43B", fontSize: 16, fontWeight: "700" },
  countdownLbl: { color: "rgba(247,248,245,0.72)", fontSize: 9.5, fontWeight: "600" },

  passCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 16,
  },
  passIcon: {
    width: 40,
    height: 40,
    borderRadius: 11,
    backgroundColor: "rgba(247,248,245,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  passTitle: { color: "#F7F8F5", fontSize: 14.5, fontWeight: "600" },
  passSub: { color: "rgba(247,248,245,0.68)", fontSize: 12, marginTop: 1 },

  activityCard: {
    flexDirection: "row",
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  accentStripe: {
    width: 3,
    borderRadius: 2,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  statusInline: { flexDirection: "row", alignItems: "center", gap: 6 },
  miniDot: { width: 6, height: 6, borderRadius: 3 },
  activityEyebrow: { fontSize: 10.5, fontWeight: "700", letterSpacing: 0.6 },
  mapLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  mapLinkText: { fontSize: 11, fontWeight: "600" },
  activityTitle: { fontSize: 15.5, fontWeight: "700", lineHeight: 20 },
  activityMeta: { fontSize: 12, marginTop: 2 },

  attendanceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
  },
  attendanceTitle: { fontSize: 14.5, fontWeight: "700" },
  attendanceSub: { fontSize: 12, marginTop: 2 },

  quickGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  quickCell: {
    width: "48.3%",
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
  },
  quickIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  quickTitle: { fontSize: 14, fontWeight: "600" },
  quickSub: { fontSize: 11.5, marginTop: 2 },

  newsCard: { borderRadius: 16, borderWidth: 1, overflow: "hidden" },
  newsImg: { width: "100%", height: 138 },
  newsBody: { padding: 14 },
  newsEyebrow: { fontSize: 10, fontWeight: "700", letterSpacing: 0.8 },
  newsTitle: { fontSize: 15.5, fontWeight: "700", lineHeight: 21, marginTop: 4 },
  newsExcerpt: { fontSize: 13, marginTop: 4, lineHeight: 19 },
  newsActions: {
    flexDirection: "row",
    gap: 18,
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: 12,
    paddingTop: 10,
  },
  actionPill: { flexDirection: "row", alignItems: "center", gap: 5, minHeight: 28 },
});
