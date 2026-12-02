import React, { useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { ArrowLeft, Send } from "lucide-react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useAppState } from "../../state/AppState";
import { Avatar } from "../../components/SocialUI";
import { friendlySocialError, socialService } from "../../services/socialService";
import { useOpenPerson, useSocialCtx, useSocialData, useSocialNav } from "../../state/socialNav";
import { shortTime } from "./SocialScreen";

const dayLabel = (iso: string) => {
  const d = new Date(iso);
  const today = new Date();
  const y = new Date(today);
  y.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return "Hoy";
  if (d.toDateString() === y.toDateString()) return "Ayer";
  return d.toLocaleDateString("es-DO", { day: "numeric", month: "long" });
};

/** Conversación uno a uno (solo entre amigos). */
export function ChatScreen() {
  const { theme, goBack, notify } = useAppState();
  const ctx = useSocialCtx();
  const nav = useSocialNav();
  const openPerson = useOpenPerson();
  const otherId = nav.personId;
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);

  const { data: person } = useSocialData(() => (otherId ? socialService.profile(ctx, otherId) : Promise.resolve(null)), [ctx, otherId], null);
  const { data: msgs, loading } = useSocialData(() => (otherId ? socialService.messages(ctx, otherId) : Promise.resolve([])), [ctx, otherId], []);

  // Marca como leídos al abrir y cada vez que llegan mensajes nuevos.
  const unreadIncoming = msgs.some((m) => m.recipient === ctx.meId && !m.readAt);
  useEffect(() => {
    if (otherId && unreadIncoming) socialService.markRead(ctx, otherId).catch(() => undefined);
  }, [ctx, otherId, unreadIncoming]);

  useEffect(() => {
    const t = setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 60);
    return () => clearTimeout(t);
  }, [msgs.length]);

  const name = person?.fullName ?? nav.name ?? "Chat";
  const canWrite = person ? person.friendship === "friends" && !person.blocked : true;

  const grouped = useMemo(() => {
    const out: { day: string; items: typeof msgs }[] = [];
    for (const m of msgs) {
      const day = dayLabel(m.createdAt);
      if (!out.length || out[out.length - 1].day !== day) out.push({ day, items: [] });
      out[out.length - 1].items.push(m);
    }
    return out;
  }, [msgs]);

  const send = async () => {
    const body = text.trim();
    if (!body || !otherId) return;
    setSending(true);
    try {
      await socialService.send(ctx, otherId, body);
      setText("");
    } catch (e) {
      notify(friendlySocialError(e));
    } finally {
      setSending(false);
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={80}>
      <View style={[styles.header, { borderBottomColor: theme.line }]}>
        <Pressable onPress={goBack} style={styles.back} accessibilityLabel="Volver">
          <ArrowLeft size={20} color={theme.ink} />
        </Pressable>
        <Pressable onPress={() => otherId && openPerson(otherId, name)} style={styles.who} accessibilityLabel={`Ver perfil de ${name}`}>
          <Avatar name={name} photoUrl={person?.photoUrl} size={38} />
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: "800", color: theme.ink }} numberOfLines={1}>
              {name}
            </Text>
            <Text style={{ fontSize: 12, color: theme.muted }} numberOfLines={1}>
              {person?.clubName ?? "Ver perfil"}
            </Text>
          </View>
        </Pressable>
      </View>

      <ScrollView ref={scroll} style={{ flex: 1 }} contentContainerStyle={styles.list} keyboardShouldPersistTaps="handled">
        {loading && !msgs.length ? (
          <ActivityIndicator color={theme.secondary} style={{ marginTop: 30 }} />
        ) : !msgs.length ? (
          <View style={{ alignItems: "center", gap: 8, marginTop: 40 }}>
            <Avatar name={name} photoUrl={person?.photoUrl} size={72} />
            <Text style={{ color: theme.muted, textAlign: "center" }}>Saluda a {name.split(" ")[0]} 👋</Text>
          </View>
        ) : (
          grouped.map((g) => (
            <View key={g.day} style={{ gap: 6 }}>
              <Text style={[styles.day, { color: theme.muted }]}>{g.day}</Text>
              {g.items.map((m) => {
                const mine = m.sender === ctx.meId;
                return (
                  <Animated.View
                    key={m.id}
                    entering={FadeInDown.duration(180)}
                    style={[
                      styles.bubble,
                      mine
                        ? { alignSelf: "flex-end", backgroundColor: theme.primary, borderBottomRightRadius: 6 }
                        : { alignSelf: "flex-start", backgroundColor: theme.surface, borderColor: theme.line, borderWidth: 1, borderBottomLeftRadius: 6 },
                    ]}
                  >
                    <Text style={{ color: mine ? theme.primaryInk : theme.ink, fontSize: 15, lineHeight: 20 }}>{m.body}</Text>
                    <Text style={{ color: mine ? theme.primaryInk : theme.muted, opacity: 0.7, fontSize: 10.5, alignSelf: "flex-end" }}>
                      {shortTime(m.createdAt)}
                      {mine ? (m.readAt ? " · Visto" : "") : ""}
                    </Text>
                  </Animated.View>
                );
              })}
            </View>
          ))
        )}
      </ScrollView>

      {canWrite ? (
        <View style={[styles.composer, { borderTopColor: theme.line, backgroundColor: theme.bg }]}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder="Escribe un mensaje"
            placeholderTextColor={theme.muted}
            multiline
            maxLength={2000}
            style={[styles.input, { color: theme.ink, backgroundColor: theme.surface, borderColor: theme.line }]}
            onSubmitEditing={send}
            blurOnSubmit={false}
          />
          <Pressable
            onPress={send}
            disabled={sending || !text.trim()}
            accessibilityLabel="Enviar"
            style={[styles.sendBtn, { backgroundColor: theme.primary, opacity: sending || !text.trim() ? 0.45 : 1 }]}
          >
            <Send size={18} color={theme.primaryInk} />
          </Pressable>
        </View>
      ) : (
        <Text style={[styles.locked, { color: theme.muted, borderTopColor: theme.line }]}>
          {person?.blocked ? "Bloqueaste a esta persona." : "Solo puedes escribir a tus amigos."}
        </Text>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderBottomWidth: 1 },
  back: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  who: { flex: 1, flexDirection: "row", alignItems: "center", gap: 10 },
  list: { padding: 16, gap: 14, flexGrow: 1 },
  day: { alignSelf: "center", fontSize: 11.5, fontWeight: "700", marginVertical: 4 },
  bubble: { maxWidth: "80%", paddingHorizontal: 13, paddingVertical: 8, borderRadius: 18, gap: 2 },
  composer: { flexDirection: "row", alignItems: "flex-end", gap: 8, padding: 10, borderTopWidth: 1 },
  input: { flex: 1, minHeight: 44, maxHeight: 120, borderWidth: 1, borderRadius: 22, paddingHorizontal: 16, paddingTop: 11, paddingBottom: 11, fontSize: 15 },
  sendBtn: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  locked: { textAlign: "center", padding: 16, borderTopWidth: 1, fontSize: 13 },
});
