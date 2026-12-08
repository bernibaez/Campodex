import React, { useMemo, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  Award,
  BookOpen,
  ChartNoAxesColumnIncreasing,
  ChefHat,
  ChevronRight,
  ClipboardList,
  CircleAlert,
  Clock,
  FileBadge,
  IdCard,
  Map,
  MapPin,
  Medal,
  Newspaper,
  PackageSearch,
  Soup,
  Trophy,
  Users,
} from "lucide-react-native";
import { CAMP_PHOTOS } from "../data/camporeePhotos";
import { Avatar, RankCard } from "../components/SocialUI";
import { useAppState } from "../state/AppState";
import { currentDayId } from "../services/camporeePhase";
import { agendaDays } from "../data/mockData";
import type { FeatureCardItem } from "../types";
import { ListRow, SearchInput, SectionTitle } from "../components/ui";
import { useCamporeeMode } from "../state/camporeeMode";
import { rankFor } from "../services/rankService";
import { useMyXp } from "../state/socialNav";
import { CamporeeModeBanner } from "./CamporeeGate";
import { useMyClass } from "./ClassCardScreen";
import { classById } from "../data/clasesProgresivas";

export function ExploreScreen() {
  const {
    theme,
    user,
    navigate,
    posts,
    specialties,
    rankedClubs,
    badges,
    completedSpecialtiesCount,
    lostItems,
    clubMenus,
    clubCampSites,
    camporeePhase,
  } = useAppState();
  const camp = useCamporeeMode();
  const xp = useMyXp();
  const myXpRank = rankFor(xp.total).rank;
  const [query, setQuery] = useState("");
  const myClass = classById(useMyClass().state?.enrollment?.classId);

  const myRank = rankedClubs.findIndex((c) => c.name === user.clubName) + 1;
  const unlockedBadges = badges.filter((b) => b.unlocked).length;
  const activeSpecs = specialties.filter(
    (s) => s.enrolled && s.validationStatus !== "validated",
  ).length;

  const myCampSite = useMemo(
    () => clubCampSites.find((s) => s.clubId === user.clubId) || clubCampSites[0],
    [clubCampSites, user.clubId],
  );

  const todayClubMeals = useMemo(() => {
    const exact = clubMenus.filter((m) => m.clubId === user.clubId && m.dayId === currentDayId(camporeePhase));
    if (exact.length > 0) return exact;
    return clubMenus.filter((m) => m.clubId === "cl-leones" && m.dayId === currentDayId(camporeePhase));
  }, [clubMenus, user.clubId]);

  const experienceModules: FeatureCardItem[] = [
    {
      screen: "map",
      title: "Mapa interactivo",
      description: "Zonas del campamento, estaciones, comedor y rutas",
      icon: Map,
      badge: "Activo",
    },
    {
      screen: "class-card",
      title: "Mi tarjeta de clase",
      description: myClass ? `${myClass.name} · tacha los puntos que completes` : "Elige tu clase: Amigo, Compañero, Explorador…",
      icon: ClipboardList,
    },
    {
      screen: "ranks",
      title: "Rangos y XP",
      description: `${myXpRank.name} · ${xp.total.toLocaleString("es-DO")} XP · cómo subir de rango`,
      icon: Trophy,
    },
    {
      screen: "food",
      title: "Menú de comida del club",
      description: `${user.clubName} · Desayuno, almuerzo y cena`,
      icon: Soup,
      badge: myCampSite?.parcelCode || "Club",
    },
    {
      screen: "community",
      title: "Comunidad y noticias",
      description: `${posts.length} publicaciones oficiales`,
      icon: Newspaper,
      badge: "Oficial",
    },
    {
      screen: "specialties",
      title: "Especialidades",
      description: `${completedSpecialtiesCount} completadas · ${activeSpecs} en progreso`,
      icon: Award,
    },
    {
      screen: "ranking",
      title: "Competencias y ranking",
      description: myRank ? `${user.clubName} · ${myRank}.º lugar` : `${user.clubName} · no inscrito en este camporee`,
      icon: ChartNoAxesColumnIncreasing,
    },
    {
      screen: "passport",
      title: "Logros",
      description: `${unlockedBadges} de ${badges.length} insignias`,
      icon: Medal,
    },
    {
      screen: "master-guide",
      title: "Carpeta Guía Mayor",
      description: "Requisitos, evidencias y revisión del director",
      icon: BookOpen,
    },
    {
      screen: "club",
      title: `Club ${user.clubName}`,
      description: "Director, integrantes y fotos del campamento",
      icon: Users,
    },
    {
      screen: "credential",
      title: "Credencial digital",
      description: "Pase QR dinámico",
      icon: IdCard,
    },
  ];

  const servicesModules: FeatureCardItem[] = [
    {
      screen: "devotional",
      title: "Espacio espiritual",
      description: "Devocional, himno y oración",
      icon: BookOpen,
    },
    {
      screen: "lost",
      title: "Objetos perdidos",
      description: `${lostItems.length} reportes activos`,
      icon: PackageSearch,
    },
    {
      screen: "certificates",
      title: "Certificados",
      description: "Vista previa y verificación",
      icon: FileBadge,
    },
    {
      screen: "emergency",
      title: "Emergencias y seguridad",
      description: "Puestos médicos y asistencia",
      icon: CircleAlert,
      tone: "danger",
    },
  ];

  const filterList = (all: FeatureCardItem[]) => {
    // Lo que solo sirve en el camporee se oculta hasta que te activen el modo camporee.
    const list = all.filter((i) => camp.allows(i.screen));
    if (!query.trim()) return list;
    const q = query.toLowerCase();
    return list.filter(
      (i) => i.title.toLowerCase().includes(q) || i.description.toLowerCase().includes(q),
    );
  };

  const expList = useMemo(
    () => filterList(experienceModules),
    [query, posts, specialties, rankedClubs, badges, completedSpecialtiesCount, myCampSite, camp.unlocked, xp.total],
  );
  const srvList = useMemo(() => filterList(servicesModules), [query, lostItems, camp.unlocked]);

  const spotlightCards = [
    {
      screen: "map" as const,
      title: "Mapa interactivo",
      subtitle: "Zonas y rutas",
      photo: CAMP_PHOTOS.setup,
    },
    {
      screen: "camporees" as const,
      title: "Camporees",
      subtitle: "Unión Dominicana",
      photo: CAMP_PHOTOS.formation,
    },
    {
      screen: "specialties" as const,
      title: "Especialidades",
      subtitle: `${completedSpecialtiesCount} logradas`,
      photo: CAMP_PHOTOS.construction,
    },
    {
      screen: "community" as const,
      title: "Comunidad",
      subtitle: `${posts.length} noticias`,
      photo: CAMP_PHOTOS.stageTeam,
    },
    {
      screen: "club" as const,
      title: user.clubName,
      subtitle: "Tu club",
      photo: CAMP_PHOTOS.masterGuide,
    },
  ];

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      {/* Cabecera estilo referencia "Discover interesting places" */}
      <View style={styles.discoverHeader}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.discoverTitle, { color: theme.ink }]}>
            Descubre tu{"\n"}campamento
          </Text>
        </View>
        <Pressable onPress={() => navigate("profile")} accessibilityLabel="Ir a mi perfil">
          <Avatar name={user.fullName} photoUrl={user.photoUrl} size={46} />
        </Pressable>
      </View>

      <SearchInput
        value={query}
        onChangeText={setQuery}
        placeholder="Buscar especialidades, club, menú..."
      />

      {/* Tarjetas fotográficas horizontales (estilo Popular locations de referencia 1) */}
      {!query && (
        <View style={{ gap: 12 }}>
          <SectionTitle title="Destacados" action="Camporees" onAction={() => navigate("camporees")} />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.spotlightRow}
            style={{ marginHorizontal: -20 }}
          >
            {spotlightCards.map((card) => (
              <Pressable
                key={card.screen}
                onPress={() => navigate(card.screen)}
                style={({ pressed }) => [
                  styles.spotlightCard,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.line,
                    opacity: pressed ? 0.82 : 1,
                    shadowColor: theme.isDark ? "#000" : "#0E242B",
                  },
                ]}
              >
                <Image source={card.photo} style={styles.spotlightImg} resizeMode="cover" />
                <View style={styles.spotlightBody}>
                  <Text style={[styles.spotlightTitle, { color: theme.ink }]} numberOfLines={1}>
                    {card.title}
                  </Text>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 3 }}>
                    <MapPin size={11} color={theme.muted} />
                    <Text style={{ fontSize: 11.5, color: theme.muted }} numberOfLines={1}>
                      {card.subtitle}
                    </Text>
                  </View>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}

      {!query && <RankCard xp={xp} compact onPress={() => navigate("ranks")} />}

      {!query && <CamporeeModeBanner />}

      {/* Featured Club Food Menu Card right inside Explore */}
      {!query && camp.unlocked && (
        <View style={{ gap: 8 }}>
          <SectionTitle
            title={`Menú de hoy · ${user.clubName}`}
            action="Ver completo"
            onAction={() => navigate("food")}
          />
          <Pressable
            onPress={() => navigate("food")}
            style={[
              styles.menuCard,
              { backgroundColor: theme.surface, borderColor: theme.line },
            ]}
          >
            <View style={styles.menuCardTop}>
              <View style={styles.menuTitleRow}>
                <View style={[styles.menuIconBox, { backgroundColor: theme.secondarySoft }]}>
                  <ChefHat size={16} color={theme.secondary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 14, fontWeight: "700", color: theme.ink }}>
                    Cocina del club · {myCampSite?.parcelCode || "B-14"}
                  </Text>
                  <Text style={{ fontSize: 11.5, color: theme.muted }}>
                    {(agendaDays.find((d) => d.id === currentDayId(camporeePhase)) ?? agendaDays[0]).fullLabel.split(" · ")[0]} · Toca para ver todos los días
                  </Text>
                </View>
              </View>
              <ChevronRight size={17} color={theme.muted} />
            </View>

            <View style={[styles.menuList, { borderTopColor: theme.line }]}>
              {todayClubMeals.slice(0, 3).map((meal) => (
                <View key={meal.id} style={styles.mealLine}>
                  <Text style={[styles.mealType, { color: theme.secondary }]}>
                    {meal.type}
                  </Text>
                  <Text style={[styles.mealDish, { color: theme.ink }]} numberOfLines={1}>
                    {meal.dishes[0]}
                  </Text>
                  <View style={styles.mealTimeInline}>
                    <Clock size={10} color={theme.muted} />
                    <Text style={{ fontSize: 11, color: theme.muted }}>
                      {meal.time.split(" – ")[0]}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </Pressable>
        </View>
      )}

      {!query && (
        <Pressable
          onPress={() => navigate("home")}
          style={[
            styles.banner,
            { backgroundColor: theme.isDark ? "#142E38" : "#102C36" },
          ]}
        >
          <View style={styles.bannerIcon}>
            <Medal size={20} color="#EFC43B" strokeWidth={2} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerEyebrow}>MISIONES DE HOY</Text>
            <Text style={styles.bannerTitle}>Gana XP cada día</Text>
            <Text style={styles.bannerDesc}>
              Lee y comparte la reflexión del día, escribe a un amigo y repasa una especialidad.
            </Text>
          </View>
          <ChevronRight size={18} color="rgba(247,248,245,0.65)" />
        </Pressable>
      )}

      {expList.length > 0 && (
        <View style={{ gap: 8 }}>
          <SectionTitle title="Experiencia y club" />
          <View
            style={[
              styles.groupCard,
              { backgroundColor: theme.surface, borderColor: theme.line },
            ]}
          >
            {expList.map((item, idx) => {
              const Icon = item.icon;
              return (
                <View key={item.screen}>
                  <ListRow
                    grouped
                    icon={<Icon size={17} color={theme.secondary} strokeWidth={1.9} />}
                    title={item.title}
                    detail={item.description}
                    badge={item.badge}
                    onPress={() => navigate(item.screen)}
                  />
                  {idx < expList.length - 1 && (
                    <View style={[styles.divider, { backgroundColor: theme.line }]} />
                  )}
                </View>
              );
            })}
          </View>
        </View>
      )}

      {srvList.length > 0 && (
        <View style={{ gap: 8 }}>
          <SectionTitle title="Servicios" />
          <View
            style={[
              styles.groupCard,
              { backgroundColor: theme.surface, borderColor: theme.line },
            ]}
          >
            {srvList.map((item, idx) => {
              const Icon = item.icon;
              return (
                <View key={item.screen}>
                  <ListRow
                    grouped
                    icon={
                      <Icon
                        size={17}
                        color={item.tone === "danger" ? theme.danger : theme.secondary}
                        strokeWidth={1.9}
                      />
                    }
                    title={item.title}
                    detail={item.description}
                    danger={item.tone === "danger"}
                    onPress={() => navigate(item.screen)}
                  />
                  {idx < srvList.length - 1 && (
                    <View style={[styles.divider, { backgroundColor: theme.line }]} />
                  )}
                </View>
              );
            })}
          </View>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 12, gap: 18, paddingBottom: 40 },
  discoverHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
  },
  discoverTitle: {
    fontSize: 29,
    fontWeight: "800",
    letterSpacing: -0.9,
    lineHeight: 33,
  },
  spotlightRow: {
    paddingHorizontal: 20,
    gap: 12,
    paddingBottom: 6,
  },
  spotlightCard: {
    width: 158,
    borderRadius: 22,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 8,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
    elevation: 3,
  },
  spotlightImg: {
    width: "100%",
    height: 126,
    borderRadius: 16,
  },
  spotlightBody: {
    paddingHorizontal: 4,
    paddingTop: 10,
    paddingBottom: 4,
    gap: 3,
  },
  spotlightTitle: {
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  menuCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  menuCardTop: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  menuTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  menuIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  menuList: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 10,
    gap: 7,
  },
  mealLine: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  mealType: {
    fontSize: 11.5,
    fontWeight: "700",
    width: 68,
  },
  mealDish: {
    fontSize: 12.5,
    flex: 1,
  },
  mealTimeInline: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  banner: {
    borderRadius: 16,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  bannerIcon: {
    width: 42,
    height: 42,
    borderRadius: 12,
    backgroundColor: "rgba(239,196,59,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  bannerEyebrow: { color: "#EFC43B", fontSize: 9.5, fontWeight: "700", letterSpacing: 1.1 },
  bannerTitle: { color: "#F7F8F5", fontSize: 15.5, fontWeight: "700", marginTop: 2 },
  bannerDesc: { color: "rgba(247,248,245,0.72)", fontSize: 12, lineHeight: 17, marginTop: 2 },
  groupCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 62,
  },
});
