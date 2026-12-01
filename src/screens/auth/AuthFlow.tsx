import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Compass,
  KeyRound,
  Mail,
  Map,
  Plus,
  ShieldCheck,
  Sparkles,
  Square,
  SquareCheck,
  TentTree,
  UserCheck,
  Users,
} from "lucide-react-native";
import { CAMP_PHOTOS, HERO_IMAGE } from "../../data";
import { useAppState } from "../../state/AppState";
import type {
  ClubPosition,
  ClubType,
  DbAssociation,
  DbChurch,
  DbClub,
  DbZone,
  MemberCategory,
} from "../../types";
import { FadeInView } from "../../components/Motion";
import { Button } from "../../components/ui";
import { BottomSheet } from "../../components/BottomSheet";
import { SelectField } from "../../components/SelectField";
import { LegalDocumentView } from "../../components/LegalDocumentView";
import { catalogService } from "../../services/catalogService";
import { isSupabaseConfigured } from "../../services/supabase";
import {
  ageFrom,
  authService,
  friendlyAuthError,
  parseBirthDate,
  suggestedCategory,
} from "../../services/authService";
import Animated, { Easing, FadeIn } from "react-native-reanimated";

type AuthStage = "splash" | "onboarding" | "login" | "register" | "recovery" | "setup";

const SLIDES = [
  {
    icon: TentTree,
    photo: CAMP_PHOTOS.formation,
    eyebrow: "CAMPODEX",
    title: "Tu aventura, en un solo lugar.",
    description:
      "Agenda, mapa interactivo del campamento, especialidades y comunidad con un diseño claro y enfocado.",
  },
  {
    icon: Map,
    photo: CAMP_PHOTOS.setup,
    eyebrow: "EXPLORA SIN PERDERTE",
    title: "Cada sendero te acerca.",
    description:
      "Encuentra plataforma, comedores, puestos médicos y estaciones incluso sin conexión.",
  },
  {
    icon: ShieldCheck,
    photo: CAMP_PHOTOS.masterGuide,
    eyebrow: "IDENTIDAD Y PROGRESO",
    title: "Participa con confianza.",
    description:
      "Lleva tu credencial digital con QR dinámico, sigue tu asistencia y suma sellos en tu pasaporte.",
  },
];

const CATEGORIES: { value: MemberCategory; desc: string }[] = [
  { value: "Aventurero", desc: "4 a 9 años · Descubrimiento y familia" },
  { value: "Conquistador", desc: "10 a 15 años · Aventura y servicio" },
  { value: "Guía Mayor", desc: "16+ años · Liderazgo y formación" },
];

const POSITIONS: ClubPosition[] = [
  "Miembro",
  "Capitán de Unidad",
  "Secretario",
  "Consejero",
  "Instructor",
  "Director Asociado",
  "Director",
];

const CLUB_TYPES: ClubType[] = ["Conquistadores", "Aventureros", "Guías Mayores"];
const SETUP_STEPS = 4;

/** Inserta las barras mientras se escribe: 05082012 → 05/08/2012 */
function maskDate(text: string) {
  const digits = text.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

export function AuthFlow() {
  const { theme, dark, loginDemo, completeAuth } = useAppState();
  const [stage, setStage] = useState<AuthStage>("splash");
  const [slideIdx, setSlideIdx] = useState(0);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [birthText, setBirthText] = useState("");
  const [recoverySent, setRecoverySent] = useState(false);
  const [recoveryCode, setRecoveryCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [formError, setFormError] = useState("");
  const [infoMsg, setInfoMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const [setupStep, setSetupStep] = useState(0);
  const [category, setCategory] = useState<MemberCategory>("Conquistador");
  const [position, setPosition] = useState<ClubPosition>("Miembro");

  // Catálogo desde la base de datos
  const [associations, setAssociations] = useState<DbAssociation[]>([]);
  const [zones, setZones] = useState<DbZone[]>([]);
  const [clubs, setClubs] = useState<DbClub[]>([]);
  const [churches, setChurches] = useState<DbChurch[]>([]);
  const [loadingKey, setLoadingKey] = useState<"" | "assoc" | "zones" | "clubs" | "churches">("");
  const [associationId, setAssociationId] = useState<string | null>(null);
  const [zoneId, setZoneId] = useState<string | null>(null);
  const [clubId, setClubId] = useState<string | null>(null);

  // Alta de un club que aún no está en la lista
  const [addingClub, setAddingClub] = useState(false);
  const [newClubName, setNewClubName] = useState("");
  const [newClubType, setNewClubType] = useState<ClubType>("Conquistadores");
  const [newClubChurchId, setNewClubChurchId] = useState<string | null>(null);

  const [acceptTerms, setAcceptTerms] = useState(false);
  const [guardianConsent, setGuardianConsent] = useState(false);
  const [legalOpen, setLegalOpen] = useState<null | "terminos" | "privacidad">(null);

  const birthIso = parseBirthDate(birthText);
  const age = birthIso ? ageFrom(birthIso) : null;
  const isMinor = age !== null && age < 18;

  const association = associations.find((a) => a.id === associationId) ?? null;
  const zone = zones.find((z) => z.id === zoneId) ?? null;
  const club = clubs.find((c) => c.id === clubId) ?? null;
  const needsZone = Boolean(association?.has_catalog);

  useEffect(() => {
    if (stage !== "splash") return;
    const t = setTimeout(() => setStage("onboarding"), 1400);
    return () => clearTimeout(t);
  }, [stage]);

  // Cargar asociaciones al entrar al registro
  useEffect(() => {
    if (stage !== "setup" || associations.length > 0 || !isSupabaseConfigured) return;
    setLoadingKey("assoc");
    catalogService
      .associations()
      .then(setAssociations)
      .catch((e) => setFormError(friendlyAuthError(e)))
      .finally(() => setLoadingKey(""));
  }, [stage, associations.length]);

  // Al cambiar de asociación: cargar sus zonas
  useEffect(() => {
    setZones([]);
    setZoneId(null);
    if (!associationId) return;
    setLoadingKey("zones");
    catalogService
      .zones(associationId)
      .then(setZones)
      .catch((e) => setFormError(friendlyAuthError(e)))
      .finally(() => setLoadingKey(""));
  }, [associationId]);

  const loadClubs = async (selectId?: string) => {
    if (!associationId) return;
    setLoadingKey("clubs");
    try {
      const list = await catalogService.clubs(associationId, needsZone ? zoneId : null);
      setClubs(list);
      if (selectId) setClubId(selectId);
    } catch (e) {
      setFormError(friendlyAuthError(e));
    } finally {
      setLoadingKey("");
    }
  };

  // Al cambiar de zona: cargar los clubes (filtrados por zona) y las iglesias
  useEffect(() => {
    setClubs([]);
    setClubId(null);
    setChurches([]);
    setNewClubChurchId(null);
    setAddingClub(false);
    if (!associationId || (needsZone && !zoneId)) return;
    loadClubs();
    if (zoneId) {
      catalogService.churches(zoneId).then(setChurches).catch(() => setChurches([]));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [associationId, zoneId, needsZone]);

  const clubOptions = useMemo(
    () =>
      clubs.map((c) => ({
        value: c.id,
        label: c.name,
        detail: [c.club_type, c.church?.name ? `Iglesia ${c.church.name}` : null, c.verified ? "Verificado" : null]
          .filter(Boolean)
          .join(" · "),
      })),
    [clubs],
  );

  const churchOptions = useMemo(
    () =>
      churches.map((c) => ({
        value: c.id,
        label: c.name,
        detail: c.district ? `${c.district.is_advanced ? "Avanzada" : "Distrito"} ${c.district.name}` : undefined,
      })),
    [churches],
  );

  const validEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

  const goTo = (next: AuthStage) => {
    setFormError("");
    setInfoMsg("");
    setStage(next);
  };

  const handleLogin = async () => {
    if (!validEmail(email)) return setFormError("Ingresa un correo electrónico válido.");
    if (password.length < 6) return setFormError("La contraseña debe tener al menos 6 caracteres.");
    if (!isSupabaseConfigured) {
      return setFormError("La base de datos aún no está configurada. Usa la cuenta demostrativa.");
    }
    setFormError("");
    setBusy(true);
    try {
      const profile = await authService.signIn(email, password);
      completeAuth(profile);
    } catch (e) {
      setFormError(friendlyAuthError(e));
    } finally {
      setBusy(false);
    }
  };

  const handleRegisterNext = () => {
    if (fullName.trim().split(/\s+/).length < 2) return setFormError("Escribe tu nombre y apellido.");
    if (!validEmail(email)) return setFormError("Ingresa un correo electrónico válido.");
    if (password.length < 8) return setFormError("La contraseña debe tener al menos 8 caracteres.");
    if (!birthIso || age === null) return setFormError("Escribe una fecha de nacimiento válida (DD/MM/AAAA).");
    if (age < 4) return setFormError("La edad mínima para registrarse es 4 años.");
    if (!isSupabaseConfigured) {
      return setFormError("La base de datos aún no está configurada. Usa la cuenta demostrativa.");
    }
    setFormError("");
    setCategory(suggestedCategory(age));
    setSetupStep(0);
    setStage("setup");
  };

  const handleRecovery = async () => {
    if (!validEmail(email)) return setFormError("Ingresa el correo registrado.");
    if (!isSupabaseConfigured) return setFormError("La base de datos aún no está configurada.");
    setFormError("");
    setBusy(true);
    try {
      await authService.sendPasswordReset(email);
      setRecoverySent(true);
    } catch (e) {
      setFormError(friendlyAuthError(e));
    } finally {
      setBusy(false);
    }
  };

  /** Paso 2 de la recuperación: código del correo + contraseña nueva, todo dentro de la app. */
  const handleResetWithCode = async () => {
    if (!/^\d{6,10}$/.test(recoveryCode.trim())) return setFormError("Escribe el código numérico que te llegó por correo.");
    if (newPassword.length < 8) return setFormError("La nueva contraseña debe tener al menos 8 caracteres.");
    setFormError("");
    setBusy(true);
    try {
      const profile = await authService.resetPasswordWithCode(email, recoveryCode, newPassword);
      setRecoverySent(false);
      setRecoveryCode("");
      setNewPassword("");
      completeAuth(profile);
    } catch (e) {
      setFormError(friendlyAuthError(e));
    } finally {
      setBusy(false);
    }
  };

  const handleAddClub = async () => {
    if (!associationId) return;
    if (newClubName.trim().length < 3) return setFormError("Escribe el nombre del club.");
    setFormError("");
    setBusy(true);
    try {
      const id = await catalogService.registerClub({
        associationId,
        zoneId: needsZone ? zoneId : null,
        name: newClubName,
        clubType: newClubType,
        churchId: newClubChurchId,
      });
      await loadClubs(id);
      setAddingClub(false);
      setNewClubName("");
    } catch (e) {
      setFormError(friendlyAuthError(e));
    } finally {
      setBusy(false);
    }
  };

  const stepError = (): string => {
    if (setupStep === 0) {
      if (!associationId) return "Selecciona tu asociación.";
      if (needsZone && !zoneId) return "Selecciona tu zona.";
    }
    if (setupStep === 1 && !clubId) return "Selecciona tu club o agrégalo si no aparece.";
    if (setupStep === 3) {
      if (!acceptTerms) return "Debes aceptar los Términos y la Política de Privacidad.";
      if (isMinor && !guardianConsent) return "Como eres menor de edad, tu padre, madre o tutor debe dar su consentimiento.";
    }
    return "";
  };

  const handleSetupNext = async () => {
    const err = stepError();
    if (err) return setFormError(err);
    setFormError("");
    if (setupStep < SETUP_STEPS - 1) return setSetupStep(setupStep + 1);

    setBusy(true);
    try {
      const profile = await authService.signUp({
        fullName,
        email,
        password,
        birthDate: birthIso!,
        associationId: associationId!,
        zoneId: needsZone ? zoneId : null,
        clubId: clubId!,
        category,
        position,
        guardianConsent: isMinor ? guardianConsent : false,
      });
      if (profile) {
        completeAuth(profile);
      } else {
        setPassword("");
        setStage("login");
        setInfoMsg(`Cuenta creada. Te enviamos un correo a ${email.trim()} para confirmarla; luego inicia sesión.`);
      }
    } catch (e) {
      setFormError(friendlyAuthError(e));
    } finally {
      setBusy(false);
    }
  };

  const inputStyle = [
    styles.input,
    { backgroundColor: theme.surface, borderColor: theme.line, color: theme.ink },
  ];

  const Checkbox = ({
    checked,
    onToggle,
    children,
  }: {
    checked: boolean;
    onToggle: () => void;
    children: React.ReactNode;
  }) => (
    <Pressable
      onPress={onToggle}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      style={{ flexDirection: "row", gap: 10, alignItems: "flex-start" }}
    >
      {checked ? (
        <SquareCheck size={22} color={theme.secondary} />
      ) : (
        <Square size={22} color={theme.muted} />
      )}
      <View style={{ flex: 1 }}>{children}</View>
    </Pressable>
  );

  if (stage === "splash") {
    return (
      <Pressable onPress={() => setStage("onboarding")} style={styles.splash}>
        <StatusBar style="light" />
        <Animated.View
          entering={FadeIn.duration(260).easing(Easing.out(Easing.cubic))}
          style={styles.splashLogo}
        >
          <Compass size={38} color="#EFC43B" strokeWidth={1.9} />
        </Animated.View>
        <FadeInView delay={120}>
          <Text style={[styles.splashTitle, { textAlign: "center" }]}>
            Campo<Text style={{ color: "#EFC43B" }}>Dex</Text>
          </Text>
          <Text style={[styles.splashSub, { textAlign: "center" }]}>CAMPOREES · RD</Text>
          <Text style={styles.splashMotto}>
            Tu camporee, en un solo lugar
          </Text>
        </FadeInView>
      </Pressable>
    );
  }

  if (stage === "onboarding") {
    const slide = SLIDES[slideIdx];
    const Icon = slide.icon;
    return (
      <SafeAreaView style={[styles.flex, { backgroundColor: theme.bg }]} edges={["bottom"]}>
        <StatusBar style="light" />
        <View style={styles.onboardPhotoWrap}>
          <Image source={slide.photo} style={styles.onboardPhoto} resizeMode="cover" />
          <View style={styles.photoOverlay} />
          <SafeAreaView edges={["top"]} style={styles.onboardTopBar}>
            <View style={styles.onboardBadge}>
              <Compass size={14} color="#EFC43B" />
              <Text style={styles.onboardBadgeText}>CampoDex</Text>
            </View>
            <Pressable onPress={() => setStage("login")} style={styles.skipBtn}>
              <Text style={styles.skipText}>Omitir</Text>
            </Pressable>
          </SafeAreaView>
          <View style={styles.dotsRow}>
            {SLIDES.map((_, i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  i === slideIdx
                    ? { width: 24, backgroundColor: "#EFC43B" }
                    : { width: 7, backgroundColor: "rgba(247,248,245,0.4)" },
                ]}
              />
            ))}
          </View>
        </View>

        <View style={styles.onboardBody}>
          <FadeInView key={`slide-${slideIdx}`}>
            <View style={[styles.slideIcon, { backgroundColor: theme.secondarySoft }]}>
              <Icon size={20} color={theme.secondary} />
            </View>
            <Text style={[styles.eyebrow, { color: theme.secondary }]}>{slide.eyebrow}</Text>
            <Text style={[styles.h1, { color: theme.ink }]}>{slide.title}</Text>
            <Text style={[styles.desc, { color: theme.muted }]}>{slide.description}</Text>
          </FadeInView>

          <View style={{ gap: 10 }}>
            <Button
              fullWidth
              onPress={() =>
                slideIdx < SLIDES.length - 1 ? setSlideIdx(slideIdx + 1) : setStage("login")
              }
            >
              <Text style={{ color: theme.primaryInk, fontWeight: "600" }}>
                {slideIdx < SLIDES.length - 1 ? "Continuar" : "Comenzar ahora"}
              </Text>
              <ArrowRight size={16} color={theme.primaryInk} />
            </Button>
            <Button fullWidth variant="secondary" onPress={() => loginDemo("camper")}>
              <Sparkles size={15} color={theme.amber} />
              <Text style={{ color: theme.ink, fontWeight: "600" }}>
                Acceso rápido · Cuenta demostrativa
              </Text>
            </Button>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.flex, { backgroundColor: theme.bg }]}>
      <StatusBar style={dark ? "light" : "dark"} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.authScroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.authTopRow}>
            <Pressable
              onPress={() => {
                setFormError("");
                setRecoverySent(false);
                if (stage === "setup") {
                  if (setupStep > 0) setSetupStep(setupStep - 1);
                  else setStage("register");
                } else {
                  goTo(stage === "login" ? "onboarding" : "login");
                }
              }}
              style={styles.backIcon}
              accessibilityLabel="Volver"
            >
              <ArrowLeft size={20} color={theme.ink} />
            </Pressable>
            <View style={[styles.pillTag, { backgroundColor: theme.surface, borderColor: theme.line }]}>
              <Text style={{ fontSize: 11, fontWeight: "600", color: theme.muted }}>
                {stage === "setup" ? `Paso ${setupStep + 1} de ${SETUP_STEPS}` : "CampoDex"}
              </Text>
            </View>
          </View>

          {(stage === "login" || stage === "register" || stage === "recovery") && (
            <View style={{ marginTop: 12 }}>
              <View style={styles.authMark}>
                {stage === "recovery" ? (
                  <KeyRound size={21} color="#EFC43B" />
                ) : (
                  <Compass size={21} color="#EFC43B" />
                )}
              </View>
              <Text style={[styles.h1, { color: theme.ink }]}>
                {stage === "login"
                  ? "Inicia sesión"
                  : stage === "register"
                    ? "Crea tu cuenta"
                    : "Recupera tu acceso"}
              </Text>
              <Text style={[styles.desc, { color: theme.muted }]}>
                {stage === "login"
                  ? "Accede a tu credencial, agenda y club."
                  : stage === "register"
                    ? "Completa tus datos; en el siguiente paso eliges tu asociación, zona y club."
                    : "Te enviaremos un código para crear una nueva contraseña."}
              </Text>

              {stage !== "recovery" && (
                <View style={[styles.segment, { backgroundColor: theme.surface2 }]}>
                  {(
                    [
                      ["login", "Iniciar sesión"],
                      ["register", "Registrarme"],
                    ] as const
                  ).map(([k, label]) => (
                    <Pressable
                      key={k}
                      onPress={() => goTo(k)}
                      style={[styles.segmentBtn, stage === k && { backgroundColor: theme.surface }]}
                    >
                      <Text
                        style={{
                          fontWeight: stage === k ? "700" : "500",
                          fontSize: 13,
                          color: stage === k ? theme.ink : theme.muted,
                        }}
                      >
                        {label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              )}

              {!isSupabaseConfigured && (
                <View style={[styles.errBox, { backgroundColor: theme.accentSoft }]}>
                  <Text style={{ color: theme.ink, fontSize: 12.5 }}>
                    Modo sin base de datos: falta el archivo .env con las claves de Supabase. Solo
                    funciona la cuenta demostrativa.
                  </Text>
                </View>
              )}

              {infoMsg.length > 0 && (
                <View style={[styles.errBox, { backgroundColor: theme.secondarySoft }]}>
                  <Text style={{ color: theme.secondary, fontSize: 13, fontWeight: "600" }}>{infoMsg}</Text>
                </View>
              )}

              {formError.length > 0 && (
                <View style={[styles.errBox, { backgroundColor: theme.dangerSoft }]}>
                  <Text style={{ color: theme.danger, fontSize: 13, fontWeight: "600" }}>{formError}</Text>
                </View>
              )}

              <View style={{ gap: 12, marginTop: 18 }}>
                {stage === "register" && (
                  <View>
                    <Text style={[styles.label, { color: theme.ink }]}>Nombre completo</Text>
                    <TextInput
                      value={fullName}
                      onChangeText={setFullName}
                      placeholder="Ej. Daniel Martínez Rosario"
                      placeholderTextColor={theme.muted}
                      autoCapitalize="words"
                      autoComplete="name"
                      style={inputStyle}
                    />
                  </View>
                )}

                {(!recoverySent || stage !== "recovery") && (
                  <View>
                    <Text style={[styles.label, { color: theme.ink }]}>Correo electrónico</Text>
                    <TextInput
                      value={email}
                      onChangeText={setEmail}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoComplete="email"
                      placeholder="nombre@correo.com"
                      placeholderTextColor={theme.muted}
                      style={inputStyle}
                    />
                  </View>
                )}

                {stage !== "recovery" && (
                  <View>
                    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                      <Text style={[styles.label, { color: theme.ink }]}>Contraseña</Text>
                      {stage === "login" && (
                        <Pressable onPress={() => goTo("recovery")}>
                          <Text style={{ fontSize: 12, fontWeight: "600", color: theme.secondary }}>
                            ¿La olvidaste?
                          </Text>
                        </Pressable>
                      )}
                    </View>
                    <TextInput
                      value={password}
                      onChangeText={setPassword}
                      secureTextEntry
                      autoComplete={stage === "register" ? "new-password" : "current-password"}
                      placeholder={stage === "register" ? "Mínimo 8 caracteres" : "Tu contraseña"}
                      placeholderTextColor={theme.muted}
                      style={inputStyle}
                    />
                  </View>
                )}

                {stage === "register" && (
                  <View>
                    <Text style={[styles.label, { color: theme.ink }]}>Fecha de nacimiento</Text>
                    <TextInput
                      value={birthText}
                      onChangeText={(t) => setBirthText(maskDate(t))}
                      keyboardType="number-pad"
                      placeholder="DD/MM/AAAA"
                      placeholderTextColor={theme.muted}
                      maxLength={10}
                      style={inputStyle}
                    />
                    {age !== null && (
                      <Text style={{ fontSize: 12, color: theme.muted, marginTop: 5 }}>
                        {age} años · categoría sugerida: {suggestedCategory(age)}
                        {isMinor ? " · necesitarás el consentimiento de un tutor" : ""}
                      </Text>
                    )}
                  </View>
                )}

                {stage === "recovery" && recoverySent ? (
                  <View
                    style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line, gap: 12 }]}
                  >
                    <View style={{ alignItems: "center" }}>
                      <Mail size={24} color={theme.secondary} />
                      <Text style={{ fontSize: 16, fontWeight: "700", color: theme.ink, marginTop: 8 }}>
                        Revisa tu correo
                      </Text>
                      <Text style={{ fontSize: 13, color: theme.muted, textAlign: "center", marginTop: 4 }}>
                        Si {email.trim()} tiene una cuenta, le llegó un código. Escríbelo aquí junto con tu
                        nueva contraseña.
                      </Text>
                    </View>
                    <TextInput
                      value={recoveryCode}
                      onChangeText={(t) => setRecoveryCode(t.replace(/\D/g, "").slice(0, 10))}
                      keyboardType="number-pad"
                      placeholder="Código del correo"
                      placeholderTextColor={theme.muted}
                      autoComplete="one-time-code"
                      style={inputStyle}
                    />
                    <TextInput
                      value={newPassword}
                      onChangeText={setNewPassword}
                      secureTextEntry
                      autoComplete="new-password"
                      placeholder="Nueva contraseña (mínimo 8 caracteres)"
                      placeholderTextColor={theme.muted}
                      style={inputStyle}
                    />
                    <Button fullWidth disabled={busy} onPress={handleResetWithCode}>
                      {busy ? (
                        <ActivityIndicator color={theme.primaryInk} />
                      ) : (
                        <Text style={{ color: theme.primaryInk, fontWeight: "600" }}>Cambiar contraseña y entrar</Text>
                      )}
                    </Button>
                    <Button
                      fullWidth
                      variant="secondary"
                      onPress={() => {
                        setRecoverySent(false);
                        goTo("login");
                      }}
                    >
                      Volver a iniciar sesión
                    </Button>
                  </View>
                ) : (
                  <Button
                    fullWidth
                    disabled={busy}
                    onPress={
                      stage === "login" ? handleLogin : stage === "register" ? handleRegisterNext : handleRecovery
                    }
                  >
                    {busy ? (
                      <ActivityIndicator color={theme.primaryInk} />
                    ) : (
                      <Text style={{ color: theme.primaryInk, fontWeight: "600" }}>
                        {stage === "login"
                          ? "Entrar a CampoDex"
                          : stage === "register"
                            ? "Continuar: elegir mi club"
                            : "Enviarme un código"}
                      </Text>
                    )}
                  </Button>
                )}
              </View>

              <View style={[styles.demoFooter, { borderTopColor: theme.line }]}>
                <Text style={{ fontSize: 11.5, color: theme.muted, textAlign: "center", marginBottom: 10 }}>
                  Selector demostrativo (Solo prototipo) · Prueba un rol:
                </Text>
                <View style={{ gap: 8 }}>
                  <Button fullWidth variant="secondary" onPress={() => loginDemo("camper")}>
                    <UserCheck size={15} color={theme.secondary} />
                    <Text style={{ color: theme.ink, fontWeight: "600" }}>
                      Acampante · Daniel Martínez
                    </Text>
                  </Button>
                  <View style={{ flexDirection: "row", gap: 8 }}>
                    <Button
                      size="sm"
                      variant="soft"
                      style={{ flex: 1 }}
                      onPress={() => loginDemo("club_director")}
                    >
                      Director · Josué
                    </Button>
                    <Button
                      size="sm"
                      variant="soft"
                      style={{ flex: 1 }}
                      onPress={() => loginDemo("organizer")}
                    >
                      Organizador · Carlos
                    </Button>
                  </View>
                </View>
              </View>
            </View>
          )}

          {stage === "setup" && (
            <View style={{ marginTop: 12, gap: 14 }}>
              <View style={{ flexDirection: "row", gap: 6 }}>
                {Array.from({ length: SETUP_STEPS }, (_, idx) => (
                  <View
                    key={idx}
                    style={{
                      flex: 1,
                      height: 4,
                      borderRadius: 999,
                      backgroundColor: idx <= setupStep ? theme.primary : theme.line,
                    }}
                  />
                ))}
              </View>

              {formError.length > 0 && (
                <View style={[styles.errBox, { backgroundColor: theme.dangerSoft, marginTop: 0 }]}>
                  <Text style={{ color: theme.danger, fontSize: 13, fontWeight: "600" }}>{formError}</Text>
                </View>
              )}

              {setupStep === 0 && (
                <View style={{ gap: 14 }}>
                  <View>
                    <Text style={[styles.eyebrow, { color: theme.secondary }]}>ORGANIZACIÓN</Text>
                    <Text style={[styles.h2, { color: theme.ink }]}>Asociación y zona</Text>
                    <Text style={[styles.desc, { color: theme.muted }]}>
                      Unión Dominicana · elige el campo al que pertenece tu club.
                    </Text>
                  </View>

                  <SelectField
                    label="Asociación o misión"
                    placeholder="Selecciona tu asociación"
                    value={associationId}
                    loading={loadingKey === "assoc"}
                    options={associations.map((a) => ({ value: a.id, label: a.name, detail: a.code }))}
                    onChange={(id) => {
                      setFormError("");
                      setAssociationId(id);
                    }}
                  />

                  {association?.camporee_notes ? (
                    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line, gap: 4 }]}>
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                        <TentTree size={14} color={theme.secondary} />
                        <Text style={{ fontSize: 12, fontWeight: "700", color: theme.ink }}>Camporees</Text>
                      </View>
                      <Text style={{ fontSize: 12, color: theme.muted, lineHeight: 17 }}>
                        {association.camporee_notes}
                      </Text>
                    </View>
                  ) : null}

                  {association && needsZone && (
                    <SelectField
                      label="Zona"
                      placeholder="Selecciona tu zona"
                      value={zoneId}
                      loading={loadingKey === "zones"}
                      options={zones.map((z) => ({ value: z.id, label: z.name }))}
                      onChange={(id) => {
                        setFormError("");
                        setZoneId(id);
                      }}
                    />
                  )}

                  {association && !needsZone && (
                    <View style={[styles.card, { backgroundColor: theme.accentSoft, borderColor: theme.line }]}>
                      <Text style={{ fontSize: 12.5, color: theme.ink, lineHeight: 18 }}>
                        Todavía no tenemos las zonas de la {association.name}. Puedes continuar y elegir
                        o agregar tu club directamente.
                      </Text>
                    </View>
                  )}
                </View>
              )}

              {setupStep === 1 && (
                <View style={{ gap: 14 }}>
                  <View>
                    <Text style={[styles.eyebrow, { color: theme.secondary }]}>TU CLUB</Text>
                    <Text style={[styles.h2, { color: theme.ink }]}>¿A qué club perteneces?</Text>
                    <Text style={[styles.desc, { color: theme.muted }]}>
                      {zone ? `Clubes de ${zone.name}` : association?.name}
                    </Text>
                  </View>

                  {!addingClub && (
                    <SelectField
                      label="Club"
                      placeholder={clubs.length ? "Busca y selecciona tu club" : "Aún no hay clubes en esta zona"}
                      value={clubId}
                      loading={loadingKey === "clubs"}
                      options={clubOptions}
                      searchable
                      emptyText="Todavía nadie ha registrado clubes en esta zona. Sé el primero."
                      onChange={(id) => {
                        setFormError("");
                        setClubId(id);
                      }}
                      footer={(close) => (
                        <Button
                          variant="soft"
                          fullWidth
                          onPress={() => {
                            close();
                            setAddingClub(true);
                          }}
                        >
                          <Plus size={15} color={theme.secondary} />
                          <Text style={{ color: theme.secondary, fontWeight: "700" }}>Mi club no aparece</Text>
                        </Button>
                      )}
                    />
                  )}

                  {!addingClub && club && (
                    <View style={styles.confirmCard}>
                      <Text style={{ color: "#EFC43B", fontSize: 10.5, fontWeight: "700", letterSpacing: 0.8 }}>
                        CLUB DE {club.club_type.toUpperCase()}
                      </Text>
                      <Text style={{ color: "#F7F8F5", fontSize: 19, fontWeight: "700", marginTop: 4 }}>
                        {club.name}
                      </Text>
                      {club.church ? (
                        <Text style={{ color: "rgba(247,248,245,0.7)", fontSize: 12, marginTop: 2 }}>
                          Iglesia {club.church.name}
                        </Text>
                      ) : null}
                    </View>
                  )}

                  {!addingClub && (
                    <Pressable onPress={() => setAddingClub(true)} style={{ alignSelf: "flex-start" }}>
                      <Text style={{ color: theme.secondary, fontWeight: "700", fontSize: 13 }}>
                        + Mi club no aparece en la lista
                      </Text>
                    </Pressable>
                  )}

                  {addingClub && (
                    <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.line, gap: 12 }]}>
                      <Text style={{ fontSize: 15, fontWeight: "700", color: theme.ink }}>Agregar mi club</Text>
                      <View>
                        <Text style={[styles.label, { color: theme.ink }]}>Nombre del club</Text>
                        <TextInput
                          value={newClubName}
                          onChangeText={setNewClubName}
                          placeholder="Ej. Leones de Judá"
                          placeholderTextColor={theme.muted}
                          autoCapitalize="words"
                          style={inputStyle}
                        />
                      </View>
                      <View>
                        <Text style={[styles.label, { color: theme.ink }]}>Tipo de club</Text>
                        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                          {CLUB_TYPES.map((t) => (
                            <Pressable
                              key={t}
                              onPress={() => setNewClubType(t)}
                              style={[
                                styles.pillOption,
                                {
                                  borderColor: newClubType === t ? theme.primary : theme.line,
                                  backgroundColor: newClubType === t ? theme.primary : theme.surface,
                                },
                              ]}
                            >
                              <Text
                                style={{
                                  fontSize: 12,
                                  fontWeight: "600",
                                  color: newClubType === t ? theme.primaryInk : theme.ink,
                                }}
                              >
                                {t}
                              </Text>
                            </Pressable>
                          ))}
                        </View>
                      </View>
                      {zoneId && (
                        <SelectField
                          label="Iglesia sede (opcional)"
                          placeholder="¿En qué iglesia se reúne?"
                          value={newClubChurchId}
                          options={churchOptions}
                          searchable
                          onChange={setNewClubChurchId}
                        />
                      )}
                      <Text style={{ fontSize: 11.5, color: theme.muted }}>
                        El club quedará disponible para los demás miembros de tu zona y pendiente de
                        verificación.
                      </Text>
                      <View style={{ flexDirection: "row", gap: 10 }}>
                        <Button variant="secondary" style={{ flex: 1 }} onPress={() => setAddingClub(false)}>
                          Cancelar
                        </Button>
                        <Button style={{ flex: 1 }} disabled={busy} onPress={handleAddClub}>
                          {busy ? <ActivityIndicator color={theme.primaryInk} /> : "Agregar club"}
                        </Button>
                      </View>
                    </View>
                  )}
                </View>
              )}

              {setupStep === 2 && (
                <View style={{ gap: 10 }}>
                  <Text style={[styles.eyebrow, { color: theme.secondary }]}>MINISTERIO JUVENIL</Text>
                  <Text style={[styles.h2, { color: theme.ink }]}>Categoría y cargo</Text>
                  {CATEGORIES.map((c) => (
                    <Pressable
                      key={c.value}
                      onPress={() => setCategory(c.value)}
                      style={[
                        styles.optionRow,
                        {
                          backgroundColor: category === c.value ? theme.secondarySoft : theme.surface,
                          borderColor: category === c.value ? theme.secondary : theme.line,
                        },
                      ]}
                    >
                      <View>
                        <Text style={{ fontWeight: "600", color: theme.ink }}>{c.value}</Text>
                        <Text style={{ fontSize: 12, color: theme.muted }}>{c.desc}</Text>
                      </View>
                      {category === c.value && <CheckCircle2 size={17} color={theme.secondary} />}
                    </Pressable>
                  ))}
                  <Text style={[styles.label, { color: theme.muted, marginTop: 6 }]}>Cargo en el club</Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                    {POSITIONS.map((p) => (
                      <Pressable
                        key={p}
                        onPress={() => setPosition(p)}
                        style={[
                          styles.pillOption,
                          {
                            borderColor: position === p ? theme.primary : theme.line,
                            backgroundColor: position === p ? theme.primary : theme.surface,
                          },
                        ]}
                      >
                        <Text
                          style={{
                            fontSize: 12,
                            fontWeight: "600",
                            color: position === p ? theme.primaryInk : theme.ink,
                          }}
                        >
                          {p}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
              )}

              {setupStep === 3 && (
                <View style={{ gap: 14 }}>
                  <Text style={[styles.eyebrow, { color: theme.secondary }]}>CONFIRMACIÓN</Text>
                  <Text style={[styles.h2, { color: theme.ink }]}>Revisa tus datos</Text>
                  <View style={styles.confirmCard}>
                    <Text style={{ color: "#EFC43B", fontSize: 10.5, fontWeight: "700", letterSpacing: 0.8 }}>
                      {category.toUpperCase()} · {position.toUpperCase()}
                    </Text>
                    <Text style={{ color: "#F7F8F5", fontSize: 20, fontWeight: "700", marginTop: 4 }}>
                      {fullName.trim()}
                    </Text>
                    <Text style={{ color: "rgba(247,248,245,0.7)", fontSize: 12, marginTop: 2 }}>
                      {email.trim()} · {birthText} ({age} años)
                    </Text>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 12 }}>
                      <Users size={13} color="#EFC43B" />
                      <Text style={{ color: "#F7F8F5", fontSize: 12, fontWeight: "600", flex: 1 }}>
                        {club?.name ?? "—"}
                      </Text>
                    </View>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 }}>
                      <Building2 size={13} color="#EFC43B" />
                      <Text style={{ color: "#F7F8F5", fontSize: 12, flex: 1 }}>
                        {[association?.code, zone?.name].filter(Boolean).join(" · ")}
                      </Text>
                    </View>
                  </View>

                  <Checkbox checked={acceptTerms} onToggle={() => setAcceptTerms((v) => !v)}>
                    <Text style={{ fontSize: 13, color: theme.ink, lineHeight: 19 }}>
                      He leído y acepto los{" "}
                      <Text
                        onPress={() => setLegalOpen("terminos")}
                        style={{ color: theme.secondary, fontWeight: "700", textDecorationLine: "underline" }}
                      >
                        Términos y Condiciones
                      </Text>{" "}
                      y la{" "}
                      <Text
                        onPress={() => setLegalOpen("privacidad")}
                        style={{ color: theme.secondary, fontWeight: "700", textDecorationLine: "underline" }}
                      >
                        Política de Privacidad
                      </Text>
                      .
                    </Text>
                  </Checkbox>

                  {isMinor && (
                    <Checkbox checked={guardianConsent} onToggle={() => setGuardianConsent((v) => !v)}>
                      <Text style={{ fontSize: 13, color: theme.ink, lineHeight: 19 }}>
                        Soy el padre, madre o tutor legal de este menor y autorizo su registro y el uso de
                        sus datos según la Política de Privacidad.
                      </Text>
                    </Checkbox>
                  )}
                </View>
              )}

              <Button fullWidth style={{ marginTop: 10 }} disabled={busy || addingClub} onPress={handleSetupNext}>
                {busy ? (
                  <ActivityIndicator color={theme.primaryInk} />
                ) : (
                  <Text style={{ color: theme.primaryInk, fontWeight: "600" }}>
                    {setupStep < SETUP_STEPS - 1 ? "Siguiente paso" : "Crear mi cuenta"}
                  </Text>
                )}
              </Button>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>

      <BottomSheet
        open={legalOpen !== null}
        onClose={() => setLegalOpen(null)}
        title={legalOpen === "privacidad" ? "Política de Privacidad" : "Términos y Condiciones"}
      >
        {legalOpen && <LegalDocumentView slug={legalOpen} />}
      </BottomSheet>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  splash: {
    flex: 1,
    backgroundColor: "#102C36",
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
  },
  splashLogo: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: "rgba(247,248,245,0.08)",
    borderWidth: 1,
    borderColor: "rgba(239,196,59,0.35)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  splashTitle: {
    fontSize: 32,
    fontWeight: "700",
    color: "#F7F8F5",
    letterSpacing: -0.9,
  },
  splashSub: {
    fontSize: 10.5,
    fontWeight: "700",
    letterSpacing: 4,
    color: "#EFC43B",
    marginTop: 4,
  },
  splashMotto: {
    color: "rgba(247,248,245,0.68)",
    marginTop: 16,
    textAlign: "center",
    fontSize: 13.5,
  },
  onboardPhotoWrap: {
    height: "46%",
    minHeight: 260,
    backgroundColor: "#102C36",
    position: "relative",
  },
  onboardPhoto: { width: "100%", height: "100%" },
  photoOverlay: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "rgba(16,44,54,0.52)",
  },
  onboardTopBar: {
    position: "absolute",
    top: 0,
    left: 20,
    right: 20,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: 10,
  },
  onboardBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(16,44,54,0.65)",
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  onboardBadgeText: { color: "#F7F8F5", fontSize: 11.5, fontWeight: "600" },
  skipBtn: {
    backgroundColor: "rgba(247,248,245,0.16)",
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
  },
  skipText: { color: "#F7F8F5", fontSize: 12, fontWeight: "600" },
  dotsRow: {
    position: "absolute",
    bottom: 16,
    left: 20,
    flexDirection: "row",
    gap: 6,
  },
  dot: { height: 6, borderRadius: 999 },
  onboardBody: {
    flex: 1,
    paddingHorizontal: 24,
    paddingVertical: 22,
    justifyContent: "space-between",
  },
  slideIcon: {
    width: 40,
    height: 40,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  eyebrow: { fontSize: 10.5, fontWeight: "700", letterSpacing: 1.2 },
  h1: { fontSize: 25, fontWeight: "700", letterSpacing: -0.6, marginTop: 4 },
  h2: { fontSize: 20, fontWeight: "700", letterSpacing: -0.4 },
  desc: { fontSize: 14, lineHeight: 21, marginTop: 6 },
  authScroll: { padding: 20, paddingBottom: 40 },
  authTopRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  backIcon: { width: 40, height: 40, marginLeft: -10, alignItems: "center", justifyContent: "center" },
  pillTag: { paddingHorizontal: 11, paddingVertical: 5, borderRadius: 999, borderWidth: 1 },
  authMark: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: "#102C36",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  segment: { flexDirection: "row", padding: 3, borderRadius: 12, marginTop: 18 },
  segmentBtn: { flex: 1, minHeight: 38, borderRadius: 9, alignItems: "center", justifyContent: "center" },
  errBox: { padding: 11, borderRadius: 10, marginTop: 12 },
  label: { fontSize: 12, fontWeight: "600", marginBottom: 6 },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 13,
    fontSize: 14,
  },
  card: { padding: 16, borderRadius: 14, borderWidth: 1 },
  demoFooter: { marginTop: 26, paddingTop: 18, borderTopWidth: StyleSheet.hairlineWidth },
  optionRow: {
    minHeight: 50,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  confirmCard: {
    backgroundColor: "#102C36",
    borderRadius: 16,
    padding: 18,
  },
  pillOption: {
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
  },
});
