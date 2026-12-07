import React, { useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Check, Eye, EyeOff, KeyRound, ShieldCheck } from "lucide-react-native";
import { useAppState } from "../../state/AppState";
import { Button } from "../../components/ui";
import { BottomSheet } from "../../components/BottomSheet";
import { LegalDocumentView } from "../../components/LegalDocumentView";
import { ageFrom, authService, friendlyAuthError, parseBirthDate } from "../../services/authService";

function maskDate(text: string) {
  const digits = text.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

/**
 * Primer ingreso de una cuenta que creó un organizador con contraseña temporal
 * (por ejemplo, el director de un club nuevo). No se puede usar la app hasta
 * cambiar la contraseña, indicar la fecha de nacimiento y aceptar los términos.
 */
export function FirstLoginScreen() {
  const { theme, user, completeAuth, logout } = useAppState();
  const [pass, setPass] = useState("");
  const [pass2, setPass2] = useState("");
  const [show, setShow] = useState(false);
  const [birthText, setBirthText] = useState("");
  const [terms, setTerms] = useState(false);
  const [legal, setLegal] = useState<"terminos" | "privacidad" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const birthIso = parseBirthDate(birthText);
  const age = birthIso ? ageFrom(birthIso) : null;

  const validate = (): string | null => {
    if (pass.length < 8 || !/[A-Za-z]/.test(pass) || !/\d/.test(pass)) {
      return "La contraseña nueva debe tener al menos 8 caracteres, con letras y números.";
    }
    if (pass !== pass2) return "Las dos contraseñas no coinciden.";
    if (!birthIso) return "Escribe tu fecha de nacimiento (DD/MM/AAAA).";
    if (age !== null && age < 16) return "Un director de club debe tener al menos 16 años.";
    if (!terms) return "Debes aceptar los Términos y la Política de Privacidad.";
    return null;
  };

  const submit = async () => {
    const msg = validate();
    if (msg) {
      setError(msg);
      return;
    }
    setError("");
    setBusy(true);
    try {
      const profile = await authService.finishTempAccount({ password: pass, birthDate: birthIso! });
      completeAuth(profile);
    } catch (e) {
      setError(friendlyAuthError(e));
    } finally {
      setBusy(false);
    }
  };

  const input = [styles.input, { backgroundColor: theme.surface, borderColor: theme.line, color: theme.ink }];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: theme.bg }}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <View style={styles.hero}>
            <View style={styles.heroIcon}>
              <KeyRound size={28} color="#EFC43B" />
            </View>
            <Text style={styles.heroTitle}>Bienvenido, {user.firstName}</Text>
            <Text style={styles.heroText}>
              {user.role === "club_director" && user.clubName && user.clubName !== "Sin club"
                ? `Te nombraron director de ${user.clubName}. `
                : ""}
              Entraste con una contraseña temporal. Crea una contraseña tuya para continuar.
            </Text>
          </View>

          <Text style={[styles.label, { color: theme.ink }]}>Nueva contraseña</Text>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
            <TextInput
              value={pass}
              onChangeText={setPass}
              secureTextEntry={!show}
              autoCapitalize="none"
              autoCorrect={false}
              placeholder="Mínimo 8 caracteres, letras y números"
              placeholderTextColor={theme.muted}
              style={[input, { flex: 1 }]}
            />
            <Pressable onPress={() => setShow((v) => !v)} style={styles.eye} accessibilityLabel={show ? "Ocultar contraseña" : "Mostrar contraseña"}>
              {show ? <EyeOff size={18} color={theme.muted} /> : <Eye size={18} color={theme.muted} />}
            </Pressable>
          </View>
          <TextInput
            value={pass2}
            onChangeText={setPass2}
            secureTextEntry={!show}
            autoCapitalize="none"
            autoCorrect={false}
            placeholder="Repite la contraseña"
            placeholderTextColor={theme.muted}
            style={input}
          />

          <Text style={[styles.label, { color: theme.ink, marginTop: 6 }]}>Fecha de nacimiento</Text>
          <TextInput
            value={birthText}
            onChangeText={(t) => setBirthText(maskDate(t))}
            keyboardType="number-pad"
            placeholder="DD/MM/AAAA"
            placeholderTextColor={theme.muted}
            maxLength={10}
            style={input}
          />
          {age !== null && <Text style={{ fontSize: 12, color: theme.muted }}>{age} años</Text>}

          <Pressable onPress={() => setTerms((v) => !v)} style={styles.checkRow} accessibilityRole="checkbox" accessibilityState={{ checked: terms }}>
            <View style={[styles.box, { borderColor: terms ? theme.secondary : theme.line, backgroundColor: terms ? theme.secondary : theme.surface }]}>
              {terms && <Check size={14} color="#fff" />}
            </View>
            <Text style={{ flex: 1, fontSize: 13, color: theme.ink, lineHeight: 19 }}>
              He leído y acepto los{" "}
              <Text onPress={() => setLegal("terminos")} style={{ color: theme.secondary, fontWeight: "700", textDecorationLine: "underline" }}>
                Términos y Condiciones
              </Text>{" "}
              y la{" "}
              <Text onPress={() => setLegal("privacidad")} style={{ color: theme.secondary, fontWeight: "700", textDecorationLine: "underline" }}>
                Política de Privacidad
              </Text>
              .
            </Text>
          </Pressable>

          {!!error && <Text style={{ color: theme.danger, fontSize: 13, lineHeight: 18 }}>{error}</Text>}

          <Button fullWidth disabled={busy} onPress={submit}>
            {busy ? (
              <ActivityIndicator color={theme.primaryInk} />
            ) : (
              <>
                <ShieldCheck size={16} color={theme.primaryInk} />
                <Text style={{ color: theme.primaryInk, fontWeight: "700" }}>Guardar y entrar</Text>
              </>
            )}
          </Button>
          <Button fullWidth variant="secondary" onPress={logout}>
            Cerrar sesión
          </Button>
        </ScrollView>
      </KeyboardAvoidingView>

      <BottomSheet
        open={legal !== null}
        onClose={() => setLegal(null)}
        title={legal === "privacidad" ? "Política de Privacidad" : "Términos y Condiciones"}
      >
        {legal && <LegalDocumentView slug={legal} />}
      </BottomSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 20, gap: 10, paddingBottom: 40 },
  hero: { backgroundColor: "#102C36", borderRadius: 20, padding: 20, gap: 8, alignItems: "center", marginBottom: 6 },
  heroIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: "rgba(239,196,59,0.14)", alignItems: "center", justifyContent: "center" },
  heroTitle: { color: "#F7F8F5", fontSize: 20, fontWeight: "800", textAlign: "center" },
  heroText: { color: "rgba(247,248,245,0.78)", fontSize: 13.5, lineHeight: 19, textAlign: "center" },
  label: { fontSize: 13, fontWeight: "700" },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 12, paddingHorizontal: 13, fontSize: 14 },
  eye: { width: 40, height: 48, alignItems: "center", justifyContent: "center" },
  checkRow: { flexDirection: "row", gap: 10, alignItems: "flex-start", marginTop: 6 },
  box: { width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, alignItems: "center", justifyContent: "center", marginTop: 1 },
});
