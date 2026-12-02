import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Check, Crown, Lock, ShieldCheck, Tent, X } from "lucide-react-native";
import { useAppState } from "../state/AppState";
import { PageHeader } from "../components/ui";
import { ROLE_LABELS } from "../permissions";
import type { UserRole } from "../types";

interface AccountType {
  role: UserRole;
  icon: typeof Tent;
  summary: string;
  howToGet: string;
  can: string[];
  cannot: string[];
}

/** Los tres tipos de cuenta de CampoDex: qué puede hacer cada uno y cómo se obtiene. */
export const ACCOUNT_TYPES: AccountType[] = [
  {
    role: "camper",
    icon: Tent,
    summary: "Integrante de un club: Aventurero, Conquistador o Guía Mayor.",
    howToGet: "Es la cuenta de todos al registrarse en la app.",
    can: [
      "Ver su credencial con QR, la agenda, el mapa y los camporees",
      "Consultar sus especialidades obtenidas, su evidencia y sus maestrías",
      "Inscribirse en talleres de especialidades del camporee",
      "Enviar evidencias de su carpeta de Guía Mayor para revisión",
      "Reportar emergencias y objetos perdidos",
    ],
    cannot: [
      "Marcar especialidades como completadas (lo hace un director u organizador leyendo su QR)",
      "Ver opciones de administración del club o del camporee",
      "Crear clubes ni publicar avisos",
    ],
  },
  {
    role: "club_director",
    icon: ShieldCheck,
    summary: "Administra UN club. Cada club tiene un solo director.",
    howToGet:
      "Créate una cuenta normal con tu club y pide a un organizador de tu asociación que te nombre director desde su panel.",
    can: [
      "Administrar su club: miembros, unidades, parcela, menú, inventario y presupuesto",
      "Pasar asistencia y registrar las reuniones del club",
      "Aprobar especialidades de los miembros de su club leyendo su QR, con firma o foto de la firma",
      "Revisar requisitos de Guía Mayor de su club",
      "Inscribir su club en el camporee",
      "Publicar información solo de su club y para su club",
    ],
    cannot: [
      "Administrar otros clubes ni ver sus datos internos",
      "Aprobarse sus propias especialidades o requisitos",
      "Crear clubes ni publicar alertas oficiales",
    ],
  },
  {
    role: "organizer",
    icon: Crown,
    summary: "Equipo organizador del camporee y de la asociación.",
    howToGet:
      "La asigna el administrador del sistema (responsable de la base de datos) a las personas que designa la asociación.",
    can: [
      "Crear clubes nuevos en el sistema y verificarlos",
      "Nombrar o retirar al director de cada club",
      "Publicar alertas e información oficial para todos",
      "Gestionar la agenda, el mapa, los talleres de especialidades y las evaluaciones",
      "Aprobar inscripciones, atender emergencias y consultar la auditoría",
      "Aprobar especialidades de cualquier acampante leyendo su QR",
    ],
    cannot: ["Aprobarse sus propias especialidades", "Cambiar el rol de otro organizador"],
  },
];

export function AccountTypesScreen() {
  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <PageHeader title="Tipos de cuenta" subtitle="Qué puede hacer cada una y cómo obtenerla" back />
      <AccountTypesList />
    </ScrollView>
  );
}

/** Lista de los tres tipos de cuenta (se usa también en el registro). */
export function AccountTypesList() {
  const { theme, role, user, isAuthenticated } = useAppState();
  return (
    <View style={{ gap: 14 }}>
      {ACCOUNT_TYPES.map((t) => {
        const Icon = t.icon;
        const mine = isAuthenticated && role === t.role && !user.isDemoAccount;
        return (
          <View
            key={t.role}
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: mine ? theme.secondary : theme.line, borderWidth: mine ? 2 : 1 },
            ]}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
              <View style={[styles.icon, { backgroundColor: theme.secondarySoft }]}>
                <Icon size={20} color={theme.secondary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 17, fontWeight: "800", color: theme.ink }}>{ROLE_LABELS[t.role]}</Text>
                <Text style={{ fontSize: 12.5, color: theme.muted }}>{t.summary}</Text>
              </View>
              {mine && (
                <Text style={[styles.mine, { color: theme.secondary, backgroundColor: theme.secondarySoft }]}>TU CUENTA</Text>
              )}
            </View>
            <View style={[styles.how, { backgroundColor: theme.bg }]}>
              <Text style={{ fontSize: 11, fontWeight: "800", color: theme.muted, letterSpacing: 0.6 }}>CÓMO OBTENERLA</Text>
              <Text style={{ fontSize: 13, color: theme.ink, lineHeight: 19, marginTop: 2 }}>{t.howToGet}</Text>
            </View>
            {t.can.map((c) => (
              <View key={c} style={styles.line}>
                <Check size={15} color={theme.secondary} />
                <Text style={[styles.lineText, { color: theme.ink }]}>{c}</Text>
              </View>
            ))}
            {t.cannot.map((c) => (
              <View key={c} style={styles.line}>
                {t.role === "camper" ? <Lock size={15} color={theme.muted} /> : <X size={15} color={theme.muted} />}
                <Text style={[styles.lineText, { color: theme.muted }]}>{c}</Text>
              </View>
            ))}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 14, paddingBottom: 40 },
  card: { borderRadius: 18, padding: 16, gap: 10 },
  icon: { width: 42, height: 42, borderRadius: 12, alignItems: "center", justifyContent: "center" },
  mine: { fontSize: 9.5, fontWeight: "800", letterSpacing: 0.6, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, overflow: "hidden" },
  how: { borderRadius: 12, padding: 12 },
  line: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
  lineText: { flex: 1, fontSize: 13, lineHeight: 19 },
});
