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
import { HERO_IMAGE } from "../data";
import { PhotoCarousel } from "../components/PhotoCarousel";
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

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <PageHeader
        title="Camporee"
        subtitle={c.scope === "Asociación" ? undefined : `Camporee ${c.scope.toLowerCase()}`}
        back
      />

      {/* Portada del camporee de fondo */}
      <ImageBackground
        source={c.cover_url ? { uri: c.cover_url } : HERO_IMAGE}
        defaultSource={HERO_IMAGE}
        style={styles.hero}
        imageStyle={{ borderRadius: 20 }}
        resizeMode="cover"
      >
        <View style={styles.shade} />
        <View style={styles.pill}>
          <Text style={styles.pillText}>{statusLabel}</Text>
        </View>
        <View style={{ gap: 4 }}>
          {c.club_type ? <Text style={styles.heroEyebrow}>{c.club_type.toUpperCase()}</Text> : null}
          <Text style={styles.heroTitle}>{c.theme ?? c.title}</Text>
          {c.theme ? <Text style={styles.heroSub}>{c.title}</Text> : null}
        </View>
      </ImageBackground>

      {status === "upcoming" && (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line, flexDirection: "row" }]}>
          {[
            ["Días", countdown.days],
            ["Horas", countdown.hours],
            ["Min", countdown.minutes],
          ].map(([label, val]) => (
            <View key={String(label)} style={{ flex: 1, alignItems: "center" }}>
              <Text style={{ fontSize: 22, fontWeight: "800", color: theme.ink }}>{String(val).padStart(2, "0")}</Text>
              <Text style={{ fontSize: 11, color: theme.muted }}>{label}</Text>
            </View>
          ))}
        </View>
      )}

      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line, gap: 12 }]}>
        <View style={styles.infoRow}>
          <CalendarDays size={17} color={theme.secondary} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.infoLbl, { color: theme.muted }]}>Cuándo</Text>
            <Text style={[styles.infoVal, { color: theme.ink }]}>{formatCamporeeDates(c)}</Text>
          </View>
        </View>
        <View style={styles.infoRow}>
          <MapPin size={17} color={theme.secondary} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.infoLbl, { color: theme.muted }]}>Dónde</Text>
            <Text style={[styles.infoVal, { color: theme.ink }]}>
              {[c.venue, c.city].filter(Boolean).join(", ") || "Lugar no publicado"}
            </Text>
          </View>
        </View>
      </View>

      {stats.length > 0 && (
        <View style={{ flexDirection: "row", gap: 10 }}>
          {stats.map(({ icon: Icon, label, value }) => (
            <View key={label} style={[styles.stat, { backgroundColor: theme.surface, borderColor: theme.line }]}>
              <Icon size={16} color={theme.secondary} />
              <Text style={{ fontSize: 20, fontWeight: "800", color: theme.ink, marginTop: 4 }}>{value}</Text>
              <Text style={{ fontSize: 11, color: theme.muted }}>{label}</Text>
            </View>
          ))}
        </View>
      )}

      {(c.campers_note || c.highlights) && (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line, gap: 6 }]}>
          {c.campers_note ? (
            <Text style={{ fontSize: 13, color: theme.ink, lineHeight: 19 }}>Participación: {c.campers_note}.</Text>
          ) : null}
          {c.highlights ? <Text style={{ fontSize: 13, color: theme.ink, lineHeight: 19 }}>{c.highlights}</Text> : null}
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
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 12, paddingBottom: 40 },
  hero: {
    minHeight: 230,
    borderRadius: 20,
    overflow: "hidden",
    padding: 18,
    justifyContent: "space-between",
    backgroundColor: "#102C36",
  },
  shade: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(16,44,54,0.55)",
  },
  pill: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(16,44,54,0.75)",
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  pillText: { color: "#EFC43B", fontSize: 10.5, fontWeight: "800", letterSpacing: 0.8 },
  heroEyebrow: { color: "#EFC43B", fontSize: 10.5, fontWeight: "800", letterSpacing: 1 },
  heroTitle: { color: "#F7F8F5", fontSize: 24, fontWeight: "800", letterSpacing: -0.5 },
  heroSub: { color: "rgba(247,248,245,0.85)", fontSize: 13, fontWeight: "600" },
  card: { borderRadius: 14, borderWidth: 1, padding: 14 },
  infoRow: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  infoLbl: { fontSize: 11, fontWeight: "700", letterSpacing: 0.4 },
  infoVal: { fontSize: 14, fontWeight: "600", marginTop: 1 },
  stat: { flex: 1, borderRadius: 14, borderWidth: 1, padding: 12, alignItems: "center" },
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
