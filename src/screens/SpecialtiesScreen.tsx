import React, { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  ArrowLeft,
  Award,
  BadgeCheck,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  GraduationCap,
  Lock,
  QrCode,
  Tent,
} from "lucide-react-native";
import Animated, { Easing, FadeIn, FadeInDown, FadeOut, LinearTransition } from "react-native-reanimated";
import { useAppState } from "../state/AppState";
import { BottomSheet } from "../components/BottomSheet";
import { Button, PageHeader, SearchInput } from "../components/ui";
import { SignatureView } from "../components/SignaturePad";
import { HonorBadge } from "../components/HonorBadge";
import { isSupabaseConfigured } from "../services/supabase";
import { missionService } from "../services/missionService";
import { useSocialCtx } from "../state/socialNav";
import {
  findHonor,
  honorCatalog,
  honorService,
  honorsByCategory,
  masterProgress,
  useMemberHonors,
  type Honor,
  type HonorMaster,
} from "../services/honorService";

type Tab = "catalogo" | "maestrias";
type Filter = "todas" | "obtenidas" | "pendientes";

const CATEGORY_COLORS = ["#2D6A4F", "#1D4E89", "#9C4221", "#6B3FA0", "#B7791F", "#0F766E", "#B83280", "#2F855A", "#4A5568", "#C05621", "#2B6CB0"];
const normalize = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Especialidades JA: catálogo completo por categorías, las obtenidas con su evidencia y las maestrías. */
export function SpecialtiesScreen() {
  const { theme, user, navigate } = useAppState();
  const live = isSupabaseConfigured && !user.isDemoAccount;
  const { list, earned } = useMemberHonors(user.id, live);
  const [tab, setTab] = useState<Tab>("catalogo");
  const [filter, setFilter] = useState<Filter>("todas");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Honor | null>(null);
  // Categoría abierta: sus especialidades se muestran como ventanas una debajo de otra.
  const [openCat, setOpenCat] = useState<string | null>(null);
  const [visible, setVisible] = useState(30);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [reqs, setReqs] = useState<string[] | null | "loading">(null);
  const missionCtx = useSocialCtx();

  useEffect(() => {
    if (!selected) return;
    let alive = true;
    setReqs("loading");
    honorService.requirements(selected.id).then((r) => alive && setReqs(r));
    // Misión diaria: repasar los requisitos de una especialidad.
    missionService.claim(missionCtx, "especialidad");
    return () => {
      alive = false;
    };
  }, [selected, missionCtx]);

  const enterCategory = (cat: string | null) => {
    setOpenCat(cat);
    setVisible(30);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
  };

  const groups = useMemo(() => {
    const q = normalize(query.trim());
    return honorsByCategory()
      .map((g, i) => ({
        ...g,
        color: CATEGORY_COLORS[i % CATEGORY_COLORS.length],
        honors: g.honors.filter(
          (h) =>
            (!q || normalize(`${h.name} ${h.code ?? ""} ${h.english ?? ""}`).includes(q)) &&
            (filter === "todas" || (filter === "obtenidas" ? earned.has(h.id) : !earned.has(h.id))),
        ),
      }))
      .filter((g) => g.honors.length > 0);
  }, [query, filter, earned]);

  const total = honorCatalog.honors.length;
  const record = selected ? list.find((m) => m.honor_id === selected.id) : undefined;
  const colorOf = (cat: string) => {
    const i = honorsByCategory().findIndex((g) => g.category === cat);
    return CATEGORY_COLORS[Math.max(0, i) % CATEGORY_COLORS.length];
  };

  return (
    <View style={{ flex: 1 }}>
      <ScrollView ref={scrollRef} contentContainerStyle={styles.container} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        <PageHeader title="Especialidades" subtitle="Catálogo JA, tus logros y maestrías" back />

        {/* Resumen */}
        <View style={[styles.summary, { backgroundColor: theme.isDark ? "#142E38" : "#102C36" }]}>
          <View style={{ flex: 1 }}>
            <Text style={styles.summaryBig}>{earned.size}</Text>
            <Text style={styles.summaryLbl}>obtenidas de {total}</Text>
          </View>
          <View style={styles.summaryDivider} />
          <View style={{ flex: 1 }}>
            <Text style={styles.summaryBig}>
              {honorCatalog.masters.filter((m) => masterProgress(m, earned).complete).length}
            </Text>
            <Text style={styles.summaryLbl}>maestrías completas</Text>
          </View>
          <Pressable onPress={() => navigate("credential")} style={styles.qrBtn} accessibilityLabel="Mostrar mi QR">
            <QrCode size={18} color="#102C36" />
          </Pressable>
        </View>
        <Text style={{ fontSize: 12, color: theme.muted, lineHeight: 17 }}>
          Para registrar una especialidad, muestra tu QR a tu director o a un organizador: ellos la aprueban con la
          firma del Guía Mayor.
        </Text>

        {/* Pestañas */}
        <View style={[styles.segment, { backgroundColor: theme.surface2 }]}>
          {(
            [
              ["catalogo", "Catálogo", Award],
              ["maestrias", "Maestrías", GraduationCap],
            ] as const
          ).map(([k, label, Icon]) => (
            <Pressable key={k} onPress={() => setTab(k)} style={[styles.segmentBtn, tab === k && { backgroundColor: theme.surface }]}>
              <Icon size={14} color={tab === k ? theme.ink : theme.muted} />
              <Text style={{ fontSize: 13, fontWeight: tab === k ? "800" : "600", color: tab === k ? theme.ink : theme.muted }}>{label}</Text>
            </Pressable>
          ))}
          <Pressable onPress={() => navigate("specialty-workshops")} style={styles.segmentBtn}>
            <Tent size={14} color={theme.muted} />
            <Text style={{ fontSize: 13, fontWeight: "600", color: theme.muted }}>Talleres</Text>
          </Pressable>
        </View>

        {tab === "catalogo" ? (
          <Animated.View entering={FadeIn.duration(200)} style={{ gap: 14 }}>
            <SearchInput value={query} onChangeText={setQuery} placeholder="Buscar especialidad o código" />
            <View style={{ flexDirection: "row", gap: 8 }}>
              {(
                [
                  ["todas", `Todas`],
                  ["obtenidas", `Obtenidas (${earned.size})`],
                  ["pendientes", "Pendientes"],
                ] as const
              ).map(([k, label]) => (
                <Pressable
                  key={k}
                  onPress={() => setFilter(k)}
                  style={[styles.chip, { backgroundColor: filter === k ? theme.primary : theme.surface, borderColor: filter === k ? theme.primary : theme.line }]}
                >
                  <Text style={{ fontSize: 12, fontWeight: "700", color: filter === k ? theme.primaryInk : theme.ink }}>{label}</Text>
                </Pressable>
              ))}
            </View>

            {(openCat ? !groups.some((g) => g.category === openCat) : groups.length === 0) && (
              <Text style={{ color: theme.muted, fontSize: 13 }}>
                {filter === "obtenidas" ? "Todavía no tienes especialidades registradas aquí." : "Sin resultados."}
              </Text>
            )}

            {openCat ? (
              (() => {
                const all = honorsByCategory().find((g) => g.category === openCat);
                const g = groups.find((x) => x.category === openCat);
                const color = colorOf(openCat);
                const list = g?.honors ?? [];
                return (
                  <Animated.View key={openCat} entering={FadeIn.duration(220)} style={{ gap: 10 }}>
                    <Pressable onPress={() => enterCategory(null)} style={styles.catHeader} accessibilityRole="button" accessibilityLabel="Volver a todas las categorías">
                      <View style={[styles.backBtn, { backgroundColor: theme.surface2 }]}>
                        <ArrowLeft size={18} color={theme.ink} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.catTitle, { color: theme.ink }]}>{openCat}</Text>
                        <Text style={{ fontSize: 12, color: theme.muted }}>
                          {all ? all.honors.filter((h) => earned.has(h.id)).length : 0} obtenidas de {all?.honors.length ?? 0}
                          {list.length !== (all?.honors.length ?? 0) ? ` · mostrando ${list.length}` : ""}
                        </Text>
                      </View>
                      <View style={[styles.catDot, { backgroundColor: color, width: 14, height: 14, borderRadius: 7 }]} />
                    </Pressable>
                    {list.slice(0, visible).map((h, i) => (
                      <HonorWindow
                        key={h.id}
                        honor={h}
                        color={color}
                        earned={earned.has(h.id)}
                        index={i}
                        onPress={() => setSelected(h)}
                      />
                    ))}
                    {list.length > visible && (
                      <Button variant="soft" onPress={() => setVisible((v) => v + 30)}>
                        <Text style={{ color: theme.secondary, fontWeight: "700" }}>
                          Mostrar más ({list.length - visible} restantes)
                        </Text>
                      </Button>
                    )}
                  </Animated.View>
                );
              })()
            ) : (
              groups.map((g) => (
              <View key={g.category} style={{ gap: 8 }}>
                <Pressable
                  onPress={() => enterCategory(g.category)}
                  style={({ pressed }) => [styles.rowHead, { opacity: pressed ? 0.6 : 1 }]}
                  accessibilityRole="button"
                  accessibilityLabel={`Abrir ${g.category}`}
                >
                  <View style={[styles.catDot, { backgroundColor: g.color }]} />
                  <Text style={[styles.rowTitle, { color: theme.ink }]} numberOfLines={1}>
                    {g.category}
                  </Text>
                  <Text style={{ fontSize: 12, color: theme.muted }}>
                    {g.honors.filter((h) => earned.has(h.id)).length}/{g.honors.length}
                  </Text>
                  <Text style={{ fontSize: 12, fontWeight: "700", color: g.color }}>Ver todas</Text>
                  <ChevronRight size={15} color={g.color} />
                </Pressable>
                <FlatList
                  horizontal
                  data={g.honors}
                  keyExtractor={(h) => h.id}
                  showsHorizontalScrollIndicator={false}
                  initialNumToRender={6}
                  contentContainerStyle={{ gap: 10, paddingRight: 20 }}
                  renderItem={({ item }) => (
                    <HonorCard honor={item} color={g.color} earned={earned.has(item.id)} onPress={() => setSelected(item)} />
                  )}
                />
              </View>
              ))
            )}
          </Animated.View>
        ) : (
          <Animated.View entering={FadeIn.duration(200)} style={{ gap: 10 }}>
            {honorCatalog.masters.length === 0 && (
              <Text style={{ color: theme.muted }}>Aún no hay maestrías cargadas.</Text>
            )}
            {honorCatalog.masters.map((m, i) => (
              <MasterCard key={m.id} master={m} earned={earned} index={i} onOpenHonor={setSelected} />
            ))}
          </Animated.View>
        )}
      </ScrollView>

      {/* Detalle de una especialidad con su evidencia */}
      <BottomSheet open={selected !== null} onClose={() => setSelected(null)} title={selected?.name} subtitle={selected?.category}>
        {selected && (
          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: "row", gap: 14, alignItems: "center" }}>
              <HonorBadge honor={selected} color={colorOf(selected.category)} earned={!!record} size={84} />
              <View style={{ flex: 1, flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                {selected.code ? <Tag text={selected.code} /> : null}
                {selected.level ? <Tag text={`Nivel ${selected.level}`} /> : null}
                {selected.english ? <Tag text={selected.english} /> : null}
              </View>
            </View>
            {/* Sin conexión a la base de datos solo se ve el primer requisito (incluido en la app). */}
            {reqs !== "loading" && !(reqs && reqs.length) && selected.description ? (
              <Text style={{ fontSize: 13.5, color: theme.ink, lineHeight: 20 }}>{selected.description}</Text>
            ) : null}
            {reqs === "loading" ? (
              <ActivityIndicator color={theme.secondary} />
            ) : reqs && reqs.length > 0 ? (
              <View style={[styles.reqBox, { backgroundColor: theme.surface2 }]}>
                <Text style={styles.evLabel}>REQUISITOS ({reqs.length})</Text>
                {reqs.map((r, i) => (
                  <View key={i} style={{ flexDirection: "row", gap: 8 }}>
                    <Text style={{ fontSize: 13, fontWeight: "800", color: colorOf(selected.category), minWidth: 18 }}>{i + 1}.</Text>
                    <Text style={{ flex: 1, fontSize: 13, color: theme.ink, lineHeight: 19 }}>{r}</Text>
                  </View>
                ))}
              </View>
            ) : null}
            {record ? (
              <View style={[styles.evidence, { borderColor: theme.secondary, backgroundColor: theme.secondarySoft }]}>
                <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
                  <BadgeCheck size={18} color={theme.secondary} />
                  <Text style={{ fontWeight: "800", color: theme.ink }}>Obtenida</Text>
                </View>
                <Text style={{ fontSize: 13, color: theme.ink }}>
                  Aprobada por {record.approved_by_name} el{" "}
                  {new Date(record.approved_at).toLocaleDateString("es-DO", { day: "numeric", month: "long", year: "numeric" })}
                </Text>
                <Text style={styles.evLabel}>EVIDENCIA</Text>
                {record.signature_svg ? (
                  <View style={[styles.sigBox, { backgroundColor: theme.surface, borderColor: theme.line }]}>
                    <SignatureView signature={record.signature_svg} />
                    <Text style={{ fontSize: 11, color: theme.muted, textAlign: "center" }}>Firma digital del Guía Mayor</Text>
                  </View>
                ) : null}
                {record.evidence_url ? (
                  <Image source={{ uri: record.evidence_url }} style={styles.evPhoto} resizeMode="cover" />
                ) : null}
                {record.notes ? <Text style={{ fontSize: 12.5, color: theme.muted }}>{record.notes}</Text> : null}
              </View>
            ) : (
              <View style={[styles.evidence, { borderColor: theme.line, backgroundColor: theme.surface }]}>
                <View style={{ flexDirection: "row", gap: 8, alignItems: "center" }}>
                  <Lock size={16} color={theme.muted} />
                  <Text style={{ fontWeight: "800", color: theme.ink }}>Pendiente</Text>
                </View>
                <Text style={{ fontSize: 13, color: theme.muted, lineHeight: 19 }}>
                  Cuando cumplas los requisitos, tu director o un organizador leerá tu QR y la aprobará con la firma
                  del Guía Mayor. Tú no puedes marcarla como completada.
                </Text>
                <Button
                  variant="soft"
                  onPress={() => {
                    setSelected(null);
                    navigate("credential");
                  }}
                >
                  <QrCode size={15} color={theme.secondary} />
                  <Text style={{ color: theme.secondary, fontWeight: "700" }}>Mostrar mi QR</Text>
                </Button>
              </View>
            )}
          </View>
        )}
      </BottomSheet>
    </View>
  );

  function Tag({ text }: { text: string }) {
    return (
      <Text style={[styles.tag, { color: colorOf(selected?.category ?? ""), borderColor: colorOf(selected?.category ?? "") }]}>
        {text}
      </Text>
    );
  }
}

function HonorCard({ honor, color, earned, onPress }: { honor: Honor; color: string; earned: boolean; onPress: () => void }) {
  const { theme } = useAppState();
  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={`${honor.name}${earned ? ", obtenida" : ""}`}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: earned ? color : theme.surface,
          borderColor: earned ? color : theme.line,
          transform: [{ scale: pressed ? 0.96 : 1 }],
        },
      ]}
    >
      <HonorBadge honor={honor} color={color} earned={earned} onColor={earned} size={52} />
      <Text numberOfLines={3} style={[styles.cardName, { color: earned ? "#FFFFFF" : theme.ink }]}>
        {honor.name}
      </Text>
      <View style={{ flexDirection: "row", gap: 3, marginTop: "auto" }}>
        {[1, 2, 3].map((n) => (
          <View
            key={n}
            style={[
              styles.levelDot,
              { backgroundColor: n <= (honor.level ?? 0) ? (earned ? "#FFFFFF" : color) : earned ? "rgba(255,255,255,0.3)" : theme.line },
            ]}
          />
        ))}
      </View>
    </Pressable>
  );
}

/** Ventana de una especialidad dentro de su categoría: nombre, nivel, descripción y estado. */
function HonorWindow({
  honor,
  color,
  earned,
  index,
  onPress,
}: {
  honor: Honor;
  color: string;
  earned: boolean;
  index: number;
  onPress: () => void;
}) {
  const { theme } = useAppState();
  return (
    <Animated.View entering={FadeInDown.delay(Math.min(index, 12) * 35).duration(260)}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${honor.name}${earned ? ", obtenida" : ", pendiente"}`}
        style={({ pressed }) => [
          styles.window,
          {
            backgroundColor: theme.surface,
            borderColor: earned ? color : theme.line,
            transform: [{ scale: pressed ? 0.98 : 1 }],
          },
        ]}
      >
        <View style={[styles.windowStripe, { backgroundColor: earned ? color : `${color}55` }]} />
        <View style={{ flex: 1, gap: 6, padding: 14, paddingLeft: 12 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <HonorBadge honor={honor} color={color} earned={earned} size={48} />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 15, fontWeight: "800", color: theme.ink }} numberOfLines={2}>
                {honor.name}
              </Text>
              <Text style={{ fontSize: 11.5, color: theme.muted }}>
                {[honor.level ? `Nivel ${honor.level}` : null, honor.english].filter(Boolean).join(" · ")}
              </Text>
            </View>
            <Text style={[styles.state, earned ? { backgroundColor: color, color: "#FFFFFF" } : { backgroundColor: theme.surface2, color: theme.muted }]}>
              {earned ? "Obtenida" : "Pendiente"}
            </Text>
          </View>
          {honor.description ? (
            <Text style={{ fontSize: 12.5, color: theme.muted, lineHeight: 18 }} numberOfLines={3}>
              {honor.description}
            </Text>
          ) : null}
        </View>
      </Pressable>
    </Animated.View>
  );
}

function MasterCard({
  master,
  earned,
  index,
  onOpenHonor,
}: {
  master: HonorMaster;
  earned: Set<string>;
  index: number;
  onOpenHonor: (h: Honor) => void;
}) {
  const { theme } = useAppState();
  const [open, setOpen] = useState(false);
  const p = masterProgress(master, earned);
  const name = (id: string) => findHonor(id)?.name ?? id;
  return (
    <Animated.View
      entering={FadeInDown.delay(Math.min(index, 10) * 30).duration(220)}
      layout={LinearTransition.duration(200).easing(Easing.out(Easing.cubic))}
      style={[styles.master, { backgroundColor: theme.surface, borderColor: p.complete ? theme.secondary : theme.line }]}
    >
      <Pressable onPress={() => setOpen((o) => !o)} style={{ gap: 8 }} accessibilityRole="button">
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <GraduationCap size={20} color={p.complete ? theme.secondary : theme.muted} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 15, fontWeight: "800", color: theme.ink }}>{master.name}</Text>
            {master.rule ? <Text style={{ fontSize: 12, color: theme.muted }}>{master.rule}</Text> : null}
          </View>
          <Text style={{ fontSize: 13, fontWeight: "800", color: p.complete ? theme.secondary : theme.ink }}>
            {p.count}/{p.required}
          </Text>
          {open ? <ChevronUp size={16} color={theme.muted} /> : <ChevronDown size={16} color={theme.muted} />}
        </View>
        <View style={[styles.track, { backgroundColor: theme.surface2 }]}>
          <View style={[styles.fill, { width: `${Math.round(p.pct * 100)}%`, backgroundColor: p.complete ? theme.secondary : theme.accent }]} />
        </View>
        <Text style={{ fontSize: 12, color: theme.muted }}>
          {p.complete
            ? "¡Maestría completada!"
            : `Te faltan ${Math.max(0, p.required - p.count)} especialidad(es)` +
              (p.missingMandatory.length ? `, incluidas ${p.missingMandatory.length} obligatoria(s)` : "")}
        </Text>
      </Pressable>
      {open && (
        <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(90)} style={{ gap: 6, marginTop: 6 }}>
          {p.missingMandatory.length > 0 && <Text style={styles.evLabel}>OBLIGATORIAS QUE FALTAN</Text>}
          {p.missingMandatory.map((id) => (
            <Pressable key={id} onPress={() => findHonor(id) && onOpenHonor(findHonor(id)!)} style={styles.masterLine}>
              <Lock size={15} color={theme.danger} />
              <Text style={{ flex: 1, fontSize: 13, color: theme.ink, fontWeight: "700" }}>{name(id)}</Text>
            </Pressable>
          ))}
          {p.groups.map((g, gi) => (
            <View key={gi} style={{ gap: 4 }}>
              <Text style={styles.evLabel}>
                {(g.label ? `${g.label.toUpperCase()} · ` : "") + `MÍNIMO ${g.min}`} ·{" "}
                {g.complete ? "COMPLETO" : `TIENES ${g.done.length}`}
              </Text>
              {g.done.map((id) => (
                <Pressable key={id} onPress={() => findHonor(id) && onOpenHonor(findHonor(id)!)} style={styles.masterLine}>
                  <BadgeCheck size={15} color={theme.secondary} />
                  <Text style={{ flex: 1, fontSize: 13, color: theme.ink }}>{name(id)}</Text>
                </Pressable>
              ))}
              {!g.complete &&
                g.remaining.slice(0, 30).map((id) => (
                  <Pressable key={id} onPress={() => findHonor(id) && onOpenHonor(findHonor(id)!)} style={styles.masterLine}>
                    <Award size={15} color={theme.muted} />
                    <Text style={{ flex: 1, fontSize: 13, color: theme.muted }}>{name(id)}</Text>
                  </Pressable>
                ))}
              {!g.complete && g.remaining.length > 30 && (
                <Text style={{ fontSize: 12, color: theme.muted }}>
                  …y {g.remaining.length - 30} más (búscalas en el catálogo)
                </Text>
              )}
            </View>
          ))}
        </Animated.View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 14, paddingBottom: 40 },
  summary: { flexDirection: "row", alignItems: "center", borderRadius: 20, padding: 18, gap: 14 },
  summaryBig: { color: "#F7F8F5", fontSize: 30, fontWeight: "800", letterSpacing: -1 },
  summaryLbl: { color: "rgba(247,248,245,0.75)", fontSize: 12 },
  summaryDivider: { width: 1, alignSelf: "stretch", backgroundColor: "rgba(247,248,245,0.2)" },
  qrBtn: { width: 44, height: 44, borderRadius: 14, backgroundColor: "#EFC43B", alignItems: "center", justifyContent: "center" },
  segment: { flexDirection: "row", padding: 4, borderRadius: 14 },
  segmentBtn: { flex: 1, flexDirection: "row", gap: 6, minHeight: 38, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  chip: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 999, borderWidth: 1 },
  rowHead: { flexDirection: "row", alignItems: "center", gap: 8 },
  catDot: { width: 10, height: 10, borderRadius: 5 },
  rowTitle: { flex: 1, fontSize: 15, fontWeight: "800", letterSpacing: -0.2 },
  card: { width: 128, height: 150, borderRadius: 18, borderWidth: 1, padding: 12, gap: 8 },
  badge: { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  cardName: { fontSize: 13, fontWeight: "700", lineHeight: 17 },
  levelDot: { width: 14, height: 4, borderRadius: 2 },
  tag: { fontSize: 11, fontWeight: "700", borderWidth: 1, borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 },
  evidence: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 8 },
  evLabel: { fontSize: 10.5, fontWeight: "800", letterSpacing: 0.8, color: "#7A8A86", marginTop: 4 },
  sigBox: { borderWidth: 1, borderRadius: 12, padding: 8 },
  evPhoto: { width: "100%", height: 180, borderRadius: 12 },
  master: { borderWidth: 1, borderRadius: 16, padding: 14 },
  track: { height: 8, borderRadius: 4, overflow: "hidden" },
  fill: { height: 8, borderRadius: 4 },
  masterLine: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 3 },
  catHeader: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 4 },
  backBtn: { width: 38, height: 38, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  catTitle: { fontSize: 19, fontWeight: "800", letterSpacing: -0.4 },
  window: { flexDirection: "row", borderWidth: 1, borderRadius: 18, overflow: "hidden" },
  windowStripe: { width: 6 },
  state: { fontSize: 10.5, fontWeight: "800", paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, overflow: "hidden" },
  reqBox: { borderRadius: 14, padding: 12, gap: 6 },
});
