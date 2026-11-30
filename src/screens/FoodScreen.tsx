import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Leaf,
  MapPin,
  QrCode,
  Utensils,
} from "lucide-react-native";
import { useDynamicQrMatrix } from "../hooks/useCamporeeHooks";
import { useAppState } from "../state/AppState";
import { BottomSheet } from "../components/BottomSheet";
import { QrSvg } from "../components/QrSvg";
import { Button, PageHeader, SectionTitle } from "../components/ui";

export function FoodScreen() {
  const { theme, meals, redeemMeal, user, openOnMap } = useAppState();
  const [passOpen, setPassOpen] = useState(false);
  const { matrix, secondsLeft } = useDynamicQrMatrix(`MEAL-${user.uniqueCode}`);

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <PageHeader title="Alimentación" subtitle="Menú del sábado · Comedor central" back />

      <View style={styles.passHero}>
        <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
              <Leaf size={12} color="#EFC43B" />
              <Text style={{ color: "#EFC43B", fontSize: 10, fontWeight: "700", letterSpacing: 0.8 }}>
                PASE DE COMEDOR ACTIVO
              </Text>
            </View>
            <Text style={{ color: "#F7F8F5", fontSize: 19, fontWeight: "700", marginTop: 5 }}>
              {user.fullName}
            </Text>
            <Text style={{ color: "rgba(247,248,245,0.72)", fontSize: 12 }}>
              {user.clubName} · Plan vegetariano
            </Text>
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

      <SectionTitle title="Menú diario" />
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
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 14, paddingBottom: 32 },
  passHero: { backgroundColor: "#102C36", borderRadius: 18, padding: 18 },
  heroIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(239,196,59,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  card: { borderRadius: 14, borderWidth: 1, padding: 14 },
  donePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  allergenBox: { marginTop: 10, padding: 11, borderRadius: 10 },
});
