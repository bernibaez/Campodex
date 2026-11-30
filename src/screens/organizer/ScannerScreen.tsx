import React, { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  AlertTriangle,
  CheckCircle2,
  CloudOff,
  Keyboard,
  QrCode,
  UserCheck,
  WifiOff,
  X,
  XCircle,
} from "lucide-react-native";
import { useAppState } from "../../state/AppState";
import { BottomSheet } from "../../components/BottomSheet";
import { ScannerLaser } from "../../components/Motion";
import { Button, SearchInput } from "../../components/ui";

type ScanStatus = "idle" | "success" | "duplicate" | "invalid" | "offline_error";

export function ScannerScreen() {
  const { theme, roster, validateAttendanceForParticipant, goBack, notify, offlineMode } =
    useAppState();
  const [scanState, setScanState] = useState<ScanStatus>("idle");
  const [lastPerson, setLastPerson] = useState<{ name: string; code: string; club?: string } | null>(
    null,
  );
  const [sessionCount, setSessionCount] = useState(0);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualQuery, setManualQuery] = useState("");

  const runValidation = (code: string) => {
    const person = roster.find(
      (r) =>
        r.code.toUpperCase() === code.toUpperCase() ||
        r.name.toLowerCase() === code.toLowerCase(),
    );
    const res = validateAttendanceForParticipant(code, 204);
    if (res.status === "success") {
      setScanState("success");
      setSessionCount((c) => c + 1);
      setLastPerson({
        name: res.participantName || "Participante",
        code: person?.code || code,
        club: person?.club,
      });
      notify(`Asistencia validada para ${res.participantName}`);
    } else if (res.status === "duplicate") {
      setScanState("duplicate");
      setLastPerson({
        name: res.participantName || "Participante",
        code: person?.code || code,
        club: person?.club,
      });
      notify("Registro duplicado bloqueado");
    } else {
      setScanState("invalid");
      setLastPerson({ name: "Credencial no reconocida", code });
      notify("Credencial inválida");
    }
  };

  const scanNext = () => {
    const daniel = roster.find((r) => r.code === "GM-2027-0842");
    if (daniel && !daniel.checkedIn) return runValidation(daniel.code);
    const pending = roster.find((r) => !r.checkedIn);
    if (pending) return runValidation(pending.code);
    runValidation("GM-2027-0842");
  };

  const manualList = roster.filter(
    (p) =>
      p.name.toLowerCase().includes(manualQuery.toLowerCase()) ||
      p.code.toLowerCase().includes(manualQuery.toLowerCase()) ||
      p.club.toLowerCase().includes(manualQuery.toLowerCase()),
  );

  const frameBorder =
    scanState === "success"
      ? "#4D947E"
      : scanState === "duplicate"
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
            Escáner QR de asistencia
          </Text>
          <Text style={{ color: "rgba(247,248,245,0.62)", fontSize: 11 }}>
            Simulador nativo · {sessionCount} validados
          </Text>
        </View>
        <View style={styles.offPill}>
          <CloudOff size={12} color="#EFC43B" />
          <Text style={{ color: "#EFC43B", fontSize: 11, fontWeight: "700" }}>
            {offlineMode ? "Cola" : "Listo"}
          </Text>
        </View>
      </View>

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
          {scanState === "invalid" && (
            <View style={{ alignItems: "center", gap: 6 }}>
              <XCircle size={50} color="#E66060" />
              <Text style={{ color: "#E66060", fontSize: 15.5, fontWeight: "700" }}>
                Credencial inválida
              </Text>
            </View>
          )}
          {scanState === "offline_error" && (
            <View style={{ alignItems: "center", gap: 6, paddingHorizontal: 16 }}>
              <WifiOff size={50} color="#E66060" />
              <Text style={{ color: "#E66060", fontSize: 15.5, fontWeight: "700" }}>
                Error de conexión
              </Text>
              <Text style={{ color: "rgba(247,248,245,0.68)", fontSize: 12, textAlign: "center" }}>
                Guardado en cola local offline
              </Text>
            </View>
          )}
        </View>

        {lastPerson && scanState !== "offline_error" && (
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
                  : "RECHAZADO"}
            </Text>
          </View>
        )}
      </View>

      <View style={{ gap: 10 }}>
        <Button fullWidth variant="accent" onPress={scanNext}>
          <QrCode size={16} color="#102C36" />
          <Text style={{ color: "#102C36", fontWeight: "700" }}>
            {scanState === "idle"
              ? "Simular escaneo (Daniel Martínez)"
              : "Escanear siguiente participante"}
          </Text>
        </Button>

        <View style={{ flexDirection: "row", gap: 8 }}>
          <Pressable
            onPress={() => runValidation("GM-2027-0115")}
            style={styles.simMini}
          >
            <Text style={{ color: "#EFC43B", fontSize: 11, fontWeight: "600" }}>Duplicado</Text>
          </Pressable>
          <Pressable
            onPress={() => runValidation("ERR-9999")}
            style={styles.simMini}
          >
            <Text style={{ color: "#E66060", fontSize: 11, fontWeight: "600" }}>Inválida</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              setScanState("offline_error");
              notify("Error de red simulado · Cola offline");
            }}
            style={styles.simMini}
          >
            <Text style={{ color: "#F7F8F5", fontSize: 11, fontWeight: "600" }}>Error red</Text>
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
        subtitle="Busca por nombre, club o código"
      >
        <View style={{ gap: 10 }}>
          <SearchInput
            value={manualQuery}
            onChangeText={setManualQuery}
            placeholder="Ej. Daniel Martínez o GM-2027-0842"
          />
          {manualList.map((p) => (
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
  center: { alignItems: "center", gap: 16 },
  frame: {
    width: 222,
    height: 222,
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
    padding: 14,
  },
  simMini: {
    flex: 1,
    minHeight: 40,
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
