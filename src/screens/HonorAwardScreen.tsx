import React, { useMemo, useState } from "react";
import { ActivityIndicator, Image, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import { BadgeCheck, Camera, Check, ImagePlus, PenLine, QrCode, RotateCcw, UserRound } from "lucide-react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useAppState } from "../state/AppState";
import { demoProfilesByRole } from "../data";
import { Button, PageHeader, SearchInput } from "../components/ui";
import { SignaturePad } from "../components/SignaturePad";
import { hasPermission, createAuthContext } from "../permissions";
import { isSupabaseConfigured } from "../services/supabase";
import { adminService, friendlyAdminError } from "../services/adminService";
import { honorCatalog, honorService, useMemberHonors } from "../services/honorService";

interface Target {
  profileId: string;
  name: string;
  code: string;
  clubId: string | null;
  clubName: string;
}

/** Saca el código único del QR de la credencial ("CC-DEMO|GM-2027-0842|T…|V…") o lo toma tal cual. */
export function codeFromQr(data: string): string {
  const parts = data.trim().split("|");
  return (parts.length > 1 && /^CC-/i.test(parts[0]) ? parts[1] : parts[0]).trim().toUpperCase();
}

const normalize = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/**
 * Aprobar especialidades (director de club u organizador): se lee el QR del acampante,
 * se eligen las especialidades y se firma. El acampante nunca puede hacerlo por sí mismo.
 */
export function HonorAwardScreen() {
  const { theme, user, role, roster, notify } = useAppState();
  const live = isSupabaseConfigured && !user.isDemoAccount;
  const ctx = useMemo(() => createAuthContext(user, role), [user, role]);

  const [step, setStep] = useState<"scan" | "choose" | "sign" | "done">("scan");
  const [manual, setManual] = useState("");
  const [lookup, setLookup] = useState(false);
  const [error, setError] = useState("");
  const [target, setTarget] = useState<Target | null>(null);
  const [cameraOn, setCameraOn] = useState(false);
  const [permission, requestPermission] = useCameraPermissions();

  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [signature, setSignature] = useState<string | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  const { earned, reload } = useMemberHonors(target?.profileId ?? null, live);

  const findPerson = async (raw: string) => {
    const code = codeFromQr(raw);
    if (!code) return;
    setCameraOn(false);
    setError("");
    setLookup(true);
    try {
      let t: Target | null = null;
      if (live) {
        const p = await adminService.profileByCode(code);
        if (p) {
          t = { profileId: p.id, name: p.full_name, code: p.unique_code ?? code, clubId: p.club_id, clubName: p.club?.name ?? "Sin club" };
        }
      } else {
        // Modo demo: si el código es de una cuenta demostrativa se usa su id, para que la vea al entrar.
        const demo = Object.values(demoProfilesByRole).find((d) => d.uniqueCode.toUpperCase() === code);
        const r = roster.find((m) => m.code.toUpperCase() === code);
        if (demo) t = { profileId: demo.id, name: demo.fullName, code: demo.uniqueCode, clubId: demo.clubId, clubName: demo.clubName };
        else if (r) t = { profileId: `demo-${r.code}`, name: r.name, code: r.code, clubId: r.clubId, clubName: r.club };
      }
      if (!t) {
        setError(
          role === "club_director"
            ? "No se encontró ese código en tu club. Un director solo aprueba a los miembros de su propio club."
            : "No se encontró ninguna persona con ese código.",
        );
        return;
      }
      if (!hasPermission(ctx, "specialties.award", { clubId: t.clubId ?? undefined, ownerUserId: t.profileId })) {
        setError(t.profileId === user.id ? "No puedes aprobarte especialidades a ti mismo." : "No tienes permiso para aprobar a esta persona.");
        return;
      }
      setTarget(t);
      setPicked([]);
      setStep("choose");
    } catch (e) {
      setError(friendlyAdminError(e));
    } finally {
      setLookup(false);
    }
  };

  const options = useMemo(() => {
    const q = normalize(query.trim());
    if (!q) return [];
    return honorCatalog.honors
      .filter((h) => normalize(`${h.name} ${h.code ?? ""} ${h.category}`).includes(q))
      .slice(0, 30);
  }, [query]);

  const pickPhoto = async (fromCamera: boolean) => {
    const res = fromCamera
      ? await ImagePicker.launchCameraAsync({ quality: 0.6, allowsEditing: true })
      : await ImagePicker.launchImageLibraryAsync({ quality: 0.6, allowsEditing: true, mediaTypes: ["images"] });
    if (!res.canceled && res.assets[0]) setPhoto(res.assets[0].uri);
  };

  const save = async () => {
    if (!target) return;
    setSaving(true);
    setError("");
    try {
      await honorService.award({
        live,
        profileId: target.profileId,
        clubId: target.clubId,
        honorIds: picked,
        approverId: user.id,
        approverName: user.fullName,
        signature,
        evidenceLocalUri: photo,
        notes: notes.trim() || null,
      });
      notify(`${picked.length} especialidad(es) aprobada(s) para ${target.name.split(" ")[0]}`);
      reload();
      setStep("done");
    } catch (e) {
      setError(friendlyAdminError(e));
    } finally {
      setSaving(false);
    }
  };

  const restart = () => {
    setStep("scan");
    setTarget(null);
    setPicked([]);
    setQuery("");
    setSignature(null);
    setPhoto(null);
    setNotes("");
    setManual("");
    setError("");
  };

  const inputStyle = [styles.input, { backgroundColor: theme.surface, borderColor: theme.line, color: theme.ink }];

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <PageHeader title="Aprobar especialidades" subtitle={role === "club_director" ? "Miembros de tu club" : "Cualquier acampante"} back />

      <View style={styles.steps}>
        {(["scan", "choose", "sign"] as const).map((s, i) => {
          const order = ["scan", "choose", "sign", "done"].indexOf(step);
          const done = order > i;
          const current = order === i;
          return (
            <View key={s} style={[styles.stepPill, { backgroundColor: done || current ? theme.primary : theme.surface2 }]}>
              <Text style={{ fontSize: 11.5, fontWeight: "800", color: done || current ? theme.primaryInk : theme.muted }}>
                {i + 1}. {s === "scan" ? "QR" : s === "choose" ? "Especialidades" : "Firma"}
              </Text>
            </View>
          );
        })}
      </View>

      {error ? (
        <Animated.View entering={FadeIn} style={[styles.error, { backgroundColor: theme.dangerSoft }]}>
          <Text style={{ color: theme.danger, fontWeight: "700", fontSize: 13 }}>{error}</Text>
        </Animated.View>
      ) : null}

      {/* 1 · Leer QR */}
      {step === "scan" && (
        <Animated.View entering={FadeInDown.duration(220)} style={{ gap: 12 }}>
          {cameraOn && Platform.OS !== "web" ? (
            <View style={styles.cameraWrap}>
              <CameraView
                style={StyleSheetAbsolute}
                facing="back"
                barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
                onBarcodeScanned={lookup ? undefined : (r) => findPerson(r.data)}
              />
              <View pointerEvents="none" style={styles.frame} />
            </View>
          ) : (
            <View style={[styles.scanHero, { backgroundColor: theme.isDark ? "#142E38" : "#102C36" }]}>
              <QrCode size={46} color="#EFC43B" />
              <Text style={{ color: "#F7F8F5", fontWeight: "800", fontSize: 16, textAlign: "center" }}>
                Pide al acampante que abra su credencial
              </Text>
              <Text style={{ color: "rgba(247,248,245,0.75)", fontSize: 12.5, textAlign: "center" }}>
                Perfil → Credencial digital → código QR
              </Text>
            </View>
          )}
          {Platform.OS !== "web" && (
            <Button
              fullWidth
              onPress={async () => {
                if (!permission?.granted) {
                  const r = await requestPermission();
                  if (!r.granted) {
                    setError("Sin permiso de cámara: escribe el código a mano.");
                    return;
                  }
                }
                setCameraOn((c) => !c);
              }}
            >
              <Camera size={16} color={theme.primaryInk} />
              <Text style={{ color: theme.primaryInk, fontWeight: "700" }}>{cameraOn ? "Cerrar cámara" : "Leer QR con la cámara"}</Text>
            </Button>
          )}
          <Text style={{ fontSize: 12, color: theme.muted, textAlign: "center" }}>o escribe el código de su credencial</Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            <TextInput
              value={manual}
              onChangeText={setManual}
              autoCapitalize="characters"
              placeholder="Ej. CQ-2026-AB12CD"
              placeholderTextColor={theme.muted}
              style={[inputStyle, { flex: 1 }]}
              onSubmitEditing={() => findPerson(manual)}
            />
            <Button disabled={lookup || manual.trim().length < 4} onPress={() => findPerson(manual)}>
              {lookup ? <ActivityIndicator color={theme.primaryInk} /> : "Buscar"}
            </Button>
          </View>
        </Animated.View>
      )}

      {/* Persona encontrada */}
      {target && step !== "scan" && (
        <View style={[styles.person, { backgroundColor: theme.surface, borderColor: theme.line }]}>
          <View style={[styles.avatar, { backgroundColor: theme.primary }]}>
            <UserRound size={20} color={theme.primaryInk} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontWeight: "800", fontSize: 15, color: theme.ink }}>{target.name}</Text>
            <Text style={{ fontSize: 12, color: theme.muted }}>
              {target.code} · {target.clubName} · {earned.size} especialidad(es)
            </Text>
          </View>
          {step !== "done" && (
            <Pressable onPress={restart} accessibilityLabel="Escanear a otra persona">
              <RotateCcw size={18} color={theme.muted} />
            </Pressable>
          )}
        </View>
      )}

      {/* 2 · Elegir especialidades */}
      {step === "choose" && (
        <Animated.View entering={FadeInDown.duration(220)} style={{ gap: 10 }}>
          <SearchInput value={query} onChangeText={setQuery} placeholder="Busca la especialidad a aprobar" />
          {options.map((h) => {
            const already = earned.has(h.id);
            const on = picked.includes(h.id);
            return (
              <Pressable
                key={h.id}
                disabled={already}
                onPress={() => setPicked((p) => (on ? p.filter((x) => x !== h.id) : [...p, h.id]))}
                style={[styles.option, { borderColor: on ? theme.secondary : theme.line, backgroundColor: on ? theme.secondarySoft : theme.surface, opacity: already ? 0.5 : 1 }]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ fontWeight: "700", color: theme.ink }}>{h.name}</Text>
                  <Text style={{ fontSize: 12, color: theme.muted }}>{h.category}{already ? " · ya la tiene" : ""}</Text>
                </View>
                {already ? <BadgeCheck size={18} color={theme.secondary} /> : on ? <Check size={18} color={theme.secondary} /> : null}
              </Pressable>
            );
          })}
          {query.length > 0 && options.length === 0 && <Text style={{ color: theme.muted }}>Sin resultados.</Text>}
          {picked.length > 0 && (
            <Text style={{ fontSize: 12.5, color: theme.ink }}>
              Seleccionadas: {picked.map((id) => honorCatalog.honors.find((h) => h.id === id)?.name).join(", ")}
            </Text>
          )}
          <Button fullWidth disabled={picked.length === 0} onPress={() => setStep("sign")}>
            <PenLine size={15} color={theme.primaryInk} />
            <Text style={{ color: theme.primaryInk, fontWeight: "700" }}>Continuar a la firma ({picked.length})</Text>
          </Button>
        </Animated.View>
      )}

      {/* 3 · Evidencia: firma digital o foto de la firma */}
      {step === "sign" && (
        <Animated.View entering={FadeInDown.duration(220)} style={{ gap: 12 }}>
          <Text style={{ fontSize: 13, color: theme.ink, lineHeight: 19 }}>
            Firma del Guía Mayor que aprueba ({user.fullName}). Puedes firmar aquí, adjuntar una foto de la firma en
            papel, o ambas.
          </Text>
          <SignaturePad onChange={setSignature} />
          <View style={{ flexDirection: "row", gap: 8 }}>
            {Platform.OS !== "web" && (
              <Button variant="secondary" style={{ flex: 1 }} onPress={() => pickPhoto(true)}>
                <Camera size={15} color={theme.ink} />
                <Text style={{ color: theme.ink, fontWeight: "700", fontSize: 12.5 }}>Tomar foto</Text>
              </Button>
            )}
            <Button variant="secondary" style={{ flex: 1 }} onPress={() => pickPhoto(false)}>
              <ImagePlus size={15} color={theme.ink} />
              <Text style={{ color: theme.ink, fontWeight: "700", fontSize: 12.5 }}>Subir foto</Text>
            </Button>
          </View>
          {photo && <Image source={{ uri: photo }} style={styles.photo} resizeMode="cover" />}
          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="Nota (opcional): dónde o cómo la completó"
            placeholderTextColor={theme.muted}
            style={inputStyle}
          />
          <Button fullWidth disabled={saving || (!signature && !photo)} onPress={save}>
            {saving ? (
              <ActivityIndicator color={theme.primaryInk} />
            ) : (
              <Text style={{ color: theme.primaryInk, fontWeight: "800" }}>Aprobar {picked.length} especialidad(es)</Text>
            )}
          </Button>
        </Animated.View>
      )}

      {step === "done" && target && (
        <Animated.View entering={FadeInDown.duration(260)} style={[styles.done, { backgroundColor: theme.secondarySoft, borderColor: theme.secondary }]}>
          <BadgeCheck size={34} color={theme.secondary} />
          <Text style={{ fontWeight: "800", fontSize: 16, color: theme.ink, textAlign: "center" }}>¡Especialidades aprobadas!</Text>
          <Text style={{ fontSize: 13, color: theme.muted, textAlign: "center" }}>
            {target.name} ya las ve en su perfil, con la evidencia de tu firma.
          </Text>
          <Button fullWidth onPress={restart}>
            Escanear a otra persona
          </Button>
        </Animated.View>
      )}
    </ScrollView>
  );
}

const StyleSheetAbsolute = { position: "absolute" as const, top: 0, left: 0, right: 0, bottom: 0 };

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 14, paddingBottom: 40 },
  steps: { flexDirection: "row", gap: 6 },
  stepPill: { flex: 1, borderRadius: 999, paddingVertical: 7, alignItems: "center" },
  error: { borderRadius: 12, padding: 12 },
  cameraWrap: { height: 300, borderRadius: 20, overflow: "hidden", backgroundColor: "#000" },
  frame: { position: "absolute", left: "18%", right: "18%", top: "15%", bottom: "15%", borderWidth: 3, borderColor: "#EFC43B", borderRadius: 18 },
  scanHero: { borderRadius: 20, padding: 26, alignItems: "center", gap: 10 },
  input: { minHeight: 46, borderWidth: 1, borderRadius: 12, paddingHorizontal: 13, fontSize: 14 },
  person: { flexDirection: "row", alignItems: "center", gap: 12, borderWidth: 1, borderRadius: 16, padding: 12 },
  avatar: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center" },
  option: { flexDirection: "row", alignItems: "center", gap: 10, borderWidth: 1, borderRadius: 12, padding: 12 },
  photo: { width: "100%", height: 200, borderRadius: 14 },
  done: { borderWidth: 1, borderRadius: 18, padding: 20, alignItems: "center", gap: 10 },
});
