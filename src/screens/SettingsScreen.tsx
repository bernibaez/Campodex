import React, { useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import {
  Bell,
  CloudOff,
  Database,
  FileText,
  Info,
  KeyRound,
  LogOut,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sun,
  Trash2,
  UserRound,
  Wifi,
} from "lucide-react-native";
import { useAppState } from "../state/AppState";
import { Button, ListRow, PageHeader, SectionTitle } from "../components/ui";
import { BottomSheet } from "../components/BottomSheet";
import { authService, friendlyAuthError } from "../services/authService";

const CONFIRM_WORD = "ELIMINAR";
import { isSupabaseConfigured } from "../services/supabase";

export function SettingsScreen() {
  const {
    theme,
    user,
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
    deleteAccount,
    navigate,
    notify,
  } = useAppState();
  const [notifSchedule, setNotifSchedule] = useState(true);
  const [notifResults, setNotifResults] = useState(true);
  const [notifReminders, setNotifReminders] = useState(true);

  const [pwdOpen, setPwdOpen] = useState(false);
  const [pwd1, setPwd1] = useState("");
  const [pwd2, setPwd2] = useState("");
  const [pwdBusy, setPwdBusy] = useState(false);
  const [pwdError, setPwdError] = useState("");

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const isDemo = user.isDemoAccount;
  const iconColor = theme.secondary;

  const savePassword = async () => {
    if (pwd1.length < 8) return setPwdError("La contraseña debe tener al menos 8 caracteres.");
    if (pwd1 !== pwd2) return setPwdError("Las contraseñas no coinciden.");
    setPwdBusy(true);
    setPwdError("");
    try {
      await authService.changePassword(pwd1);
      setPwdOpen(false);
      setPwd1("");
      setPwd2("");
      notify("Contraseña actualizada");
    } catch (e) {
      setPwdError(friendlyAuthError(e));
    } finally {
      setPwdBusy(false);
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    setDeleteError("");
    try {
      await deleteAccount();
      setDeleteOpen(false);
    } catch (e) {
      setDeleteError(friendlyAuthError(e));
    } finally {
      setDeleting(false);
    }
  };

  const Toggle = ({
    title,
    detail,
    value,
    onChange,
  }: {
    title: string;
    detail?: string;
    value: boolean;
    onChange: (v: boolean) => void;
  }) => (
    <View style={styles.toggleRow}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 13.5, fontWeight: "600", color: theme.ink }}>{title}</Text>
        {detail ? <Text style={{ fontSize: 12, color: theme.muted, marginTop: 1 }}>{detail}</Text> : null}
      </View>
      <Switch value={value} onValueChange={onChange} />
    </View>
  );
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
      <PageHeader title="Configuración" subtitle="Cuenta, preferencias, privacidad y legal" back />

      {/* ---------- Cuenta ---------- */}
      <SectionTitle title="Cuenta" />
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line, gap: 4 }]}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
          <UserRound size={18} color={iconColor} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 14, fontWeight: "700", color: theme.ink }}>{user.fullName}</Text>
            <Text style={{ fontSize: 12, color: theme.muted }}>{user.email}</Text>
          </View>
        </View>
        <Text style={{ fontSize: 12, color: theme.muted, marginTop: 6 }}>
          {[user.clubName, user.zoneName, user.associationName].filter(Boolean).join(" · ")}
        </Text>
        {isDemo && (
          <Text style={{ fontSize: 12, color: theme.amber, marginTop: 4, fontWeight: "600" }}>
            Estás usando la cuenta demostrativa. Sus datos no se guardan en la base de datos.
          </Text>
        )}
      </View>
      {!isDemo && (
        <ListRow
          icon={<KeyRound size={17} color={iconColor} />}
          title="Cambiar contraseña"
          detail="Elige una contraseña nueva"
          onPress={() => {
            setPwdError("");
            setPwdOpen(true);
          }}
        />
      )}
      <ListRow
        icon={<LogOut size={17} color={iconColor} />}
        title="Cerrar sesión"
        detail={isDemo ? "Salir de la cuenta demostrativa" : "Podrás volver a entrar con tu correo"}
        onPress={logout}
      />

      {/* ---------- Preferencias ---------- */}
      <SectionTitle title="Apariencia" />
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
        <View style={styles.toggleRow}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1 }}>
            {dark ? <Moon size={18} color={iconColor} /> : <Sun size={18} color={iconColor} />}
            <Text style={{ fontSize: 13.5, fontWeight: "600", color: theme.ink }}>Modo oscuro</Text>
          </View>
          <Switch value={dark} onValueChange={toggleDark} />
        </View>
      </View>

      <SectionTitle title="Notificaciones" />
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line, gap: 12 }]}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
          <Bell size={16} color={iconColor} />
          <Text style={{ fontSize: 12, color: theme.muted }}>Elige qué avisos quieres recibir</Text>
        </View>
        <Toggle
          title="Recordatorios de actividades"
          detail="Antes de las actividades que marcaste"
          value={notifReminders}
          onChange={(v) => {
            setNotifReminders(v);
            notify("Preferencia guardada");
          }}
        />
        <Toggle
          title="Cambios de horario"
          value={notifSchedule}
          onChange={(v) => {
            setNotifSchedule(v);
            notify("Preferencia guardada");
          }}
        />
        <Toggle
          title="Resultados y comunicados"
          value={notifResults}
          onChange={(v) => {
            setNotifResults(v);
            notify("Preferencia guardada");
          }}
        />
      </View>

      <SectionTitle title="Datos y conexión" />
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line, gap: 12 }]}>
        <View style={styles.toggleRow}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10, flex: 1 }}>
            {offlineMode ? <CloudOff size={18} color={theme.amber} /> : <Wifi size={18} color={iconColor} />}
            <View style={{ flex: 1 }}>
              <Text style={{ fontSize: 13.5, fontWeight: "600", color: theme.ink }}>Modo sin conexión</Text>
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
                  ? "Supabase conectado · Campodex"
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
      <ListRow
        icon={<RotateCcw size={17} color={iconColor} />}
        title="Restablecer datos de la app"
        detail="Borra favoritos, avisos y progreso guardados en este dispositivo"
        onPress={resetDemoData}
      />

      {/* ---------- Privacidad y legal ---------- */}
      <SectionTitle title="Privacidad y legal" />
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
          <ShieldCheck size={16} color={iconColor} />
          <Text style={{ fontSize: 13, fontWeight: "700", color: theme.ink }}>Protección de menores</Text>
        </View>
        <Text style={{ fontSize: 12, color: theme.muted, marginTop: 6, lineHeight: 18 }}>
          Solo tú puedes ver y editar tu perfil. No hay mensajería privada entre adultos y menores, y los
          menores de 18 años se registran con el consentimiento de su tutor. Los datos se guardan en
          Supabase protegidos por reglas de acceso (RLS), con una copia local para usar la app sin conexión.
        </Text>
      </View>
      <ListRow
        icon={<FileText size={17} color={iconColor} />}
        title="Términos y Condiciones"
        onPress={() => navigate("terms")}
      />
      <ListRow
        icon={<ShieldCheck size={17} color={iconColor} />}
        title="Política de Privacidad"
        onPress={() => navigate("privacy")}
      />
      <ListRow
        icon={<UserRound size={17} color={iconColor} />}
        title="Tipos de cuenta"
        detail="Acampante, director y organizador: qué hace cada uno"
        onPress={() => navigate("account-types")}
      />
      <ListRow
        icon={<Info size={17} color={iconColor} />}
        title="Acerca de"
        detail="Versión, créditos y contacto"
        onPress={() => navigate("about")}
      />

      {/* ---------- Zona de peligro ---------- */}
      {!isDemo && (
        <>
          <SectionTitle title="Zona de peligro" />
          <ListRow
            danger
            icon={<Trash2 size={17} color={theme.danger} />}
            title="Eliminar mi cuenta"
            detail="Borra tu cuenta y tus datos de la base de datos"
            onPress={() => {
              setConfirmText("");
              setDeleteError("");
              setDeleteOpen(true);
            }}
          />
        </>
      )}

      <BottomSheet open={pwdOpen} onClose={() => !pwdBusy && setPwdOpen(false)} title="Cambiar contraseña">
        <View style={{ gap: 12 }}>
          <TextInput
            value={pwd1}
            onChangeText={setPwd1}
            secureTextEntry
            autoComplete="new-password"
            placeholder="Nueva contraseña (mínimo 8 caracteres)"
            placeholderTextColor={theme.muted}
            style={[styles.input, { backgroundColor: theme.surface, borderColor: theme.line, color: theme.ink }]}
          />
          <TextInput
            value={pwd2}
            onChangeText={setPwd2}
            secureTextEntry
            autoComplete="new-password"
            placeholder="Repite la nueva contraseña"
            placeholderTextColor={theme.muted}
            style={[styles.input, { backgroundColor: theme.surface, borderColor: theme.line, color: theme.ink }]}
          />
          {pwdError ? <Text style={{ color: theme.danger, fontSize: 13, fontWeight: "600" }}>{pwdError}</Text> : null}
          <Button fullWidth disabled={pwdBusy} onPress={savePassword}>
            {pwdBusy ? <ActivityIndicator color={theme.primaryInk} /> : "Guardar contraseña"}
          </Button>
        </View>
      </BottomSheet>

      <BottomSheet
        open={deleteOpen}
        onClose={() => !deleting && setDeleteOpen(false)}
        title="Eliminar cuenta"
        subtitle="Esta acción no se puede deshacer"
      >
        <View style={{ gap: 12 }}>
          <Text style={{ fontSize: 13.5, color: theme.ink, lineHeight: 20 }}>
            Se borrarán de forma permanente tu cuenta ({user.email}), tu perfil, tu credencial y tus datos
            de registro. Los clubes que agregaste seguirán disponibles para los demás miembros.
          </Text>
          <Text style={{ fontSize: 13, color: theme.muted }}>
            Para confirmar, escribe <Text style={{ fontWeight: "800", color: theme.danger }}>{CONFIRM_WORD}</Text>
          </Text>
          <TextInput
            value={confirmText}
            onChangeText={setConfirmText}
            autoCapitalize="characters"
            placeholder={CONFIRM_WORD}
            placeholderTextColor={theme.muted}
            style={[styles.input, { backgroundColor: theme.surface, borderColor: theme.line, color: theme.ink }]}
          />
          {deleteError ? (
            <Text style={{ color: theme.danger, fontSize: 13, fontWeight: "600" }}>{deleteError}</Text>
          ) : null}
          <Button
            variant="danger"
            fullWidth
            disabled={deleting || confirmText.trim().toUpperCase() !== CONFIRM_WORD}
            onPress={confirmDelete}
          >
            {deleting ? <ActivityIndicator color="#FFFFFF" /> : "Eliminar mi cuenta para siempre"}
          </Button>
          <Button variant="secondary" fullWidth disabled={deleting} onPress={() => setDeleteOpen(false)}>
            Cancelar
          </Button>
        </View>
      </BottomSheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 12, paddingBottom: 32 },
  card: { borderRadius: 14, borderWidth: 1, padding: 14 },
  offList: { padding: 12, borderRadius: 10, gap: 4 },
  toggleRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 10 },
  input: { minHeight: 46, borderWidth: 1, borderRadius: 12, paddingHorizontal: 13, fontSize: 14 },
});
