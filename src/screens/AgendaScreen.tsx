import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  AlertCircle,
  Bell,
  BellRing,
  CalendarDays,
  Check,
  MapPin,
  Navigation,
  SlidersHorizontal,
  Star,
} from "lucide-react-native";
import { agendaDays } from "../data";
import { useAppState } from "../state/AppState";
import { currentDayId } from "../services/camporeePhase";
import { useClaimMission } from "../state/socialNav";
import type { Activity, ActivityCategory } from "../types";
import { BottomSheet } from "../components/BottomSheet";
import { Button, PageHeader, SearchInput } from "../components/ui";

const CATEGORIES: ("Todos" | ActivityCategory)[] = [
  "Todos",
  "Espiritual",
  "Competencias",
  "Especialidades",
  "Deportivo",
  "Recreación",
  "Formación",
];

type AgendaTab = "all" | "now" | "upcoming" | "favs";

export function AgendaScreen() {
  const {
    theme,
    activities,
    favorites,
    reminders,
    toggleFavorite,
    toggleReminder,
    openOnMap,
    camporeePhase,
  } = useAppState();
  useClaimMission("agenda");

  const [activeTab, setActiveTab] = useState<AgendaTab>("all");
  const [selectedDay, setSelectedDay] = useState(() => currentDayId(camporeePhase));
  const [category, setCategory] = useState<"Todos" | ActivityCategory>("Todos");
  const [query, setQuery] = useState("");
  const [detailId, setDetailId] = useState<number | null>(null);
  const [filterModalOpen, setFilterModalOpen] = useState(false);

  const dayMeta = agendaDays.find((d) => d.id === selectedDay) || agendaDays[1];

  const visible = useMemo(() => {
    return activities.filter((item) => {
      if (activeTab === "now" && item.status !== "now") return false;
      if (activeTab === "upcoming" && item.status !== "upcoming") return false;
      if (activeTab === "favs" && !favorites.includes(item.id)) return false;

      if (activeTab === "all" && !query.trim() && item.dayId !== selectedDay) {
        return false;
      }

      if (category !== "Todos" && item.category !== category) return false;

      if (query.trim()) {
        const q = query.toLowerCase();
        return (
          item.title.toLowerCase().includes(q) ||
          item.place.toLowerCase().includes(q) ||
          item.leader.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [activities, activeTab, selectedDay, category, query, favorites]);

  const detailActivity: Activity | null = detailId
    ? activities.find((a) => a.id === detailId) || null
    : null;

  return (
    <View style={styles.screenWrapper}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <PageHeader
          title={activeTab === "favs" ? "Mi agenda" : "Agenda"}
          subtitle={activeTab === "all" ? dayMeta.fullLabel : `${visible.length} actividades`}
          action={
            <Pressable
              onPress={() => setFilterModalOpen(true)}
              style={[
                styles.filterBtn,
                {
                  backgroundColor: category !== "Todos" ? theme.primary : theme.surface,
                  borderColor: category !== "Todos" ? theme.primary : theme.line,
                },
              ]}
            >
              <SlidersHorizontal
                size={14}
                color={category !== "Todos" ? theme.primaryInk : theme.ink}
              />
              <Text
                style={[
                  styles.filterBtnText,
                  { color: category !== "Todos" ? theme.primaryInk : theme.ink },
                ]}
              >
                {category !== "Todos" ? category : "Filtrar"}
              </Text>
            </Pressable>
          }
        />

        <SearchInput
          value={query}
          onChangeText={setQuery}
          placeholder="Buscar evento, lugar o responsable..."
        />

        {/* Minimal Underlined Tabs */}
        <View style={[styles.filterTabsRow, { borderBottomColor: theme.line }]}>
          {[
            { id: "all" as AgendaTab, label: "Todos" },
            { id: "now" as AgendaTab, label: "En curso" },
            { id: "upcoming" as AgendaTab, label: "Próximos" },
            { id: "favs" as AgendaTab, label: "Guardados", count: favorites.length },
          ].map((t) => {
            const isActive = activeTab === t.id;
            return (
              <Pressable
                key={t.id}
                onPress={() => setActiveTab(t.id)}
                style={[
                  styles.filterTab,
                  isActive && { borderBottomColor: theme.primary },
                ]}
              >
                <Text
                  style={[
                    styles.filterTabText,
                    {
                      color: isActive ? theme.primary : theme.muted,
                      fontWeight: isActive ? "700" : "500",
                    },
                  ]}
                >
                  {t.label}
                  {t.count ? ` (${t.count})` : ""}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Minimal Day Strip */}
        {activeTab === "all" && !query.trim() && (
          <View style={styles.daysRow}>
            {agendaDays.map((d) => {
              const active = d.id === selectedDay;
              return (
                <Pressable
                  key={d.id}
                  onPress={() => setSelectedDay(d.id)}
                  style={[
                    styles.dayPill,
                    {
                      backgroundColor: active ? theme.primary : theme.surface,
                      borderColor: active ? theme.primary : theme.line,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.dayPillDay,
                      { color: active ? theme.primaryInk : theme.muted },
                    ]}
                  >
                    {d.shortDay}
                  </Text>
                  <Text
                    style={[
                      styles.dayPillDate,
                      { color: active ? theme.primaryInk : theme.ink },
                    ]}
                  >
                    {d.date}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}

        {/* Minimalist Timeline List */}
        {visible.length === 0 ? (
          <View
            style={[
              styles.emptyBox,
              { backgroundColor: theme.surface, borderColor: theme.line },
            ]}
          >
            <CalendarDays size={28} color={theme.muted} strokeWidth={1.6} />
            <Text style={[styles.emptyTitle, { color: theme.ink }]}>Sin actividades</Text>
            <Text style={[styles.emptySub, { color: theme.muted }]}>
              {query
                ? "Prueba con otra palabra clave o categoría."
                : "No hay actividades programadas en esta vista."}
            </Text>
          </View>
        ) : (
          <View style={styles.timelineList}>
            {visible.map((act, index) => {
              const isFav = favorites.includes(act.id);
              const hasRem = reminders.includes(act.id);
              const isNow = act.status === "now";
              const isLast = index === visible.length - 1;

              return (
                <View key={act.id} style={styles.timelineRow}>
                  {/* Time Rail */}
                  <View style={styles.timeRail}>
                    <Text
                      style={[
                        styles.timeText,
                        { color: isNow ? theme.ink : theme.muted },
                      ]}
                    >
                      {act.time}
                    </Text>
                    <View
                      style={[
                        styles.railDot,
                        {
                          backgroundColor: isNow
                            ? theme.accent
                            : act.attendanceStatus === "attended"
                              ? theme.secondary
                              : theme.line,
                        },
                      ]}
                    />
                    {!isLast && (
                      <View
                        style={[styles.railLine, { backgroundColor: theme.line }]}
                      />
                    )}
                  </View>

                  {/* Clean Airy Event Card */}
                  <Pressable
                    onPress={() => setDetailId(act.id)}
                    style={[
                      styles.eventCard,
                      {
                        backgroundColor: theme.surface,
                        borderColor: isNow ? theme.accent : theme.line,
                      },
                    ]}
                  >
                    <View style={styles.cardTopRow}>
                      <View style={styles.catInline}>
                        {isNow && (
                          <View style={[styles.liveTag, { backgroundColor: theme.accentSoft }]}>
                            <Text style={[styles.liveTagText, { color: theme.amber }]}>
                              EN CURSO
                            </Text>
                          </View>
                        )}
                        <Text style={[styles.catText, { color: theme.secondary }]}>
                          {act.category.toUpperCase()}
                        </Text>
                      </View>

                      <View style={styles.cardIcons}>
                        <Pressable
                          onPress={() => toggleReminder(act.id)}
                          hitSlop={8}
                          style={styles.iconTouch}
                        >
                          {hasRem ? (
                            <BellRing size={15} color={theme.secondary} />
                          ) : (
                            <Bell size={15} color={theme.muted} strokeWidth={1.8} />
                          )}
                        </Pressable>
                        <Pressable
                          onPress={() => toggleFavorite(act.id)}
                          hitSlop={8}
                          style={styles.iconTouch}
                        >
                          <Star
                            size={15}
                            color={isFav ? theme.accent : theme.muted}
                            fill={isFav ? theme.accent : "none"}
                            strokeWidth={1.8}
                          />
                        </Pressable>
                      </View>
                    </View>

                    <Text style={[styles.eventTitle, { color: theme.ink }]} numberOfLines={2}>
                      {act.title}
                    </Text>

                    <View style={styles.metaRow}>
                      <MapPin size={12} color={theme.muted} />
                      <Text style={[styles.metaText, { color: theme.muted }]} numberOfLines={1}>
                        {act.place} · {act.time} – {act.endTime}
                      </Text>
                    </View>

                    <View style={[styles.cardFooter, { borderTopColor: theme.line }]}>
                      <Text style={[styles.leaderText, { color: theme.muted }]} numberOfLines={1}>
                        {act.leader}
                      </Text>

                      {act.attendanceStatus === "attended" ? (
                        <View
                          style={[
                            styles.statusChip,
                            { backgroundColor: theme.secondarySoft },
                          ]}
                        >
                          <Check size={11} color={theme.secondary} />
                          <Text style={[styles.statusChipText, { color: theme.secondary }]}>
                            Asististe
                          </Text>
                        </View>
                      ) : (
                        <Pressable
                          onPress={() => toggleFavorite(act.id)}
                          style={[
                            styles.statusChip,
                            isFav
                              ? { backgroundColor: theme.primary }
                              : { backgroundColor: theme.bg, borderWidth: 1, borderColor: theme.line },
                          ]}
                        >
                          <Text
                            style={[
                              styles.statusChipText,
                              { color: isFav ? theme.primaryInk : theme.ink },
                            ]}
                          >
                            {isFav ? "En mi agenda" : "Asistir"}
                          </Text>
                        </Pressable>
                      )}
                    </View>
                  </Pressable>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Activity Detail Sheet */}
      <BottomSheet
        open={Boolean(detailActivity)}
        onClose={() => setDetailId(null)}
        title={detailActivity?.title}
        subtitle={
          detailActivity
            ? `${detailActivity.dayLabel} · ${detailActivity.time} – ${detailActivity.endTime}`
            : ""
        }
      >
        {detailActivity && (
          <View style={{ gap: 14 }}>
            {detailActivity.scheduleChanged && detailActivity.scheduleChangeNote && (
              <View style={[styles.alertBanner, { backgroundColor: theme.accentSoft }]}>
                <AlertCircle size={16} color={theme.amber} />
                <Text style={{ flex: 1, fontSize: 12, color: theme.amber }}>
                  {detailActivity.scheduleChangeNote}
                </Text>
              </View>
            )}

            <Text style={{ fontSize: 14, lineHeight: 21, color: theme.ink }}>
              {detailActivity.description}
            </Text>

            <View style={[styles.metaGrid, { backgroundColor: theme.bg }]}>
              <Text style={{ fontSize: 12.5, color: theme.ink }}>
                <Text style={{ fontWeight: "700" }}>Ubicación: </Text>
                {detailActivity.place}
              </Text>
              <Text style={{ fontSize: 12.5, color: theme.ink }}>
                <Text style={{ fontWeight: "700" }}>Responsable: </Text>
                {detailActivity.leader}
              </Text>
              <Text style={{ fontSize: 12.5, color: theme.ink }}>
                <Text style={{ fontWeight: "700" }}>Materiales: </Text>
                {detailActivity.materials.join(", ")}
              </Text>
            </View>

            <View style={{ gap: 6 }}>
              <Text style={{ fontSize: 11, fontWeight: "700", color: theme.muted, letterSpacing: 0.8 }}>
                REQUISITOS
              </Text>
              {detailActivity.requirements.map((req) => (
                <View key={req} style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                  <Check size={14} color={theme.secondary} />
                  <Text style={{ fontSize: 13, color: theme.ink }}>{req}</Text>
                </View>
              ))}
            </View>

            <View style={{ flexDirection: "row", gap: 10 }}>
              <Button
                variant={favorites.includes(detailActivity.id) ? "soft" : "secondary"}
                style={{ flex: 1 }}
                onPress={() => toggleFavorite(detailActivity.id)}
              >
                {favorites.includes(detailActivity.id) ? "Guardada" : "Guardar"}
              </Button>
              <Button
                variant={reminders.includes(detailActivity.id) ? "soft" : "secondary"}
                style={{ flex: 1 }}
                onPress={() => toggleReminder(detailActivity.id)}
              >
                {reminders.includes(detailActivity.id) ? "Con aviso" : "Recordar"}
              </Button>
            </View>

            <Button
              fullWidth
              onPress={() => {
                const loc = detailActivity.locationId;
                setDetailId(null);
                openOnMap(loc);
              }}
            >
              <Navigation size={15} color={theme.primaryInk} />
              <Text style={{ color: theme.primaryInk, fontWeight: "600" }}>
                Localizar en el mapa
              </Text>
            </Button>
          </View>
        )}
      </BottomSheet>

      {/* Filter Sheet */}
      <BottomSheet
        open={filterModalOpen}
        onClose={() => setFilterModalOpen(false)}
        title="Filtrar por categoría"
        subtitle="Muestra solo las actividades que te interesan"
      >
        <View style={{ gap: 14 }}>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {CATEGORIES.map((c) => {
              const isSelected = category === c;
              return (
                <Pressable
                  key={c}
                  onPress={() => {
                    setCategory(c);
                    setFilterModalOpen(false);
                  }}
                  style={[
                    styles.modalCatChip,
                    {
                      backgroundColor: isSelected ? theme.primary : theme.surface,
                      borderColor: isSelected ? theme.primary : theme.line,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 12.5,
                      fontWeight: "600",
                      color: isSelected ? theme.primaryInk : theme.ink,
                    }}
                  >
                    {c}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {category !== "Todos" && (
            <Button
              variant="secondary"
              fullWidth
              onPress={() => {
                setCategory("Todos");
                setFilterModalOpen(false);
              }}
            >
              Restablecer filtros
            </Button>
          )}
        </View>
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  screenWrapper: { flex: 1 },
  container: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 32,
    gap: 14,
  },
  filterBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 12,
    height: 36,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterBtnText: { fontSize: 12, fontWeight: "600" },

  filterTabsRow: {
    flexDirection: "row",
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 18,
  },
  filterTab: {
    paddingBottom: 9,
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  filterTabText: { fontSize: 13 },

  daysRow: {
    flexDirection: "row",
    gap: 8,
  },
  dayPill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    gap: 2,
  },
  dayPillDay: { fontSize: 10, fontWeight: "700", letterSpacing: 0.6 },
  dayPillDate: { fontSize: 15, fontWeight: "700" },

  emptyBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 28,
    alignItems: "center",
    gap: 6,
  },
  emptyTitle: { fontSize: 15, fontWeight: "700", marginTop: 4 },
  emptySub: { fontSize: 12.5, textAlign: "center" },

  timelineList: { gap: 12 },
  timelineRow: { flexDirection: "row", gap: 10 },
  timeRail: { width: 42, alignItems: "center", paddingTop: 4 },
  timeText: { fontSize: 11.5, fontWeight: "700" },
  railDot: { width: 7, height: 7, borderRadius: 4, marginTop: 6 },
  railLine: { width: 1, flex: 1, marginTop: 6 },

  eventCard: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 6,
  },
  cardTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  catInline: { flexDirection: "row", alignItems: "center", gap: 6 },
  liveTag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  liveTagText: { fontSize: 9.5, fontWeight: "700", letterSpacing: 0.5 },
  catText: { fontSize: 10, fontWeight: "700", letterSpacing: 0.8 },
  cardIcons: { flexDirection: "row", alignItems: "center", gap: 12 },
  iconTouch: { padding: 2 },
  eventTitle: { fontSize: 15, fontWeight: "700", lineHeight: 20 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 5 },
  metaText: { fontSize: 12, flex: 1 },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: 4,
    paddingTop: 9,
    gap: 8,
  },
  leaderText: { fontSize: 11.5, flex: 1 },
  statusChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  statusChipText: { fontSize: 11, fontWeight: "600" },

  alertBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 11,
    borderRadius: 12,
  },
  metaGrid: {
    padding: 13,
    borderRadius: 12,
    gap: 5,
  },
  modalCatChip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
  },
});
