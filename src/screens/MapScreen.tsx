import React, { useMemo, useRef, useState } from "react";
import {
  Image,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  Polygon,
  Rect,
  Stop,
  Text as SvgText,
} from "react-native-svg";
import {
  Award,
  Bath,
  Camera,
  Check,
  Clock,
  Compass,
  Cross,
  DoorOpen,
  Droplets,
  Dumbbell,
  Flag,
  Footprints,
  ImagePlus,
  Info,
  Layers,
  LocateFixed,
  MapPin,
  Minus,
  Navigation,
  Plus,
  Search,
  Share2,
  Shield,
  ShieldCheck,
  Star,
  TentTree,
  Users,
  Utensils,
  X,
} from "lucide-react-native";
import { CAMP_PHOTO_PRESETS, HERO_IMAGE, mapLocations } from "../data";
import { useAppState } from "../state/AppState";
import type { ClubCampPhoto, ClubCampSite, MapCategory, MapLocation } from "../types";
import { BottomSheet } from "../components/BottomSheet";
import { Button } from "../components/ui";

const USER_POS = { x: 42, y: 54 };

type MapLayerMode = "standard" | "terrain" | "satellite";
type FilterChip = MapCategory | "Campamentos";

const MAP_FILTERS: FilterChip[] = [
  "Todos",
  "Campamentos",
  "Eventos",
  "Servicios",
  "Salud",
  "Deportes",
  "Emergencia",
];

function getIcon(type: MapLocation["type"]) {
  switch (type) {
    case "platform":
      return TentTree;
    case "clubs":
      return Users;
    case "medical":
      return Cross;
    case "restrooms":
      return Bath;
    case "dining":
      return Utensils;
    case "specialties":
      return Award;
    case "sports":
      return Dumbbell;
    case "competitions":
      return Flag;
    case "hydration":
      return Droplets;
    case "security":
      return Shield;
    case "reception":
      return Info;
    case "exit":
      return DoorOpen;
  }
}

export function MapScreen() {
  const {
    theme,
    user,
    navigate,
    selectedMapLocationId,
    setSelectedMapLocationId,
    mapLocationsList,
    clubCampSites,
    isClubLeader,
    addClubCampPhoto,
    notify,
  } = useAppState();

  const [filter, setFilter] = useState<FilterChip>("Todos");
  const [query, setQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [layer, setLayer] = useState<MapLayerMode>("standard");
  const [layersSheetOpen, setLayersSheetOpen] = useState(false);

  const [zoom, setZoom] = useState(1.1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [showRoute, setShowRoute] = useState(true);
  const [navigating, setNavigating] = useState(false);
  const [expanded, setExpanded] = useState(false);

  // Photo viewer & leader uploader states
  const [viewerPhoto, setViewerPhoto] = useState<{
    photo: ClubCampPhoto;
    clubName: string;
    parcelCode: string;
  } | null>(null);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadClubSiteId, setUploadClubSiteId] = useState<string>(
    clubCampSites.find((s) => s.clubId === user.clubId)?.id || clubCampSites[0]?.id || "camp-leones",
  );
  const [selectedPresetId, setSelectedPresetId] = useState(CAMP_PHOTO_PRESETS[0].id);
  const [customImageUrl, setCustomImageUrl] = useState("");
  const [photoCaption, setPhotoCaption] = useState("");
  const [photoRefNote, setPhotoRefNote] = useState("");

  const offsetRef = useRef({ x: 0, y: 0 });
  const offsetLive = useRef({ x: 0, y: 0 });
  offsetLive.current = offset;

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 5 || Math.abs(g.dy) > 5,
      onPanResponderGrant: () => {
        offsetRef.current = { ...offsetLive.current };
      },
      onPanResponderMove: (_, g) => {
        const nx = Math.max(-210, Math.min(210, offsetRef.current.x + g.dx));
        const ny = Math.max(-170, Math.min(170, offsetRef.current.y + g.dy));
        setOffset({ x: nx, y: ny });
      },
      onPanResponderRelease: (_, g) => {
        offsetRef.current = {
          x: Math.max(-210, Math.min(210, offsetRef.current.x + g.dx)),
          y: Math.max(-170, Math.min(170, offsetRef.current.y + g.dy)),
        };
      },
    }),
  ).current;

  const myClubSite = useMemo(
    () => clubCampSites.find((s) => s.clubId === user.clubId) || clubCampSites[0],
    [clubCampSites, user.clubId],
  );

  // Selected target can be either a specific ClubCampSite OR a general MapLocation
  const selectedClubSite: ClubCampSite | null = useMemo(() => {
    const direct = clubCampSites.find((s) => s.id === selectedMapLocationId);
    if (direct) return direct;
    if (selectedMapLocationId === "clubs") return myClubSite || null;
    return null;
  }, [clubCampSites, selectedMapLocationId, myClubSite]);

  const selectedZone: MapLocation = useMemo(
    () => mapLocationsList.find((l) => l.id === selectedMapLocationId) || mapLocationsList[0],
    [selectedMapLocationId, mapLocationsList],
  );

  const activeTarget = selectedClubSite
    ? {
        id: selectedClubSite.id,
        name: `Club ${selectedClubSite.clubName}`,
        subtitle: `${selectedClubSite.sector} · Parcela ${selectedClubSite.parcelCode}`,
        description: selectedClubSite.referenceNote,
        x: selectedClubSite.x,
        y: selectedClubSite.y,
        distanceMeters: selectedClubSite.distanceMeters,
        walkMinutes: selectedClubSite.walkMinutes,
        hours: "Campamento 24 h",
        isClub: true,
        isMyClub: selectedClubSite.clubId === user.clubId,
        clubSite: selectedClubSite,
        zone: null as MapLocation | null,
      }
    : {
        id: selectedZone.id,
        name: selectedZone.name,
        subtitle: `${selectedZone.category} · ${selectedZone.hours}`,
        description: selectedZone.description,
        x: selectedZone.x,
        y: selectedZone.y,
        distanceMeters: selectedZone.distanceMeters,
        walkMinutes: selectedZone.walkMinutes,
        hours: selectedZone.hours,
        isClub: false,
        isMyClub: false,
        clubSite: null as ClubCampSite | null,
        zone: selectedZone,
      };

  const centerOnCoords = (xPct: number, yPct: number, targetZoom = 1.25) => {
    const dx = Math.max(-180, Math.min(180, (50 - xPct) * 5.2));
    const dy = Math.max(-140, Math.min(140, (50 - yPct) * 4.2));
    offsetRef.current = { x: dx, y: dy };
    setOffset({ x: dx, y: dy });
    setZoom(targetZoom);
  };

  const selectPoint = (id: string, x: number, y: number) => {
    setSelectedMapLocationId(id);
    setShowRoute(true);
    setSearchFocused(false);
    centerOnCoords(x, y, Math.max(zoom, 1.2));
  };

  // Filtered general zones (exclude generic "clubs" marker when individual club parcels are visible)
  const filteredZones = useMemo(() => {
    if (filter === "Campamentos") return [];
    return mapLocationsList.filter((l) => {
      if (l.id === "clubs") return false;
      if (filter !== "Todos" && l.category !== filter) return false;
      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          l.name.toLowerCase().includes(q) ||
          l.shortLabel.toLowerCase().includes(q) ||
          l.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [filter, query, mapLocationsList]);

  // Filtered club camp parcels
  const filteredClubs = useMemo(() => {
    if (filter !== "Todos" && filter !== "Campamentos" && filter !== "Clubes") return [];
    if (!query.trim()) return clubCampSites;
    const q = query.toLowerCase();
    return clubCampSites.filter(
      (c) =>
        c.clubName.toLowerCase().includes(q) ||
        c.parcelCode.toLowerCase().includes(q) ||
        c.sector.toLowerCase().includes(q) ||
        c.director.toLowerCase().includes(q),
    );
  }, [filter, query, clubCampSites]);

  // Google Maps style autocomplete suggestions
  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const clubHits = clubCampSites
      .filter(
        (c) =>
          c.clubName.toLowerCase().includes(q) ||
          c.parcelCode.toLowerCase().includes(q) ||
          c.sector.toLowerCase().includes(q),
      )
      .map((c) => ({
        id: c.id,
        title: `Club ${c.clubName}`,
        sub: `${c.sector} · Parcela ${c.parcelCode} · ${c.photos.length} fotos`,
        x: c.x,
        y: c.y,
        isClub: true,
      }));
    const zoneHits = mapLocations
      .filter(
        (l) =>
          l.id !== "clubs" &&
          (l.name.toLowerCase().includes(q) ||
            l.shortLabel.toLowerCase().includes(q) ||
            l.category.toLowerCase().includes(q)),
      )
      .map((l) => ({
        id: l.id,
        title: l.name,
        sub: `${l.category} · a ${l.walkMinutes} min`,
        x: l.x,
        y: l.y,
        isClub: false,
      }));
    return [...clubHits, ...zoneHits].slice(0, 6);
  }, [query, clubCampSites]);

  // Walking trail path from user to target
  const routePath = useMemo(() => {
    const x1 = USER_POS.x * 10;
    const y1 = USER_POS.y * 8;
    const x2 = activeTarget.x * 10;
    const y2 = activeTarget.y * 8;
    const midX = (x1 + x2) / 2;
    const midY = (y1 + y2) / 2 - 24;
    return `M ${x1} ${y1} Q ${midX} ${midY} ${x2} ${y2}`;
  }, [activeTarget.x, activeTarget.y]);

  const walkDirectionsText = useMemo(() => {
    const dx = activeTarget.x - USER_POS.x;
    const dy = activeTarget.y - USER_POS.y;
    const dirNS = dy < -5 ? "norte" : dy > 5 ? "sur" : "";
    const dirEW = dx > 5 ? "este" : dx < -5 ? "oeste" : "";
    const cardinal = [dirNS, dirEW].filter(Boolean).join("-") || "frente";
    return `Camina ${activeTarget.distanceMeters} m hacia el ${cardinal} por el sendero señalizado`;
  }, [activeTarget]);

  // Dynamic map palette by Google Maps Layer Mode
  const mapColors = useMemo(() => {
    if (layer === "satellite") {
      return {
        bg: "#0D1D24",
        land: "#12262E",
        contour: "#1B343E",
        hill: "#16302B",
        sectorFill: "#1A3B32",
        sectorStroke: "rgba(239,196,59,0.28)",
        road: "#24404A",
        roadInner: "#2D4D58",
        river: "#154354",
        label: "rgba(247,248,245,0.65)",
        route: "#EFC43B",
        pine: "#245745",
      };
    }
    if (layer === "terrain") {
      return {
        bg: theme.isDark ? "#10211D" : "#E4ECE3",
        land: theme.isDark ? "#132924" : "#E8EFE7",
        contour: theme.isDark ? "#203D35" : "#CEDCCF",
        hill: theme.isDark ? "#19362E" : "#D9E6D8",
        sectorFill: theme.isDark ? "#1C3F34" : "#D1E2D7",
        sectorStroke: theme.isDark ? "#2D594B" : "#B5CEC0",
        road: theme.isDark ? "#27413B" : "#FFFFFF",
        roadInner: theme.isDark ? "#31524B" : "#F7F8F5",
        river: theme.isDark ? "#1B4654" : "#B9D5DF",
        label: theme.isDark ? "#9BB3AA" : "#4A635B",
        route: theme.isDark ? "#EFC43B" : "#173D32",
        pine: "#173D32",
      };
    }
    // Google-style crisp minimalist Standard map
    return {
      bg: theme.isDark ? "#0F2027" : "#EFF2EC",
      land: theme.isDark ? "#11242C" : "#F2F4EF",
      contour: theme.isDark ? "#19313B" : "#E4E8E1",
      hill: theme.isDark ? "#142B34" : "#E7ECE5",
      sectorFill: theme.isDark ? "#16332D" : "#E2EBE6",
      sectorStroke: theme.isDark ? "#254C42" : "#CBDAD3",
      road: theme.isDark ? "#1F3944" : "#FFFFFF",
      roadInner: theme.isDark ? "#284754" : "#FAFBF9",
      river: theme.isDark ? "#1A3E4C" : "#C5DAE2",
      label: theme.isDark ? "#889EA4" : "#64767B",
      route: theme.isDark ? "#EFC43B" : "#102C36",
      pine: "#173D32",
    };
  }, [layer, theme.isDark]);

  const handleOpenUploadModal = (site?: ClubCampSite) => {
    const targetSite = site || selectedClubSite || myClubSite;
    if (targetSite) {
      setUploadClubSiteId(targetSite.id);
      setPhotoRefNote(targetSite.referenceNote);
    }
    setPhotoCaption("");
    setCustomImageUrl("");
    setSelectedPresetId(CAMP_PHOTO_PRESETS[0].id);
    setUploadModalOpen(true);
  };

  const handleWebFilePick = () => {
    if (Platform.OS !== "web" || typeof document === "undefined") {
      notify("En móvil selecciona una foto de galería rápida o pega una URL");
      return;
    }
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setCustomImageUrl(reader.result);
          notify("Foto cargada desde tu dispositivo");
        }
      };
      reader.readAsDataURL(file);
    };
    input.click();
  };

  const handleSaveClubPhoto = () => {
    const preset = CAMP_PHOTO_PRESETS.find((p) => p.id === selectedPresetId) || CAMP_PHOTO_PRESETS[0];
    const cleanUrl = customImageUrl.trim();
    const caption =
      photoCaption.trim() ||
      (cleanUrl ? "Foto actualizada del área del club" : preset.label);

    addClubCampPhoto(
      uploadClubSiteId,
      cleanUrl
        ? { imageUri: cleanUrl, useLocalHero: false, caption }
        : { imageUri: preset.imageUri, useLocalHero: preset.useLocalHero, caption },
      photoRefNote,
    );
    setSelectedMapLocationId(uploadClubSiteId);
    setUploadModalOpen(false);
    setExpanded(true);
  };

  const handleShareLocation = async () => {
    try {
      await Share.share({
        title: activeTarget.name,
        message: `Ubicación en Camporee Connect: ${activeTarget.name} (${activeTarget.subtitle}) — ${activeTarget.description}`,
      });
    } catch {
      notify("Ubicación copiada para compartir");
    }
  };

  const SelectedZoneIcon = activeTarget.zone ? getIcon(activeTarget.zone.type) : TentTree;

  return (
    <View style={[styles.root, { backgroundColor: mapColors.bg }]}>
      {/* Top Bar: Either Google Maps Turn-by-Turn Navigation Banner OR Search + Chips */}
      {navigating ? (
        <View style={styles.navBannerWrap}>
          <View style={styles.navBanner}>
            <View style={styles.navIconBox}>
              <Navigation size={20} color="#102C36" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.navTitle} numberOfLines={1}>
                Hacia {activeTarget.name}
              </Text>
              <Text style={styles.navSub} numberOfLines={2}>
                {walkDirectionsText}
              </Text>
            </View>
            <Pressable
              onPress={() => {
                setNavigating(false);
                notify("Navegación finalizada");
              }}
              style={styles.navExitBtn}
            >
              <Text style={styles.navExitText}>Salir</Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={styles.toolbar}>
          {/* Google Maps Floating Search Capsule */}
          <View
            style={[
              styles.googleSearchBar,
              { backgroundColor: theme.surface, borderColor: theme.line },
            ]}
          >
            <Search size={17} color={theme.secondary} strokeWidth={2.1} />
            <TextInput
              value={query}
              onChangeText={(t) => {
                setQuery(t);
                setSearchFocused(true);
              }}
              onFocus={() => setSearchFocused(true)}
              placeholder="Buscar club, parcela B-14, comedor..."
              placeholderTextColor={theme.muted}
              style={[styles.searchInput, { color: theme.ink }]}
            />
            {query.length > 0 ? (
              <Pressable
                onPress={() => {
                  setQuery("");
                  setSearchFocused(false);
                }}
                style={styles.searchIconBtn}
              >
                <X size={16} color={theme.muted} />
              </Pressable>
            ) : (
              <Pressable
                onPress={() => setLayersSheetOpen(true)}
                accessibilityLabel="Capas del mapa"
                style={[styles.layerMiniBtn, { backgroundColor: theme.bg }]}
              >
                <Layers size={15} color={theme.ink} />
              </Pressable>
            )}
          </View>

          {/* Autocomplete Results Dropdown */}
          {searchFocused && searchResults.length > 0 && (
            <View
              style={[
                styles.autocompleteBox,
                { backgroundColor: theme.surface, borderColor: theme.line },
              ]}
            >
              {searchResults.map((res, idx) => (
                <Pressable
                  key={res.id}
                  onPress={() => selectPoint(res.id, res.x, res.y)}
                  style={[
                    styles.autoRow,
                    idx < searchResults.length - 1 && {
                      borderBottomWidth: StyleSheet.hairlineWidth,
                      borderBottomColor: theme.line,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.autoIcon,
                      { backgroundColor: res.isClub ? theme.accentSoft : theme.secondarySoft },
                    ]}
                  >
                    {res.isClub ? (
                      <TentTree size={14} color={theme.amber} />
                    ) : (
                      <MapPin size={14} color={theme.secondary} />
                    )}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 13.5, fontWeight: "600", color: theme.ink }}>
                      {res.title}
                    </Text>
                    <Text style={{ fontSize: 11.5, color: theme.muted }}>{res.sub}</Text>
                  </View>
                </Pressable>
              ))}
            </View>
          )}

          {/* Category Filter Chips */}
          {!searchFocused && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 6, paddingTop: 8 }}
            >
              {MAP_FILTERS.map((c) => {
                const active = filter === c;
                return (
                  <Pressable
                    key={c}
                    onPress={() => setFilter(c)}
                    style={[
                      styles.mapChip,
                      {
                        backgroundColor: active ? theme.primary : theme.surface,
                        borderColor: active ? theme.primary : theme.line,
                      },
                    ]}
                  >
                    {c === "Campamentos" && (
                      <Camera
                        size={12}
                        color={active ? theme.accent : theme.secondary}
                      />
                    )}
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: "600",
                        color: active ? theme.primaryInk : theme.ink,
                      }}
                    >
                      {c}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          )}
        </View>
      )}

      {/* Interactive Pan + Zoom Vector Map */}
      <View
        style={styles.viewport}
        {...panResponder.panHandlers}
        onTouchStart={() => {
          if (searchFocused) setSearchFocused(false);
        }}
      >
        <View
          style={[
            styles.mapBoard,
            {
              transform: [
                { translateX: offset.x },
                { translateY: offset.y },
                { scale: zoom },
              ],
            },
          ]}
        >
          <Svg width="100%" height="100%" viewBox="0 0 1000 800">
            <Defs>
              <LinearGradient id="riverGrad" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor={mapColors.river} stopOpacity="0.85" />
                <Stop offset="100%" stopColor={mapColors.river} stopOpacity="1" />
              </LinearGradient>
            </Defs>

            <Rect width="1000" height="800" fill={mapColors.land} />

            {/* Topographic Contours & Elevation */}
            <G fill="none" stroke={mapColors.contour} strokeWidth={layer === "terrain" ? 2 : 1.2}>
              <Path d="M -20 120 Q 220 55 460 120 T 1020 80" />
              <Path d="M -20 250 Q 240 180 510 245 T 1020 200" />
              <Path d="M -20 520 Q 280 465 580 535 T 1020 490" />
              <Path d="M -20 690 Q 320 630 650 700 T 1020 650" />
              <Ellipse cx={225} cy={260} rx={178} ry={130} fill={mapColors.hill} />
              <Ellipse cx={745} cy={265} rx={155} ry={115} fill={mapColors.hill} />
            </G>

            {/* River Yaque del Norte + Footbridges */}
            <Path
              d="M 885 -20 C 835 150, 915 280, 865 440 C 825 560, 930 690, 960 820"
              fill="none"
              stroke="url(#riverGrad)"
              strokeWidth={26}
              strokeLinecap="round"
            />
            <Rect x={852} y={428} width={32} height={10} rx={3} fill={mapColors.road} />

            {/* Camp Club Sectors Grid (A, B, C, D) */}
            <G>
              <Rect
                x={110}
                y={165}
                width={235}
                height={185}
                rx={22}
                fill={mapColors.sectorFill}
                stroke={mapColors.sectorStroke}
                strokeWidth={1.5}
              />
              <Line
                x1={227}
                y1={172}
                x2={227}
                y2={343}
                stroke={mapColors.sectorStroke}
                strokeDasharray="6 6"
                strokeWidth={1.2}
              />
              <Line
                x1={118}
                y1={258}
                x2={338}
                y2={258}
                stroke={mapColors.sectorStroke}
                strokeDasharray="6 6"
                strokeWidth={1.2}
              />
              <SvgText x={165} y={185} textAnchor="middle" fontSize={10} fontWeight="700" fill={mapColors.label}>
                SECTOR A
              </SvgText>
              <SvgText x={285} y={185} textAnchor="middle" fontSize={10} fontWeight="700" fill={mapColors.label}>
                SECTOR C
              </SvgText>
              <SvgText x={165} y={338} textAnchor="middle" fontSize={10} fontWeight="700" fill={mapColors.label}>
                SECTOR B
              </SvgText>
              <SvgText x={285} y={338} textAnchor="middle" fontSize={10} fontWeight="700" fill={mapColors.label}>
                SECTOR D
              </SvgText>
            </G>

            {/* Other Major Campus Zones */}
            <Ellipse cx={520} cy={336} rx={84} ry={60} fill={mapColors.sectorFill} stroke={mapColors.sectorStroke} strokeWidth={1.2} />
            <Rect x={470} y={108} width={178} height={96} rx={18} fill={mapColors.sectorFill} stroke={mapColors.sectorStroke} strokeWidth={1.2} />
            <Rect x={762} y={328} width={112} height={102} rx={14} fill={mapColors.hill} stroke={mapColors.sectorStroke} strokeWidth={1.2} />
            <Rect x={282} y={552} width={124} height={74} rx={16} fill={mapColors.hill} stroke={mapColors.sectorStroke} strokeWidth={1.2} />

            {/* Google Maps-Style Primary Roads & Footpaths */}
            <G fill="none" stroke={mapColors.road} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M 420 715 L 420 580 L 420 432 L 520 336 L 560 160" />
              <Path d="M 420 432 L 240 272" />
              <Path d="M 420 432 L 200 464 L 340 592 L 610 624 L 890 592" />
              <Path d="M 520 336 L 730 240 L 820 376 L 740 496 L 610 624" />
            </G>
            <G fill="none" stroke={mapColors.roadInner} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round">
              <Path d="M 420 715 L 420 580 L 420 432 L 520 336 L 560 160" />
              <Path d="M 420 432 L 240 272" />
              <Path d="M 420 432 L 200 464 L 340 592 L 610 624 L 890 592" />
              <Path d="M 520 336 L 730 240 L 820 376 L 740 496 L 610 624" />
            </G>

            {/* Pines & Tents */}
            {[
              [82, 130],
              [365, 145],
              [675, 130],
              [105, 405],
              [115, 630],
              [680, 690],
              [830, 205],
            ].map(([tx, ty], i) => (
              <G key={i} transform={`translate(${tx}, ${ty})`}>
                <Circle r={14} fill={mapColors.pine} opacity={layer === "satellite" ? 0.55 : 0.2} />
                <Circle cx={5} cy={-4} r={9} fill={mapColors.pine} opacity={layer === "satellite" ? 0.7 : 0.32} />
              </G>
            ))}

            {[
              [150, 215],
              [195, 222],
              [275, 218],
              [160, 295],
              [275, 295],
            ].map(([x, y], i) => (
              <Polygon
                key={i}
                points={`${x},${y - 9} ${x - 9},${y + 6} ${x + 9},${y + 6}`}
                fill={layer === "satellite" ? "#EFC43B" : "#102C36"}
                opacity={layer === "satellite" ? 0.45 : 0.35}
              />
            ))}

            {/* Active Walking Route */}
            {showRoute && (
              <G>
                <Path
                  d={routePath}
                  fill="none"
                  stroke={layer === "satellite" ? "rgba(16,44,54,0.7)" : "rgba(255,255,255,0.85)"}
                  strokeWidth={8}
                  strokeLinecap="round"
                />
                <Path
                  d={routePath}
                  fill="none"
                  stroke={mapColors.route}
                  strokeWidth={4.5}
                  strokeDasharray={navigating ? undefined : "9 7"}
                  strokeLinecap="round"
                />
              </G>
            )}

            {/* Area Labels */}
            <SvgText x={560} y={194} textAnchor="middle" fontSize={11} fontWeight="700" fill={mapColors.label}>
              CAMPO NORTE
            </SvgText>
            <SvgText x={520} y={388} textAnchor="middle" fontSize={10.5} fontWeight="700" fill={mapColors.label}>
              ANFITEATRO CENTRAL
            </SvgText>
            <SvgText x={344} y={616} textAnchor="middle" fontSize={10.5} fontWeight="700" fill={mapColors.label}>
              COMEDOR
            </SvgText>
          </Svg>

          {/* Google Maps User Location Blue/Primary Dot + Halo */}
          <View style={[styles.userDotWrap, { left: `${USER_POS.x}%`, top: `${USER_POS.y}%` }]}>
            <View style={styles.userHalo} />
            <View style={styles.userDot} />
          </View>

          {/* Individual Club Camp Parcel Pins (with photo indicator) */}
          {filteredClubs.map((site) => {
            const isActive = activeTarget.id === site.id;
            const isMine = site.clubId === user.clubId;
            return (
              <Pressable
                key={site.id}
                onPress={() => selectPoint(site.id, site.x, site.y)}
                style={[
                  styles.clubPin,
                  {
                    left: `${site.x}%`,
                    top: `${site.y}%`,
                    backgroundColor: isActive
                      ? "#102C36"
                      : isMine
                        ? "#173D32"
                        : theme.surface,
                    borderColor: isActive || isMine ? "#EFC43B" : theme.line,
                  },
                ]}
              >
                <TentTree
                  size={11}
                  color={isActive || isMine ? "#EFC43B" : theme.secondary}
                />
                <Text
                  style={{
                    fontSize: 10,
                    fontWeight: "700",
                    color: isActive || isMine ? "#F7F8F5" : theme.ink,
                  }}
                >
                  {isMine ? `Mi club · ${site.parcelCode}` : `${site.parcelCode}`}
                </Text>
                {site.photos.length > 0 && (
                  <Camera
                    size={9.5}
                    color={isActive || isMine ? "rgba(247,248,245,0.75)" : theme.muted}
                  />
                )}
              </Pressable>
            );
          })}

          {/* General Zone Markers */}
          {filteredZones.map((loc) => {
            const Icon = getIcon(loc.type);
            const active = activeTarget.id === loc.id;
            const isEmerg = loc.emergency || loc.type === "medical";
            return (
              <Pressable
                key={loc.id}
                onPress={() => selectPoint(loc.id, loc.x, loc.y)}
                style={[
                  styles.marker,
                  {
                    left: `${loc.x}%`,
                    top: `${loc.y}%`,
                    backgroundColor: active ? "#102C36" : theme.surface,
                    borderColor: active
                      ? "#EFC43B"
                      : isEmerg
                        ? theme.danger
                        : theme.line,
                  },
                ]}
              >
                <Icon
                  size={12}
                  color={active ? "#EFC43B" : isEmerg ? theme.danger : theme.secondary}
                />
                <Text
                  style={{
                    fontSize: 10.5,
                    fontWeight: "600",
                    color: active ? "#F7F8F5" : theme.ink,
                  }}
                >
                  {loc.shortLabel}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Left-Bottom Scale & Compass Indicator */}
        <View style={styles.scaleWrap} pointerEvents="none">
          <View
            style={[
              styles.scaleBadge,
              {
                backgroundColor:
                  layer === "satellite" ? "rgba(16,44,54,0.8)" : "rgba(255,255,255,0.88)",
                borderColor: layer === "satellite" ? "rgba(247,248,245,0.2)" : theme.line,
              },
            ]}
          >
            <Compass size={12} color={layer === "satellite" ? "#EFC43B" : theme.secondary} />
            <Text
              style={{
                fontSize: 10,
                fontWeight: "700",
                color: layer === "satellite" ? "#F7F8F5" : theme.ink,
              }}
            >
              N · {Math.round(100 / zoom)} m
            </Text>
          </View>
        </View>

        {/* Google Maps Right Floating Controls */}
        <View style={styles.controls}>
          <Pressable
            onPress={() => setLayersSheetOpen(true)}
            accessibilityLabel="Tipo de mapa"
            style={[styles.ctrlBtn, { backgroundColor: theme.surface, borderColor: theme.line }]}
          >
            <Layers size={17} color={theme.ink} />
          </Pressable>
          <Pressable
            onPress={() => {
              if (myClubSite) {
                selectPoint(myClubSite.id, myClubSite.x, myClubSite.y);
                notify(`Centrado en ${myClubSite.clubName} (${myClubSite.parcelCode})`);
              }
            }}
            accessibilityLabel="Ir a mi club"
            style={[styles.ctrlBtn, { backgroundColor: theme.surface, borderColor: theme.line }]}
          >
            <Star size={17} color={theme.amber} fill={theme.accent} />
          </Pressable>
          <Pressable
            onPress={() => setZoom((z) => Math.min(1.9, Number((z + 0.2).toFixed(2))))}
            style={[styles.ctrlBtn, { backgroundColor: theme.surface, borderColor: theme.line }]}
          >
            <Plus size={17} color={theme.ink} />
          </Pressable>
          <Pressable
            onPress={() => setZoom((z) => Math.max(0.85, Number((z - 0.2).toFixed(2))))}
            style={[styles.ctrlBtn, { backgroundColor: theme.surface, borderColor: theme.line }]}
          >
            <Minus size={17} color={theme.ink} />
          </Pressable>
          <Pressable
            onPress={() => {
              offsetRef.current = { x: 0, y: 0 };
              setOffset({ x: 0, y: 0 });
              setZoom(1.1);
              notify("Centrado en tu ubicación");
            }}
            style={[styles.ctrlBtn, { backgroundColor: "#102C36", borderColor: "#102C36" }]}
          >
            <LocateFixed size={17} color="#EFC43B" />
          </Pressable>
        </View>
      </View>

      {/* Google Maps-Style Expandable Place Sheet */}
      <View
        style={[
          styles.placeSheet,
          { backgroundColor: theme.surface, borderTopColor: theme.line },
        ]}
      >
        <Pressable onPress={() => setExpanded((e) => !e)} style={styles.sheetHandleWrap}>
          <View style={[styles.sheetHandle, { backgroundColor: theme.line }]} />
        </Pressable>

        {/* Place Title & Distance */}
        <Pressable onPress={() => setExpanded((e) => !e)} style={styles.placeHeaderRow}>
          <View
            style={[
              styles.placeIcon,
              {
                backgroundColor: activeTarget.isClub
                  ? theme.accentSoft
                  : activeTarget.zone?.emergency || activeTarget.zone?.type === "medical"
                    ? theme.dangerSoft
                    : theme.secondarySoft,
              },
            ]}
          >
            <SelectedZoneIcon
              size={19}
              color={
                activeTarget.isClub
                  ? theme.amber
                  : activeTarget.zone?.emergency || activeTarget.zone?.type === "medical"
                    ? theme.danger
                    : theme.secondary
              }
            />
          </View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Footprints size={12} color={theme.secondary} />
              <Text style={{ fontSize: 11, fontWeight: "700", color: theme.secondary }}>
                {activeTarget.walkMinutes} min ({activeTarget.distanceMeters} m) ·{" "}
                {activeTarget.isClub ? activeTarget.clubSite?.parcelCode : activeTarget.zone?.category}
              </Text>
              {activeTarget.isMyClub && (
                <View style={[styles.myClubPill, { backgroundColor: theme.accentSoft }]}>
                  <Text style={{ fontSize: 9.5, fontWeight: "700", color: theme.amber }}>
                    TU CLUB
                  </Text>
                </View>
              )}
            </View>
            <Text style={{ fontSize: 16, fontWeight: "700", color: theme.ink, marginTop: 2 }}>
              {activeTarget.name}
            </Text>
            <Text
              style={{ fontSize: 12, color: theme.muted, marginTop: 1 }}
              numberOfLines={expanded ? undefined : 1}
            >
              {activeTarget.description}
            </Text>
          </View>
        </Pressable>

        {/* Google Maps Horizontal Action Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.actionPillsRow}
        >
          <Pressable
            onPress={() => {
              setShowRoute(true);
              setNavigating((v) => !v);
              notify(
                navigating
                  ? "Navegación pausada"
                  : `Iniciando ruta a pie hacia ${activeTarget.name}`,
              );
            }}
            style={[styles.gActionPill, { backgroundColor: theme.primary }]}
          >
            <Navigation size={13} color={theme.primaryInk} />
            <Text style={{ fontSize: 12, fontWeight: "600", color: theme.primaryInk }}>
              {navigating ? "En ruta" : "Cómo llegar"}
            </Text>
          </Pressable>

          {(activeTarget.isClub || activeTarget.zone?.id === "dining") && (
            <Pressable
              onPress={() => navigate("food")}
              style={[
                styles.gActionPill,
                { backgroundColor: theme.secondarySoft, borderColor: theme.line },
              ]}
            >
              <Utensils size={13} color={theme.secondary} />
              <Text style={{ fontSize: 12, fontWeight: "600", color: theme.secondary }}>
                Menú del club
              </Text>
            </Pressable>
          )}

          {activeTarget.isClub && isClubLeader && (
            <Pressable
              onPress={() => handleOpenUploadModal(activeTarget.clubSite || undefined)}
              style={[styles.gActionPill, { backgroundColor: theme.accentSoft }]}
            >
              <ImagePlus size={13} color={theme.amber} />
              <Text style={{ fontSize: 12, fontWeight: "700", color: theme.ink }}>
                Subir foto
              </Text>
            </Pressable>
          )}

          <Pressable
            onPress={handleShareLocation}
            style={[
              styles.gActionPill,
              { backgroundColor: theme.bg, borderWidth: 1, borderColor: theme.line },
            ]}
          >
            <Share2 size={13} color={theme.ink} />
            <Text style={{ fontSize: 12, fontWeight: "600", color: theme.ink }}>Compartir</Text>
          </Pressable>

          <Pressable
            onPress={() => setExpanded((e) => !e)}
            style={[
              styles.gActionPill,
              { backgroundColor: theme.bg, borderWidth: 1, borderColor: theme.line },
            ]}
          >
            <Text style={{ fontSize: 12, fontWeight: "600", color: theme.ink }}>
              {expanded ? "Ocultar" : "Ver más"}
            </Text>
          </Pressable>
        </ScrollView>

        {/* Club Camp Photos Section (Google Maps Place Photos + Leader Uploader) */}
        {activeTarget.isClub && activeTarget.clubSite && (
          <View style={{ marginTop: 12, gap: 8 }}>
            <View style={styles.photosHeader}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                <Camera size={13} color={theme.secondary} />
                <Text style={{ fontSize: 12, fontWeight: "700", color: theme.ink }}>
                  Fotos del campamento ({activeTarget.clubSite.photos.length})
                </Text>
              </View>
              {isClubLeader ? (
                <Pressable onPress={() => handleOpenUploadModal(activeTarget.clubSite || undefined)}>
                  <Text style={{ fontSize: 11.5, fontWeight: "700", color: theme.secondary }}>
                    + Agregar foto (Dirigente)
                  </Text>
                </Pressable>
              ) : (
                <Text style={{ fontSize: 11, color: theme.muted }}>Subidas por dirigentes</Text>
              )}
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: 8 }}
            >
              {activeTarget.clubSite.photos.map((photo) => (
                <Pressable
                  key={photo.id}
                  onPress={() =>
                    setViewerPhoto({
                      photo,
                      clubName: activeTarget.clubSite!.clubName,
                      parcelCode: activeTarget.clubSite!.parcelCode,
                    })
                  }
                  style={[styles.photoThumbWrap, { borderColor: theme.line }]}
                >
                  <Image
                    source={
                      photo.useLocalHero
                        ? HERO_IMAGE
                        : { uri: photo.imageUri || "" }
                    }
                    style={styles.photoThumb}
                    resizeMode="cover"
                  />
                  <View style={styles.photoCaptionOverlay}>
                    <Text style={styles.photoCaptionTiny} numberOfLines={1}>
                      {photo.caption}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Expanded Extra Details */}
        {expanded && (
          <View
            style={{
              marginTop: 12,
              paddingTop: 10,
              borderTopWidth: StyleSheet.hairlineWidth,
              borderTopColor: theme.line,
              gap: 5,
            }}
          >
            {activeTarget.isClub && activeTarget.clubSite ? (
              <>
                <Text style={{ fontSize: 12, color: theme.ink }}>
                  <Text style={{ fontWeight: "700" }}>Director: </Text>
                  {activeTarget.clubSite.director}
                </Text>
                <Text style={{ fontSize: 12, color: theme.muted }}>
                  <Text style={{ fontWeight: "700", color: theme.ink }}>Cocina: </Text>
                  {activeTarget.clubSite.kitchenArea}
                </Text>
              </>
            ) : (
              <>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <Clock size={12} color={theme.secondary} />
                  <Text style={{ fontSize: 12, color: theme.ink }}>
                    Horario: {activeTarget.hours}
                  </Text>
                </View>
                {activeTarget.zone && (
                  <Text style={{ fontSize: 12, color: theme.muted }}>
                    Servicios: {activeTarget.zone.amenities.join(" · ")}
                  </Text>
                )}
              </>
            )}
          </View>
        )}
      </View>

      {/* Google Maps Layers BottomSheet */}
      <BottomSheet
        open={layersSheetOpen}
        onClose={() => setLayersSheetOpen(false)}
        title="Tipo de mapa"
        subtitle="Elige el estilo visual del campamento"
      >
        <View style={{ flexDirection: "row", gap: 10 }}>
          {(
            [
              { id: "standard", label: "Estándar", desc: "Limpio y claro", previewBg: "#EFF2EC" },
              { id: "terrain", label: "Relieve", desc: "Curvas y pinos", previewBg: "#D9E6D8" },
              { id: "satellite", label: "Satélite", desc: "Vista aérea", previewBg: "#12262E" },
            ] as const
          ).map((item) => {
            const active = layer === item.id;
            return (
              <Pressable
                key={item.id}
                onPress={() => {
                  setLayer(item.id);
                  setLayersSheetOpen(false);
                }}
                style={[
                  styles.layerCard,
                  {
                    backgroundColor: theme.surface,
                    borderColor: active ? theme.primary : theme.line,
                    borderWidth: active ? 2 : 1,
                  },
                ]}
              >
                <View
                  style={[
                    styles.layerPreview,
                    { backgroundColor: item.previewBg, borderColor: theme.line },
                  ]}
                >
                  {active && (
                    <View style={styles.layerCheck}>
                      <Check size={12} color="#102C36" />
                    </View>
                  )}
                </View>
                <Text style={{ fontSize: 13, fontWeight: "700", color: theme.ink, marginTop: 8 }}>
                  {item.label}
                </Text>
                <Text style={{ fontSize: 11, color: theme.muted }}>{item.desc}</Text>
              </Pressable>
            );
          })}
        </View>
      </BottomSheet>

      {/* Leader Camp Photo Upload BottomSheet */}
      <BottomSheet
        open={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        title="Subir foto del campamento"
        subtitle="Apartado de dirigentes · Ubicación del club en el mapa"
      >
        <View style={{ gap: 14 }}>
          <View
            style={[
              styles.leaderNotice,
              { backgroundColor: theme.secondarySoft },
            ]}
          >
            <ShieldCheck size={15} color={theme.secondary} />
            <Text style={{ flex: 1, fontSize: 12, color: theme.secondary, lineHeight: 17 }}>
              Publicando como <Text style={{ fontWeight: "700" }}>{user.fullName}</Text> ({user.position}). Las fotos ayudan a los acampantes y padres a ubicar rápido la parcela del club.
            </Text>
          </View>

          {/* Select Club Site */}
          <View style={{ gap: 6 }}>
            <Text style={{ fontSize: 12, fontWeight: "700", color: theme.ink }}>
              Club / Parcela
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6 }}>
              {clubCampSites.map((site) => {
                const active = site.id === uploadClubSiteId;
                return (
                  <Pressable
                    key={site.id}
                    onPress={() => {
                      setUploadClubSiteId(site.id);
                      setPhotoRefNote(site.referenceNote);
                    }}
                    style={[
                      styles.sitePill,
                      {
                        backgroundColor: active ? theme.primary : theme.bg,
                        borderColor: active ? theme.primary : theme.line,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: "600",
                        color: active ? theme.primaryInk : theme.ink,
                      }}
                    >
                      {site.clubName} ({site.parcelCode})
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Quick Photo Presets */}
          <View style={{ gap: 6 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={{ fontSize: 12, fontWeight: "700", color: theme.ink }}>
                Seleccionar foto del campamento
              </Text>
              {Platform.OS === "web" && (
                <Pressable onPress={handleWebFilePick}>
                  <Text style={{ fontSize: 11.5, fontWeight: "700", color: theme.secondary }}>
                    Elegir archivo
                  </Text>
                </Pressable>
              )}
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {CAMP_PHOTO_PRESETS.map((preset) => {
                const selected = selectedPresetId === preset.id && !customImageUrl.trim();
                return (
                  <Pressable
                    key={preset.id}
                    onPress={() => {
                      setSelectedPresetId(preset.id);
                      setCustomImageUrl("");
                      if (!photoCaption.trim()) setPhotoCaption(preset.label);
                    }}
                    style={[
                      styles.presetThumbWrap,
                      {
                        borderColor: selected ? theme.accent : theme.line,
                        borderWidth: selected ? 2 : 1,
                      },
                    ]}
                  >
                    <Image
                      source={preset.useLocalHero ? HERO_IMAGE : { uri: preset.imageUri || "" }}
                      style={styles.presetThumb}
                      resizeMode="cover"
                    />
                    {selected && (
                      <View style={styles.presetCheck}>
                        <Check size={11} color="#102C36" />
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Optional Custom Photo URL */}
          <View style={{ gap: 5 }}>
            <Text style={{ fontSize: 12, fontWeight: "600", color: theme.ink }}>
              O pega enlace de foto (opcional)
            </Text>
            <TextInput
              value={customImageUrl}
              onChangeText={setCustomImageUrl}
              placeholder="https://..."
              placeholderTextColor={theme.muted}
              autoCapitalize="none"
              style={[
                styles.sheetInput,
                { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink },
              ]}
            />
          </View>

          {/* Caption */}
          <View style={{ gap: 5 }}>
            <Text style={{ fontSize: 12, fontWeight: "600", color: theme.ink }}>
              Descripción de la foto
            </Text>
            <TextInput
              value={photoCaption}
              onChangeText={setPhotoCaption}
              placeholder="Ej. Portada lista y carpas del Sector B-14"
              placeholderTextColor={theme.muted}
              style={[
                styles.sheetInput,
                { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink },
              ]}
            />
          </View>

          {/* Location Reference Note */}
          <View style={{ gap: 5 }}>
            <Text style={{ fontSize: 12, fontWeight: "600", color: theme.ink }}>
              Referencia para ubicar el club
            </Text>
            <TextInput
              value={photoRefNote}
              onChangeText={setPhotoRefNote}
              placeholder="Ej. Frente a la toma de agua B, junto al pino grande"
              placeholderTextColor={theme.muted}
              style={[
                styles.sheetInput,
                { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink },
              ]}
            />
          </View>

          <Button fullWidth onPress={handleSaveClubPhoto}>
            <Camera size={15} color={theme.primaryInk} />
            <Text style={{ color: theme.primaryInk, fontWeight: "600" }}>
              Publicar foto en el mapa
            </Text>
          </Button>
        </View>
      </BottomSheet>

      {/* Fullscreen Photo Viewer Modal */}
      <Modal
        visible={Boolean(viewerPhoto)}
        transparent
        animationType="fade"
        onRequestClose={() => setViewerPhoto(null)}
      >
        <View style={styles.viewerOverlay}>
          <Pressable
            onPress={() => setViewerPhoto(null)}
            style={styles.viewerClose}
            accessibilityLabel="Cerrar foto"
          >
            <X size={20} color="#F7F8F5" />
          </Pressable>
          {viewerPhoto && (
            <View style={styles.viewerCard}>
              <Image
                source={
                  viewerPhoto.photo.useLocalHero
                    ? HERO_IMAGE
                    : { uri: viewerPhoto.photo.imageUri || "" }
                }
                style={styles.viewerImg}
                resizeMode="cover"
              />
              <View style={{ padding: 16, gap: 4 }}>
                <Text style={{ color: "#EFC43B", fontSize: 10.5, fontWeight: "700", letterSpacing: 0.8 }}>
                  CLUB {viewerPhoto.clubName.toUpperCase()} · {viewerPhoto.parcelCode}
                </Text>
                <Text style={{ color: "#F7F8F5", fontSize: 15, fontWeight: "700" }}>
                  {viewerPhoto.photo.caption}
                </Text>
                <Text style={{ color: "rgba(247,248,245,0.68)", fontSize: 12 }}>
                  Subida por {viewerPhoto.photo.authorName} ({viewerPhoto.photo.authorRole}) ·{" "}
                  {viewerPhoto.photo.uploadedAt}
                </Text>
              </View>
            </View>
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  toolbar: {
    position: "absolute",
    top: 10,
    left: 16,
    right: 16,
    zIndex: 30,
  },
  googleSearchBar: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 46,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 14,
    gap: 10,
    shadowColor: "#102C36",
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 4,
  },
  searchInput: { flex: 1, fontSize: 13.5, paddingVertical: 8 },
  searchIconBtn: { padding: 4 },
  layerMiniBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  autocompleteBox: {
    marginTop: 6,
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
    shadowColor: "#102C36",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 6,
  },
  autoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 13,
    paddingVertical: 11,
  },
  autoIcon: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  mapChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    height: 33,
    borderRadius: 999,
    borderWidth: 1,
  },
  navBannerWrap: {
    position: "absolute",
    top: 10,
    left: 14,
    right: 14,
    zIndex: 30,
  },
  navBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: "#102C36",
    borderRadius: 16,
    padding: 13,
    shadowColor: "#102C36",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
    elevation: 6,
  },
  navIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: "#EFC43B",
    alignItems: "center",
    justifyContent: "center",
  },
  navTitle: { color: "#F7F8F5", fontSize: 14, fontWeight: "700" },
  navSub: { color: "rgba(247,248,245,0.78)", fontSize: 11.5, marginTop: 1, lineHeight: 16 },
  navExitBtn: {
    backgroundColor: "rgba(247,248,245,0.14)",
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  navExitText: { color: "#F7F8F5", fontSize: 11.5, fontWeight: "700" },

  viewport: {
    flex: 1,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  mapBoard: {
    width: 640,
    height: 520,
    position: "relative",
  },
  userDotWrap: {
    position: "absolute",
    marginLeft: -16,
    marginTop: -16,
    width: 32,
    height: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  userHalo: {
    position: "absolute",
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: "rgba(16,44,54,0.18)",
  },
  userDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: "#102C36",
    borderWidth: 2.5,
    borderColor: "#EFC43B",
  },
  clubPin: {
    position: "absolute",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 10,
    borderWidth: 1.5,
    transform: [{ translateX: -36 }, { translateY: -14 }],
    shadowColor: "#102C36",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 4,
    elevation: 3,
  },
  marker: {
    position: "absolute",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    transform: [{ translateX: -36 }, { translateY: -14 }],
    shadowColor: "#102C36",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  scaleWrap: {
    position: "absolute",
    left: 14,
    bottom: 12,
    zIndex: 15,
  },
  scaleBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  controls: {
    position: "absolute",
    right: 14,
    top: 116,
    gap: 8,
    zIndex: 20,
  },
  ctrlBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#102C36",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },

  placeSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 18,
    paddingBottom: 14,
    paddingTop: 8,
  },
  sheetHandleWrap: { alignItems: "center", paddingBottom: 8 },
  sheetHandle: { width: 34, height: 4, borderRadius: 999 },
  placeHeaderRow: { flexDirection: "row", alignItems: "flex-start", gap: 11 },
  placeIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  myClubPill: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  actionPillsRow: {
    gap: 8,
    paddingTop: 12,
  },
  gActionPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 13,
    height: 36,
    borderRadius: 999,
  },
  photosHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  photoThumbWrap: {
    width: 124,
    height: 82,
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 1,
    position: "relative",
  },
  photoThumb: { width: "100%", height: "100%" },
  photoCaptionOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(16,44,54,0.72)",
    paddingHorizontal: 7,
    paddingVertical: 4,
  },
  photoCaptionTiny: { color: "#F7F8F5", fontSize: 10, fontWeight: "600" },

  layerCard: {
    flex: 1,
    borderRadius: 14,
    padding: 10,
    alignItems: "center",
  },
  layerPreview: {
    width: "100%",
    height: 54,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "flex-end",
    justifyContent: "flex-start",
    padding: 6,
  },
  layerCheck: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#EFC43B",
    alignItems: "center",
    justifyContent: "center",
  },
  leaderNotice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 11,
    borderRadius: 12,
  },
  sitePill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  presetThumbWrap: {
    width: 82,
    height: 62,
    borderRadius: 10,
    overflow: "hidden",
    position: "relative",
  },
  presetThumb: { width: "100%", height: "100%" },
  presetCheck: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#EFC43B",
    alignItems: "center",
    justifyContent: "center",
  },
  sheetInput: {
    minHeight: 42,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13.5,
  },
  viewerOverlay: {
    flex: 1,
    backgroundColor: "rgba(11,25,31,0.92)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  viewerClose: {
    position: "absolute",
    top: 48,
    right: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(247,248,245,0.14)",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
  viewerCard: {
    width: "100%",
    maxWidth: 420,
    backgroundColor: "#102C36",
    borderRadius: 18,
    overflow: "hidden",
  },
  viewerImg: { width: "100%", height: 260 },
});
