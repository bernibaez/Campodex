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
  Eye,
  EyeOff,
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
import { ClassPicker, EvidencePicker, type DraftEvidence } from "../../components/ClassUI";
import { ClassBadge } from "../../components/ClassBadge";
import { classById, previousClasses, type ClassId } from "../../data/clasesProgresivas";
import { classService } from "../../services/classService";
import { OnboardingCarousel } from "../../components/OnboardingCarousel";
import { ClubContactCard } from "../../components/ClubContactCard";
import { AccountTypesList } from "../AccountTypesScreen";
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
import Svg, { Path } from "react-native-svg";
import { GradientOverlay, type GradientStop } from "../../components/GradientOverlay";
import Animated, { Easing, FadeIn } from "react-native-reanimated";

type AuthStage = "splash" | "onboarding" | "welcome" | "login" | "register" | "recovery" | "setup";

const CAMP_HERO_GRADIENT: GradientStop[] = [
  { offset: "0%", color: "#08171D", opacity: 0.34 },
  { offset: "45%", color: "#08171D", opacity: 0.38 },
  { offset: "100%", color: "#08171D", opacity: 0.56 },
];

const SLIDES = [
  {
    icon: TentTree,
    photo: HERO_IMAGE,
    eyebrow: "CON CAMPODEX",
    title: "Vive tu\nCamporee\nAl Máximo",
    description:
      "Agenda, mapa interactivo del campamento, especialidades y comunidad.",
  },
  {
    icon: Map,
    photo: CAMP_PHOTOS.formation,
    eyebrow: "MAPA Y AGENDA",
    title: "Explora\nCada\nSendero",
    description:
      "Encuentra plataforma, comedores, puestos médicos y estaciones incluso sin conexión.",
  },
  {
    icon: ShieldCheck,
    photo: CAMP_PHOTOS.masterGuide,
    eyebrow: "IDENTIDAD Y CLUB",
    title: "Conecta\nCon Tu\nEquipo",
    description:
      "Lleva tu credencial digital con QR dinámico, sigue tu asistencia y comparte en la red social.",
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
const SETUP_STEPS = 5;
/** Paso de la clase progresiva (solo Conquistadores). */
const CLASS_STEP = 3;
const CONFIRM_STEP = 4;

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
  const [showPassword, setShowPassword] = useState(false);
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
  const [classId, setClassId] = useState<ClassId | null>(null);
  const [evidence, setEvidence] = useState<DraftEvidence[]>([]);
  const [evidenceLater, setEvidenceLater] = useState(false);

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
  const [noClub, setNoClub] = useState(false);
  const [newClubName, setNewClubName] = useState("");
  const [newClubType, setNewClubType] = useState<ClubType>("Conquistadores");
  const [newClubChurchId, setNewClubChurchId] = useState<string | null>(null);

  const [acceptTerms, setAcceptTerms] = useState(false);
  const [guardianConsent, setGuardianConsent] = useState(false);
  const [legalOpen, setLegalOpen] = useState<null | "terminos" | "privacidad">(null);
  const [typesOpen, setTypesOpen] = useState(false);

  const birthIso = parseBirthDate(birthText);
  const age = birthIso ? ageFrom(birthIso) : null;
  const isMinor = age !== null && age < 18;
  /** Las clases progresivas (Amigo … Guía) son de Conquistadores. */
  const doesClasses = category === "Conquistador";
  const chosenClass = classById(classId);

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
    // Cualquier edad puede hacer cualquier clase: no se adivina por la edad, la persona elige.
    setClassId((prev) => prev ?? "amigo");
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

  const stepError = (): string => {
    if (setupStep === 0) {
      if (!associationId) return "Selecciona tu asociación.";
      if (needsZone && !zoneId) return "Selecciona tu zona.";
    }
    if (setupStep === 1 && !clubId && !noClub) return "Selecciona tu club, o toca «Mi club no aparece».";
    if (setupStep === CLASS_STEP) {
      if (!classId) return "Elige la clase que estás haciendo.";
      if (previousClasses(classId).length > 0 && evidence.length === 0 && !evidenceLater)
        return "Sube la foto de tu tarjeta firmada o de tu certificado, o marca «No la tengo a mano».";
    }
    if (setupStep === CONFIRM_STEP) {
      if (!acceptTerms) return "Debes aceptar los Términos y la Política de Privacidad.";
      if (isMinor && !guardianConsent) return "Como eres menor de edad, tu padre, madre o tutor debe dar su consentimiento.";
    }
    return "";
  };

  const handleSetupNext = async () => {
    const err = stepError();
    if (err) return setFormError(err);
    setFormError("");
    if (setupStep < SETUP_STEPS - 1) {
      const next = setupStep + 1;
      return setSetupStep(next === CLASS_STEP && !doesClasses ? CONFIRM_STEP : next);
    }

    setBusy(true);
    try {
      if (doesClasses && classId) {
        // La cuenta aún no existe: se guarda y se sube al entrar por primera vez.
        await classService.savePendingSignup(email, classId, evidenceLater ? [] : evidence);
      }
      const profile = await authService.signUp({
        fullName,
        email,
        password,
        birthDate: birthIso!,
        associationId: associationId!,
        zoneId: needsZone ? zoneId : null,
        clubId: noClub ? null : clubId,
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
    { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink },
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
        <View style={styles.splashRings}>
          <View style={styles.splashRingOuter} />
          <View style={styles.splashRingInner} />
          <Animated.View
            entering={FadeIn.duration(320).easing(Easing.out(Easing.cubic))}
            style={styles.splashLogo}
          >
            <Compass size={40} color="#EFC43B" strokeWidth={1.85} />
          </Animated.View>
        </View>
        <FadeInView delay={140}>
          <Text style={[styles.splashTitle, { textAlign: "center" }]}>
            Campo<Text style={{ color: "#EFC43B" }}>Dex</Text>
          </Text>
          <Text style={[styles.splashSub, { textAlign: "center" }]}>
            CAMPOREES · REPÚBLICA DOMINICANA
          </Text>
          <Text style={styles.splashMotto}>
            Tu club, tu campamento y tu comunidad
          </Text>
        </FadeInView>
        <View style={styles.splashBottomHint}>
          <Text style={styles.splashBottomText}>Toca para continuar</Text>
        </View>
      </Pressable>
    );
  }

  if (stage === "onboarding") {
    return (
      <>
        <StatusBar style="light" />
        <OnboardingCarousel
          slides={SLIDES}
          onFinish={() => setStage("welcome")}
          onDemo={() => loginDemo("camper")}
        />
      </>
    );
  }

  /** Cabecera curva con foto del campamento, emblema blanco circular y arco convexo inferior. */
  const renderCurvedCampHero = (opts: { compact?: boolean; onBack: () => void }) => (
    <View style={[styles.curvedHero, opts.compact ? styles.curvedHeroCompact : styles.curvedHeroTall]}>
      <Image source={HERO_IMAGE} style={styles.curvedHeroImg} resizeMode="cover" />
      <GradientOverlay stops={CAMP_HERO_GRADIENT} />

      <SafeAreaView edges={["top"]} style={styles.curvedTopBar} pointerEvents="box-none">
        <Pressable
          onPress={opts.onBack}
          accessibilityLabel="Volver"
          style={styles.heroBackCircle}
        >
          <ArrowLeft size={18} color="#0E242B" strokeWidth={2.2} />
        </Pressable>
      </SafeAreaView>

      <View style={[styles.heroCenterBrand, opts.compact && { marginTop: 12 }]}>
        <View style={[styles.whiteBrandCircle, opts.compact && styles.whiteBrandCircleCompact]}>
          <Compass size={opts.compact ? 24 : 28} color="#0E242B" strokeWidth={2} />
          <Text style={[styles.circleBrandMicro, opts.compact && { fontSize: 6.5 }]}>CAMPODEX</Text>
        </View>
        <Text style={[styles.heroWordmark, opts.compact && { fontSize: 21, marginTop: 8 }]}>
          CAMPODEX
        </Text>
        <Text style={styles.heroSubWordmark}>Camporees · RD</Text>
      </View>

      {/* Arco convexo suave que funde la foto con el fondo blanco */}
      <View style={styles.curveSvgWrap} pointerEvents="none">
        <Svg width="100%" height="100%" viewBox="0 0 400 44" preserveAspectRatio="none">
          <Path d="M0,44 Q200,-16 400,44 L400,46 L0,46 Z" fill={theme.bg} />
        </Svg>
      </View>
    </View>
  );

  if (stage === "welcome") {
    return (
      <View style={[styles.flex, { backgroundColor: theme.bg }]}>
        <StatusBar style="light" />
        {renderCurvedCampHero({ onBack: () => setStage("onboarding") })}

        <SafeAreaView edges={["bottom"]} style={styles.welcomeBody}>
          <View style={styles.welcomeCopy}>
            <Text style={[styles.welcomeHeading, { color: theme.ink }]}>BIENVENIDO</Text>
            <Text style={[styles.welcomeSub, { color: theme.muted }]}>
              Vive tu experiencia de camporee{"\n"}Tu club, agenda, especialidades y comunidad
            </Text>
          </View>

          <View style={styles.welcomeButtons}>
            <Pressable
              onPress={() => goTo("login")}
              style={({ pressed }) => [
                styles.welcomePrimaryBtn,
                { backgroundColor: theme.primary, opacity: pressed ? 0.86 : 1 },
              ]}
            >
              <Text style={[styles.welcomePrimaryText, { color: theme.primaryInk }]}>
                Iniciar sesión
              </Text>
            </Pressable>

            <Pressable
              onPress={() => goTo("register")}
              style={({ pressed }) => [
                styles.welcomeOutlineBtn,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.isDark ? theme.line : "#D8DDD9",
                  opacity: pressed ? 0.78 : 1,
                },
              ]}
            >
              <Text style={[styles.welcomeOutlineText, { color: theme.ink }]}>Crear cuenta</Text>
            </Pressable>

            <Pressable
              onPress={() => loginDemo("camper")}
              style={({ pressed }) => [{ paddingVertical: 8, opacity: pressed ? 0.65 : 1 }]}
            >
              <Text style={{ fontSize: 12.5, fontWeight: "700", color: theme.secondary, textAlign: "center" }}>
                Explorar cuenta demostrativa →
              </Text>
            </Pressable>
          </View>
        </SafeAreaView>
      </View>
    );
  }

  const isAuthForm = stage === "login" || stage === "register" || stage === "recovery";

  return (
    <View style={[styles.flex, { backgroundColor: theme.bg }]}>
      <StatusBar style={isAuthForm ? "light" : dark ? "light" : "dark"} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          contentContainerStyle={isAuthForm ? styles.authFormScroll : styles.authScroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {isAuthForm ? (
            renderCurvedCampHero({
              compact: true,
              onBack: () => {
                setFormError("");
                setRecoverySent(false);
                goTo(stage === "recovery" ? "login" : "welcome");
              },
            })
          ) : (
            <SafeAreaView edges={["top"]} style={styles.authTopRow}>
              <Pressable
                onPress={() => {
                  setFormError("");
                  setRecoverySent(false);
                  if (stage === "setup") {
                    if (setupStep > 0)
                      setSetupStep(setupStep === CONFIRM_STEP && !doesClasses ? CLASS_STEP - 1 : setupStep - 1);
                    else setStage("register");
                  } else {
                    goTo("welcome");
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
            </SafeAreaView>
          )}

          {isAuthForm && (
            <View style={styles.authFormBody}>
              <View style={styles.authHeaderCentered}>
                <Text style={[styles.h1Centered, { color: theme.ink }]}>
                  {stage === "login"
                    ? "INICIAR SESIÓN"
                    : stage === "register"
                      ? "CREAR CUENTA"
                      : "RECUPERAR ACCESO"}
                </Text>
                <Text style={[styles.descCentered, { color: theme.muted }]}>
                  {stage === "login"
                    ? "Accede a tu credencial, agenda, club y red social."
                    : stage === "register"
                      ? "Completa tus datos; luego eliges tu asociación, zona y club."
                      : "Te enviaremos un código para crear una nueva contraseña."}
                </Text>
                {stage !== "recovery" && (
                  <Pressable onPress={() => setTypesOpen(true)} style={{ marginTop: 8 }}>
                    <Text style={{ fontSize: 12.5, fontWeight: "700", color: theme.secondary, textAlign: "center" }}>
                      ¿Acampante, director u organizador? Ver tipos de cuenta →
                    </Text>
                  </Pressable>
                )}
              </View>

              <View
                style={[
                  styles.authCard,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.line,
                    shadowColor: dark ? "#000" : "#0F2933",
                  },
                ]}
              >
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
                        style={[
                          styles.segmentBtn,
                          stage === k && [styles.segmentBtnActive, { backgroundColor: theme.surface }],
                        ]}
                      >
                        <Text
                          style={{
                            fontWeight: stage === k ? "700" : "500",
                            fontSize: 13.5,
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
                    <Text style={{ color: theme.ink, fontSize: 12.5, lineHeight: 18 }}>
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

                <View style={{ gap: 14, marginTop: stage !== "recovery" ? 18 : 4 }}>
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
                      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                        <Text style={[styles.label, { color: theme.ink }]}>Contraseña</Text>
                        {stage === "login" && (
                          <Pressable onPress={() => goTo("recovery")} style={{ marginBottom: 6 }}>
                            <Text style={{ fontSize: 12, fontWeight: "700", color: theme.secondary }}>
                              ¿La olvidaste?
                            </Text>
                          </Pressable>
                        )}
                      </View>
                      <View
                        style={[
                          styles.passwordWrap,
                          { backgroundColor: theme.bg, borderColor: theme.line },
                        ]}
                      >
                        <TextInput
                          value={password}
                          onChangeText={setPassword}
                          secureTextEntry={!showPassword}
                          autoComplete={stage === "register" ? "new-password" : "current-password"}
                          placeholder={stage === "register" ? "Mínimo 8 caracteres" : "Tu contraseña"}
                          placeholderTextColor={theme.muted}
                          style={[styles.passwordInput, { color: theme.ink }]}
                        />
                        <Pressable
                          onPress={() => setShowPassword((v) => !v)}
                          hitSlop={8}
                          accessibilityLabel={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
                          style={styles.eyeBtn}
                        >
                          {showPassword ? (
                            <EyeOff size={18} color={theme.muted} />
                          ) : (
                            <Eye size={18} color={theme.muted} />
                          )}
                        </Pressable>
                      </View>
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
                    <View style={{ gap: 12 }}>
                      <View style={{ alignItems: "center", paddingVertical: 4 }}>
                        <Mail size={26} color={theme.secondary} />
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
                          <Text style={{ color: theme.primaryInk, fontWeight: "700" }}>Cambiar contraseña y entrar</Text>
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
                      style={{ marginTop: 4 }}
                      onPress={
                        stage === "login" ? handleLogin : stage === "register" ? handleRegisterNext : handleRecovery
                      }
                    >
                      {busy ? (
                        <ActivityIndicator color={theme.primaryInk} />
                      ) : (
                        <Text style={{ color: theme.primaryInk, fontWeight: "700", fontSize: 15 }}>
                          {stage === "login"
                            ? "Entrar a CampoDex"
                            : stage === "register"
                              ? "Continuar · elegir mi club"
                              : "Enviarme un código"}
                        </Text>
                      )}
                    </Button>
                  )}
                </View>
              </View>

              <View style={styles.demoFooter}>
                <Text style={[styles.demoEyebrow, { color: theme.muted }]}>
                  ACCESO RÁPIDO · PROTOTIPO
                </Text>
                <View style={{ gap: 8 }}>
                  <Pressable
                    onPress={() => loginDemo("camper")}
                    style={({ pressed }) => [
                      styles.demoPrimaryRow,
                      {
                        backgroundColor: theme.surface,
                        borderColor: theme.line,
                        opacity: pressed ? 0.78 : 1,
                      },
                    ]}
                  >
                    <View style={[styles.demoIconBox, { backgroundColor: theme.secondarySoft }]}>
                      <UserCheck size={16} color={theme.secondary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: 13.5, fontWeight: "700", color: theme.ink }}>
                        Acampante · Daniel Martínez
                      </Text>
                      <Text style={{ fontSize: 11.5, color: theme.muted }}>
                        Feed social, agenda, especialidades y credencial QR
                      </Text>
                    </View>
                    <ArrowRight size={15} color={theme.muted} />
                  </Pressable>
                  <View style={{ flexDirection: "row", gap: 8 }}>
                    <Pressable
                      onPress={() => loginDemo("club_director")}
                      style={({ pressed }) => [
                        styles.demoMiniBtn,
                        {
                          backgroundColor: theme.surface,
                          borderColor: theme.line,
                          opacity: pressed ? 0.78 : 1,
                        },
                      ]}
                    >
                      <Text style={{ fontSize: 12.5, fontWeight: "700", color: theme.ink }}>Director</Text>
                      <Text style={{ fontSize: 11, color: theme.muted }}>Josué</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => loginDemo("organizer")}
                      style={({ pressed }) => [
                        styles.demoMiniBtn,
                        {
                          backgroundColor: theme.surface,
                          borderColor: theme.line,
                          opacity: pressed ? 0.78 : 1,
                        },
                      ]}
                    >
                      <Text style={{ fontSize: 12.5, fontWeight: "700", color: theme.ink }}>Organizador</Text>
                      <Text style={{ fontSize: 11, color: theme.muted }}>Carlos</Text>
                    </Pressable>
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
                        setNoClub(false);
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
                    <ClubContactCard
                      association={association}
                      onBack={() => setAddingClub(false)}
                      onContinueWithoutClub={() => {
                        setNoClub(true);
                        setClubId(null);
                        setAddingClub(false);
                        setFormError("");
                        setSetupStep(2);
                      }}
                    />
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

              {setupStep === CLASS_STEP && classId && (
                <View style={{ gap: 14 }}>
                  <View>
                    <Text style={[styles.eyebrow, { color: theme.secondary }]}>CLASE PROGRESIVA</Text>
                    <Text style={[styles.h2, { color: theme.ink }]}>¿Qué clase estás haciendo?</Text>
                    <Text style={[styles.desc, { color: theme.muted }]}>
                      Elige la clase de este año. Guía Mayor no aparece porque la imparte la asociación.
                    </Text>
                  </View>
                  <ClassPicker
                    value={classId}
                    onChange={(id) => {
                      setFormError("");
                      if (id !== classId) setEvidence([]);
                      setClassId(id);
                    }}
                  />
                  <EvidencePicker classId={classId} value={evidence} onChange={setEvidence} />
                  {previousClasses(classId).length > 0 && evidence.length === 0 && (
                    <Checkbox checked={evidenceLater} onToggle={() => setEvidenceLater((v) => !v)}>
                      <Text style={{ fontSize: 13, color: theme.ink, lineHeight: 19 }}>
                        No la tengo a mano: la subiré después desde «Mi tarjeta de clase».
                      </Text>
                    </Checkbox>
                  )}
                </View>
              )}

              {setupStep === CONFIRM_STEP && (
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
                        {club?.name ?? (noClub ? "Sin club por ahora" : "—")}
                      </Text>
                    </View>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 6 }}>
                      <Building2 size={13} color="#EFC43B" />
                      <Text style={{ color: "#F7F8F5", fontSize: 12, flex: 1 }}>
                        {[association?.code, zone?.name].filter(Boolean).join(" · ")}
                      </Text>
                    </View>
                    {doesClasses && chosenClass && (
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginTop: 10 }}>
                        <ClassBadge cls={chosenClass} size={26} />
                        <Text style={{ color: "#F7F8F5", fontSize: 12.5, fontWeight: "700", flex: 1 }}>
                          Clase {chosenClass.name}
                          <Text style={{ fontWeight: "400", color: "rgba(247,248,245,0.7)" }}>
                            {previousClasses(chosenClass.id).length === 0
                              ? ""
                              : evidence.length > 0
                                ? ` · ${evidence.length} foto${evidence.length > 1 ? "s" : ""} de evidencia`
                                : " · evidencia pendiente"}
                          </Text>
                        </Text>
                      </View>
                    )}
                  </View>

                  <View style={[styles.card, { backgroundColor: theme.accentSoft, borderColor: theme.line }]}>
                    <Text style={{ fontSize: 12.5, color: theme.ink, lineHeight: 18 }}>
                      {club
                        ? `Tu solicitud llegará al director de ${club.name}. Cuando apruebe tu ingreso${
                            doesClasses && chosenClass && previousClasses(chosenClass.id).length > 0 ? " y la evidencia de tu clase" : ""
                          }, tu QR quedará activo.`
                        : "Sin club, tu QR quedará inactivo hasta que un director o un organizador te agregue a uno."}
                    </Text>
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

      <BottomSheet open={typesOpen} onClose={() => setTypesOpen(false)} title="Tipos de cuenta">
        <AccountTypesList />
      </BottomSheet>

      <BottomSheet
        open={legalOpen !== null}
        onClose={() => setLegalOpen(null)}
        title={legalOpen === "privacidad" ? "Política de Privacidad" : "Términos y Condiciones"}
      >
        {legalOpen && <LegalDocumentView slug={legalOpen} />}
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  splash: {
    flex: 1,
    backgroundColor: "#08171D",
    alignItems: "center",
    justifyContent: "center",
    padding: 32,
  },
  splashRings: {
    width: 148,
    height: 148,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 22,
  },
  splashRingOuter: {
    position: "absolute",
    width: 148,
    height: 148,
    borderRadius: 74,
    borderWidth: 1,
    borderColor: "rgba(239,196,59,0.12)",
  },
  splashRingInner: {
    position: "absolute",
    width: 112,
    height: 112,
    borderRadius: 56,
    borderWidth: 1,
    borderColor: "rgba(239,196,59,0.22)",
  },
  splashLogo: {
    width: 78,
    height: 78,
    borderRadius: 24,
    backgroundColor: "rgba(248,249,247,0.07)",
    borderWidth: 1,
    borderColor: "rgba(239,196,59,0.42)",
    alignItems: "center",
    justifyContent: "center",
  },
  splashTitle: {
    fontSize: 36,
    fontWeight: "800",
    color: "#F8F9F7",
    letterSpacing: -1.1,
  },
  splashSub: {
    fontSize: 10,
    fontWeight: "700",
    letterSpacing: 3.4,
    color: "#EFC43B",
    marginTop: 6,
  },
  splashMotto: {
    color: "rgba(248,249,247,0.68)",
    marginTop: 14,
    textAlign: "center",
    fontSize: 14,
    lineHeight: 20,
    maxWidth: 260,
  },
  splashBottomHint: {
    position: "absolute",
    bottom: 44,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.06)",
  },
  splashBottomText: {
    color: "rgba(248,249,247,0.5)",
    fontSize: 11.5,
    fontWeight: "600",
    letterSpacing: 0.3,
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
  h1: { fontSize: 28, fontWeight: "800", letterSpacing: -0.8, marginTop: 4 },
  h1Centered: { fontSize: 24, fontWeight: "800", letterSpacing: 1.4, textAlign: "center" },
  h2: { fontSize: 22, fontWeight: "800", letterSpacing: -0.5 },
  desc: { fontSize: 14, lineHeight: 21, marginTop: 6 },
  descCentered: { fontSize: 13.5, lineHeight: 20, marginTop: 6, textAlign: "center", maxWidth: 290 },
  curvedHero: {
    width: "100%",
    position: "relative",
    overflow: "hidden",
    backgroundColor: "#0E242B",
    alignItems: "center",
    justifyContent: "center",
  },
  curvedHeroTall: {
    height: "56%",
    minHeight: 330,
  },
  curvedHeroCompact: {
    height: 228,
  },
  curvedHeroImg: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: "100%",
    height: "100%",
  },
  curvedTopBar: {
    position: "absolute",
    top: 0,
    left: 16,
    right: 16,
    paddingTop: 10,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  heroBackCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.9)",
    alignItems: "center",
    justifyContent: "center",
  },
  heroCenterBrand: {
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  whiteBrandCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    gap: 3,
    shadowColor: "#081419",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 18,
    elevation: 8,
  },
  whiteBrandCircleCompact: {
    width: 68,
    height: 68,
    borderRadius: 34,
  },
  circleBrandMicro: {
    fontSize: 7.5,
    fontWeight: "800",
    letterSpacing: 1.4,
    color: "#0E242B",
  },
  heroWordmark: {
    color: "#FFFFFF",
    fontSize: 25,
    fontWeight: "800",
    letterSpacing: 2.2,
    marginTop: 12,
  },
  heroSubWordmark: {
    color: "rgba(255,255,255,0.88)",
    fontSize: 13.5,
    fontWeight: "500",
    marginTop: 2,
    letterSpacing: 0.3,
  },
  curveSvgWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: -1,
    height: 44,
  },
  welcomeBody: {
    flex: 1,
    paddingHorizontal: 28,
    paddingTop: 8,
    paddingBottom: 22,
    alignItems: "center",
    justifyContent: "space-between",
  },
  welcomeCopy: {
    alignItems: "center",
    gap: 10,
  },
  welcomeHeading: {
    fontSize: 28,
    fontWeight: "800",
    letterSpacing: 1.6,
    textAlign: "center",
  },
  welcomeSub: {
    fontSize: 14,
    lineHeight: 21,
    textAlign: "center",
    maxWidth: 290,
  },
  welcomeButtons: {
    width: "100%",
    maxWidth: 280,
    gap: 12,
    alignItems: "center",
  },
  welcomePrimaryBtn: {
    width: "100%",
    minHeight: 52,
    borderRadius: 999,
    alignItems: "center",
    justifyContent: "center",
  },
  welcomePrimaryText: {
    fontSize: 15,
    fontWeight: "700",
    letterSpacing: -0.1,
  },
  welcomeOutlineBtn: {
    width: "100%",
    minHeight: 52,
    borderRadius: 999,
    borderWidth: 1.25,
    alignItems: "center",
    justifyContent: "center",
  },
  welcomeOutlineText: {
    fontSize: 15,
    fontWeight: "600",
    letterSpacing: -0.1,
  },
  authFormScroll: { paddingBottom: 42 },
  authFormBody: { paddingHorizontal: 20, paddingTop: 4 },
  authHeaderCentered: { alignItems: "center", marginBottom: 18 },
  authScroll: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 42 },
  authHeaderBlock: { marginBottom: 18 },
  authCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.06,
    shadowRadius: 22,
    elevation: 4,
  },
  authTopRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  backIcon: { width: 40, height: 40, marginLeft: -10, alignItems: "center", justifyContent: "center" },
  pillTag: { paddingHorizontal: 12, paddingVertical: 5, borderRadius: 999, borderWidth: 1 },
  authMark: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: "#0F2933",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 14,
  },
  segment: { flexDirection: "row", padding: 4, borderRadius: 14 },
  segmentBtn: { flex: 1, minHeight: 40, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  segmentBtnActive: {
    shadowColor: "#0F2933",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  errBox: { padding: 12, borderRadius: 12, marginTop: 12 },
  label: { fontSize: 12.5, fontWeight: "700", marginBottom: 6 },
  input: {
    minHeight: 50,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    fontSize: 14.5,
  },
  passwordWrap: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 50,
    borderWidth: 1,
    borderRadius: 14,
    paddingLeft: 14,
    paddingRight: 6,
  },
  passwordInput: {
    flex: 1,
    fontSize: 14.5,
    paddingVertical: 10,
  },
  eyeBtn: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  card: { padding: 16, borderRadius: 16, borderWidth: 1 },
  demoFooter: { marginTop: 22, gap: 10 },
  demoEyebrow: {
    fontSize: 10.5,
    fontWeight: "800",
    letterSpacing: 1.2,
    textAlign: "center",
  },
  demoPrimaryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 13,
    borderRadius: 16,
    borderWidth: 1,
  },
  demoIconBox: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  demoMiniBtn: {
    flex: 1,
    paddingVertical: 11,
    paddingHorizontal: 13,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    gap: 2,
  },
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
