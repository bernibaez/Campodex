import React, { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Check, ChevronRight, MessageCircle, Search, UserPlus, Users, X } from "lucide-react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useAppState } from "../../state/AppState";
import { PageHeader, SearchInput } from "../../components/ui";
import { Avatar, RankIcon } from "../../components/SocialUI";
import { MissionsCard, ReflectionCard } from "../../components/DailyUI";
import { rankFor } from "../../services/rankService";
import { friendlySocialError, socialService, type PersonSummary } from "../../services/socialService";
import { useMyXp, useOpenChat, useOpenPerson, useSocialCtx, useSocialData } from "../../state/socialNav";

type Tab = "chats" | "amigos" | "buscar";

/**
 * Pestaña Social: mi rango, la reflexión del día, las misiones diarias y,
 * debajo, chats, amigos y buscar personas.
 */
export function SocialScreen() {
  const { theme, notify, user, navigate } = useAppState();
  const xp = useMyXp();
  const st = rankFor(xp.total);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const ctx = useSocialCtx();
  const openPerson = useOpenPerson();
  const openChat = useOpenChat();
  const [tab, setTab] = useState<Tab>("chats");

  const chats = useSocialData(() => socialService.conversations(ctx), [ctx], []);
  const friends = useSocialData(() => socialService.friends(ctx), [ctx], []);
  const incoming = friends.data.filter((f) => f.status === "pending" && f.direction === "received");
  const accepted = friends.data.filter((f) => f.status === "accepted");
  const sent = friends.data.filter((f) => f.status === "pending" && f.direction === "sent");

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PersonSummary[]>([]);
  const [searching, setSearching] = useState(false);
  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      return;
    }
    setSearching(true);
    const t = setTimeout(() => {
      socialService
        .searchPeople(ctx, query)
        .then(setResults)
        .catch((e) => notify(friendlySocialError(e)))
        .finally(() => setSearching(false));
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, ctx]);

  const respond = (id: string, accept: boolean) =>
    socialService
      .respond(ctx, id, accept)
      .then(() => notify(accept ? "Ahora son amigos" : "Solicitud rechazada"))
      .catch((e) => notify(friendlySocialError(e)));

  const unread = chats.data.reduce((n, c) => n + c.unread, 0);
  const err = chats.error || friends.error;

  return (
    <ScrollView ref={scroll} contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
      <PageHeader title="Social" subtitle="Tu rango, misiones y amigos" />

      {/* Yo: foto, rango y XP */}
      <View style={[styles.me, { backgroundColor: theme.surface, borderColor: theme.line }]}>
        <Pressable onPress={() => openPerson(user.id, user.fullName)} accessibilityLabel="Ver mi perfil público">
          <Avatar name={user.fullName} photoUrl={user.photoUrl} size={54} ring={st.rank.color} />
        </Pressable>
        <Pressable onPress={() => navigate("ranks")} style={{ flex: 1, gap: 4 }} accessibilityRole="button">
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <RankIcon rank={st.rank} size={15} />
            <Text style={{ fontSize: 15, fontWeight: "800", color: st.rank.color }}>{st.rank.name}</Text>
            <Text style={{ fontSize: 12.5, color: theme.muted }}>· {xp.total.toLocaleString("es-DO")} XP</Text>
          </View>
          <View style={[styles.track, { backgroundColor: theme.surface2 }]}>
            <View style={[styles.fill, { width: `${Math.round(st.progress * 100)}%`, backgroundColor: st.rank.color }]} />
          </View>
          <Text style={{ fontSize: 11.5, color: theme.muted }}>
            {st.next ? `${st.toNext.toLocaleString("es-DO")} XP para ${st.next.name}` : "¡Rango máximo!"}
          </Text>
        </Pressable>
        <ChevronRight size={16} color={theme.muted} />
      </View>

      <ReflectionCard />
      <MissionsCard onReflection={() => scroll.current?.scrollTo({ y: 0, animated: true })} />

      <Text style={[styles.section, { color: theme.ink }]}>Amigos y mensajes</Text>

      <View style={[styles.segment, { backgroundColor: theme.surface2 }]}>
        {(
          [
            ["chats", "Chats", MessageCircle, unread],
            ["amigos", "Amigos", Users, incoming.length],
            ["buscar", "Buscar", Search, 0],
          ] as const
        ).map(([k, label, Icon, badge]) => (
          <Pressable key={k} onPress={() => setTab(k)} style={[styles.segmentBtn, tab === k && { backgroundColor: theme.surface }]}>
            <Icon size={14} color={tab === k ? theme.ink : theme.muted} />
            <Text style={{ fontSize: 13, fontWeight: tab === k ? "800" : "600", color: tab === k ? theme.ink : theme.muted }}>{label}</Text>
            {badge > 0 && (
              <View style={[styles.badge, { backgroundColor: theme.accent }]}>
                <Text style={styles.badgeText}>{badge > 9 ? "9+" : badge}</Text>
              </View>
            )}
          </Pressable>
        ))}
      </View>

      {err ? <Text style={{ color: theme.danger, fontSize: 13 }}>{friendlySocialError(err)}</Text> : null}

      {tab === "chats" && (
        <Animated.View entering={FadeIn.duration(180)} style={{ gap: 8 }}>
          {chats.loading && <ActivityIndicator color={theme.secondary} />}
          {!chats.loading && chats.data.length === 0 && (
            <Empty
              icon={<MessageCircle size={26} color={theme.secondary} />}
              title="Aún no tienes conversaciones"
              text="Abre el perfil de un amigo y pulsa «Mensaje» para empezar a chatear."
            />
          )}
          {chats.data.map((c, i) => (
            <Animated.View key={c.person.id} entering={FadeInDown.delay(Math.min(i, 8) * 30).duration(200)}>
              <Pressable
                onPress={() => openChat(c.person.id, c.person.fullName)}
                style={({ pressed }) => [styles.row, { backgroundColor: theme.surface, borderColor: theme.line, opacity: pressed ? 0.8 : 1 }]}
              >
                <Avatar name={c.person.fullName} photoUrl={c.person.photoUrl} size={46} />
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <Text style={[styles.name, { color: theme.ink, flex: 1 }]} numberOfLines={1}>
                      {c.person.fullName}
                    </Text>
                    <Text style={{ fontSize: 11, color: c.unread ? theme.secondary : theme.muted }}>{shortTime(c.lastAt)}</Text>
                  </View>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                    <Text style={{ flex: 1, fontSize: 13, color: c.unread ? theme.ink : theme.muted, fontWeight: c.unread ? "700" : "400" }} numberOfLines={1}>
                      {c.lastFromMe ? "Tú: " : ""}
                      {c.lastBody}
                    </Text>
                    {c.unread > 0 && (
                      <View style={[styles.badge, { backgroundColor: theme.secondary }]}>
                        <Text style={styles.badgeText}>{c.unread}</Text>
                      </View>
                    )}
                  </View>
                </View>
              </Pressable>
            </Animated.View>
          ))}
        </Animated.View>
      )}

      {tab === "amigos" && (
        <Animated.View entering={FadeIn.duration(180)} style={{ gap: 8 }}>
          {incoming.length > 0 && <Text style={styles.label}>SOLICITUDES RECIBIDAS</Text>}
          {incoming.map((f) => (
            <View key={f.friendshipId} style={[styles.row, { backgroundColor: theme.secondarySoft, borderColor: theme.secondary }]}>
              <Pressable onPress={() => openPerson(f.person.id, f.person.fullName)} style={{ flexDirection: "row", alignItems: "center", gap: 12, flex: 1 }}>
                <Avatar name={f.person.fullName} photoUrl={f.person.photoUrl} size={44} />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.name, { color: theme.ink }]} numberOfLines={1}>{f.person.fullName}</Text>
                  <Text style={{ fontSize: 12, color: theme.muted }} numberOfLines={1}>{f.person.clubName ?? "Quiere ser tu amigo"}</Text>
                </View>
              </Pressable>
              <Pressable onPress={() => respond(f.friendshipId, true)} style={[styles.iconBtn, { backgroundColor: theme.secondary }]} accessibilityLabel="Aceptar">
                <Check size={18} color="#FFFFFF" />
              </Pressable>
              <Pressable onPress={() => respond(f.friendshipId, false)} style={[styles.iconBtn, { backgroundColor: theme.surface }]} accessibilityLabel="Rechazar">
                <X size={18} color={theme.muted} />
              </Pressable>
            </View>
          ))}

          <Text style={styles.label}>AMIGOS ({accepted.length})</Text>
          {!friends.loading && accepted.length === 0 && (
            <Empty
              icon={<UserPlus size={26} color={theme.secondary} />}
              title="Todavía no tienes amigos aquí"
              text="Busca a alguien de tu club en «Buscar», abre su perfil y envíale una solicitud."
            />
          )}
          {accepted.map((f) => (
            <PersonRow key={f.friendshipId} person={f.person} onPress={() => openPerson(f.person.id, f.person.fullName)}>
              <Pressable onPress={() => openChat(f.person.id, f.person.fullName)} style={[styles.iconBtn, { backgroundColor: theme.secondarySoft }]} accessibilityLabel={`Escribir a ${f.person.fullName}`}>
                <MessageCircle size={17} color={theme.secondary} />
              </Pressable>
            </PersonRow>
          ))}

          {sent.length > 0 && <Text style={styles.label}>SOLICITUDES ENVIADAS</Text>}
          {sent.map((f) => (
            <PersonRow key={f.friendshipId} person={f.person} onPress={() => openPerson(f.person.id, f.person.fullName)}>
              <Text style={{ fontSize: 11.5, color: theme.muted }}>Pendiente</Text>
            </PersonRow>
          ))}
        </Animated.View>
      )}

      {tab === "buscar" && (
        <Animated.View entering={FadeIn.duration(180)} style={{ gap: 8 }}>
          <SearchInput value={query} onChangeText={setQuery} placeholder="Nombre o código (ej. GM-2027-0842)" />
          <Text style={{ fontSize: 12, color: theme.muted, lineHeight: 17 }}>
            Por seguridad, los menores de 18 años solo pueden conectar con personas de su mismo club.
          </Text>
          {searching && <ActivityIndicator color={theme.secondary} />}
          {!searching && query.trim().length >= 2 && results.length === 0 && (
            <Text style={{ color: theme.muted, fontSize: 13 }}>No se encontró a nadie con ese nombre.</Text>
          )}
          {results.map((p) => (
            <PersonRow key={p.id} person={p} onPress={() => openPerson(p.id, p.fullName)} />
          ))}
        </Animated.View>
      )}
    </ScrollView>
  );
}

function PersonRow({ person, onPress, children }: { person: PersonSummary; onPress: () => void; children?: React.ReactNode }) {
  const { theme } = useAppState();
  return (
    <View style={[styles.row, { backgroundColor: theme.surface, borderColor: theme.line }]}>
      <Pressable onPress={onPress} style={{ flexDirection: "row", alignItems: "center", gap: 12, flex: 1 }} accessibilityRole="button">
        <Avatar name={person.fullName} photoUrl={person.photoUrl} size={44} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.name, { color: theme.ink }]} numberOfLines={1}>{person.fullName}</Text>
          <Text style={{ fontSize: 12, color: theme.muted }} numberOfLines={1}>
            {[person.category, person.clubName, person.associationCode].filter(Boolean).join(" · ")}
          </Text>
        </View>
      </Pressable>
      {children}
    </View>
  );
}

function Empty({ icon, title, text }: { icon: React.ReactNode; title: string; text: string }) {
  const { theme } = useAppState();
  return (
    <View style={[styles.empty, { borderColor: theme.line }]}>
      {icon}
      <Text style={{ fontWeight: "800", color: theme.ink, fontSize: 14 }}>{title}</Text>
      <Text style={{ color: theme.muted, fontSize: 12.5, textAlign: "center", lineHeight: 18 }}>{text}</Text>
    </View>
  );
}

export function shortTime(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString("es-DO", { hour: "numeric", minute: "2-digit" });
  const diff = (now.getTime() - d.getTime()) / 86400000;
  if (diff < 7) return d.toLocaleDateString("es-DO", { weekday: "short" });
  return d.toLocaleDateString("es-DO", { day: "numeric", month: "short" });
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 14, paddingBottom: 40 },
  segment: { flexDirection: "row", padding: 4, borderRadius: 14 },
  segmentBtn: { flex: 1, flexDirection: "row", gap: 6, minHeight: 38, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  badge: { minWidth: 18, height: 18, borderRadius: 9, paddingHorizontal: 5, alignItems: "center", justifyContent: "center" },
  badgeText: { color: "#FFFFFF", fontSize: 10.5, fontWeight: "800" },
  me: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 18, borderWidth: 1 },
  track: { height: 6, borderRadius: 3, overflow: "hidden" },
  fill: { height: 6, borderRadius: 3 },
  section: { fontSize: 17, fontWeight: "800", letterSpacing: -0.3, marginTop: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 16, borderWidth: 1 },
  name: { fontSize: 15, fontWeight: "800" },
  label: { fontSize: 10.5, fontWeight: "800", letterSpacing: 0.8, color: "#7A8A86", marginTop: 6 },
  iconBtn: { width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center" },
  empty: { borderWidth: 1, borderStyle: "dashed", borderRadius: 18, padding: 22, alignItems: "center", gap: 8 },
});
