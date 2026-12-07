import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  Clock,
  CloudOff,
  Keyboard,
  QrCode,
  UserCheck,
  WifiOff,
  X,
  XCircle,
} from "lucide-react-native";
import { useAppState } from "../../state/AppState";
import { isSupabaseConfigured } from "../../services/supabase";
import { DEMO_DIRECTOR_CODE } from "../../services/camporeeRosterService";
import { phaseLabel } from "../../services/camporeePhase";
import { camporeeModeService } from "../../services/camporeeModeService";
import { BottomSheet } from "../../components/BottomSheet";
import { ScannerLaser } from "../../components/Motion";
import { Button, SearchInput } from "../../components/ui";

type ScanStatus = "idle" | "success" | "duplicate" | "invalid" | "expired" | "offline_error";

export function ScannerScreen() {
  const {
    theme,
    user,
    role,
    roster,
    specialties,
    validateAttendanceForParticipant,
    validateSpecialtyAttendanceByQr,
    goBack,
    navigate,
    notify,
    offlineMode,
    camporee,
    camporeePhase,
    participatingClubIds,
    registrations,
  } = useAppState();
  const campLive = camporeePhase.phase === "live";
  const closedReason =
    camporeePhase.phase === "none"
      ? "No hay ningún camporee anunciado"
      : camporeePhase.phase === "upcoming"
        ? `${camporee.name} todavía no empieza (${phaseLabel(camporeePhase, camporee.datesLabel).toLowerCase()})`
        : `${camporee.name} ya terminó`;
  const [scanState, setScanState] = useState<ScanStatus>("idle");
  const [mode, setMode] = useState<"gate" | "entry" | "exit" | "specialty">(role === "organizer" ? "gate" : "entry");
  // Puerta del camporee: "llega" activa el modo camporee de la persona, "se va" lo apaga.
  const [gateIn, setGateIn] = useState(true);
  const [lastPerson, setLastPerson] = useState<{ name: string; code: string; club?: string } | null>(
    null,
  );
  const [sessionCount, setSessionCount] = useState(0);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualQuery, setManualQuery] = useState("");

  // Scope roster for Director strictly to their own club
  const scopedRoster =
    role === "club_director" ? roster.filter((r) => r.clubId === user.clubId) : roster;
  const enrolledSpecialties = specialties.filter((s) => s.enrolled && s.enrollment);

  const reject = (name: string, code: string) => {
    setScanState("invalid");
    setLastPerson({ name, code });
    notify(name);
  };

  const runGate = (code: string) => {
    // La puerta solo abre durante las fechas del camporee anunciado.
    if (gateIn && !campLive) return reject(closedReason, code);
    const person = roster.find(
      (r) => r.code.toUpperCase() === code.trim().toUpperCase() || r.name.toLowerCase() === code.trim().toLowerCase(),
    );
    const live = isSupabaseConfigured && !user.isDemoAccount;
    const isDemoDirector = code.trim().toUpperCase() === DEMO_DIRECTOR_CODE;
    if (!live && !person && !isDemoDirector) {
      setScanState("invalid");
      setLastPerson({ name: "Credencial no reconocida", code });
      return;
    }
    // Demo: solo entran los clubes con la inscripción aprobada (la base de datos lo exige en cuentas reales).
    const clubId = isDemoDirector ? "cl-leones" : person?.clubId;
    if (!live && gateIn && clubId && clubId !== "cl-staff" && !participatingClubIds.includes(clubId)) {
      const clubName = person?.club ?? registrations.find((r) => r.clubId === clubId)?.clubName ?? "Su club";
      return reject(`${clubName} no está inscrito en este camporee`, code);
    }
    camporeeModeService
      .setPresence({ live, code: person?.code ?? code, camporeeId: camporee.id, title: camporee.name, inCamp: gateIn })
      .then((r) => {
        const name = r.name ?? person?.name ?? code;
        setScanState("success");
        setSessionCount((c) => c + r.count);
        if (r.group) {
          // QR de director: entra o sale todo el grupo inscrito del club.
          const others = r.count - 1;
          const skipped = r.skipped.length ? ` · no entraron (QR inactivo): ${r.skipped.join(", ")}` : "";
          setLastPerson({
            name: `${r.club ?? "Club"} · ${r.count} persona${r.count === 1 ? "" : "s"}`,
            code: person?.code ?? code,
            club: `Director ${name} + ${others} inscrito${others === 1 ? "" : "s"}${skipped}`,
          });
          notify(
            gateIn
              ? `Entró el grupo de ${r.club ?? name}: ${r.count} persona${r.count === 1 ? "" : "s"}${r.skipped.length ? ` (${r.skipped.length} sin QR activo)` : ""}`
              : `Salió el grupo de ${r.club ?? name}: ${r.count} persona${r.count === 1 ? "" : "s"}`,
          );
          return;
        }
        setLastPerson({ name, code: person?.code ?? code, club: gateIn ? "Modo camporee activado" : "Salió del camporee" });
        notify(gateIn ? `${name} entró al camporee` : `${name} salió del camporee`);
      })
      .catch((e: { message?: string }) => {
        setScanState("invalid");
        setLastPerson({ name: e?.message || "No se pudo registrar", code });
        notify(e?.message || "No se pudo registrar en la puerta");
      });
  };

  const runValidation = (code: string) => {
    if (mode === "gate") return runGate(code);
    // La asistencia a eventos del camporee solo existe mientras el camporee está en curso
    // (el director sí puede pasar lista en las reuniones de su club cualquier día).
    if (role === "organizer" && (mode === "entry" || mode === "exit") && !campLive) return reject(closedReason, code);
    const upper = code.trim().toUpperCase();
    // Auto-detecta QR de especialidad (SP-... o CAMPODEX:SP|...) o modo especialidad activo
    if (
      mode === "specialty" ||
      upper.startsWith("SP-") ||
      upper.startsWith("CAMPODEX:SP|")
    ) {
      const spRes = validateSpecialtyAttendanceByQr(code);
      if (spRes.status === "success") {
        setScanState("success");
        setSessionCount((c) => c + 1);
        setLastPerson({
          name: `${spRes.participantName || "Participante"} · ${spRes.specialtyName || "Especialidad"}`,
          code: spRes.qrCode || code,
          club: "Asistencia especialidad",
        });
      } else if (spRes.status === "duplicate") {
        setScanState("duplicate");
        setLastPerson({
          name: `${spRes.participantName || "Participante"} · ${spRes.specialtyName || "Especialidad"}`,
          code: spRes.qrCode || code,
          club: "Ya validada",
        });
        notify("Asistencia de especialidad ya registrada");
      } else if (spRes.status === "queued_offline") {
        setScanState("offline_error");
        setLastPerson({
          name: `${spRes.participantName || "Participante"} · ${spRes.specialtyName || "Especialidad"}`,
          code: spRes.qrCode || code,
          club: "Cola offline",
        });
        notify("Sin conexión · Asistencia de especialidad en cola");
      } else {
        setScanState("invalid");
        setLastPerson({ name: "QR de especialidad no reconocido", code });
        notify("QR de especialidad inválido o sin permiso");
      }
      return;
    }

    const person = roster.find(
      (r) =>
        r.code.toUpperCase() === code.toUpperCase() ||
        r.name.toLowerCase() === code.toLowerCase(),
    );
    const res = validateAttendanceForParticipant(code, 204, mode);
    if (res.status === "success") {
      setScanState("success");
      setSessionCount((c) => c + 1);
      setLastPerson({
        name: res.participantName || "Participante",
        code: person?.code || code,
        club: person?.club,
      });
      notify(`Asistencia (${mode === "entry" ? "entrada" : "salida"}) validada: ${res.participantName}`);
    } else if (res.status === "queued_offline") {
      setScanState("offline_error");
      setLastPerson({
        name: res.participantName || "Participante",
        code: person?.code || code,
        club: person?.club,
      });
      notify("Sin conexión · Registro guardado en cola offline");
    } else if (res.status === "duplicate") {
      setScanState("duplicate");
      setLastPerson({
        name: res.participantName || "Participante",
        code: person?.code || code,
        club: person?.club,
      });
      notify("Registro duplicado bloqueado");
    } else if (res.status === "expired") {
      setScanState("expired");
      setLastPerson({
        name: res.participantName || "Credencial expirada",
        code: person?.code || code,
        club: person?.club,
      });
      notify("Credencial expirada · Requiere renovación");
    } else {
      setScanState("invalid");
      setLastPerson({ name: "Credencial no reconocida o fuera de alcance", code });
      notify("Credencial inválida o sin permiso");
    }
  };

  const scanNext = () => {
    if (mode === "specialty") {
      const pendingSp = enrolledSpecialties.find((s) => !s.enrollment?.attendanceValidated);
      if (pendingSp?.enrollment?.qrPayload) {
        return runValidation(pendingSp.enrollment.qrPayload);
      }
      const firstSp = enrolledSpecialties[0];
      if (firstSp?.enrollment?.qrPayload) {
        return runValidation(firstSp.enrollment.qrPayload);
      }
      return runValidation("SP-ERR-0000");
    }
    const daniel = scopedRoster.find((r) => r.code === "GM-2027-0842");
    if (daniel && !daniel.checkedIn) return runValidation(daniel.code);
    const pending = scopedRoster.find((r) => !r.checkedIn && r.credentialStatus !== "expired");
    if (pending) return runValidation(pending.code);
    runValidation("GM-2027-0842");
  };

  const manualList = scopedRoster.filter(
    (p) =>
      p.name.toLowerCase().includes(manualQuery.toLowerCase()) ||
      p.code.toLowerCase().includes(manualQuery.toLowerCase()) ||
      p.club.toLowerCase().includes(manualQuery.toLowerCase()),
  );

  const frameBorder =
    scanState === "success"
      ? "#4D947E"
      : scanState === "duplicate" || scanState === "expired"
        ? "#EFC43B"
        : scanState === "invalid" || scanState === "offline_error"
          ? "#E66060"
          : "#EFC43B";

  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.head}>
        <Pressable onPress={goBack} style={styles.closeBtn} accessibilityLabel="Cerrar escáner">
          <X size={20} color="#F7F8F5" />
        </Pressable>
        <View style={{ alignItems: "center" }}>
          <Text style={{ color: "#F7F8F5", fontSize: 15, fontWeight: "700" }}>
            {role === "club_director" ? `Escáner · ${user.clubName}` : "Escáner CampID"}
          </Text>
          <Text style={{ color: "rgba(247,248,245,0.62)", fontSize: 11 }}>
            {role === "club_director" ? "Actividad interna del club" : "Control oficial"} · {sessionCount} validados
          </Text>
        </View>
        <View style={styles.offPill}>
          <CloudOff size={12} color="#EFC43B" />
          <Text style={{ color: "#EFC43B", fontSize: 11, fontWeight: "700" }}>
            {offlineMode ? "Cola" : "Listo"}
          </Text>
        </View>
      </View>

      <Pressable onPress={() => navigate("honor-award")} style={styles.awardLink} accessibilityRole="button">
        <Award size={14} color="#EFC43B" />
        <Text style={{ color: "#EFC43B", fontSize: 12.5, fontWeight: "800" }}>Aprobar especialidades con firma →</Text>
      </Pressable>

      {/* Entry / Exit / Specialty QR Switcher */}
      <View style={styles.modeRow}>
        {(role === "organizer"
          ? ([
              ["gate", "Puerta"],
              ["entry", "Entrada"],
              ["exit", "Salida"],
              ["specialty", "Especialidad"],
            ] as const)
          : ([
              ["entry", "Control de entrada"],
              ["exit", "Control de salida"],
            ] as const)
        ).map(([k, lbl]) => {
          const active = mode === k;
          return (
            <Pressable
              key={k}
              onPress={() => {
                setMode(k);
                setScanState("idle");
              }}
              style={[
                styles.modeBtn,
                active && { backgroundColor: "rgba(239,196,59,0.2)", borderColor: "#EFC43B" },
              ]}
            >
              <Text style={{ fontSize: 11.5, fontWeight: "700", color: active ? "#EFC43B" : "rgba(247,248,245,0.65)" }}>
                {lbl}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {mode === "gate" && (
        <View style={{ gap: 6, marginTop: 8 }}>
          <View style={styles.modeRow}>
            {([
              [true, "Llega al camporee"],
              [false, "Se va del camporee"],
            ] as const).map(([v, lbl]) => (
              <Pressable
                key={lbl}
                onPress={() => {
                  setGateIn(v);
                  setScanState("idle");
                }}
                style={[styles.modeBtn, gateIn === v && { backgroundColor: "rgba(239,196,59,0.2)", borderColor: "#EFC43B" }]}
              >
                <Text style={{ fontSize: 11.5, fontWeight: "700", color: gateIn === v ? "#EFC43B" : "rgba(247,248,245,0.65)" }}>{lbl}</Text>
              </Pressable>
            ))}
          </View>
          {!campLive && (
            <Text style={{ fontSize: 12, color: "#EFC43B", textAlign: "center", fontWeight: "700" }}>
              Puerta cerrada: {closedReason}. Solo se puede marcar la salida.
            </Text>
          )}
          <Text style={{ fontSize: 11.5, color: "rgba(247,248,245,0.6)", textAlign: "center" }}>
            {gateIn
              ? "Escanea el QR del director: entra con todos los inscritos de su club. También puedes escanear a alguien suelto."
              : "Escanea el QR del director para que salga todo su grupo, o el de una persona sola."}
          </Text>
        </View>
      )}

      <View style={styles.center}>
        <View style={[styles.frame, { borderColor: frameBorder }]}>
          {scanState === "idle" && (
            <>
              <QrCode size={60} color="rgba(247,248,245,0.2)" />
              <ScannerLaser />
            </>
          )}
          {scanState === "success" && (
            <View style={{ alignItems: "center", gap: 6 }}>
              <CheckCircle2 size={50} color="#4D947E" />
              <Text style={{ color: "#F7F8F5", fontSize: 15.5, fontWeight: "700" }}>
                Validación exitosa
              </Text>
            </View>
          )}
          {scanState === "duplicate" && (
            <View style={{ alignItems: "center", gap: 6 }}>
              <AlertTriangle size={50} color="#EFC43B" />
              <Text style={{ color: "#EFC43B", fontSize: 15.5, fontWeight: "700" }}>
                Registro duplicado
              </Text>
            </View>
          )}
          {scanState === "expired" && (
            <View style={{ alignItems: "center", gap: 6 }}>
              <Clock size={50} color="#EFC43B" />
              <Text style={{ color: "#EFC43B", fontSize: 15.5, fontWeight: "700" }}>
                Credencial expirada
              </Text>
            </View>
          )}
          {scanState === "invalid" && (
            <View style={{ alignItems: "center", gap: 6 }}>
              <XCircle size={50} color="#E66060" />
              <Text style={{ color: "#E66060", fontSize: 15.5, fontWeight: "700" }}>
                {mode === "gate" && lastPerson?.name !== "Credencial no reconocida" ? "No puede entrar" : "Credencial inválida"}
              </Text>
            </View>
          )}
          {scanState === "offline_error" && (
            <View style={{ alignItems: "center", gap: 6, paddingHorizontal: 16 }}>
              <WifiOff size={50} color="#E66060" />
              <Text style={{ color: "#E66060", fontSize: 15.5, fontWeight: "700" }}>
                Sin conexión
              </Text>
              <Text style={{ color: "rgba(247,248,245,0.68)", fontSize: 12, textAlign: "center" }}>
                Registro guardado en cola local (pendiente de sincronización)
              </Text>
            </View>
          )}
        </View>

        {lastPerson && (
          <View style={styles.lastCard}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: "#F7F8F5", fontSize: 14, fontWeight: "700" }}>
                {lastPerson.name}
              </Text>
              <Text style={{ color: "rgba(247,248,245,0.68)", fontSize: 11.5 }}>
                {lastPerson.code} {lastPerson.club ? `· ${lastPerson.club}` : ""}
              </Text>
            </View>
            <Text style={{ color: "#EFC43B", fontSize: 10.5, fontWeight: "700" }}>
              {scanState === "success"
                ? "REGISTRADO"
                : scanState === "duplicate"
                  ? "DUPLICADO"
                  : scanState === "expired"
                    ? "EXPIRADA"
                    : scanState === "offline_error"
                      ? "EN COLA"
                      : "RECHAZADO"}
            </Text>
          </View>
        )}
      </View>

      <View style={{ gap: 10 }}>
        <Button fullWidth variant="accent" onPress={scanNext}>
          <QrCode size={16} color="#102C36" />
          <Text style={{ color: "#102C36", fontWeight: "700" }}>
            {mode === "specialty"
              ? "Escanear QR de especialidad"
              : scanState === "idle"
                ? "Simular escaneo (Daniel Martínez)"
                : "Escanear siguiente participante"}
          </Text>
        </Button>

        {/* Demo State Testers */}
        <View style={{ flexDirection: "row", gap: 6 }}>
          <Pressable onPress={() => runValidation("DIR-2027-0115")} style={styles.simMini}>
            <Text style={{ color: "#EFC43B", fontSize: 10.5, fontWeight: "600" }}>Duplicado</Text>
          </Pressable>
          <Pressable onPress={() => runValidation("EXP-2026-0612")} style={styles.simMini}>
            <Text style={{ color: "#EFC43B", fontSize: 10.5, fontWeight: "600" }}>Expirada</Text>
          </Pressable>
          <Pressable onPress={() => runValidation("ERR-9999")} style={styles.simMini}>
            <Text style={{ color: "#E66060", fontSize: 10.5, fontWeight: "600" }}>Inválida</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setScanState("offline_error");
              notify("Error de red simulado · Cola offline");
            }}
            style={styles.simMini}
          >
            <Text style={{ color: "#F7F8F5", fontSize: 10.5, fontWeight: "600" }}>Sin red</Text>
          </Pressable>
        </View>

        <Pressable onPress={() => setManualOpen(true)} style={styles.manualBtn}>
          <Keyboard size={15} color="#F7F8F5" />
          <Text style={{ color: "#F7F8F5", fontWeight: "600", fontSize: 13 }}>
            Validación manual por nombre o ID
          </Text>
        </Pressable>
      </View>

      <BottomSheet
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        title="Validación manual"
        subtitle={
          role === "club_director"
            ? `Solo miembros de ${user.clubName}`
            : "Busca por nombre, club o código"
        }
      >
        <View style={{ gap: 10 }}>
          <SearchInput
            value={manualQuery}
            onChangeText={setManualQuery}
            placeholder="Ej. Daniel Martínez, GM-2027-0842 o SP-FAID-2027"
          />
          {role === "organizer" && manualQuery.trim().toUpperCase().startsWith("SP-") && (
            <Button
              fullWidth
              onPress={() => {
                runValidation(manualQuery.trim());
                setManualOpen(false);
                setManualQuery("");
              }}
            >
              Validar código QR de especialidad ({manualQuery.trim().toUpperCase()})
            </Button>
          )}
          {role === "organizer" &&
            mode === "specialty" &&
            enrolledSpecialties.map((sp) => (
              <View
                key={`sp-${sp.id}`}
                style={[
                  styles.manRow,
                  { backgroundColor: theme.surface, borderColor: theme.line },
                ]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13.5, fontWeight: "700", color: theme.ink }}>
                    {sp.name}
                  </Text>
                  <Text style={{ fontSize: 11.5, color: theme.muted }}>
                    {sp.enrollment?.qrCode} · {sp.enrollment?.fullName} ({sp.enrollment?.club})
                  </Text>
                </View>
                <Button
                  size="sm"
                  variant={sp.enrollment?.attendanceValidated ? "soft" : "primary"}
                  onPress={() => {
                    if (sp.enrollment?.qrCode) runValidation(sp.enrollment.qrCode);
                    setManualOpen(false);
                  }}
                >
                  {sp.enrollment?.attendanceValidated ? "Validada" : "Validar QR"}
                </Button>
              </View>
            ))}
          {mode !== "specialty" && manualList.map((p) => (
            <View
              key={p.id}
              style={[
                styles.manRow,
                { backgroundColor: theme.surface, borderColor: theme.line },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text style={{ fontSize: 14, fontWeight: "600", color: theme.ink }}>{p.name}</Text>
                <Text style={{ fontSize: 11.5, color: theme.muted }}>
                  {p.code} · {p.club}
                </Text>
              </View>
              <Button
                size="sm"
                variant={p.checkedIn ? "soft" : "primary"}
                onPress={() => {
                  runValidation(p.code);
                  setManualOpen(false);
                }}
              >
                <UserCheck size={14} color={p.checkedIn ? theme.secondary : theme.primaryInk} />
                <Text
                  style={{
                    color: p.checkedIn ? theme.secondary : theme.primaryInk,
                    fontWeight: "600",
                    fontSize: 12,
                  }}
                >
                  {p.checkedIn ? "Validado" : "Validar"}
                </Text>
              </Button>
            </View>
          ))}
        </View>
      </BottomSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  awardLink: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginHorizontal: 20,
    marginBottom: 8,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(239,196,59,0.45)",
  },
  root: {
    flex: 1,
    backgroundColor: "#0B191F",
    padding: 20,
    justifyContent: "space-between",
  },
  head: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(247,248,245,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  offPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    backgroundColor: "rgba(247,248,245,0.1)",
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  modeRow: { flexDirection: "row", gap: 8, marginTop: 10 },
  modeBtn: {
    flex: 1,
    minHeight: 36,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "rgba(247,248,245,0.14)",
    alignItems: "center",
    justifyContent: "center",
  },
  center: { alignItems: "center", gap: 14 },
  frame: {
    width: 214,
    height: 214,
    borderRadius: 22,
    borderWidth: 2,
    backgroundColor: "rgba(16,44,54,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  lastCard: {
    width: "100%",
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(247,248,245,0.08)",
    borderRadius: 14,
    padding: 13,
  },
  simMini: {
    flex: 1,
    minHeight: 38,
    borderRadius: 10,
    backgroundColor: "rgba(247,248,245,0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  manualBtn: {
    minHeight: 44,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "rgba(247,248,245,0.2)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  manRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
  },
});
