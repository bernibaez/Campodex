import React, { useState } from "react";
import { ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import {
  AlertTriangle,
  CheckCircle2,
  Cross,
  MapPin,
  Shield,
  ShieldAlert,
} from "lucide-react-native";
import { useAppState } from "../state/AppState";
import { BottomSheet } from "../components/BottomSheet";
import { Button, PageHeader, SectionTitle } from "../components/ui";

export function EmergencyScreen() {
  const { theme, openOnMap, reportEmergencyIncident } = useAppState();
  const [consent, setConsent] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [sent, setSent] = useState(false);

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <PageHeader
        title="Emergencias y seguridad"
        subtitle="Protocolos y puestos médicos del campamento"
        back
      />

      <View
        style={[
          styles.warnBox,
          { backgroundColor: theme.dangerSoft, borderColor: `${theme.danger}50` },
        ]}
      >
        <ShieldAlert size={20} color={theme.danger} />
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 13, fontWeight: "800", color: theme.danger }}>
            Módulo en modo demostración
          </Text>
          <Text style={{ fontSize: 12, color: theme.danger, marginTop: 2, lineHeight: 17 }}>
            Simulación educativa: no contacta servicios reales ni comparte ubicación GPS real.
          </Text>
        </View>
      </View>

      <SectionTitle title="Puntos de atención" />
      <View style={[styles.row, { backgroundColor: theme.surface, borderColor: theme.line }]}>
        <View style={[styles.iconBox, { backgroundColor: theme.dangerSoft }]}>
          <Cross size={19} color={theme.danger} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 14, fontWeight: "700", color: theme.ink }}>
            Puesto médico central
          </Text>
          <Text style={{ fontSize: 12, color: theme.muted }}>Guardia 24 h · Ambulancia en sitio</Text>
        </View>
        <Button size="sm" variant="secondary" onPress={() => openOnMap("medical")}>
          <MapPin size={14} color={theme.ink} />
          <Text style={{ color: theme.ink, fontWeight: "700", fontSize: 12 }}>Mapa</Text>
        </Button>
      </View>

      <View style={[styles.row, { backgroundColor: theme.surface, borderColor: theme.line }]}>
        <View style={[styles.iconBox, { backgroundColor: theme.surface2 }]}>
          <Shield size={19} color={theme.natural} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 14, fontWeight: "700", color: theme.ink }}>
            Seguridad del campamento
          </Text>
          <Text style={{ fontSize: 12, color: theme.muted }}>Base sur · Ext. interna 101</Text>
        </View>
        <Button size="sm" variant="secondary" onPress={() => openOnMap("security")}>
          <MapPin size={14} color={theme.ink} />
          <Text style={{ color: theme.ink, fontWeight: "700", fontSize: 12 }}>Mapa</Text>
        </Button>
      </View>

      <SectionTitle title="Solicitud de asistencia (Simulación)" />
      <View
        style={[
          styles.card,
          { backgroundColor: theme.surface, borderColor: theme.line, gap: 12 },
        ]}
      >
        {sent ? (
          <View style={{ gap: 10 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
              <CheckCircle2 size={18} color={theme.natural} />
              <Text style={{ fontSize: 14, fontWeight: "800", color: theme.natural }}>
                Alerta demostrativa registrada
              </Text>
            </View>
            <Text style={{ fontSize: 12.5, color: theme.muted }}>
              {consent
                ? "Ubicación interna simulada incluida con tu consentimiento."
                : "Enviada sin compartir ubicación."}
            </Text>
            <Button size="sm" variant="secondary" onPress={() => setSent(false)}>
              Reiniciar simulación
            </Button>
          </View>
        ) : (
          <>
            <View style={styles.switchRow}>
              <Text style={{ flex: 1, fontSize: 12.5, color: theme.ink, paddingRight: 10 }}>
                Autorizo compartir mi ubicación interna simulada únicamente para esta solicitud.
              </Text>
              <Switch
                value={consent}
                onValueChange={setConsent}
                trackColor={{ false: theme.line, true: theme.natural }}
              />
            </View>
            <Button fullWidth variant="danger" onPress={() => setConfirmOpen(true)}>
              <AlertTriangle size={16} color="#FFF" />
              <Text style={{ color: "#FFF", fontWeight: "700" }}>
                Solicitar asistencia (Simulación)
              </Text>
            </Button>
          </>
        )}
      </View>

      <BottomSheet
        open={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        title="Confirmar alerta demostrativa"
        subtitle="Verificación previa obligatoria"
      >
        <View style={{ gap: 14 }}>
          <Text style={{ fontSize: 13, color: theme.muted, lineHeight: 19 }}>
            Confirmas que deseas registrar una alerta de demostración. No se notificará a ningún
            servicio real de emergencia.
          </Text>
          <View style={{ flexDirection: "row", gap: 10 }}>
            <Button variant="secondary" style={{ flex: 1 }} onPress={() => setConfirmOpen(false)}>
              Cancelar
            </Button>
            <Button
              variant="danger"
              style={{ flex: 1 }}
              onPress={() => {
                setConfirmOpen(false);
                setSent(true);
                reportEmergencyIncident({
                  type: "Médica",
                  severity: "Alta",
                  summary: "Solicitud de asistencia desde módulo de emergencias (Simulación).",
                  locationLabel: consent ? "Sector B · Parcela B-14 (simulada)" : "No compartida",
                  locationSharedWithConsent: consent,
                  medicalNotes: "Solicitud educativa de prueba sin datos clínicos reales.",
                });
              }}
            >
              Confirmar
            </Button>
          </View>
        </View>
      </BottomSheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 14, paddingBottom: 32 },
  warnBox: {
    flexDirection: "row",
    gap: 10,
    padding: 13,
    borderRadius: 14,
    borderWidth: 1,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderRadius: 14,
    borderWidth: 1,
    padding: 13,
  },
  iconBox: { width: 38, height: 38, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  card: { borderRadius: 14, borderWidth: 1, padding: 14 },
  switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
});
