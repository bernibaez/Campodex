import React, { useRef } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  Award,
  Bookmark,
  CalendarDays,
  ChevronRight,
  Heart,
  Map,
  MapPin,
  Navigation,
  QrCode,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react-native";
import { HERO_IMAGE, resolveCampImage } from "../data";
import { useCountdown } from "../hooks/useCamporeeHooks";
import { useAppState } from "../state/AppState";
import { FadeInView, PulseDot } from "../components/Motion";
import { ProgressRing, SectionTitle } from "../components/ui";
import { Avatar } from "../components/SocialUI";
import { GradientOverlay, type GradientStop } from "../components/GradientOverlay";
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

const HERO_TOP_GRADIENT: GradientStop[] = [
  { offset: "0%", color: "#08171D", opacity: 0.45 },
  { offset: "35%", color: "#08171D", opacity: 0.04 },
  { offset: "100%", color: "#08171D", opacity: 0.2 },
];

const WEEKDAYS = ["DOMINGO", "LUNES", "MARTES", "MIÉRCOLES", "JUEVES", "VIERNES", "SÁBADO"];
const MONTHS = [
  "ENERO",
  "FEBRERO",
  "MARZO",
  "ABRIL",
  "MAYO",
  "JUNIO",
  "JULIO",
  "AGOSTO",
  "SEPTIEMBRE",
  "OCTUBRE",
  "NOVIEMBRE",
  "DICIEMBRE",
];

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

  const { featured } = useCamporees(user.associationId);
  const status = featured ? camporeeStatus(featured) : null;
  const { day, total } = featured ? camporeeDay(featured) : { day: 0, total: null };
  const countdown = useCountdown(
    featured ? `${featured.start_date}T00:00:00` : new Date().toISOString(),
  );
  const today = new Date();
  const todayLabel = `${WEEKDAYS[today.getDay()]} ${today.getDate()} DE ${MONTHS[today.getMonth()]}`;

  const heroPill =
    status === "live"
      ? `EN VIVO${total ? ` · DÍA ${day}/${total}` : ""}`
      : status === "upcoming"
        ? "PRÓXIMO"
        : status === "tbd"
          ? "POR CONFIRMAR"
          : "RECIENTE";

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
  const showActivity = camp.phase.phase === "live" || camp.phase.phase === "upcoming";
  const activityEyebrow =
    camp.phase.phase === "live"
      ? `${isNow ? "EN CURSO" : "PRÓXIMA"} · ${currentActivity.time} – ${currentActivity.endTime}`
      : `AL EMPEZAR · ${currentActivity.dayLabel.toUpperCase()} · ${currentActivity.time}`;

  const quickPills = [
    { key: "credential" as const, label: "Mi pase QR", icon: QrCode, active: true },
    { key: "map" as const, label: "Mapa", icon: Map, active: false },
    { key: "social" as const, label: "Social", icon: Users, active: false },
    { key: "agenda" as const, label: "Agenda", icon: CalendarDays, active: false },
    { key: "specialties" as const, label: "Especialidades", icon: Sparkles, active: false },
  ];

  const circularShortcuts = [
    {
      screen: "map" as const,
      title: "Mapa",
      sub: "Interactivo",
      icon: Map,
      bg: theme.primarySoft,
      color: theme.primary,
    },
    {
      screen: "specialties" as const,
      title: "Especialidades",
      sub: `${inProgressSpecialties} activas`,
      icon: Sparkles,
      bg: theme.secondarySoft,
      color: theme.secondary,
    },
    ...(camp.unlocked
      ? [
          {
            screen: "ranking" as const,
            title: "Ranking",
            sub: myClubRank ? `#${myClubRank}` : "Clubes",
            icon: Trophy,
            bg: theme.accentSoft,
            color: theme.amber,
          },
        ]
      : [
          {
            screen: "social" as const,
            title: "Social",
            sub: "Feed",
            icon: Users,
            bg: theme.secondarySoft,
            color: theme.secondary,
          },
        ]),
    {
      screen: "passport" as const,
      title: "Logros",
      sub: "Insignias",
      icon: Award,
      bg: theme.accentSoft,
      color: theme.amber,
    },
  ];

  const cardShadow = theme.isDark
    ? undefined
    : {
        shadowColor: "#0E242B",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.06,
        shadowRadius: 18,
        elevation: 3,
      };

  return (
    <ScrollView
      ref={homeScroll}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    >
      {/* Cabecera editorial minimalista (estilo referencia) */}
      <View style={styles.greetingRow}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.hiSmall, { color: theme.muted }]}>
            Hola, {user.firstName}
          </Text>
          <Text style={[styles.eyebrow, { color: theme.secondary }]}>
            {user.clubName.toUpperCase()} · {todayLabel}
          </Text>
          <Text style={[styles.displayTitle, { color: theme.ink }]}>
            Explora tu{"\n"}Camporee
          </Text>
        </View>
        <Pressable
          onPress={() => navigate("profile")}
          accessibilityLabel="Ir a mi perfil"
          style={styles.avatarWrap}
        >
          <Avatar name={user.fullName} photoUrl={user.photoUrl} size={48} />
        </Pressable>
      </View>

      {/* Píldoras horizontales de navegación rápida (estilo Forest / Beach / Mountains) */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.pillStrip}
        style={{ marginHorizontal: -20 }}
      >
        {quickPills.map((item) => {
          const Icon = item.icon;
          return (
            <Pressable
              key={item.key}
              onPress={() => navigate(item.key)}
              style={({ pressed }) => [
                styles.navPill,
                {
                  backgroundColor: item.active ? theme.primary : theme.surface2,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Icon
                size={14}
                color={item.active ? theme.accent : theme.ink}
                strokeWidth={2.1}
              />
              <Text
                style={[
                  styles.navPillText,
                  { color: item.active ? theme.primaryInk : theme.ink },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Tarjeta Hero de Camporee con tarjeta flotante blanca interior (referencia Emerald Valley) */}
      <FadeInView delay={30}>
        <Pressable
          onPress={() => navigate("camporees")}
          accessibilityRole="button"
          accessibilityLabel="Ver los camporees de mi asociación"
          style={[styles.heroCard, cardShadow]}
        >
          <Image
            source={featured?.cover_url ? { uri: featured.cover_url } : HERO_IMAGE}
            defaultSource={HERO_IMAGE}
            style={styles.heroImg}
            resizeMode="cover"
          />
          <GradientOverlay stops={HERO_TOP_GRADIENT} />

          {/* Badges flotantes arriba */}
          <View style={styles.heroTopRow}>
            <View style={styles.statusGlassPill}>
              <PulseDot color="#EFC43B" size={6} />
              <Text style={styles.statusGlassText} numberOfLines={1}>
                {featured ? heroPill : "CAMPOREES"}
              </Text>
            </View>

            <View style={styles.whiteTopPill}>
              <Text style={styles.whiteTopPillText}>Ver todos</Text>
              <ChevronRight size={13} color="#0E242B" strokeWidth={2.4} />
            </View>
          </View>

          {/* Tarjeta flotante blanca inferior sobre la foto */}
          <View
            style={[
              styles.heroFloatCard,
              { backgroundColor: theme.isDark ? "rgba(16,32,40,0.95)" : "#FFFFFF" },
            ]}
          >
            <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 10 }}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.floatTitle, { color: theme.ink }]} numberOfLines={1}>
                  {featured ? featured.title : "Camporees de tu asociación"}
                </Text>
                <View style={styles.floatMetaRow}>
                  <MapPin size={12} color={theme.secondary} />
                  <Text style={[styles.floatMeta, { color: theme.muted }]} numberOfLines={1}>
                    {featured?.venue ??
                      (featured?.theme ? `«${featured.theme}»` : formatCamporeeDates(featured!))}
                  </Text>
                </View>
              </View>

              {featured && formatCampers(featured) ? (
                <View style={[styles.campersChip, { backgroundColor: theme.accentSoft }]}>
                  <Text style={{ fontSize: 11, fontWeight: "800", color: theme.amber }}>
                    {formatCampers(featured)}
                  </Text>
                </View>
              ) : null}
            </View>

            {featured && status === "upcoming" ? (
              <View style={[styles.countdownBar, { backgroundColor: theme.surface2 }]}>
                {[
                  ["Días", countdown.days],
                  ["Hrs", countdown.hours],
                  ["Min", countdown.minutes],
                  ["Seg", countdown.seconds],
                ].map(([label, val]) => (
                  <View key={String(label)} style={styles.countdownCell}>
                    <Text style={[styles.countdownVal, { color: theme.ink }]}>
                      {String(val).padStart(2, "0")}
                    </Text>
                    <Text style={[styles.countdownLbl, { color: theme.muted }]}>{label}</Text>
                  </View>
                ))}
              </View>
            ) : null}
          </View>
        </Pressable>
      </FadeInView>

      {/* Accesos rápidos circulares minimalistas (estilo Traffic Travel de referencia 1) */}
      <View style={{ gap: 12 }}>
        <SectionTitle
          title="Accesos rápidos"
          action="Explorar"
          onAction={() => navigate("explore")}
        />
        <View style={styles.bubbleRow}>
          {circularShortcuts.map((item) => {
            const Icon = item.icon;
            return (
              <Pressable
                key={item.screen}
                onPress={() => navigate(item.screen)}
                style={({ pressed }) => [styles.bubbleItem, { opacity: pressed ? 0.72 : 1 }]}
              >
                <View style={[styles.bubbleCircle, { backgroundColor: item.bg }]}>
                  <Icon size={21} color={item.color} strokeWidth={2} />
                </View>
                <Text style={[styles.bubbleTitle, { color: theme.ink }]} numberOfLines={1}>
                  {item.title}
                </Text>
                <Text style={[styles.bubbleSub, { color: theme.muted }]} numberOfLines={1}>
                  {item.sub}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Actividad actual / próxima */}
      {showActivity && (
        <View
          style={[
            styles.softCard,
            cardShadow,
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
              <Pressable
                onPress={() => openOnMap(currentActivity.locationId)}
                style={[styles.mapLink, { backgroundColor: theme.surface2 }]}
                hitSlop={6}
              >
                <Navigation size={11} color={theme.secondary} />
                <Text style={[styles.mapLinkText, { color: theme.secondary }]}>Mapa</Text>
              </Pressable>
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
      <MissionsCard
        onReflection={() =>
          homeScroll.current?.scrollTo({ y: Math.max(0, reflectionY.current - 12), animated: true })
        }
      />

      {/* Progreso de asistencia */}
      <Pressable
        onPress={() => navigate("attendance")}
        style={[
          styles.attendanceRow,
          cardShadow,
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

      {/* Publicación destacada (estilo tarjeta con corazón flotante de referencia 1) */}
      {featuredPost && (
        <View style={{ gap: 12 }}>
          <SectionTitle
            title="Comunidad"
            action="Ver todo"
            onAction={() => navigate("community")}
          />
          <View
            style={[
              styles.newsCard,
              cardShadow,
              { backgroundColor: theme.surface, borderColor: theme.line },
            ]}
          >
            <Pressable onPress={() => navigate("community")} style={styles.newsMediaWrap}>
              <Image
                source={resolveCampImage(featuredPost.image, featuredPost.useLocalHero, "stageTeam")}
                style={styles.newsImg}
                resizeMode="cover"
              />
              <Pressable
                onPress={(e) => {
                  e.stopPropagation();
                  toggleLikePost(featuredPost.id);
                }}
                accessibilityLabel="Me gusta"
                style={styles.floatingHeartBtn}
              >
                <Heart
                  size={16}
                  color={featuredPost.likedByMe ? theme.danger : "#111B18"}
                  fill={featuredPost.likedByMe ? theme.danger : "none"}
                />
              </Pressable>
            </Pressable>

            <View style={styles.newsBody}>
              <View style={styles.rowBetween}>
                <Text style={[styles.newsEyebrow, { color: theme.secondary }]}>
                  {featuredPost.type.toUpperCase()} · {featuredPost.timeAgo}
                </Text>
                <Pressable onPress={() => toggleSavePost(featuredPost.id)} hitSlop={8}>
                  <Bookmark
                    size={16}
                    color={featuredPost.savedByMe ? theme.secondary : theme.muted}
                    fill={featuredPost.savedByMe ? theme.secondary : "none"}
                  />
                </Pressable>
              </View>
              <Pressable onPress={() => navigate("community")}>
                <Text style={[styles.newsTitle, { color: theme.ink }]}>
                  {featuredPost.title}
                </Text>
                <Text numberOfLines={2} style={[styles.newsExcerpt, { color: theme.muted }]}>
                  {featuredPost.body}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 10, gap: 20, paddingBottom: 40 },
  greetingRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: 12,
  },
  hiSmall: { fontSize: 15, fontWeight: "500", letterSpacing: -0.2 },
  eyebrow: { fontSize: 10, fontWeight: "800", letterSpacing: 1.2, marginTop: 6 },
  displayTitle: {
    fontSize: 30,
    fontWeight: "800",
    letterSpacing: -1,
    lineHeight: 34,
    marginTop: 2,
  },
  avatarWrap: {
    marginTop: 4,
  },
  pillStrip: {
    paddingHorizontal: 20,
    gap: 9,
  },
  navPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 999,
  },
  navPillText: {
    fontSize: 12.5,
    fontWeight: "700",
    letterSpacing: -0.1,
  },
  heroCard: {
    height: 296,
    borderRadius: 30,
    overflow: "hidden",
    backgroundColor: "#0E242B",
    justifyContent: "space-between",
    padding: 13,
  },
  heroImg: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: "100%",
    height: "100%",
  },
  heroTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  statusGlassPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(14,32,38,0.72)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.22)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  statusGlassText: {
    fontSize: 10,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: 0.8,
  },
  whiteTopPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "rgba(255,255,255,0.95)",
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  whiteTopPillText: {
    fontSize: 11.5,
    fontWeight: "700",
    color: "#0E242B",
  },
  heroFloatCard: {
    borderRadius: 22,
    padding: 15,
    gap: 11,
  },
  floatTitle: {
    fontSize: 17,
    fontWeight: "800",
    letterSpacing: -0.4,
  },
  floatMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 3,
  },
  floatMeta: {
    fontSize: 12,
    flex: 1,
  },
  campersChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  countdownBar: {
    flexDirection: "row",
    borderRadius: 14,
    paddingVertical: 8,
    paddingHorizontal: 6,
  },
  countdownCell: { flex: 1, alignItems: "center" },
  countdownVal: { fontSize: 15.5, fontWeight: "800" },
  countdownLbl: { fontSize: 9.5, fontWeight: "600", marginTop: 1 },

  bubbleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },
  bubbleItem: {
    flex: 1,
    alignItems: "center",
    gap: 6,
  },
  bubbleCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  bubbleTitle: {
    fontSize: 12,
    fontWeight: "700",
    textAlign: "center",
    letterSpacing: -0.1,
  },
  bubbleSub: {
    fontSize: 10.5,
    textAlign: "center",
    marginTop: -3,
  },

  softCard: {
    flexDirection: "row",
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    gap: 13,
  },
  accentStripe: {
    width: 3.5,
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
  activityEyebrow: { fontSize: 10.5, fontWeight: "800", letterSpacing: 0.6 },
  mapLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  mapLinkText: { fontSize: 11, fontWeight: "700" },
  activityTitle: { fontSize: 16, fontWeight: "700", lineHeight: 21 },
  activityMeta: { fontSize: 12.5, marginTop: 2 },

  attendanceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
  },
  attendanceTitle: { fontSize: 15, fontWeight: "700" },
  attendanceSub: { fontSize: 12.5, marginTop: 2 },

  newsCard: {
    borderRadius: 24,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 10,
  },
  newsMediaWrap: {
    position: "relative",
    borderRadius: 18,
    overflow: "hidden",
  },
  newsImg: { width: "100%", height: 168 },
  floatingHeartBtn: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "rgba(255,255,255,0.92)",
    alignItems: "center",
    justifyContent: "center",
  },
  newsBody: { paddingHorizontal: 6, paddingTop: 12, paddingBottom: 4, gap: 4 },
  newsEyebrow: { fontSize: 10, fontWeight: "800", letterSpacing: 0.8 },
  newsTitle: { fontSize: 16, fontWeight: "700", lineHeight: 21 },
  newsExcerpt: { fontSize: 13, lineHeight: 19 },
});
