import React, { useMemo, useRef, useState } from "react";
import {
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Svg, { Circle, Ellipse, G, Path, Polygon, Rect, Text as SvgText } from "react-native-svg";
import {
  Award,
  Bath,
  Clock,
  Cross,
  DoorOpen,
  Droplets,
  Dumbbell,
  Flag,
  Footprints,
  Info,
  LocateFixed,
  Minus,
  Navigation,
  Plus,
  Shield,
  TentTree,
  Users,
  Utensils,
} from "lucide-react-native";
import { mapLocations } from "../data";
import { useAppState } from "../state/AppState";
import type { MapCategory, MapLocation } from "../types";
import { Button, Chip, SearchInput } from "../components/ui";

const USER_POS = { x: 40, y: 53 };
const MAP_CATS: MapCategory[] = [
  "Todos",
  "Eventos",
  "Clubes",
  "Salud",
  "Servicios",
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
  const { theme, selectedMapLocationId, setSelectedMapLocationId, notify } = useAppState();
  const [category, setCategory] = useState<MapCategory>("Todos");
  const [query, setQuery] = useState("");
  const [zoom, setZoom] = useState(1.05);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [showRoute, setShowRoute] = useState(true);
  const [expanded, setExpanded] = useState(false);

  const offsetRef = useRef({ x: 0, y: 0 });

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 6 || Math.abs(g.dy) > 6,
      onPanResponderGrant: () => {
        offsetRef.current = { ...offset };
      },
      onPanResponderMove: (_, g) => {
        const nx = Math.max(-160, Math.min(160, offsetRef.current.x + g.dx));
        const ny = Math.max(-130, Math.min(130, offsetRef.current.y + g.dy));
        setOffset({ x: nx, y: ny });
      },
      onPanResponderRelease: (_, g) => {
        offsetRef.current = {
          x: Math.max(-160, Math.min(160, offsetRef.current.x + g.dx)),
          y: Math.max(-130, Math.min(130, offsetRef.current.y + g.dy)),
        };
      },
    }),
  ).current;

  const selected = useMemo(
    () => mapLocations.find((l) => l.id === selectedMapLocationId) || mapLocations[0],
    [selectedMapLocationId],
  );

  const filtered = useMemo(() => {
    return mapLocations.filter((l) => {
      if (category !== "Todos" && l.category !== category) return false;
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
  }, [category, query]);

  const routePath = useMemo(() => {
    const x1 = USER_POS.x * 10;
    const y1 = USER_POS.y * 8;
    const x2 = selected.x * 10;
    const y2 = selected.y * 8;
    return `M ${x1} ${y1} Q ${(x1 + x2) / 2} ${(y1 + y2) / 2 - 28} ${x2} ${y2}`;
  }, [selected]);

  const SelectedIcon = getIcon(selected.type);

  return (
    <View style={[styles.root, { backgroundColor: theme.isDark ? "#0F2027" : "#EAEEE8" }]}>
      {/* Floating Minimal Toolbar */}
      <View style={styles.toolbar}>
        <SearchInput
          value={query}
          onChangeText={setQuery}
          placeholder="Buscar zonas, comedor, salud..."
        />
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 6, paddingTop: 8 }}
        >
          {MAP_CATS.map((c) => (
            <Chip key={c} label={c} active={category === c} onPress={() => setCategory(c)} />
          ))}
        </ScrollView>
      </View>

      {/* Interactive Pan + Zoom Vector Map */}
      <View style={styles.viewport} {...panResponder.panHandlers}>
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
            <Rect
              width="1000"
              height="800"
              fill={theme.isDark ? "#11242C" : "#ECEFE9"}
            />
            <G
              fill="none"
              stroke={theme.isDark ? "#1B333D" : "#DCE2DA"}
              strokeWidth={1.6}
            >
              <Path d="M -20 140 Q 210 70 430 130 T 980 90" />
              <Path d="M -20 260 Q 250 180 510 240 T 1020 210" />
              <Path d="M -20 670 Q 300 610 620 690 T 1020 640" />
              <Ellipse
                cx={210}
                cy={240}
                rx={165}
                ry={115}
                fill={theme.isDark ? "#152C34" : "#E3EAE2"}
              />
              <Ellipse
                cx={745}
                cy={250}
                rx={150}
                ry={110}
                fill={theme.isDark ? "#152C34" : "#E3EAE2"}
              />
            </G>

            {/* River */}
            <Path
              d="M 880 -20 C 830 150, 910 280, 860 440 C 820 560, 930 690, 960 820"
              fill="none"
              stroke={theme.isDark ? "#1B3E4B" : "#C5D8DE"}
              strokeWidth={22}
              strokeLinecap="round"
            />

            {/* Zones */}
            <Rect x={130} y={185} width={185} height={145} rx={24} fill={theme.isDark ? "#17332C" : "#DCE7E1"} />
            <Ellipse cx={520} cy={336} rx={84} ry={62} fill={theme.isDark ? "#1A3830" : "#D6E3DC"} />
            <Rect x={470} y={110} width={175} height={96} rx={18} fill={theme.isDark ? "#18352E" : "#DCE7E1"} />
            <Rect x={765} y={330} width={110} height={100} rx={14} fill={theme.isDark ? "#282F29" : "#E8E6DA"} />
            <Rect x={285} y={555} width={120} height={72} rx={16} fill={theme.isDark ? "#252D2C" : "#ECEADE"} />

            {/* Trails */}
            <G
              fill="none"
              stroke={theme.isDark ? "#213A44" : "#F7F8F5"}
              strokeWidth={11}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <Path d="M 420 710 L 420 580 L 400 424 L 520 336 L 560 160" />
              <Path d="M 400 424 L 220 256" />
              <Path d="M 400 424 L 200 464 L 340 592 L 610 624 L 890 592" />
              <Path d="M 520 336 L 730 240 L 820 376 L 740 496 L 610 624" />
            </G>

            {/* Pines & Tents */}
            {[
              [95, 130],
              [345, 145],
              [675, 130],
              [120, 390],
              [115, 620],
              [680, 690],
              [830, 210],
            ].map(([tx, ty], i) => (
              <G key={i} transform={`translate(${tx}, ${ty})`}>
                <Circle r={14} fill="#173D32" opacity={0.22} />
                <Circle cx={5} cy={-4} r={9} fill="#173D32" opacity={0.34} />
              </G>
            ))}

            {[
              [165, 225],
              [210, 210],
              [255, 225],
              [180, 278],
            ].map(([x, y], i) => (
              <Polygon
                key={i}
                points={`${x},${y - 11} ${x - 11},${y + 7} ${x + 11},${y + 7}`}
                fill="#102C36"
                opacity={0.55}
              />
            ))}

            {showRoute && (
              <Path
                d={routePath}
                fill="none"
                stroke={theme.isDark ? "#EFC43B" : "#173D32"}
                strokeWidth={4}
                strokeDasharray="9 7"
                strokeLinecap="round"
              />
            )}

            <SvgText
              x={220}
              y={320}
              textAnchor="middle"
              fontSize={11}
              fontWeight="700"
              fill={theme.isDark ? "#8FA3A8" : "#5F7177"}
            >
              SECTORES A–D
            </SvgText>
            <SvgText
              x={560}
              y={196}
              textAnchor="middle"
              fontSize={11}
              fontWeight="700"
              fill={theme.isDark ? "#8FA3A8" : "#5F7177"}
            >
              CAMPO NORTE
            </SvgText>
          </Svg>

          {/* Simulated User Location */}
          <View style={[styles.userDotWrap, { left: `${USER_POS.x}%`, top: `${USER_POS.y}%` }]}>
            <View style={styles.userDot} />
          </View>

          {/* 12 Interactive Markers */}
          {filtered.map((loc) => {
            const Icon = getIcon(loc.type);
            const active = loc.id === selected.id;
            return (
              <Pressable
                key={loc.id}
                onPress={() => {
                  setSelectedMapLocationId(loc.id);
                  setShowRoute(true);
                }}
                style={[
                  styles.marker,
                  {
                    left: `${loc.x}%`,
                    top: `${loc.y}%`,
                    backgroundColor: active ? "#102C36" : theme.surface,
                    borderColor: active
                      ? "#EFC43B"
                      : loc.emergency || loc.type === "medical"
                        ? theme.danger
                        : theme.line,
                  },
                ]}
              >
                <Icon
                  size={12}
                  color={
                    active
                      ? "#EFC43B"
                      : loc.emergency || loc.type === "medical"
                        ? theme.danger
                        : theme.secondary
                  }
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

        {/* Zoom & Locate Controls */}
        <View style={styles.controls}>
          <Pressable
            onPress={() => setZoom((z) => Math.min(1.9, z + 0.2))}
            style={[styles.ctrlBtn, { backgroundColor: theme.surface, borderColor: theme.line }]}
          >
            <Plus size={18} color={theme.ink} />
          </Pressable>
          <Pressable
            onPress={() => setZoom((z) => Math.max(0.8, z - 0.2))}
            style={[styles.ctrlBtn, { backgroundColor: theme.surface, borderColor: theme.line }]}
          >
            <Minus size={18} color={theme.ink} />
          </Pressable>
          <Pressable
            onPress={() => {
              offsetRef.current = { x: 0, y: 0 };
              setOffset({ x: 0, y: 0 });
              setZoom(1.1);
              notify("Centrado en tu ubicación simulada");
            }}
            style={[styles.ctrlBtn, { backgroundColor: "#102C36", borderColor: "#102C36" }]}
          >
            <LocateFixed size={17} color="#EFC43B" />
          </Pressable>
        </View>
      </View>

      {/* Contextual Bottom Place Sheet */}
      <View
        style={[
          styles.placeSheet,
          { backgroundColor: theme.surface, borderTopColor: theme.line },
        ]}
      >
        <Pressable onPress={() => setExpanded((e) => !e)} style={styles.sheetHandleWrap}>
          <View style={[styles.sheetHandle, { backgroundColor: theme.line }]} />
        </Pressable>

        <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}>
          <View
            style={[
              styles.placeIcon,
              {
                backgroundColor:
                  selected.emergency || selected.type === "medical"
                    ? theme.dangerSoft
                    : theme.secondarySoft,
              },
            ]}
          >
            <SelectedIcon
              size={19}
              color={
                selected.emergency || selected.type === "medical"
                  ? theme.danger
                  : theme.secondary
              }
            />
          </View>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
              <Footprints size={12} color={theme.secondary} />
              <Text style={{ fontSize: 11, fontWeight: "600", color: theme.secondary }}>
                A {selected.walkMinutes} min · {selected.distanceMeters} m · {selected.category}
              </Text>
            </View>
            <Text style={{ fontSize: 15.5, fontWeight: "700", color: theme.ink, marginTop: 2 }}>
              {selected.name}
            </Text>
            <Text style={{ fontSize: 12, color: theme.muted, marginTop: 1 }} numberOfLines={expanded ? undefined : 1}>
              {selected.description}
            </Text>
          </View>
        </View>

        {expanded && (
          <View
            style={{
              marginTop: 10,
              paddingTop: 10,
              borderTopWidth: StyleSheet.hairlineWidth,
              borderTopColor: theme.line,
              gap: 5,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Clock size={13} color={theme.secondary} />
              <Text style={{ fontSize: 12, color: theme.ink }}>Horario: {selected.hours}</Text>
            </View>
            <Text style={{ fontSize: 12, color: theme.muted }}>
              Servicios: {selected.amenities.join(" · ")}
            </Text>
          </View>
        )}

        <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
          <Button
            size="sm"
            variant={showRoute ? "primary" : "soft"}
            style={{ flex: 1 }}
            onPress={() => {
              setShowRoute((v) => !v);
              notify(
                showRoute
                  ? "Ruta ocultada"
                  : `Ruta interna trazada hacia ${selected.shortLabel}`,
              );
            }}
          >
            <Navigation
              size={14}
              color={showRoute ? theme.primaryInk : theme.secondary}
            />
            <Text
              style={{
                fontWeight: "600",
                fontSize: 13,
                color: showRoute ? theme.primaryInk : theme.secondary,
              }}
            >
              {showRoute ? "Ruta activa" : "Trazar ruta"}
            </Text>
          </Button>
          <Button size="sm" variant="secondary" onPress={() => setExpanded((e) => !e)}>
            {expanded ? "Menos" : "Detalles"}
          </Button>
        </View>
      </View>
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
    zIndex: 20,
  },
  viewport: {
    flex: 1,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  mapBoard: {
    width: 620,
    height: 500,
    position: "relative",
  },
  userDotWrap: {
    position: "absolute",
    marginLeft: -8,
    marginTop: -8,
  },
  userDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#102C36",
    borderWidth: 2.5,
    borderColor: "#EFC43B",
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
  },
  controls: {
    position: "absolute",
    right: 14,
    top: 118,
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
  },
  placeSheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 20,
    paddingBottom: 16,
    paddingTop: 8,
  },
  sheetHandleWrap: { alignItems: "center", paddingBottom: 8 },
  sheetHandle: { width: 34, height: 4, borderRadius: 999 },
  placeIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
});
