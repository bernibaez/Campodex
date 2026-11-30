import React, { useEffect, useMemo, useState } from "react";
import {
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
  Check,
  CheckCircle2,
  Compass,
  KeyRound,
  Mail,
  Map,
  ShieldCheck,
  Sparkles,
  TentTree,
  UserCheck,
  Users,
} from "lucide-react-native";
import {
  associations,
  CAMP_PHOTOS,
  camporeeInfo,
  churches,
  clubsCatalog,
  districts,
  unions,
} from "../../data";
import { useAppState } from "../../state/AppState";
import { isSupabaseConfigured } from "../../services/supabaseClient";
import type { ClubPosition, MemberCategory, UserProfile } from "../../types";
import { getInitials } from "../../utils/helpers";
import { FadeInView } from "../../components/Motion";
import { Button } from "../../components/ui";
import Animated, { Easing, FadeIn } from "react-native-reanimated";

type AuthStage = "splash" | "onboarding" | "login" | "register" | "recovery" | "setup";

const SLIDES = [
  {
    icon: TentTree,
    photo: CAMP_PHOTOS.formation,
    eyebrow: "CAMPODEX · 2027",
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
  { value: "Aventurero", desc: "6 a 9 años · Descubrimiento y familia" },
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

export function AuthFlow() {
  const {
    theme,
    dark,
    loginDemo,
    loginWithSupabase,
    registerWithSupabase,
    completeAuth,
    supabaseConnected,
  } = useAppState();
  const [stage, setStage] = useState<AuthStage>("splash");
  const [slideIdx, setSlideIdx] = useState(0);

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [recoverySent, setRecoverySent] = useState(false);
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [setupStep, setSetupStep] = useState(0);
  const [unionId, setUnionId] = useState(unions[0].id);
  const [associationId, setAssociationId] = useState(associations[0].id);
  const [districtId, setDistrictId] = useState(districts[0].id);
  const [churchId, setChurchId] = useState(churches[0].id);
  const [clubId, setClubId] = useState(clubsCatalog[0].id);
  const [category, setCategory] = useState<MemberCategory>("Guía Mayor");
  const [position, setPosition] = useState<ClubPosition>("Consejero");

  useEffect(() => {
    if (stage !== "splash") return;
    const t = setTimeout(() => setStage("onboarding"), 1400);
    return () => clearTimeout(t);
  }, [stage]);

  const filteredAssocs = useMemo(() => associations.filter((a) => a.unionId === unionId), [unionId]);
  const filteredDistricts = useMemo(
    () => districts.filter((d) => d.associationId === associationId),
    [associationId],
  );
  const filteredChurches = useMemo(
    () => churches.filter((c) => c.districtId === districtId),
    [districtId],
  );
  const filteredClubs = useMemo(
    () => clubsCatalog.filter((c) => c.churchId === churchId),
    [churchId],
  );

  const selectUnion = (id: string) => {
    setUnionId(id);
    const a = associations.find((x) => x.unionId === id);
    if (a) selectAssoc(a.id);
  };
  const selectAssoc = (id: string) => {
    setAssociationId(id);
    const d = districts.find((x) => x.associationId === id);
    if (d) selectDistrict(d.id);
  };
  const selectDistrict = (id: string) => {
    setDistrictId(id);
    const ch = churches.find((x) => x.districtId === id);
    if (ch) selectChurch(ch.id);
  };
  const selectChurch = (id: string) => {
    setChurchId(id);
    const cl = clubsCatalog.find((x) => x.churchId === id);
    if (cl) setClubId(cl.id);
  };

  const validEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

  const handleLogin = async () => {
    if (!validEmail(email)) return setFormError("Ingresa un correo electrónico válido.");
    if (password.length < 6) return setFormError("La contraseña debe tener al menos 6 caracteres.");
    setFormError("");
    if (isSupabaseConfigured) {
      setSubmitting(true);
      const res = await loginWithSupabase(email, password);
      setSubmitting(false);
      if (!res.ok) {
        const msg =
          res.error && res.error.toLowerCase().includes("invalid login credentials")
            ? "Correo o contraseña incorrectos. Registra una cuenta o usa el selector demostrativo."
            : res.error || "No se pudo iniciar sesión en Supabase.";
        setFormError(msg);
      }
      return;
    }
    loginDemo();
  };

  const handleRegisterNext = () => {
    if (fullName.trim().length < 3) return setFormError("Escribe tu nombre completo.");
    if (!validEmail(email)) return setFormError("Ingresa un correo electrónico válido.");
    if (password.length < 6) return setFormError("Crea una contraseña de al menos 6 caracteres.");
    setFormError("");
    setSetupStep(0);
    setStage("setup");
  };

  const handleRecovery = () => {
    if (!validEmail(email)) return setFormError("Ingresa el correo registrado.");
    setFormError("");
    setRecoverySent(true);
  };

  const handleConfirm = async () => {
    const u = unions.find((x) => x.id === unionId) || unions[0];
    const a = associations.find((x) => x.id === associationId) || associations[0];
    const d = districts.find((x) => x.id === districtId) || districts[0];
    const ch = churches.find((x) => x.id === churchId) || churches[0];
    const cl = clubsCatalog.find((x) => x.id === clubId) || clubsCatalog[0];
    const cleanName = fullName.trim() || "Daniel Martínez";
    const prefix = category === "Aventurero" ? "AV" : category === "Conquistador" ? "CQ" : "GM";

    if (isSupabaseConfigured && validEmail(email) && password.length >= 6) {
      setSubmitting(true);
      await registerWithSupabase(email, password, cleanName, {
        clubSlug: cl.id,
        category,
        position,
      });
      setSubmitting(false);
    }

    const profile: UserProfile = {
      id: `usr-${Date.now()}`,
      uniqueCode: `${prefix}-2027-${Math.floor(1000 + Math.random() * 8999)}`,
      fullName: cleanName,
      firstName: cleanName.split(/\s+/)[0],
      email: email.trim() || "participante@campodex.demo",
      avatarInitials: getInitials(cleanName),
      role: "camper",
      category,
      position,
      unionId: u.id,
      unionName: u.name,
      associationId: a.id,
      associationName: a.shortName,
      zoneName: "Zona Sur-Oeste",
      districtId: d.id,
      districtName: d.name.replace(/^Distrito\s+/i, ""),
      churchId: ch.id,
      churchName: ch.name,
      clubId: cl.id,
      clubName: cl.name,
      clubCategory: category,
      camporeeIds: ["cc-firmes-2027"],
      accountStatus: "active",
      verificationStatus: "pending",
      credentialStatus: "pending",
      completedSpecialtiesBase: 12,
      isDemoAccount: false,
    };
    completeAuth(profile);
  };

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
            Campode<Text style={{ color: "#EFC43B" }}>x</Text>
          </Text>
          <Text style={[styles.splashSub, { textAlign: "center" }]}>MINISTERIO JUVENIL</Text>
          <Text style={styles.splashMotto}>
            {camporeeInfo.name} · {camporeeInfo.motto}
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
              <Text style={styles.onboardBadgeText}>Campodex</Text>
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
        <ScrollView contentContainerStyle={styles.authScroll} showsVerticalScrollIndicator={false}>
          <View style={styles.authTopRow}>
            <Pressable
              onPress={() => {
                setFormError("");
                setRecoverySent(false);
                if (stage === "setup") {
                  if (setupStep > 0) setSetupStep(setupStep - 1);
                  else setStage("register");
                } else {
                  setStage(stage === "login" ? "onboarding" : "login");
                }
              }}
              style={styles.backIcon}
            >
              <ArrowLeft size={20} color={theme.ink} />
            </Pressable>
            <View style={[styles.pillTag, { backgroundColor: theme.surface, borderColor: theme.line }]}>
              <Text style={{ fontSize: 11, fontWeight: "600", color: theme.muted }}>
                {stage === "setup"
                  ? `Paso ${setupStep + 1} de 4`
                  : supabaseConnected
                    ? "Supabase conectado · 2027"
                    : "Firmes en la Fe 2027"}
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
                  ? "Accede a tu credencial, agenda y club en Firmes en la Fe 2027."
                  : stage === "register"
                    ? "Completa tus datos y vincula tu club adventista."
                    : "Enviaremos un enlace demostrativo a tu correo."}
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
                      onPress={() => {
                        setFormError("");
                        setStage(k);
                      }}
                      style={[
                        styles.segmentBtn,
                        stage === k && { backgroundColor: theme.surface },
                      ]}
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

              {formError.length > 0 && (
                <View style={[styles.errBox, { backgroundColor: theme.dangerSoft }]}>
                  <Text style={{ color: theme.danger, fontSize: 13, fontWeight: "600" }}>
                    {formError}
                  </Text>
                </View>
              )}

              <View style={{ gap: 12, marginTop: 18 }}>
                {stage === "register" && (
                  <View>
                    <Text style={[styles.label, { color: theme.ink }]}>Nombre completo</Text>
                    <TextInput
                      value={fullName}
                      onChangeText={setFullName}
                      placeholder="Ej. Daniel Martínez"
                      placeholderTextColor={theme.muted}
                      style={[
                        styles.input,
                        { backgroundColor: theme.surface, borderColor: theme.line, color: theme.ink },
                      ]}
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
                      placeholder="nombre@club.org"
                      placeholderTextColor={theme.muted}
                      style={[
                        styles.input,
                        { backgroundColor: theme.surface, borderColor: theme.line, color: theme.ink },
                      ]}
                    />
                  </View>
                )}

                {stage !== "recovery" && (
                  <View>
                    <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
                      <Text style={[styles.label, { color: theme.ink }]}>Contraseña</Text>
                      {stage === "login" && (
                        <Pressable onPress={() => setStage("recovery")}>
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
                      placeholder="Mínimo 6 caracteres"
                      placeholderTextColor={theme.muted}
                      style={[
                        styles.input,
                        { backgroundColor: theme.surface, borderColor: theme.line, color: theme.ink },
                      ]}
                    />
                  </View>
                )}

                {stage === "recovery" && recoverySent ? (
                  <View
                    style={[
                      styles.card,
                      { backgroundColor: theme.surface, borderColor: theme.line, alignItems: "center" },
                    ]}
                  >
                    <Mail size={24} color={theme.secondary} />
                    <Text style={{ fontSize: 16, fontWeight: "700", color: theme.ink, marginTop: 8 }}>
                      Instrucciones enviadas
                    </Text>
                    <Text style={{ fontSize: 13, color: theme.muted, textAlign: "center", marginTop: 4 }}>
                      Recuperación simulada enviada a {email}.
                    </Text>
                    <Button
                      fullWidth
                      variant="secondary"
                      style={{ marginTop: 14 }}
                      onPress={() => {
                        setRecoverySent(false);
                        setStage("login");
                      }}
                    >
                      Volver a iniciar sesión
                    </Button>
                  </View>
                ) : (
                  <Button
                    fullWidth
                    disabled={submitting}
                    onPress={
                      stage === "login"
                        ? () => {
                            void handleLogin();
                          }
                        : stage === "register"
                          ? handleRegisterNext
                          : handleRecovery
                    }
                  >
                    {submitting
                      ? "Verificando en Supabase..."
                      : stage === "login"
                        ? "Entrar a Campodex"
                        : stage === "register"
                          ? "Continuar a mi club"
                          : "Enviar enlace de recuperación"}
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
                {[0, 1, 2, 3].map((idx) => (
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

              {setupStep === 0 && (
                <View style={{ gap: 10 }}>
                  <Text style={[styles.eyebrow, { color: theme.secondary }]}>ORGANIZACIÓN</Text>
                  <Text style={[styles.h2, { color: theme.ink }]}>Unión y Asociación</Text>
                  <Text style={[styles.label, { color: theme.muted }]}>Unión</Text>
                  {unions.map((u) => (
                    <Pressable
                      key={u.id}
                      onPress={() => selectUnion(u.id)}
                      style={[
                        styles.optionRow,
                        {
                          backgroundColor: unionId === u.id ? theme.secondarySoft : theme.surface,
                          borderColor: unionId === u.id ? theme.secondary : theme.line,
                        },
                      ]}
                    >
                      <Text style={{ fontWeight: "600", color: theme.ink }}>{u.name}</Text>
                      {unionId === u.id && <Check size={15} color={theme.secondary} />}
                    </Pressable>
                  ))}

                  <Text style={[styles.label, { color: theme.muted, marginTop: 6 }]}>
                    Asociación o Misión
                  </Text>
                  {filteredAssocs.map((a) => (
                    <Pressable
                      key={a.id}
                      onPress={() => selectAssoc(a.id)}
                      style={[
                        styles.optionRow,
                        {
                          backgroundColor: associationId === a.id ? theme.secondarySoft : theme.surface,
                          borderColor: associationId === a.id ? theme.secondary : theme.line,
                        },
                      ]}
                    >
                      <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                        <Building2 size={15} color={theme.secondary} />
                        <Text style={{ fontWeight: "600", color: theme.ink }}>{a.name}</Text>
                      </View>
                      {associationId === a.id && <Check size={15} color={theme.secondary} />}
                    </Pressable>
                  ))}
                </View>
              )}

              {setupStep === 1 && (
                <View style={{ gap: 10 }}>
                  <Text style={[styles.eyebrow, { color: theme.secondary }]}>COMUNIDAD LOCAL</Text>
                  <Text style={[styles.h2, { color: theme.ink }]}>Distrito, iglesia y club</Text>
                  <Text style={[styles.label, { color: theme.muted }]}>Distrito</Text>
                  {filteredDistricts.map((d) => (
                    <Pressable
                      key={d.id}
                      onPress={() => selectDistrict(d.id)}
                      style={[
                        styles.optionRow,
                        {
                          backgroundColor: districtId === d.id ? theme.secondarySoft : theme.surface,
                          borderColor: districtId === d.id ? theme.secondary : theme.line,
                        },
                      ]}
                    >
                      <Text style={{ fontWeight: "600", color: theme.ink }}>{d.name}</Text>
                      {districtId === d.id && <Check size={15} color={theme.secondary} />}
                    </Pressable>
                  ))}

                  <Text style={[styles.label, { color: theme.muted, marginTop: 4 }]}>Iglesia</Text>
                  {filteredChurches.map((ch) => (
                    <Pressable
                      key={ch.id}
                      onPress={() => selectChurch(ch.id)}
                      style={[
                        styles.optionRow,
                        {
                          backgroundColor: churchId === ch.id ? theme.secondarySoft : theme.surface,
                          borderColor: churchId === ch.id ? theme.secondary : theme.line,
                        },
                      ]}
                    >
                      <Text style={{ fontWeight: "600", color: theme.ink }}>{ch.name}</Text>
                      {churchId === ch.id && <Check size={15} color={theme.secondary} />}
                    </Pressable>
                  ))}

                  <Text style={[styles.label, { color: theme.muted, marginTop: 4 }]}>Club</Text>
                  {(filteredClubs.length > 0 ? filteredClubs : clubsCatalog.slice(0, 3)).map((cl) => (
                    <Pressable
                      key={cl.id}
                      onPress={() => setClubId(cl.id)}
                      style={[
                        styles.optionRow,
                        {
                          backgroundColor: clubId === cl.id ? theme.secondarySoft : theme.surface,
                          borderColor: clubId === cl.id ? theme.secondary : theme.line,
                        },
                      ]}
                    >
                      <View>
                        <Text style={{ fontWeight: "600", color: theme.ink }}>{cl.name}</Text>
                        <Text style={{ fontSize: 12, color: theme.muted }}>
                          Dir. {cl.director} · {cl.memberCount} integrantes
                        </Text>
                      </View>
                      {clubId === cl.id && <Check size={15} color={theme.secondary} />}
                    </Pressable>
                  ))}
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
                  <Text style={[styles.label, { color: theme.muted, marginTop: 6 }]}>Cargo</Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                    {POSITIONS.map((p) => (
                      <Pressable
                        key={p}
                        onPress={() => setPosition(p)}
                        style={{
                          paddingHorizontal: 13,
                          paddingVertical: 9,
                          borderRadius: 999,
                          borderWidth: 1,
                          borderColor: position === p ? theme.primary : theme.line,
                          backgroundColor: position === p ? theme.primary : theme.surface,
                        }}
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
                <View style={{ gap: 12 }}>
                  <Text style={[styles.eyebrow, { color: theme.secondary }]}>CONFIRMACIÓN</Text>
                  <Text style={[styles.h2, { color: theme.ink }]}>Todo listo para tu camporee</Text>
                  <View style={styles.confirmCard}>
                    <Text style={{ color: "#EFC43B", fontSize: 10.5, fontWeight: "700", letterSpacing: 0.8 }}>
                      {category.toUpperCase()} · {position.toUpperCase()}
                    </Text>
                    <Text style={{ color: "#F7F8F5", fontSize: 20, fontWeight: "700", marginTop: 4 }}>
                      {fullName.trim() || "Daniel Martínez"}
                    </Text>
                    <Text style={{ color: "rgba(247,248,245,0.7)", fontSize: 12, marginTop: 2 }}>
                      {email}
                    </Text>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 12 }}>
                      <Users size={13} color="#EFC43B" />
                      <Text style={{ color: "#F7F8F5", fontSize: 12, fontWeight: "600" }}>
                        {(clubsCatalog.find((c) => c.id === clubId) || clubsCatalog[0]).name} ·{" "}
                        {(associations.find((a) => a.id === associationId) || associations[0]).shortName}
                      </Text>
                    </View>
                  </View>
                </View>
              )}

              <Button
                fullWidth
                disabled={submitting}
                style={{ marginTop: 10 }}
                onPress={() => {
                  if (setupStep < 3) setSetupStep(setupStep + 1);
                  else void handleConfirm();
                }}
              >
                {submitting
                  ? "Creando cuenta..."
                  : setupStep < 3
                    ? "Siguiente paso"
                    : "Confirmar perfil y entrar"}
              </Button>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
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
});
