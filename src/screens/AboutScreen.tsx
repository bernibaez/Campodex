import React from "react";
import { Linking, ScrollView, StyleSheet, Text, View } from "react-native";
import { Compass, FileText, Mail, ShieldCheck } from "lucide-react-native";
import { useAppState } from "../state/AppState";
import { ListRow, PageHeader, SectionTitle } from "../components/ui";
import { appInfo } from "../config/appInfo";

export function AboutScreen() {
  const { theme, navigate } = useAppState();

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <PageHeader title="Acerca de" subtitle="Información de la app y avisos legales" back />

      <View style={[styles.hero, { backgroundColor: "#102C36" }]}>
        <View style={styles.logo}>
          <Compass size={28} color="#EFC43B" />
        </View>
        <Text style={{ color: "#F7F8F5", fontSize: 20, fontWeight: "700", marginTop: 10 }}>{appInfo.name}</Text>
        <Text style={{ color: "rgba(247,248,245,0.7)", fontSize: 12.5, marginTop: 2 }}>
          Versión {appInfo.version} · {appInfo.country}
        </Text>
      </View>

      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
        <Text style={{ fontSize: 13, color: theme.ink, lineHeight: 20 }}>
          CampoDex acompaña a los clubes de Aventureros, Conquistadores y Guías Mayores durante los
          camporees: credencial digital, agenda, mapa, especialidades y comunidad.
        </Text>
        <Text style={{ fontSize: 12, color: theme.muted, lineHeight: 18, marginTop: 8 }}>
          Es un proyecto independiente y no es un canal oficial de la Iglesia Adventista del Séptimo Día,
          de la Unión Dominicana ni de sus asociaciones. Los nombres y logotipos de la Iglesia pertenecen a
          sus titulares.
        </Text>
      </View>

      <SectionTitle title="Legal" />
      <ListRow
        icon={<FileText size={17} color={theme.secondary} />}
        title="Términos y Condiciones"
        detail="Reglas de uso de la app"
        onPress={() => navigate("terms")}
      />
      <ListRow
        icon={<ShieldCheck size={17} color={theme.secondary} />}
        title="Política de Privacidad"
        detail="Qué datos guardamos y tus derechos (Ley 172-13)"
        onPress={() => navigate("privacy")}
      />

      <SectionTitle title="Contacto" />
      <ListRow
        icon={<Mail size={17} color={theme.secondary} />}
        title={appInfo.contactEmail || "Correo de contacto pendiente"}
        detail={appInfo.contactEmail ? "Soporte y solicitudes de privacidad" : "Se publicará próximamente"}
        onPress={
          appInfo.contactEmail ? () => Linking.openURL(`mailto:${appInfo.contactEmail}`) : undefined
        }
      />

      <SectionTitle title="Créditos" />
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line, gap: 6 }]}>
        {appInfo.credits.map((c) => (
          <Text key={c} style={{ fontSize: 12, color: theme.muted, lineHeight: 17 }}>
            • {c}
          </Text>
        ))}
      </View>

      <Text style={{ fontSize: 11.5, color: theme.muted, textAlign: "center", marginTop: 6 }}>
        © {new Date().getFullYear()} {appInfo.developer}. Todos los derechos reservados.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 12, paddingBottom: 32 },
  hero: { borderRadius: 18, padding: 22, alignItems: "center" },
  logo: {
    width: 56,
    height: 56,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: "rgba(239,196,59,0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  card: { borderRadius: 14, borderWidth: 1, padding: 14 },
});
