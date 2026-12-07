import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import {
  Award,
  Building2,
  CalendarCheck,
  ChevronRight,
  ClipboardList,
  FileBadge,
  History,
  Camera,
  LogOut,
  Medal,
  MessageCircle,
  Pencil,
  QrCode,
  Settings,
  ShieldCheck,
  Users,
} from "lucide-react-native";
import { pastCamporees } from "../data";
import { useAppState } from "../state/AppState";
import {
  Button,
  ListRow,
  PageHeader,
  SectionTitle,
  ThemeToggleButton,
} from "../components/ui";
import { Avatar, RankCard } from "../components/SocialUI";
import { friendlySocialError, socialService } from "../services/socialService";
import { rankFor } from "../services/rankService";
import { useMyXp, useOpenPerson, useSocialCtx, useUnreadMessages } from "../state/socialNav";

export function ProfileScreen() {
  const {
    theme,
    user,
    navigate,
    role,
    setRole,
    attendedCount,
    totalTrackedAttendance,
    completedSpecialtiesCount,
    badges,
    logout,
    notify,
  } = useAppState();
  const ctx = useSocialCtx();
  const xp = useMyXp();
  const unreadMessages = useUnreadMessages();
  const openPerson = useOpenPerson();
  const [photoUrl, setPhotoUrl] = useState<string | null | undefined>(user.photoUrl);
  const [bio, setBio] = useState<string>("");
  const [editingBio, setEditingBio] = useState(false);
  const [bioDraft, setBioDraft] = useState("");
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    let alive = true;
    socialService
      .myExtras(ctx)
      .then((x) => {
        if (!alive) return;
        if (x.photoUrl !== undefined) setPhotoUrl(x.photoUrl ?? user.photoUrl);
        setBio(x.bio ?? "");
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [ctx, user.photoUrl]);

  const changePhoto = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ quality: 0.6, allowsEditing: true, aspect: [1, 1], mediaTypes: ["images"] });
    if (res.canceled || !res.assets[0]) return;
    setUploading(true);
    try {
      const out = await socialService.updateMyProfile(ctx, { photoUri: res.assets[0].uri });
      setPhotoUrl(out.photoUrl);
      notify("Foto de perfil actualizada");
    } catch (e) {
      notify(friendlySocialError(e));
    } finally {
      setUploading(false);
    }
  };

  const saveBio = async () => {
    try {
      const out = await socialService.updateMyProfile(ctx, { bio: bioDraft });
      setBio(out.bio ?? "");
      setEditingBio(false);
    } catch (e) {
      notify(friendlySocialError(e));
    }
  };

  const unlockedCount = badges.filter((b) => b.unlocked).length;

  const menuRows = [
    {
      icon: MessageCircle,
      title: "Mensajes y amigos",
      detail: unreadMessages > 0 ? `${unreadMessages} sin leer` : "Chats, solicitudes y buscar personas",
      screen: "social" as const,
    },
    {
      icon: Users,
      title: `Club ${user.clubName}`,
      detail: "Director, participantes y evaluaciones",
      screen: "club" as const,
    },
    {
      icon: CalendarCheck,
      title: "Historial de asistencia",
      detail: `${Math.round((attendedCount / totalTrackedAttendance) * 100)}% completado`,
      screen: "attendance" as const,
    },
    {
      icon: Award,
      title: "Especialidades",
      detail: `${completedSpecialtiesCount} aprobadas`,
      screen: "specialties" as const,
    },
    {
      icon: ClipboardList,
      title: "Mi tarjeta de clase",
      detail: "Clase progresiva y puntos completados",
      screen: "class-card" as const,
    },
    {
      icon: Medal,
      title: "Logros",
      detail: "Insignias desbloqueadas",
      screen: "passport" as const,
    },
    {
      icon: Award,
      title: "Carpeta Guía Mayor",
      detail: "Requisitos, evidencias y progreso",
      screen: "master-guide" as const,
    },
    {
      icon: FileBadge,
      title: "Certificados",
      detail: "Vista previa y verificación",
      screen: "certificates" as const,
    },
    {
      icon: Settings,
      title: "Configuración",
      detail: "Cuenta, preferencias, privacidad y acerca de",
      screen: "settings" as const,
    },
  ];

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <PageHeader
        title="Perfil"
        subtitle="Identidad y organización"
        action={<ThemeToggleButton />}
      />

      {/* Identity Card */}
      <View
        style={[
          styles.card,
          { backgroundColor: theme.surface, borderColor: theme.line },
        ]}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
          <Pressable onPress={changePhoto} disabled={uploading} accessibilityLabel="Cambiar foto de perfil">
            <Avatar name={user.fullName} photoUrl={photoUrl} size={64} ring={rankFor(xp.total).rank.color} />
            <View style={[styles.camBadge, { backgroundColor: theme.secondary, borderColor: theme.surface }]}>
              {uploading ? <ActivityIndicator size="small" color="#FFFFFF" /> : <Camera size={12} color="#FFFFFF" />}
            </View>
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={[styles.roleEyebrow, { color: theme.secondary }]}>
              {(user.category ?? "").toUpperCase()} · {(user.position ?? "").toUpperCase()}
            </Text>
            <Text style={[styles.fullName, { color: theme.ink }]}>{user.fullName}</Text>
            <Text style={[styles.codeText, { color: theme.muted }]}>{user.uniqueCode}</Text>
          </View>
        </View>

        {editingBio ? (
          <View style={{ marginTop: 12, gap: 8 }}>
            <TextInput
              value={bioDraft}
              onChangeText={setBioDraft}
              placeholder="Una frase sobre ti (se ve en tu perfil público)"
              placeholderTextColor={theme.muted}
              maxLength={160}
              multiline
              autoFocus
              style={[styles.bioInput, { color: theme.ink, borderColor: theme.line, backgroundColor: theme.bg }]}
            />
            <View style={{ flexDirection: "row", gap: 8, justifyContent: "flex-end" }}>
              <Button size="sm" variant="ghost" onPress={() => setEditingBio(false)}>Cancelar</Button>
              <Button size="sm" onPress={saveBio}>Guardar</Button>
            </View>
          </View>
        ) : (
          <Pressable
            onPress={() => {
              setBioDraft(bio);
              setEditingBio(true);
            }}
            style={styles.bioRow}
          >
            <Text style={{ flex: 1, fontSize: 13.5, color: bio ? theme.ink : theme.muted, fontStyle: bio ? "normal" : "italic" }}>
              {bio || "Añade una frase a tu perfil"}
            </Text>
            <Pencil size={14} color={theme.muted} />
          </Pressable>
        )}

        <View style={[styles.orgBox, { backgroundColor: theme.bg }]}>
          <View style={styles.orgPair}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.orgLbl, { color: theme.muted }]}>CLUB</Text>
              <Text style={[styles.orgVal, { color: theme.ink }]}>{user.clubName}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.orgLbl, { color: theme.muted }]}>{user.zoneName ? "ZONA" : "DISTRITO"}</Text>
              <Text style={[styles.orgVal, { color: theme.ink }]}>{user.zoneName ?? (user.districtName || "—")}</Text>
            </View>
          </View>
          <View style={styles.orgPair}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.orgLbl, { color: theme.muted }]}>ASOCIACIÓN</Text>
              <Text style={[styles.orgVal, { color: theme.ink }]}>{user.associationName}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.orgLbl, { color: theme.muted }]}>UNIÓN</Text>
              <Text style={[styles.orgVal, { color: theme.ink }]}>{user.unionName}</Text>
            </View>
          </View>
          <View style={[styles.churchRow, { borderTopColor: theme.line }]}>
            <Building2 size={13} color={theme.secondary} />
            <Text style={{ fontSize: 12, color: theme.muted, flex: 1 }}>{user.churchName || "Iglesia no indicada"}</Text>
          </View>
        </View>
      </View>

      {/* Unified Minimal Stats Strip */}
      <View
        style={[
          styles.statsStrip,
          { backgroundColor: theme.surface, borderColor: theme.line },
        ]}
      >
        {[
          { screen: "attendance" as const, val: `${attendedCount}/${totalTrackedAttendance}`, lbl: "Asistencia" },
          { screen: "specialties" as const, val: String(completedSpecialtiesCount), lbl: "Especialidades" },
          { screen: "passport" as const, val: String(unlockedCount), lbl: "Logros" },
        ].map((s, idx) => (
          <React.Fragment key={s.lbl}>
            {idx > 0 && <View style={[styles.statDivider, { backgroundColor: theme.line }]} />}
            <Pressable onPress={() => navigate(s.screen)} style={styles.statCell}>
              <Text style={[styles.statVal, { color: theme.ink }]}>{s.val}</Text>
              <Text style={[styles.statLbl, { color: theme.muted }]}>{s.lbl}</Text>
            </Pressable>
          </React.Fragment>
        ))}
      </View>

      <RankCard xp={xp} onPress={() => navigate("ranks")} />
      <Pressable onPress={() => openPerson(user.id, user.fullName)} style={{ alignSelf: "center", padding: 4 }}>
        <Text style={{ color: theme.secondary, fontWeight: "700", fontSize: 13 }}>Ver mi perfil público</Text>
      </Pressable>

      {/* Digital Credential Shortcut */}
      <Pressable
        onPress={() => navigate("credential")}
        style={[
          styles.passBtn,
          { backgroundColor: theme.isDark ? "#142E38" : "#102C36" },
        ]}
      >
        <View style={styles.passIcon}>
          <QrCode size={19} color="#EFC43B" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.passTitle}>Credencial digital</Text>
          <Text style={styles.passSub}>Abrir pase de participante</Text>
        </View>
        <ChevronRight size={18} color="rgba(247,248,245,0.65)" />
      </Pressable>

      {/* Grouped Experience Menu */}
      <View style={{ gap: 8 }}>
        <SectionTitle title="Mi experiencia" />
        <View
          style={[
            styles.groupCard,
            { backgroundColor: theme.surface, borderColor: theme.line },
          ]}
        >
          {menuRows.map((row, idx) => {
            const Icon = row.icon;
            return (
              <View key={row.screen}>
                <ListRow
                  grouped
                  icon={<Icon size={17} color={theme.secondary} strokeWidth={1.9} />}
                  title={row.title}
                  detail={row.detail}
                  onPress={() => navigate(row.screen)}
                />
                {idx < menuRows.length - 1 && (
                  <View style={[styles.divider, { backgroundColor: theme.line }]} />
                )}
              </View>
            );
          })}
        </View>
      </View>

      {/* Past Camporees */}
      <View style={{ gap: 8 }}>
        <SectionTitle title="Historial de camporees" />
        <View
          style={[
            styles.groupCard,
            { backgroundColor: theme.surface, borderColor: theme.line },
          ]}
        >
          {pastCamporees.map((camp, idx) => (
            <View key={camp.id}>
              <View style={styles.histRow}>
                <History size={16} color={theme.secondary} />
                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 13.5, fontWeight: "600", color: theme.ink }}>
                    {camp.name}
                  </Text>
                  <Text style={{ fontSize: 12, color: theme.muted }}>
                    {camp.location} · {camp.role}
                  </Text>
                </View>
                <Text style={{ fontSize: 11.5, fontWeight: "600", color: theme.secondary }}>
                  {camp.stamps} sellos
                </Text>
              </View>
              {idx < pastCamporees.length - 1 && (
                <View style={[styles.divider, { backgroundColor: theme.line, marginLeft: 44 }]} />
              )}
            </View>
          ))}
        </View>
      </View>

      {/* Demo Role Switcher — Exclusivo para la cuenta demostrativa */}
      {user.isDemoAccount && (
      <View
        style={[
          styles.card,
          { backgroundColor: theme.surface, borderColor: theme.line },
        ]}
      >
        <View style={{ flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 10 }}>
          <ShieldCheck size={16} color={theme.secondary} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 13.5, fontWeight: "700", color: theme.ink }}>
              Selector de roles demostrativo (Solo prototipo)
            </Text>
            <Text style={{ fontSize: 11.5, color: theme.muted }}>
              Prueba los 3 roles (Carlos Méndez, Josué Rodríguez y Daniel Martínez). En producción los roles se asignan solo desde el servidor.
            </Text>
          </View>
        </View>
        <View style={[styles.roleSwitch, { backgroundColor: theme.bg }]}>
          {(
            [
              ["camper", "Acampante"],
              ["club_director", "Director"],
              ["organizer", "Organizador"],
            ] as const
          ).map(([r, lbl]) => {
            const active = role === r;
            return (
              <Pressable
                key={r}
                onPress={() => setRole(r)}
                style={[
                  styles.roleBtn,
                  active && { backgroundColor: theme.primary },
                ]}
              >
                <Text
                  style={{
                    fontWeight: "600",
                    fontSize: 12,
                    color: active ? theme.primaryInk : theme.muted,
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

      <Button fullWidth variant="secondary" onPress={logout}>
        <LogOut size={15} color={theme.danger} />
        <Text style={{ color: theme.danger, fontWeight: "600" }}>Cerrar sesión</Text>
      </Button>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 16, paddingBottom: 32 },
  card: { borderRadius: 16, borderWidth: 1, padding: 16 },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 17, fontWeight: "700" },
  camBadge: { position: "absolute", right: -2, bottom: -2, width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  bioRow: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 12 },
  bioInput: { minHeight: 64, borderWidth: 1, borderRadius: 12, padding: 10, fontSize: 14, textAlignVertical: "top" },
  roleEyebrow: { fontSize: 9.5, fontWeight: "700", letterSpacing: 0.9 },
  fullName: { fontSize: 19, fontWeight: "700", marginTop: 2, letterSpacing: -0.3 },
  codeText: { fontSize: 12, marginTop: 1 },
  orgBox: { marginTop: 14, borderRadius: 12, padding: 12, gap: 10 },
  orgPair: { flexDirection: "row", gap: 10 },
  orgLbl: { fontSize: 9.5, fontWeight: "700", letterSpacing: 0.7 },
  orgVal: { fontSize: 13, fontWeight: "600", marginTop: 1 },
  churchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 8,
  },
  statsStrip: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 16,
    borderWidth: 1,
    paddingVertical: 14,
  },
  statCell: { flex: 1, alignItems: "center" },
  statDivider: { width: StyleSheet.hairlineWidth, height: 28 },
  statVal: { fontSize: 18, fontWeight: "700" },
  statLbl: { fontSize: 11, marginTop: 2 },
  passBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
    borderRadius: 16,
  },
  passIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    backgroundColor: "rgba(247,248,245,0.1)",
    alignItems: "center",
    justifyContent: "center",
  },
  passTitle: { color: "#F7F8F5", fontSize: 14.5, fontWeight: "600" },
  passSub: { color: "rgba(247,248,245,0.68)", fontSize: 12, marginTop: 1 },
  groupCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: 62,
  },
  histRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  roleSwitch: { flexDirection: "row", padding: 3, borderRadius: 12 },
  roleBtn: {
    flex: 1,
    minHeight: 38,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
});
