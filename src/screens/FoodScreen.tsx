import React, { useMemo, useState } from "react";
import { Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import {
  AlertCircle,
  CheckCircle2,
  ChefHat,
  Clock,
  CupSoda,
  Edit3,
  Leaf,
  MapPin,
  Plus,
  QrCode,
  Utensils,
} from "lucide-react-native";
import { agendaDays, CAMP_PHOTOS } from "../data";
import { useDynamicQrMatrix } from "../hooks/useCamporeeHooks";
import { useAppState } from "../state/AppState";
import { currentDayId } from "../services/camporeePhase";
import type { ClubMealEntry } from "../types";
import { BottomSheet } from "../components/BottomSheet";
import { QrSvg } from "../components/QrSvg";
import { Button, PageHeader, SectionTitle } from "../components/ui";

type MealType = "Desayuno" | "Almuerzo" | "Cena";

export function FoodScreen() {
  const {
    theme,
    meals,
    redeemMeal,
    user,
    openOnMap,
    clubCampSites,
    clubMenus,
    addClubMealEntry,
    isClubLeader,
    camporeePhase,
  } = useAppState();

  const [activeTab, setActiveTab] = useState<"club" | "central">("club");
  const [selectedDay, setSelectedDay] = useState(() => currentDayId(camporeePhase));
  const [passOpen, setPassOpen] = useState(false);

  // Leader menu editor modal state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editType, setEditType] = useState<MealType>("Almuerzo");
  const [editTime, setEditTime] = useState("12:30 – 13:30");
  const [editDishes, setEditDishes] = useState("");
  const [editDrink, setEditDrink] = useState("");
  const [editKitchenLead, setEditKitchenLead] = useState("");
  const [editNotes, setEditNotes] = useState("");
  const [editAllergens, setEditAllergens] = useState("");

  const { matrix, secondsLeft } = useDynamicQrMatrix(`MEAL-${user.uniqueCode}`);

  const myClubSite = useMemo(
    () => clubCampSites.find((s) => s.clubId === user.clubId) || clubCampSites[0],
    [clubCampSites, user.clubId],
  );

  // Get menus for the user's club; fallback gracefully to cl-leones template if custom club has none yet
  const myClubMenusForDay = useMemo(() => {
    const exact = clubMenus.filter(
      (m) => m.clubId === user.clubId && m.dayId === selectedDay,
    );
    if (exact.length > 0) return exact;
    return clubMenus
      .filter((m) => m.clubId === "cl-leones" && m.dayId === selectedDay)
      .map((m) => ({
        ...m,
        clubId: user.clubId,
        kitchenLead: `Equipo de cocina · ${user.clubName}`,
      }));
  }, [clubMenus, user.clubId, user.clubName, selectedDay]);

  const openEditor = (existing?: ClubMealEntry) => {
    if (existing) {
      setEditType(existing.type);
      setEditTime(existing.time);
      setEditDishes(existing.dishes.join("\n"));
      setEditDrink(existing.drink);
      setEditKitchenLead(existing.kitchenLead);
      setEditNotes(existing.notes || "");
      setEditAllergens(existing.allergens.join(", "));
    } else {
      setEditType("Almuerzo");
      setEditTime("12:30 – 13:30");
      setEditDishes("");
      setEditDrink("Jugo natural");
      setEditKitchenLead(`Cocina ${user.clubName} · ${myClubSite?.parcelCode || "B-14"}`);
      setEditNotes("");
      setEditAllergens("");
    }
    setEditorOpen(true);
  };

  const handleSaveClubMenu = () => {
    const dishes = editDishes
      .split("\n")
      .map((d) => d.trim())
      .filter(Boolean);
    if (dishes.length === 0) return;

    const dayMeta = agendaDays.find((d) => d.id === selectedDay) || agendaDays[1];
    addClubMealEntry({
      clubId: user.clubId,
      dayId: selectedDay,
      dayLabel: dayMeta.fullLabel.split(" · ")[0],
      type: editType,
      time: editTime.trim() || "12:30 – 13:30",
      dishes,
      drink: editDrink.trim() || "Agua fresca",
      kitchenLead: editKitchenLead.trim() || `Cocina ${user.clubName}`,
      notes: editNotes.trim() || undefined,
      allergens: editAllergens
        .split(",")
        .map((a) => a.trim())
        .filter(Boolean),
    });
    setEditorOpen(false);
  };

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <PageHeader
        title="Alimentación"
        subtitle={`Club ${user.clubName} · Menú y comedor`}
        back
      />

      {/* Minimal Segmented Switcher */}
      <View style={[styles.seg, { backgroundColor: theme.surface2 }]}>
        {(
          [
            ["club", "Menú de mi club"],
            ["central", "Comedor central"],
          ] as const
        ).map(([k, lbl]) => {
          const active = activeTab === k;
          return (
            <Pressable
              key={k}
              onPress={() => setActiveTab(k)}
              style={[styles.segBtn, active && { backgroundColor: theme.surface }]}
            >
              <Text
                style={{
                  fontSize: 12.5,
                  fontWeight: active ? "700" : "500",
                  color: active ? theme.ink : theme.muted,
                }}
              >
                {lbl}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {activeTab === "club" ? (
        <>
          {/* Club Kitchen Hero Card */}
          <View style={[styles.passHero, { overflow: "hidden", padding: 0 }]}>
            <Image
              source={CAMP_PHOTOS.kitchenTeam}
              style={{ width: "100%", height: 132 }}
              resizeMode="cover"
            />
            <View style={{ padding: 16 }}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                  <ChefHat size={12} color="#EFC43B" />
                  <Text style={styles.heroEyebrow}>
                    COCINA DEL CLUB · {myClubSite?.parcelCode || "B-14"}
                  </Text>
                </View>
                <Text style={styles.heroTitle}>{user.clubName}</Text>
                <Text style={styles.heroSub}>
                  {myClubSite?.kitchenArea || "Área de cocina del campamento"}
                </Text>
              </View>
              <View style={styles.heroIcon}>
                <Utensils size={18} color="#EFC43B" />
              </View>
            </View>

            <View style={{ flexDirection: "row", gap: 8, marginTop: 14 }}>
              <Button
                size="sm"
                variant="secondary"
                style={{ flex: 1 }}
                onPress={() => openOnMap(myClubSite?.id || "clubs")}
              >
                <MapPin size={14} color={theme.ink} />
                <Text style={{ color: theme.ink, fontWeight: "600", fontSize: 12 }}>
                  Ubicación {myClubSite?.parcelCode || "club"}
                </Text>
              </Button>
              {isClubLeader && (
                <Button
                  size="sm"
                  variant="accent"
                  style={{ flex: 1 }}
                  onPress={() => openEditor()}
                >
                  <Plus size={14} color="#102C36" />
                  <Text style={{ color: "#102C36", fontWeight: "700", fontSize: 12 }}>
                    Editar menú
                  </Text>
                </Button>
              )}
            </View>
            </View>
          </View>

          {/* Day Selector Strip */}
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
                    style={{
                      fontSize: 10,
                      fontWeight: "700",
                      color: active ? theme.primaryInk : theme.muted,
                    }}
                  >
                    {d.shortDay}
                  </Text>
                  <Text
                    style={{
                      fontSize: 14.5,
                      fontWeight: "700",
                      color: active ? theme.primaryInk : theme.ink,
                    }}
                  >
                    {d.date}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <SectionTitle
            title={`Menú de ${user.clubName}`}
            action={`${myClubMenusForDay.length} comidas`}
          />

          {myClubMenusForDay.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: theme.surface, borderColor: theme.line },
              ]}
            >
              <Utensils size={24} color={theme.muted} />
              <Text style={{ fontSize: 14, fontWeight: "700", color: theme.ink, marginTop: 6 }}>
                Sin menú publicado para este día
              </Text>
              <Text style={{ fontSize: 12, color: theme.muted, textAlign: "center" }}>
                Los dirigentes del club pueden agregar las comidas de esta jornada.
              </Text>
              {isClubLeader && (
                <Button size="sm" style={{ marginTop: 8 }} onPress={() => openEditor()}>
                  Agregar comida
                </Button>
              )}
            </View>
          ) : (
            myClubMenusForDay.map((meal) => (
              <View
                key={meal.id}
                style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}
              >
                <View style={styles.mealHeader}>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                      <Text style={{ fontSize: 15.5, fontWeight: "700", color: theme.ink }}>
                        {meal.type}
                      </Text>
                      <View style={[styles.timeTag, { backgroundColor: theme.secondarySoft }]}>
                        <Clock size={10.5} color={theme.secondary} />
                        <Text style={{ fontSize: 10.5, fontWeight: "700", color: theme.secondary }}>
                          {meal.time}
                        </Text>
                      </View>
                    </View>
                    <Text style={{ fontSize: 11.5, color: theme.muted, marginTop: 3 }}>
                      {meal.kitchenLead}
                    </Text>
                  </View>

                  {isClubLeader && (
                    <Pressable
                      onPress={() => openEditor(meal)}
                      style={[styles.editMiniBtn, { backgroundColor: theme.bg, borderColor: theme.line }]}
                    >
                      <Edit3 size={12} color={theme.ink} />
                      <Text style={{ fontSize: 11, fontWeight: "600", color: theme.ink }}>Editar</Text>
                    </Pressable>
                  )}
                </View>

                <View style={{ gap: 5, marginTop: 10 }}>
                  {meal.dishes.map((dish) => (
                    <Text key={dish} style={{ fontSize: 13.5, color: theme.ink, lineHeight: 19 }}>
                      • {dish}
                    </Text>
                  ))}
                </View>

                <View style={[styles.drinkRow, { borderTopColor: theme.line }]}>
                  <CupSoda size={13} color={theme.secondary} />
                  <Text style={{ fontSize: 12.5, fontWeight: "600", color: theme.ink }}>
                    Bebida: <Text style={{ fontWeight: "400", color: theme.muted }}>{meal.drink}</Text>
                  </Text>
                </View>

                {(meal.notes || meal.allergens.length > 0) && (
                  <View style={[styles.allergenBox, { backgroundColor: theme.bg }]}>
                    {meal.notes ? (
                      <Text style={{ fontSize: 12, color: theme.ink, lineHeight: 17 }}>
                        {meal.notes}
                      </Text>
                    ) : null}
                    {meal.allergens.length > 0 && (
                      <View
                        style={{
                          flexDirection: "row",
                          alignItems: "center",
                          gap: 5,
                          marginTop: meal.notes ? 5 : 0,
                        }}
                      >
                        <AlertCircle size={12} color={theme.amber} />
                        <Text style={{ fontSize: 11.5, color: theme.muted }}>
                          Alérgenos: {meal.allergens.join(", ")}
                        </Text>
                      </View>
                    )}
                  </View>
                )}
              </View>
            ))
          )}
        </>
      ) : (
        <>
          {/* Central Dining Hall Pass */}
          <View style={styles.passHero}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                  <Leaf size={12} color="#EFC43B" />
                  <Text style={styles.heroEyebrow}>PASE DE COMEDOR CENTRAL</Text>
                </View>
                <Text style={styles.heroTitle}>{user.fullName}</Text>
                <Text style={styles.heroSub}>{user.clubName} · Plan vegetariano</Text>
              </View>
              <View style={styles.heroIcon}>
                <Utensils size={18} color="#EFC43B" />
              </View>
            </View>
            <View style={{ flexDirection: "row", gap: 8, marginTop: 14 }}>
              <Button size="sm" variant="accent" style={{ flex: 1 }} onPress={() => setPassOpen(true)}>
                <QrCode size={14} color="#102C36" />
                <Text style={{ color: "#102C36", fontWeight: "700", fontSize: 12.5 }}>Pase QR</Text>
              </Button>
              <Button size="sm" variant="secondary" style={{ flex: 1 }} onPress={() => openOnMap("dining")}>
                <MapPin size={14} color={theme.ink} />
                <Text style={{ color: theme.ink, fontWeight: "600", fontSize: 12.5 }}>Ir al comedor</Text>
              </Button>
            </View>
          </View>

          <SectionTitle title="Menú del comedor central" />
          {meals.map((meal) => (
            <View
              key={meal.id}
              style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}
            >
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <View>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <Text style={{ fontSize: 15.5, fontWeight: "700", color: theme.ink }}>{meal.type}</Text>
                    {meal.redeemed && (
                      <View style={[styles.donePill, { backgroundColor: theme.secondarySoft }]}>
                        <CheckCircle2 size={11} color={theme.secondary} />
                        <Text style={{ fontSize: 10.5, fontWeight: "700", color: theme.secondary }}>
                          Entregado
                        </Text>
                      </View>
                    )}
                  </View>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginTop: 3 }}>
                    <Clock size={12} color={theme.muted} />
                    <Text style={{ fontSize: 12, color: theme.muted }}>
                      {meal.time} · {meal.hall}
                    </Text>
                  </View>
                </View>
                {!meal.redeemed && (
                  <Button size="sm" variant="secondary" onPress={() => redeemMeal(meal.id)}>
                    Entregar
                  </Button>
                )}
              </View>

              <View style={{ gap: 4, marginTop: 10 }}>
                {meal.menu.map((dish) => (
                  <Text key={dish} style={{ fontSize: 13, color: theme.ink }}>
                    • {dish}
                  </Text>
                ))}
              </View>

              <View style={[styles.allergenBox, { backgroundColor: theme.bg }]}>
                <Text style={{ fontSize: 12, fontWeight: "600", color: theme.secondary }}>
                  {meal.vegetarianNote}
                </Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 5, marginTop: 4 }}>
                  <AlertCircle size={12} color={theme.amber} />
                  <Text style={{ fontSize: 11.5, color: theme.muted }}>
                    Alérgenos: {meal.allergens.join(", ")}
                  </Text>
                </View>
              </View>
            </View>
          ))}
        </>
      )}

      {/* Dining Pass QR Modal */}
      <BottomSheet
        open={passOpen}
        onClose={() => setPassOpen(false)}
        title="Pase digital de alimentación"
        subtitle="Presenta este QR en el comedor central"
      >
        <View style={{ alignItems: "center", gap: 12 }}>
          <View style={{ padding: 14, backgroundColor: "#FFFFFF", borderRadius: 16 }}>
            <QrSvg matrix={matrix} size={200} color="#102C36" />
          </View>
          <Text style={{ fontSize: 12.5, fontWeight: "600", color: theme.secondary }}>
            QR demostrativo · renueva en {secondsLeft}s
          </Text>
        </View>
      </BottomSheet>

      {/* Leader Club Menu Editor Modal */}
      <BottomSheet
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={`Menú del club ${user.clubName}`}
        subtitle="Publica o actualiza la comida para tus acampantes"
      >
        <View style={{ gap: 12 }}>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {(["Desayuno", "Almuerzo", "Cena"] as MealType[]).map((t) => {
              const active = editType === t;
              return (
                <Pressable
                  key={t}
                  onPress={() => setEditType(t)}
                  style={[
                    styles.typeBtn,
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
                    {t}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={{ gap: 5 }}>
            <Text style={{ fontSize: 12, fontWeight: "600", color: theme.ink }}>Horario</Text>
            <TextInput
              value={editTime}
              onChangeText={setEditTime}
              placeholder="Ej. 12:30 – 13:30"
              placeholderTextColor={theme.muted}
              style={[
                styles.input,
                { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink },
              ]}
            />
          </View>

          <View style={{ gap: 5 }}>
            <Text style={{ fontSize: 12, fontWeight: "600", color: theme.ink }}>
              Platos (uno por línea)
            </Text>
            <TextInput
              value={editDishes}
              onChangeText={setEditDishes}
              multiline
              numberOfLines={4}
              placeholder={"Moro de guandules\nProteína vegetal guisada\nEnsalada verde"}
              placeholderTextColor={theme.muted}
              style={[
                styles.textArea,
                { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink },
              ]}
            />
          </View>

          <View style={{ gap: 5 }}>
            <Text style={{ fontSize: 12, fontWeight: "600", color: theme.ink }}>Bebida</Text>
            <TextInput
              value={editDrink}
              onChangeText={setEditDrink}
              placeholder="Ej. Limonada fresca"
              placeholderTextColor={theme.muted}
              style={[
                styles.input,
                { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink },
              ]}
            />
          </View>

          <View style={{ gap: 5 }}>
            <Text style={{ fontSize: 12, fontWeight: "600", color: theme.ink }}>
              Nota de cocina (opcional)
            </Text>
            <TextInput
              value={editNotes}
              onChangeText={setEditNotes}
              placeholder="Ej. Traer plato y vaso personal"
              placeholderTextColor={theme.muted}
              style={[
                styles.input,
                { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink },
              ]}
            />
          </View>

          <View style={{ gap: 5 }}>
            <Text style={{ fontSize: 12, fontWeight: "600", color: theme.ink }}>
              Alérgenos (separados por coma)
            </Text>
            <TextInput
              value={editAllergens}
              onChangeText={setEditAllergens}
              placeholder="Ej. Gluten, Soya, Lácteos"
              placeholderTextColor={theme.muted}
              style={[
                styles.input,
                { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink },
              ]}
            />
          </View>

          <Button fullWidth onPress={handleSaveClubMenu}>
            Guardar menú del club
          </Button>
        </View>
      </BottomSheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 14, paddingBottom: 32 },
  seg: { flexDirection: "row", padding: 3, borderRadius: 12 },
  segBtn: {
    flex: 1,
    minHeight: 36,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  passHero: { backgroundColor: "#102C36", borderRadius: 18, padding: 18 },
  heroEyebrow: { color: "#EFC43B", fontSize: 10, fontWeight: "700", letterSpacing: 0.8 },
  heroTitle: { color: "#F7F8F5", fontSize: 19, fontWeight: "700", marginTop: 5 },
  heroSub: { color: "rgba(247,248,245,0.72)", fontSize: 12, marginTop: 1 },
  heroIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(239,196,59,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  daysRow: { flexDirection: "row", gap: 8 },
  dayPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    gap: 2,
  },
  emptyCard: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 24,
    alignItems: "center",
    gap: 4,
  },
  card: { borderRadius: 14, borderWidth: 1, padding: 14 },
  mealHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 8,
  },
  timeTag: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  editMiniBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  drinkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: 10,
    paddingTop: 9,
  },
  donePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  allergenBox: { marginTop: 10, padding: 11, borderRadius: 10 },
  typeBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  input: {
    minHeight: 42,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13.5,
  },
  textArea: {
    minHeight: 92,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    fontSize: 13.5,
    textAlignVertical: "top",
  },
});
