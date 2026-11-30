import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  Award,
  BookOpen,
  ChartNoAxesColumnIncreasing,
  ChevronRight,
  CircleAlert,
  FileBadge,
  IdCard,
  Medal,
  Newspaper,
  PackageSearch,
  Soup,
  Users,
} from "lucide-react-native";
import { useAppState } from "../state/AppState";
import type { FeatureCardItem } from "../types";
import { ListRow, PageHeader, SearchInput, SectionTitle } from "../components/ui";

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
  } = useAppState();
  const [query, setQuery] = useState("");

  const myRank = rankedClubs.findIndex((c) => c.name === user.clubName) + 1 || 4;
  const unlockedBadges = badges.filter((b) => b.unlocked).length;
  const activeSpecs = specialties.filter(
    (s) => s.enrolled && s.validationStatus !== "validated",
  ).length;

  const experienceModules: FeatureCardItem[] = [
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
      description: `${user.clubName} · ${myRank}.º lugar`,
      icon: ChartNoAxesColumnIncreasing,
    },
    {
      screen: "passport",
      title: "Pasaporte digital",
      description: `${unlockedBadges} de ${badges.length} insignias`,
      icon: Medal,
    },
    {
      screen: "club",
      title: `Club ${user.clubName}`,
      description: "Director, integrantes y puntajes",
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
      screen: "food",
      title: "Alimentación",
      description: "Menú diario y pase de comedor",
      icon: Soup,
    },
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

  const filterList = (list: FeatureCardItem[]) => {
    if (!query.trim()) return list;
    const q = query.toLowerCase();
    return list.filter(
      (i) => i.title.toLowerCase().includes(q) || i.description.toLowerCase().includes(q),
    );
  };

  const expList = useMemo(
    () => filterList(experienceModules),
    [query, posts, specialties, rankedClubs, badges, completedSpecialtiesCount],
  );
  const srvList = useMemo(() => filterList(servicesModules), [query, lostItems]);

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <PageHeader
        title="Explorar"
        subtitle="Módulos, comunidad y servicios"
      />

      <SearchInput
        value={query}
        onChangeText={setQuery}
        placeholder="Buscar especialidades, comedor, certificados..."
      />

      {!query && (
        <Pressable
          onPress={() => navigate("passport")}
          style={[
            styles.banner,
            { backgroundColor: theme.isDark ? "#142E38" : "#102C36" },
          ]}
        >
          <View style={styles.bannerIcon}>
            <Medal size={20} color="#EFC43B" strokeWidth={2} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.bannerEyebrow}>DESAFÍO DEL DÍA</Text>
            <Text style={styles.bannerTitle}>Completa tu pasaporte digital</Text>
            <Text style={styles.bannerDesc}>
              Visita estaciones y suma sellos de Firmes en la Fe 2027.
            </Text>
          </View>
          <ChevronRight size={18} color="rgba(247,248,245,0.65)" />
        </Pressable>
      )}

      {expList.length > 0 && (
        <View style={{ gap: 8 }}>
          <SectionTitle title="Experiencia" />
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
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 16, paddingBottom: 32 },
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
