import React, { useState } from "react";
import { ScrollView, StyleSheet, Switch, Text, View } from "react-native";
import {
  CloudOff,
  Database,
  LogOut,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sun,
  Wifi,
} from "lucide-react-native";
import { useAppState } from "../state/AppState";
import { isSupabaseConfigured } from "../services/supabaseClient";
import { Button, PageHeader, SectionTitle } from "../components/ui";

export function SettingsScreen() {
  const {
    theme,
    dark,
    toggleDark,
    offlineMode,
    toggleOfflineMode,
    offlineQueue,
    syncOfflineQueue,
    supabaseConnected,
    refreshFromSupabase,
    resetDemoData,
    logout,
    notify,
  } = useAppState();
  const [notifSchedule, setNotifSchedule] = useState(true);
  const [notifResults, setNotifResults] = useState(true);
  const [checkingDb, setCheckingDb] = useState(false);
  const pendingOps = offlineQueue.filter((o) => o.status === "pending").length;

  const handleCheckSupabase = async () => {
    setCheckingDb(true);
    const ok = await refreshFromSupabase();
    setCheckingDb(false);
    notify(
      ok
        ? "Conectado a Supabase · Datos sincronizados"
        : "No se pudo conectar con Supabase (modo local activo)",
    );
  };

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <PageHeader
        title="Configuración y privacidad"
        subtitle="Preferencias locales y modo offline"
        back
      />

      <SectionTitle title="Apariencia y conectividad" />
      <View style={[styles.row, { backgroundColor: theme.surface, borderColor: theme.line }]}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1 }}>
          {dark ? <Moon size={19} color={theme.natural} /> : <Sun size={19} color={theme.natural} />}
          <View>
            <Text style={{ fontSize: 14, fontWeight: "700", color: theme.ink }}>
              {dark ? "Modo oscuro" : "Modo claro"}
            </Text>
            <Text style={{ fontSize: 12, color: theme.muted }}>Contraste WCAG AA</Text>
          </View>
        </View>
        <Switch value={dark} onValueChange={toggleDark} />
      </View>

      <View
        style={[
          styles.card,
          { backgroundColor: theme.surface, borderColor: theme.line, gap: 10 },
        ]}
      >
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1 }}>
            {offlineMode ? (
              <CloudOff size={19} color={theme.amber} />
            ) : (
              <Wifi size={19} color={theme.natural} />
            )}
            <View>
              <Text style={{ fontSize: 14, fontWeight: "700", color: theme.ink }}>
                Simular modo offline
              </Text>
              <Text style={{ fontSize: 12, color: theme.muted }}>
                {offlineMode
                  ? "Trabajando sin conexión"
                  : supabaseConnected
                    ? "Conectado en vivo a Supabase"
                    : "Conectado (caché local)"}
              </Text>
            </View>
          </View>
          <Switch value={offlineMode} onValueChange={toggleOfflineMode} />
        </View>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            padding: 10,
            borderRadius: 10,
            backgroundColor: supabaseConnected ? theme.secondarySoft : theme.surface2,
            gap: 8,
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8, flex: 1 }}>
            <Database
              size={15}
              color={supabaseConnected ? theme.secondary : theme.muted}
            />
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 12.5, fontWeight: "700", color: theme.ink }}>
                {supabaseConnected
                  ? "Supabase conectado · CampConeX"
                  : isSupabaseConfigured
                    ? "Supabase en espera / offline"
                    : "Supabase no configurado"}
              </Text>
              <Text style={{ fontSize: 11, color: theme.muted }}>
                {supabaseConnected
                  ? "PostgreSQL + RLS activo (us-east-1)"
                  : "Los datos locales permanecen disponibles"}
              </Text>
            </View>
          </View>
          {isSupabaseConfigured && !offlineMode && (
            <Button
              size="sm"
              variant="secondary"
              disabled={checkingDb}
              onPress={() => {
                void handleCheckSupabase();
              }}
            >
              {checkingDb ? "Probando..." : "Sincronizar"}
            </Button>
          )}
        </View>

        <View style={[styles.offList, { backgroundColor: theme.surface2 }]}>
          <Text style={{ fontSize: 12, fontWeight: "700", color: theme.ink, marginBottom: 4 }}>
            Cola de sincronización ({pendingOps} pendientes):
          </Text>
          {offlineQueue.slice(0, 4).map((op) => (
            <View
              key={op.id}
              style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 6 }}
            >
              <Text style={{ fontSize: 11.5, color: theme.muted, flex: 1 }} numberOfLines={1}>
                • {op.payloadSummary}
              </Text>
              <Text
                style={{
                  fontSize: 10.5,
                  fontWeight: "700",
                  color:
                    op.status === "synced"
                      ? theme.secondary
                      : op.status === "rejected"
                        ? theme.danger
                        : theme.amber,
                }}
              >
                {op.status === "synced"
                  ? "Sincronizado"
                  : op.status === "rejected"
                    ? "Rechazado"
                    : "Pendiente"}
              </Text>
            </View>
          ))}
          {pendingOps > 0 && (
            <Button size="sm" variant="secondary" style={{ marginTop: 8 }} onPress={syncOfflineQueue}>
              Sincronizar cola ahora
            </Button>
          )}
        </View>
      </View>

      <SectionTitle title="Preferencias de aviso" />
      <View
        style={[
          styles.card,
          { backgroundColor: theme.surface, borderColor: theme.line, gap: 12 },
        ]}
      >
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Text style={{ fontSize: 13.5, color: theme.ink }}>Cambios de horario</Text>
          <Switch
            value={notifSchedule}
            onValueChange={(v) => {
              setNotifSchedule(v);
              notify("Preferencia guardada");
            }}
          />
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Text style={{ fontSize: 13.5, color: theme.ink }}>Resultados y comunicados</Text>
          <Switch
            value={notifResults}
            onValueChange={(v) => {
              setNotifResults(v);
              notify("Preferencia guardada");
            }}
          />
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <ShieldCheck size={16} color={theme.natural} />
          <Text style={{ fontSize: 13, fontWeight: "700", color: theme.ink }}>
            Privacidad y protección al menor
          </Text>
        </View>
        <Text style={{ fontSize: 12, color: theme.muted, marginTop: 6, lineHeight: 18 }}>
          Los datos se sincronizan con Supabase PostgreSQL protegido por Row Level Security (RLS) y
          se respaldan en AsyncStorage para operación offline. No existe mensajería abierta entre
          adultos y menores.
        </Text>
      </View>

      <View style={{ flexDirection: "row", gap: 10 }}>
        <Button variant="secondary" style={{ flex: 1 }} onPress={resetDemoData}>
          <RotateCcw size={15} color={theme.ink} />
          <Text style={{ color: theme.ink, fontWeight: "700" }}>Reiniciar</Text>
        </Button>
        <Button variant="secondary" style={{ flex: 1 }} onPress={logout}>
          <LogOut size={15} color={theme.danger} />
          <Text style={{ color: theme.danger, fontWeight: "700" }}>Salir</Text>
        </Button>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 14, paddingBottom: 32 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
  },
  card: { borderRadius: 14, borderWidth: 1, padding: 14 },
  offList: { padding: 12, borderRadius: 10, gap: 4 },
});
