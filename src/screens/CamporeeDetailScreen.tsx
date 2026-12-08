import React, { useMemo, useState } from "react";
import {
  Image,
  ImageBackground,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  ArrowLeft,
  CalendarDays,
  Droplets,
  Images,
  Instagram,
  MapPin,
  Music,
  PlayCircle,
  Tent,
  Users,
  X,
} from "lucide-react-native";
import { useAppState } from "../state/AppState";
import { Button, ListRow, PageHeader, SectionTitle } from "../components/ui";
import { GradientOverlay, type GradientStop } from "../components/GradientOverlay";
import { HERO_IMAGE } from "../data";
import { PhotoCarousel } from "../components/PhotoCarousel";

const DETAIL_GRADIENT: GradientStop[] = [
  { offset: "0%", color: "#08171D", opacity: 0.42 },
  { offset: "38%", color: "#08171D", opacity: 0.08 },
  { offset: "75%", color: "#08171D", opacity: 0.56 },
  { offset: "100%", color: "#08171D", opacity: 0.85 },
];
import {
  ASSOCIATION_CODES,
  ASSOCIATION_INSTAGRAM,
  camporeeDay,
  camporeeStatus,
  findCamporee,
  formatCamporeeDates,
  formatCampers,
  useCamporeeSongs,
  youtubeThumb,
  youtubeUrl,
} from "../services/camporeeService";
import { useCountdown } from "../hooks/useCamporeeHooks";
import type { CamporeeSong } from "../types";

export function CamporeeDetailScreen() {
  const { theme, selectedCamporeeId, goBack, user } = useAppState();
  const c = findCamporee(selectedCamporeeId);
  const songs = useCamporeeSongs(c?.id ?? null);
  const countdown = useCountdown(c ? `${c.start_date}T00:00:00` : new Date().toISOString());
  const [viewer, setViewer] = useState<number | null>(null);
  const [galIndex, setGalIndex] = useState(0);

  const groups = useMemo(() => {
    const by = (k: CamporeeSong["kind"]) => songs.filter((s) => s.kind === k);
    return [
      { key: "oficial", title: "Canto tema oficial", items: by("oficial") },
      { key: "asociacion", title: "Canciones de cada asociación", items: by("asociacion") },
      { key: "zona", title: "Canciones de las zonas", items: by("zona") },
      { key: "otra", title: "Otras versiones", items: by("otra") },
    ].filter((g) => g.items.length > 0);
  }, [songs]);

  if (!c) {
    return (
      <View style={styles.container}>
        <PageHeader title="Camporee" back />
        <Text style={{ color: theme.muted }}>No se encontró este camporee.</Text>
        <Button variant="secondary" onPress={goBack}>
          Volver
        </Button>
      </View>
    );
  }

  const status = camporeeStatus(c);
  const campers = formatCampers(c);
  const { day, total } = camporeeDay(c);
  const statusLabel =
    status === "live"
      ? `EN CURSO${total ? ` · DÍA ${day} DE ${total}` : ""}`
      : status === "upcoming"
        ? "PRÓXIMO"
        : status === "tbd"
          ? "FECHA POR CONFIRMAR"
          : "REALIZADO";

  const stats: { icon: typeof Users; label: string; value: string }[] = [];
  if (campers) stats.push({ icon: Users, label: "Acampantes", value: campers });
  if (c.clubs != null) stats.push({ icon: Tent, label: "Clubes", value: String(c.clubs) });
  if (c.baptisms != null) stats.push({ icon: Droplets, label: "Bautismos", value: String(c.baptisms) });

  const instagram = ASSOCIATION_INSTAGRAM[c.association_id ?? ""] ?? null;
  const userInstagram = ASSOCIATION_INSTAGRAM[user.associationId] ?? null;
  const igLink = instagram ?? (c.association_id === null ? userInstagram : null);
  const gallery = c.gallery ?? [];

  const SongRow = ({ s }: { s: CamporeeSong }) => {
    const tag =
      s.kind === "zona"
        ? s.zone_label
        : s.kind === "asociacion"
          ? ASSOCIATION_CODES[s.association_id ?? ""] ?? s.association_id
          : null;
    const meta = [s.artists, s.channel && s.channel !== s.artists ? s.channel : null, s.duration]
      .filter(Boolean)
      .join(" · ");
    return (
      <Pressable
        onPress={() => Linking.openURL(youtubeUrl(s.youtube_id))}
        accessibilityRole="button"
        accessibilityLabel={`Escuchar ${s.title} en YouTube`}
        style={[styles.song, { backgroundColor: theme.surface, borderColor: theme.line }]}
      >
        <ImageBackground source={{ uri: youtubeThumb(s.youtube_id) }} style={styles.songThumb} imageStyle={{ borderRadius: 10 }}>
          <View style={styles.songPlay}>
            <PlayCircle size={22} color="#FFFFFF" />
          </View>
        </ImageBackground>
        <View style={{ flex: 1, gap: 3 }}>
          {tag ? (
            <Text style={[styles.tag, { color: theme.secondary, backgroundColor: theme.secondarySoft }]}>
              {tag.toUpperCase()}
            </Text>
          ) : null}
          <Text style={{ fontSize: 14, fontWeight: "700", color: theme.ink }} numberOfLines={2}>
            {s.title}
          </Text>
          {meta ? (
            <Text style={{ fontSize: 11.5, color: theme.muted }} numberOfLines={2}>
              {meta}
            </Text>
          ) : null}
        </View>
      </Pressable>
    );
  };

  const heroPreviewThumbs = gallery.slice(0, 4);
  const extraGalleryCount = Math.max(0, gallery.length - 4);

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      {/* Hero redondeado estilo editorial con botón volver flotante y dock de miniaturas */}
      <View style={styles.hero}>
        <Image
          source={c.cover_url ? { uri: c.cover_url } : HERO_IMAGE}
          defaultSource={HERO_IMAGE}
          style={styles.heroImg}
          resizeMode="cover"
        />
        <GradientOverlay stops={DETAIL_GRADIENT} />

        {/* Controles superiores flotantes */}
        <View style={styles.heroTopRow}>
          <Pressable
            onPress={goBack}
            accessibilityLabel="Volver"
            style={styles.floatingCircleBtn}
          >
            <ArrowLeft size={19} color="#0E242B" strokeWidth={2.2} />
          </Pressable>

          <View style={styles.pill}>
            <Text style={styles.pillText}>{statusLabel}</Text>
          </View>
        </View>

        {/* Dock flotante de miniaturas si hay galería (estilo referencia Kilimanjaro) */}
        {heroPreviewThumbs.length > 0 ? (
          <View style={styles.heroThumbDock}>
            {heroPreviewThumbs.map((uri, i) => {
              const isLastWithMore = i === 3 && extraGalleryCount > 0;
              return (
                <Pressable
                  key={`${uri}-${i}`}
                  onPress={() => {
                    setGalIndex(i);
                    setViewer(i);
                  }}
                  style={styles.heroDockCell}
                >
                  <Image source={{ uri }} style={styles.heroDockImg} resizeMode="cover" />
                  {isLastWithMore ? (
                    <View style={styles.heroDockMore}>
                      <Text style={styles.heroDockMoreText}>+{extraGalleryCount}</Text>
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View style={{ gap: 3 }}>
            {c.club_type ? <Text style={styles.heroEyebrow}>{c.club_type.toUpperCase()}</Text> : null}
            <Text style={styles.heroOverlayTitle} numberOfLines={2}>
              {c.theme ?? c.title}
            </Text>
          </View>
        )}
      </View>

      {/* Cabecera limpia en blanco debajo de la foto */}
      <View style={{ gap: 4 }}>
        {c.club_type ? (
          <Text style={{ fontSize: 10.5, fontWeight: "800", letterSpacing: 1.1, color: theme.secondary }}>
            {c.club_type.toUpperCase()} · {c.scope.toUpperCase()}
          </Text>
        ) : null}
        <Text style={[styles.detailTitle, { color: theme.ink }]}>{c.theme ?? c.title}</Text>
        {c.theme ? (
          <Text style={{ fontSize: 14, color: theme.muted, fontWeight: "500" }}>{c.title}</Text>
        ) : null}
      </View>

      {/* Métricas minimalistas en fila (estilo referencia Mistwood Retreat) */}
      {stats.length > 0 && (
        <View style={[styles.metricsStrip, { borderTopColor: theme.line, borderBottomColor: theme.line }]}>
          {stats.map(({ icon: Icon, label, value }) => (
            <View key={label} style={styles.metricItem}>
              <View style={[styles.metricIcon, { backgroundColor: theme.surface2 }]}>
                <Icon size={16} color={theme.secondary} strokeWidth={2} />
              </View>
              <View>
                <Text style={{ fontSize: 15, fontWeight: "800", color: theme.ink }}>{value}</Text>
                <Text style={{ fontSize: 11, color: theme.muted }}>{label}</Text>
              </View>
            </View>
          ))}
        </View>
      )}

      {status === "upcoming" && (
        <View style={[styles.countdownCard, { backgroundColor: theme.surface2 }]}>
          {[
            ["Días", countdown.days],
            ["Horas", countdown.hours],
            ["Min", countdown.minutes],
          ].map(([label, val]) => (
            <View key={String(label)} style={{ flex: 1, alignItems: "center" }}>
              <Text style={{ fontSize: 22, fontWeight: "800", color: theme.ink }}>{String(val).padStart(2, "0")}</Text>
              <Text style={{ fontSize: 11, color: theme.muted, fontWeight: "600" }}>{label}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Cuándo y Dónde con divisores finos estilo referencia */}
      <View style={{ gap: 14 }}>
        <View style={styles.infoRow}>
          <View style={[styles.infoCircle, { backgroundColor: theme.surface2 }]}>
            <CalendarDays size={16} color={theme.secondary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.infoLbl, { color: theme.muted }]}>Cuándo</Text>
            <Text style={[styles.infoVal, { color: theme.ink }]}>{formatCamporeeDates(c)}</Text>
          </View>
        </View>
        <View style={styles.infoRow}>
          <View style={[styles.infoCircle, { backgroundColor: theme.surface2 }]}>
            <MapPin size={16} color={theme.secondary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.infoLbl, { color: theme.muted }]}>Dónde</Text>
            <Text style={[styles.infoVal, { color: theme.ink }]}>
              {[c.venue, c.city].filter(Boolean).join(", ") || "Lugar no publicado"}
            </Text>
          </View>
        </View>
      </View>

      {(c.campers_note || c.highlights) && (
        <View style={{ gap: 6 }}>
          <SectionTitle title="Descripción" />
          {c.campers_note ? (
            <Text style={{ fontSize: 13.5, color: theme.muted, lineHeight: 20 }}>
              Participación: {c.campers_note}.
            </Text>
          ) : null}
          {c.highlights ? (
            <Text style={{ fontSize: 13.5, color: theme.muted, lineHeight: 20 }}>{c.highlights}</Text>
          ) : null}
        </View>
      )}

      {/* ---------- Galería ---------- */}
      <SectionTitle title={gallery.length ? `Galería (${gallery.length})` : "Galería"} />
      {gallery.length > 0 ? (
        <View style={{ gap: 8 }}>
          {/* Desliza a la izquierda o a la derecha para cambiar de foto; tócala para verla grande. */}
          <PhotoCarousel uris={gallery} index={galIndex} onIndexChange={setGalIndex} onPressItem={setViewer} />
          {gallery.length > 1 && (
            <View style={styles.grid}>
              {gallery.map((uri, i) => (
                <Pressable
                  key={`${uri}-${i}`}
                  onPress={() => setGalIndex(i)}
                  accessibilityRole="imagebutton"
                  accessibilityLabel={`Mostrar foto ${i + 1} de ${gallery.length}`}
                  style={[styles.thumb, { borderColor: i === galIndex ? theme.secondary : "transparent" }]}
                >
                  <Image source={{ uri }} style={[styles.thumbImg, { backgroundColor: theme.surface2 }]} />
                </Pressable>
              ))}
            </View>
          )}
        </View>
      ) : (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line, flexDirection: "row", gap: 10, alignItems: "center" }]}>
          <Images size={17} color={theme.muted} />
          <Text style={{ flex: 1, fontSize: 12.5, color: theme.muted, lineHeight: 18 }}>
            Todavía no tenemos fotos publicadas de este camporee.
          </Text>
        </View>
      )}
      {gallery.length > 0 && c.source_name ? (
        <Text style={{ fontSize: 11, color: theme.muted }}>Fotos: {c.source_name}</Text>
      ) : null}
      {c.album_url && c.album_kind !== "video" ? (
        <ListRow
          icon={<Images size={17} color={theme.secondary} />}
          title={c.album_kind === "event" ? "Ver álbum completo" : "Galería de la asociación"}
          detail={c.album_kind === "event" ? "Todas las fotos oficiales" : "Busca el álbum de este camporee"}
          onPress={() => Linking.openURL(c.album_url!)}
        />
      ) : null}
      {igLink ? (
        <ListRow
          icon={<Instagram size={17} color={theme.secondary} />}
          title="Más fotos en Instagram"
          detail={igLink.replace("https://www.instagram.com/", "@").replace(/\/$/, "")}
          onPress={() => Linking.openURL(igLink)}
        />
      ) : null}

      {/* ---------- Canciones ---------- */}
      <SectionTitle title={songs.length ? `Canciones (${songs.length})` : "Canciones"} />
      {groups.length === 0 ? (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line, flexDirection: "row", gap: 10, alignItems: "center" }]}>
          <Music size={17} color={theme.muted} />
          <Text style={{ flex: 1, fontSize: 12.5, color: theme.muted }}>
            Aún no tenemos las canciones de este camporee.
          </Text>
        </View>
      ) : (
        groups.map((g) => (
          <View key={g.key} style={{ gap: 8 }}>
            <Text style={[styles.groupTitle, { color: theme.muted }]}>{g.title.toUpperCase()}</Text>
            {g.items.map((s) => (
              <SongRow key={s.id} s={s} />
            ))}
          </View>
        ))
      )}

      {/* Visor de fotos a pantalla completa */}
      <Modal visible={viewer !== null} transparent animationType="fade" onRequestClose={() => setViewer(null)}>
        <View style={styles.viewer}>
          {viewer !== null && (
            <View style={styles.viewerImg}>
              <PhotoCarousel
                uris={gallery}
                index={viewer}
                onIndexChange={(i) => {
                  setViewer(i);
                  setGalIndex(i);
                }}
                height="100%"
                resizeMode="contain"
                rounded={false}
                dark
              />
            </View>
          )}
          <Pressable onPress={() => setViewer(null)} style={[styles.viewerBtn, { top: 40, right: 20 }]} accessibilityLabel="Cerrar">
            <X size={24} color="#FFFFFF" />
          </Pressable>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 10, gap: 18, paddingBottom: 44 },
  hero: {
    height: 310,
    borderRadius: 30,
    overflow: "hidden",
    padding: 16,
    justifyContent: "space-between",
    backgroundColor: "#0E242B",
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
    gap: 10,
  },
  floatingCircleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.92)",
    alignItems: "center",
    justifyContent: "center",
  },
  pill: {
    backgroundColor: "rgba(14,36,43,0.74)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
  },
  pillText: { color: "#EFC43B", fontSize: 10.5, fontWeight: "800", letterSpacing: 0.8 },
  heroThumbDock: {
    flexDirection: "row",
    gap: 8,
    padding: 8,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.22)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.3)",
  },
  heroDockCell: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 13,
    overflow: "hidden",
    position: "relative",
  },
  heroDockImg: {
    width: "100%",
    height: "100%",
  },
  heroDockMore: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(14,36,43,0.62)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroDockMoreText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
  heroEyebrow: { color: "#EFC43B", fontSize: 10.5, fontWeight: "800", letterSpacing: 1 },
  heroOverlayTitle: { color: "#FFFFFF", fontSize: 24, fontWeight: "800", letterSpacing: -0.6 },
  detailTitle: { fontSize: 27, fontWeight: "800", letterSpacing: -0.8, lineHeight: 32 },
  metricsStrip: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 8,
  },
  metricItem: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
  },
  metricIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  countdownCard: {
    borderRadius: 20,
    paddingVertical: 14,
    paddingHorizontal: 10,
    flexDirection: "row",
  },
  card: { borderRadius: 18, borderWidth: StyleSheet.hairlineWidth, padding: 15 },
  infoRow: { flexDirection: "row", gap: 12, alignItems: "center" },
  infoCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  infoLbl: { fontSize: 11.5, fontWeight: "600" },
  infoVal: { fontSize: 14.5, fontWeight: "700", marginTop: 1 },
  // Miniaturas en 3 columnas que se ajustan al ancho disponible (sin huecos vacíos).
  grid: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -3 },
  thumb: { width: "33.333%", aspectRatio: 1, padding: 3, borderWidth: 2, borderRadius: 12 },
  thumbImg: { width: "100%", height: "100%", borderRadius: 9 },
  groupTitle: { fontSize: 10.5, fontWeight: "800", letterSpacing: 0.8, marginTop: 4 },
  song: { flexDirection: "row", gap: 12, padding: 10, borderRadius: 14, borderWidth: 1, alignItems: "center" },
  songThumb: { width: 96, height: 54, alignItems: "center", justifyContent: "center" },
  songPlay: {
    width: 96,
    height: 54,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.28)",
  },
  tag: {
    alignSelf: "flex-start",
    fontSize: 9.5,
    fontWeight: "800",
    letterSpacing: 0.6,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 5,
    overflow: "hidden",
  },
  viewer: { flex: 1, backgroundColor: "rgba(0,0,0,0.94)", alignItems: "center", justifyContent: "center" },
  viewerImg: { width: "100%", height: "80%" },
  viewerBtn: {
    position: "absolute",
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
});
