import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Check, ImageOff, RotateCcw, UserCheck, UserX, X } from "lucide-react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useAppState } from "../../state/AppState";
import { PageHeader } from "../../components/ui";
import { ClassBadge } from "../../components/ClassBadge";
import { classById, previousClasses } from "../../data/clasesProgresivas";
import { classService } from "../../services/classService";
import {
  friendlyMembershipError,
  membershipService,
  needsReview,
  type MembershipStatus,
  type RosterMember,
} from "../../services/membershipService";
import { useSocialCtx } from "../../state/socialNav";
import { ageFrom } from "../../services/authService";

const MEMBERSHIP_LABEL: Record<MembershipStatus, { text: string; color: string }> = {
  none: { text: "Sin club", color: "#6B7480" },
  pending: { text: "Solicitud pendiente", color: "#B26A00" },
  active: { text: "Activo", color: "#2E7D32" },
  rejected: { text: "Rechazado", color: "#C62828" },
  inactive: { text: "Inactivo", color: "#6B7480" },
};

const CLASS_LABEL: Record<string, string> = {
  pendiente: "Evidencia por revisar",
  "sin-evidencia": "Aún no sube evidencia",
  aprobada: "Clase aprobada",
  rechazada: "Evidencia rechazada",
};

/** Cuántas solicitudes o evidencias tiene el director por revisar. */
export function usePendingRequestCount() {
  const ctx = useSocialCtx();
  const [n, setN] = useState(0);
  useEffect(() => {
    const load = () =>
      membershipService
        .roster(ctx.live)
        .then((l) => setN(l.filter(needsReview).length))
        .catch(() => setN(0));
    load();
    return membershipService.onChange(load);
  }, [ctx.live]);
  return n;
}

/** Director: solicitudes para entrar al club (con la evidencia de la clase) y miembros. */
export function ClubRequestsScreen() {
  const { theme, user, notify } = useAppState();
  const ctx = useSocialCtx();
  const [list, setList] = useState<RosterMember[] | null>(null);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"requests" | "members">("requests");
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [preview, setPreview] = useState<string | null>(null);

  const load = useCallback(() => {
    membershipService
      .roster(ctx.live)
      .then((l) => (setList(l), setError("")))
      .catch((e) => setError(friendlyMembershipError(e)));
  }, [ctx.live]);

  useEffect(() => {
    load();
    const offA = membershipService.onChange(load);
    const offB = classService.onChange(load);
    return () => {
      offA();
      offB();
    };
  }, [load]);

  const requests = useMemo(() => (list ?? []).filter(needsReview), [list]);
  const members = useMemo(() => (list ?? []).filter((m) => !needsReview(m)), [list]);

  const act = async (id: string, fn: () => Promise<void>, ok: string) => {
    setBusyId(id);
    try {
      await fn();
      notify(ok);
    } catch (e) {
      notify(friendlyMembershipError(e));
    } finally {
      setBusyId(null);
    }
  };

  const shown = tab === "requests" ? requests : members;

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      <PageHeader title="Solicitudes del club" subtitle={user.clubName} back />

      <View style={[styles.segment, { backgroundColor: theme.surface, borderColor: theme.line }]}>
        {(
          [
            ["requests", `Solicitudes${requests.length ? ` (${requests.length})` : ""}`],
            ["members", `Miembros (${members.length})`],
          ] as const
        ).map(([k, label]) => (
          <Pressable
            key={k}
            onPress={() => setTab(k)}
            style={[styles.segBtn, tab === k && { backgroundColor: theme.primary }]}
          >
            <Text style={{ fontWeight: "700", fontSize: 13, color: tab === k ? theme.primaryInk : theme.ink }}>{label}</Text>
          </Pressable>
        ))}
      </View>

      {tab === "requests" && (
        <Text style={{ color: theme.muted, fontSize: 12.5, lineHeight: 18 }}>
          Revisa la tarjeta o el certificado de la clase anterior. Al aprobar, la persona queda como miembro
          activo y su QR se habilita.
        </Text>
      )}

      {!ctx.live && (
        <Pressable onPress={() => membershipService.resetDemo()} style={{ flexDirection: "row", gap: 6, alignItems: "center" }}>
          <RotateCcw size={13} color={theme.secondary} />
          <Text style={{ color: theme.secondary, fontSize: 12, fontWeight: "700" }}>Demo: reiniciar solicitudes de ejemplo</Text>
        </Pressable>
      )}

      {error ? <Text style={{ color: theme.danger, fontSize: 13 }}>{error}</Text> : null}
      {!list && !error && <ActivityIndicator color={theme.secondary} />}
      {list && shown.length === 0 && (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line, alignItems: "center" }]}>
          <UserCheck size={22} color={theme.muted} />
          <Text style={{ color: theme.muted, fontSize: 13 }}>
            {tab === "requests" ? "No hay solicitudes pendientes." : "Todavía no hay miembros aprobados."}
          </Text>
        </View>
      )}

      {shown.map((m, i) => (
        <Animated.View key={m.id} entering={FadeInDown.delay(i * 40).duration(200)}>
          <MemberCard
            m={m}
            busy={busyId === m.id}
            reviewing={tab === "requests"}
            rejecting={rejecting === m.id}
            note={note}
            onNote={setNote}
            onPreview={setPreview}
            onApprove={() => act(m.id, () => membershipService.review(ctx.live, m.id, true), `${m.fullName} aprobado · QR activo`)}
            onStartReject={() => {
              setNote("");
              setRejecting(m.id);
            }}
            onCancelReject={() => setRejecting(null)}
            onReject={() =>
              act(m.id, async () => {
                await membershipService.review(ctx.live, m.id, false, note);
                setRejecting(null);
              }, "Solicitud rechazada")
            }
            onToggleActive={() =>
              act(
                m.id,
                () => membershipService.setActive(ctx.live, m.id, m.membership !== "active"),
                m.membership === "active" ? "Marcado como inactivo" : "Marcado como activo",
              )
            }
          />
        </Animated.View>
      ))}

      <Modal visible={!!preview} transparent animationType="fade" onRequestClose={() => setPreview(null)}>
        <Pressable style={styles.modalBg} onPress={() => setPreview(null)}>
          {preview ? <Image source={{ uri: preview }} style={styles.modalImg} resizeMode="contain" /> : null}
          <View style={styles.modalClose}>
            <X size={20} color="#FFFFFF" />
          </View>
        </Pressable>
      </Modal>
    </ScrollView>
  );
}

function MemberCard({
  m,
  busy,
  reviewing,
  rejecting,
  note,
  onNote,
  onPreview,
  onApprove,
  onStartReject,
  onCancelReject,
  onReject,
  onToggleActive,
}: {
  m: RosterMember;
  busy: boolean;
  reviewing: boolean;
  rejecting: boolean;
  note: string;
  onNote: (s: string) => void;
  onPreview: (uri: string) => void;
  onApprove: () => void;
  onStartReject: () => void;
  onCancelReject: () => void;
  onReject: () => void;
  onToggleActive: () => void;
}) {
  const { theme } = useAppState();
  const ctx = useSocialCtx();
  const cls = classById(m.classId);
  const [urls, setUrls] = useState<string[]>([]);
  const status = MEMBERSHIP_LABEL[m.membership];
  const age = m.birthDate ? ageFrom(m.birthDate) : null;

  useEffect(() => {
    let alive = true;
    Promise.all(m.evidence.map((e) => classService.evidenceUrl(ctx, e))).then(
      (u) => alive && setUrls(u.filter(Boolean) as string[]),
    );
    return () => {
      alive = false;
    };
  }, [m.evidence, ctx]);

  const needsEvidence = cls ? previousClasses(cls.id).length > 0 : false;

  return (
    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line }]}>
      <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
        {cls ? <ClassBadge cls={cls} size={40} /> : <View style={[styles.noClass, { borderColor: theme.line }]} />}
        <View style={{ flex: 1 }}>
          <Text style={{ color: theme.ink, fontWeight: "800", fontSize: 15 }}>{m.fullName}</Text>
          <Text style={{ color: theme.muted, fontSize: 12 }}>
            {m.uniqueCode} · {m.category}
            {age !== null ? ` · ${age} años` : ""}
          </Text>
          <Text style={{ color: status.color, fontSize: 12, fontWeight: "800", marginTop: 2 }}>{status.text}</Text>
        </View>
      </View>

      {cls && (
        <View style={[styles.classRow, { backgroundColor: cls.soft }]}>
          <Text style={{ color: theme.ink, fontSize: 12.5, flex: 1 }}>
            Clase <Text style={{ fontWeight: "800" }}>{cls.name}</Text>
            {needsEvidence && m.classStatus ? ` · ${CLASS_LABEL[m.classStatus] ?? m.classStatus}` : ""}
          </Text>
        </View>
      )}

      {reviewing && needsEvidence && (
        <View style={{ gap: 6 }}>
          <Text style={{ color: theme.muted, fontSize: 12 }}>
            Evidencia de {previousClasses(cls!.id).slice(-1)[0].name}:
          </Text>
          {urls.length > 0 ? (
            <View style={{ flexDirection: "row", gap: 10, flexWrap: "wrap" }}>
              {urls.map((u, i) => (
                <Pressable key={`${u}-${i}`} onPress={() => onPreview(u)}>
                  <Image source={{ uri: u }} style={[styles.thumb, { borderColor: theme.line }]} />
                  <Text style={{ fontSize: 10.5, color: theme.muted, textAlign: "center" }}>
                    {m.evidence[i]?.kind === "certificado" ? "Certificado" : "Tarjeta"}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : (
            <View style={{ flexDirection: "row", gap: 6, alignItems: "center" }}>
              <ImageOff size={14} color={theme.muted} />
              <Text style={{ color: theme.muted, fontSize: 12 }}>
                {m.classStatus === "sin-evidencia"
                  ? "No ha subido fotos. Puedes aprobarlo como miembro; su QR seguirá pendiente hasta que suba la evidencia y la apruebes."
                  : "Sin fotos para mostrar."}
              </Text>
            </View>
          )}
        </View>
      )}

      {m.note && m.membership === "rejected" ? (
        <Text style={{ color: theme.muted, fontSize: 12 }}>Motivo: {m.note}</Text>
      ) : null}

      {reviewing && !rejecting && (
        <View style={{ flexDirection: "row", gap: 8 }}>
          <Pressable disabled={busy} onPress={onApprove} style={[styles.btn, { backgroundColor: "#2E7D32", flex: 1 }]}>
            {busy ? <ActivityIndicator color="#FFFFFF" /> : <Check size={15} color="#FFFFFF" />}
            <Text style={{ color: "#FFFFFF", fontWeight: "800", fontSize: 13 }}>Aprobar</Text>
          </Pressable>
          <Pressable disabled={busy} onPress={onStartReject} style={[styles.btn, { borderColor: theme.danger, borderWidth: 1.5, flex: 1 }]}>
            <UserX size={15} color={theme.danger} />
            <Text style={{ color: theme.danger, fontWeight: "800", fontSize: 13 }}>Rechazar</Text>
          </Pressable>
        </View>
      )}

      {reviewing && rejecting && (
        <View style={{ gap: 8 }}>
          <TextInput
            value={note}
            onChangeText={onNote}
            placeholder="Motivo (opcional): la foto no se lee, falta firma…"
            placeholderTextColor={theme.muted}
            style={[styles.input, { borderColor: theme.line, color: theme.ink, backgroundColor: theme.bg }]}
          />
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Pressable disabled={busy} onPress={onReject} style={[styles.btn, { backgroundColor: theme.danger, flex: 1 }]}>
              {busy ? <ActivityIndicator color="#FFFFFF" /> : <UserX size={15} color="#FFFFFF" />}
              <Text style={{ color: "#FFFFFF", fontWeight: "800", fontSize: 13 }}>Confirmar rechazo</Text>
            </Pressable>
            <Pressable onPress={onCancelReject} style={[styles.btn, { borderColor: theme.line, borderWidth: 1 }]}>
              <Text style={{ color: theme.ink, fontWeight: "700", fontSize: 13 }}>Cancelar</Text>
            </Pressable>
          </View>
        </View>
      )}

      {!reviewing && (m.membership === "active" || m.membership === "inactive") && (
        <Pressable
          disabled={busy}
          onPress={onToggleActive}
          style={[styles.btn, { borderColor: theme.line, borderWidth: 1, alignSelf: "flex-start", paddingHorizontal: 14 }]}
        >
          {busy ? <ActivityIndicator color={theme.secondary} /> : null}
          <Text style={{ color: theme.ink, fontWeight: "700", fontSize: 12.5 }}>
            {m.membership === "active" ? "Marcar como inactivo" : "Reactivar miembro"}
          </Text>
        </Pressable>
      )}
      {!reviewing && m.membership === "rejected" && (
        <Pressable disabled={busy} onPress={onApprove} style={[styles.btn, { borderColor: theme.line, borderWidth: 1, alignSelf: "flex-start", paddingHorizontal: 14 }]}>
          <Text style={{ color: theme.ink, fontWeight: "700", fontSize: 12.5 }}>Aprobar de todos modos</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 18, paddingBottom: 120, gap: 12 },
  segment: { flexDirection: "row", borderWidth: 1, borderRadius: 14, padding: 4, gap: 4 },
  segBtn: { flex: 1, alignItems: "center", paddingVertical: 9, borderRadius: 10 },
  card: { borderWidth: 1, borderRadius: 18, padding: 14, gap: 10 },
  classRow: { borderRadius: 10, paddingHorizontal: 10, paddingVertical: 7, flexDirection: "row" },
  noClass: { width: 40, height: 44, borderRadius: 10, borderWidth: 1, borderStyle: "dashed" },
  thumb: { width: 84, height: 84, borderRadius: 12, borderWidth: 1 },
  btn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 12, paddingVertical: 10 },
  input: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10, fontSize: 13.5 },
  modalBg: { flex: 1, backgroundColor: "rgba(0,0,0,0.88)", alignItems: "center", justifyContent: "center" },
  modalImg: { width: "92%", height: "80%" },
  modalClose: { position: "absolute", top: 48, right: 20, padding: 8 },
});
