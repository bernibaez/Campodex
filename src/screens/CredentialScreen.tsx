import React, { useEffect, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import {
  AlertTriangle,
  CalendarCheck,
  Clock,
  Info,
  Maximize2,
  ShieldAlert,
  ShieldCheck,
  TentTree,
  UserX,
  Upload,
  X,
  XCircle,
} from "lucide-react-native";
import { camporeeInfo } from "../data";
import { useDynamicQrMatrix } from "../hooks/useCamporeeHooks";
import { useAppState } from "../state/AppState";
import type { CredentialStatus } from "../types";
import { QrSvg } from "../components/QrSvg";
import { Button, PageHeader } from "../components/ui";
import { membershipService, type MyCredential } from "../services/membershipService";
import { classService } from "../services/classService";
import { isSupabaseConfigured } from "../services/supabase";

const STATUS_META: Record<
  CredentialStatus,
  { label: string; bg: string; fg: string; note: string; icon: typeof ShieldCheck }
> = {
  active: {
    label: "ACTIVO",
    bg: "#EFC43B",
    fg: "#102C36",
    note: "Inscripción verificada · Pase habilitado para actividades y comedor.",
    icon: ShieldCheck,
  },
  pending: {
    label: "PENDIENTE",
    bg: "#FBF3D5",
    fg: "#99720F",
    note: "Tu director debe aprobar tu solicitud y la evidencia de tu clase.",
    icon: Clock,
  },
  no_club: {
    label: "SIN CLUB",
    bg: "rgba(247,248,245,0.16)",
    fg: "#F7F8F5",
    note: "No perteneces a ningún club. Pide a tu director que te agregue.",
    icon: XCircle,
  },
  inactive: {
    label: "INACTIVO",
    bg: "#ECEEF1",
    fg: "#4A525C",
    note: "Tu director te marcó como inactivo. Habla con él para reactivarte.",
    icon: ShieldAlert,
  },
  rejected: {
    label: "RECHAZADO",
    bg: "#FBECEC",
    fg: "#C93B3B",
    note: "Tu director rechazó la solicitud. Revisa el motivo y vuelve a intentarlo.",
    icon: UserX,
  },
  expired: {
    label: "EXPIRADO",
    bg: "#FBECEC",
    fg: "#C93B3B",
    note: "Este pase corresponde a una jornada o evento anterior.",
    icon: AlertTriangle,
  },
  unregistered: {
    label: "NO INSCRITO",
    bg: "rgba(247,248,245,0.16)",
    fg: "#F7F8F5",
    note: "Aún no figuras en el listado oficial de Firmes en la Fe 2027.",
    icon: XCircle,
  },
};

export function CredentialScreen() {
  const { theme, user, offlineMode, setCredentialStatus, navigate } = useAppState();
  const [fullscreen, setFullscreen] = useState(false);

  const live = isSupabaseConfigured && !user.isDemoAccount;
  const [cred, setCred] = useState<MyCredential | null>(null);

  // El estado real del QR lo decide la base de datos; se refresca al abrir y al cambiar algo.
  useEffect(() => {
    if (!live) return;
    let alive = true;
    const load = () =>
      membershipService.myCredential(true).then((c) => {
        if (!alive || !c) return;
        setCred(c);
        if (c.status !== user.credentialStatus) setCredentialStatus(c.status);
      });
    load();
    const offA = membershipService.onChange(load);
    const offB = classService.onChange(load);
    return () => {
      alive = false;
      offA();
      offB();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [live]);

  const isActive = user.credentialStatus === "active";
  const evidenceMissing =
    user.credentialStatus === "pending" && (cred?.classStatus === "sin-evidencia" || cred?.classStatus === "rechazada");
  const { matrix, secondsLeft, payload, progressPct } = useDynamicQrMatrix(user.uniqueCode);
  const meta = STATUS_META[user.credentialStatus];
  const StatusIcon = meta.icon;

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <PageHeader
        title="Credencial digital"
        subtitle="Pase inteligente con QR dinámico"
        back
      />

      {/* Minimal Wallet Pass (#102C36) */}
      <View style={styles.wallet}>
        <View style={styles.walletTop}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <View style={styles.brandBadge}>
              <TentTree size={16} color="#EFC43B" />
            </View>
            <View>
              <Text style={styles.walletEvent}>{camporeeInfo.name.toUpperCase()}</Text>
              <Text style={styles.walletDates}>{camporeeInfo.datesLabel}</Text>
            </View>
          </View>
          <View style={[styles.statusPill, { backgroundColor: meta.bg }]}>
            <StatusIcon size={11} color={meta.fg} />
            <Text style={{ fontSize: 10, fontWeight: "700", color: meta.fg }}>{meta.label}</Text>
          </View>
        </View>

        <View style={{ padding: 18 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <View style={styles.photo}>
              <Text style={styles.photoText}>{user.avatarInitials}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.roleEyebrow}>
                {user.category.toUpperCase()} · {user.position.toUpperCase()}
              </Text>
              <Text style={styles.userName}>{user.fullName}</Text>
              <Text style={styles.userId}>ID: {user.uniqueCode}</Text>
            </View>
          </View>

          <Pressable onPress={() => setFullscreen(true)} style={styles.qrPanel}>
            <View style={{ opacity: isActive ? 1 : 0.32 }}>
              <QrSvg matrix={matrix} size={184} color={isActive ? "#102C36" : "#5F7177"} />
            </View>
            <View style={styles.qrFooter}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
                <Clock size={12} color="#173D32" />
                <Text style={{ fontSize: 12, color: "#5F7177" }}>
                  Renueva en{" "}
                  <Text style={{ fontWeight: "700", color: "#102C36" }}>
                    00:{String(secondsLeft).padStart(2, "0")}
                  </Text>
                </Text>
              </View>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                <Maximize2 size={12} color="#173D32" />
                <Text style={{ fontSize: 12, fontWeight: "600", color: "#173D32" }}>Ampliar</Text>
              </View>
            </View>
            <View style={styles.qrBarTrack}>
              <View style={[styles.qrBarFill, { width: `${progressPct}%` }]} />
            </View>
            <Text style={styles.payloadText}>{payload}</Text>
          </Pressable>

          <View style={styles.metaGrid}>
            <View style={styles.metaCell}>
              <Text style={styles.metaLbl}>CLUB</Text>
              <Text style={styles.metaVal}>{user.clubName}</Text>
            </View>
            <View style={styles.metaCell}>
              <Text style={styles.metaLbl}>{user.zoneName ? "ZONA" : "DISTRITO"}</Text>
              <Text style={styles.metaVal}>{user.zoneName ?? (user.districtName || "—")}</Text>
            </View>
            <View style={styles.metaCell}>
              <Text style={styles.metaLbl}>ASOCIACIÓN</Text>
              <Text style={styles.metaVal}>{user.associationName}</Text>
            </View>
            <View style={styles.metaCell}>
              <Text style={styles.metaLbl}>UNIÓN</Text>
              <Text style={styles.metaVal}>{user.unionName}</Text>
            </View>
          </View>
          <View style={styles.churchWrap}>
            <Text style={styles.metaLbl}>IGLESIA LOCAL</Text>
            <Text style={styles.metaVal}>{user.churchName || "No indicada"}</Text>
          </View>
        </View>

        <View style={styles.statusNoteBox}>
          <Text style={styles.statusNoteText}>
            {offlineMode
              ? "Modo sin conexión: credencial en caché local (no validada por servidor en tiempo real)."
              : meta.note}
          </Text>
        </View>
      </View>

      {!isActive && (
        <View style={[styles.simBox, { backgroundColor: theme.surface, borderColor: theme.line, gap: 10 }]}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <StatusIcon size={16} color={theme.secondary} />
            <Text style={{ fontSize: 14, fontWeight: "800", color: theme.ink, flex: 1 }}>Tu QR todavía no está activo</Text>
          </View>
          <Text style={{ fontSize: 12.5, color: theme.muted, lineHeight: 18 }}>
            {user.credentialStatus === "pending"
              ? evidenceMissing
                ? "Falta la evidencia de tu clase (foto de la tarjeta firmada o del certificado). Súbela y tu director la revisará."
                : cred?.membership === "pending"
                  ? `Tu solicitud para entrar a ${user.clubName} está esperando al director del club.`
                  : "Tu director está revisando la evidencia de tu clase."
              : meta.note}
          </Text>
          {user.credentialStatus === "rejected" && cred?.note ? (
            <Text style={{ fontSize: 12.5, color: theme.ink }}>
              <Text style={{ fontWeight: "800" }}>Motivo: </Text>
              {cred.note}
            </Text>
          ) : null}
          {(evidenceMissing || user.credentialStatus === "rejected") && (
            <Button fullWidth variant="soft" onPress={() => navigate("class-card")}>
              <Upload size={15} color={theme.secondary} />
              <Text style={{ color: theme.secondary, fontWeight: "700" }}>Ir a mi tarjeta de clase</Text>
            </Button>
          )}
        </View>
      )}

      {/* Status Simulator (solo demo) */}
      {!live && (
      <View
        style={[
          styles.simBox,
          { backgroundColor: theme.surface, borderColor: theme.line },
        ]}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 7, marginBottom: 10 }}>
          <Info size={15} color={theme.secondary} />
          <Text style={{ fontSize: 13, fontWeight: "700", color: theme.ink }}>
            Simular estado (Demo)
          </Text>
        </View>
        <View style={styles.simGrid}>
          {(
            [
              ["active", "Activo"],
              ["pending", "Pendiente"],
              ["expired", "Expirado"],
              ["no_club", "Sin club"],
              ["inactive", "Inactivo"],
              ["rejected", "Rechazado"],
            ] as [CredentialStatus, string][]
          ).map(([k, lbl]) => {
            const selected = user.credentialStatus === k;
            return (
              <Pressable
                key={k}
                onPress={() => setCredentialStatus(k)}
                style={[
                  styles.simBtn,
                  {
                    backgroundColor: selected ? theme.primary : theme.bg,
                    borderColor: selected ? theme.primary : theme.line,
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: 12,
                    fontWeight: "600",
                    color: selected ? theme.primaryInk : theme.ink,
                  }}
                >
                  {lbl}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      )}

      <View
        style={[
          styles.disclaimer,
          { backgroundColor: theme.surface, borderColor: theme.line },
        ]}
      >
        <ShieldAlert size={15} color={theme.secondary} />
        <Text style={{ flex: 1, fontSize: 12, color: theme.muted, lineHeight: 18 }}>
          <Text style={{ fontWeight: "700", color: theme.ink }}>Simulación demostrativa: </Text>
          este QR utiliza identificadores ficticios sin datos sensibles.
        </Text>
      </View>

      <Button fullWidth variant="secondary" onPress={() => navigate("attendance")}>
        <CalendarCheck size={15} color={theme.ink} />
        <Text style={{ color: theme.ink, fontWeight: "600" }}>Ver mi historial de asistencia</Text>
      </Button>

      {/* Fullscreen QR Modal */}
      <Modal
        visible={fullscreen}
        animationType="fade"
        onRequestClose={() => setFullscreen(false)}
      >
        <View style={styles.fullModal}>
          <Pressable
            onPress={() => setFullscreen(false)}
            accessibilityLabel="Cerrar pantalla completa"
            style={styles.fullClose}
          >
            <X size={22} color="#F7F8F5" />
          </Pressable>
          <View style={[styles.statusPill, { backgroundColor: meta.bg }]}>
            <Text style={{ fontSize: 11, fontWeight: "700", color: meta.fg }}>{meta.label}</Text>
          </View>
          <Text style={styles.fullName}>{user.fullName}</Text>
          <Text style={styles.fullSub}>
            {user.clubName} · {user.uniqueCode}
          </Text>
          <View style={styles.fullQrBox}>
            <View style={{ opacity: isActive ? 1 : 0.32 }}>
              <QrSvg matrix={matrix} size={244} color={isActive ? "#102C36" : "#5F7177"} />
            </View>
            <Text style={[styles.payloadText, { marginTop: 10 }]}>{payload}</Text>
          </View>
          <Text style={styles.fullTimer}>
            Nuevo código en 00:{String(secondsLeft).padStart(2, "0")}
          </Text>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 16, paddingBottom: 32 },
  wallet: { backgroundColor: "#102C36", borderRadius: 20, overflow: "hidden" },
  walletTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(247,248,245,0.14)",
  },
  brandBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: "rgba(239,196,59,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  walletEvent: { color: "#F7F8F5", fontSize: 11.5, fontWeight: "700", letterSpacing: 0.6 },
  walletDates: { color: "rgba(247,248,245,0.65)", fontSize: 10 },
  statusPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  photo: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(247,248,245,0.14)",
    borderWidth: 1,
    borderColor: "rgba(239,196,59,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  photoText: { color: "#F7F8F5", fontSize: 16, fontWeight: "700" },
  roleEyebrow: { color: "#EFC43B", fontSize: 9.5, fontWeight: "700", letterSpacing: 1 },
  userName: { color: "#F7F8F5", fontSize: 20, fontWeight: "700", marginTop: 2 },
  userId: { color: "rgba(247,248,245,0.7)", fontSize: 12 },
  qrPanel: {
    marginTop: 16,
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
  },
  qrFooter: {
    width: "100%",
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 12,
  },
  qrBarTrack: {
    width: "100%",
    height: 4,
    borderRadius: 999,
    backgroundColor: "#EEF1EC",
    marginTop: 8,
    overflow: "hidden",
  },
  qrBarFill: { height: "100%", backgroundColor: "#173D32" },
  payloadText: { fontSize: 10, color: "#5F7177", marginTop: 6, fontWeight: "600" },
  metaGrid: { flexDirection: "row", flexWrap: "wrap", marginTop: 16, gap: 12 },
  metaCell: { width: "47%" },
  metaLbl: { color: "rgba(247,248,245,0.55)", fontSize: 9.5, fontWeight: "700", letterSpacing: 0.8 },
  metaVal: { color: "#F7F8F5", fontSize: 13, fontWeight: "600", marginTop: 2 },
  churchWrap: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(247,248,245,0.14)",
  },
  statusNoteBox: { backgroundColor: "rgba(0,0,0,0.2)", paddingHorizontal: 18, paddingVertical: 11 },
  statusNoteText: { color: "rgba(247,248,245,0.78)", fontSize: 11.5 },
  simBox: { borderRadius: 16, borderWidth: 1, padding: 14 },
  simGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  simBtn: {
    width: "48.4%",
    minHeight: 40,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  disclaimer: {
    flexDirection: "row",
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    padding: 13,
  },
  fullModal: {
    flex: 1,
    backgroundColor: "#102C36",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  fullClose: {
    position: "absolute",
    top: 52,
    right: 22,
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: "rgba(247,248,245,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  fullName: { color: "#F7F8F5", fontSize: 22, fontWeight: "700", marginTop: 12 },
  fullSub: { color: "rgba(247,248,245,0.72)", fontSize: 13, marginTop: 2 },
  fullQrBox: {
    marginTop: 22,
    backgroundColor: "#FFFFFF",
    padding: 18,
    borderRadius: 20,
    alignItems: "center",
  },
  fullTimer: { color: "#EFC43B", fontSize: 14, fontWeight: "600", marginTop: 18 },
});
