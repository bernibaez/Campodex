import React, { useMemo, useState } from "react";
import { ActivityIndicator, Image, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { Award, Ban, Check, Clock, Flag, Grid3X3, MessageCircle, MoreHorizontal, UserMinus, UserPlus, X } from "lucide-react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useAppState } from "../../state/AppState";
import { BottomSheet } from "../../components/BottomSheet";
import { Button, PageHeader } from "../../components/ui";
import { Avatar, RankCard } from "../../components/SocialUI";
import { HonorBadge } from "../../components/HonorBadge";
import { PostCard } from "../../components/social/PostCard";
import { CommentsSheet } from "../../components/social/CommentsSheet";
import { resolveCampImage } from "../../data/camporeePhotos";
import { findHonor, honorsByCategory, useMemberHonors, type Honor } from "../../services/honorService";
import { computeXp, rankFor } from "../../services/rankService";
import { friendlySocialError, socialService } from "../../services/socialService";
import { socialFeedService, type SocialPost } from "../../services/socialFeedService";
import { useFeedData, useOpenChat, useOpenPerson, useSocialCtx, useSocialData, useSocialNav } from "../../state/socialNav";

const CATEGORY_COLORS = ["#2D6A4F", "#1D4E89", "#9C4221", "#6B3FA0", "#B7791F", "#0F766E", "#B83280", "#2F855A", "#4A5568", "#C05621", "#2B6CB0"];
const colorOf = (cat: string) => {
  const i = honorsByCategory().findIndex((g) => g.category === cat);
  return CATEGORY_COLORS[Math.max(0, i) % CATEGORY_COLORS.length];
};

/** Perfil público: foto, rango, especialidades obtenidas y botón de amistad / mensaje. */
export function PersonProfileScreen() {
  const { theme, notify, navigate } = useAppState();
  const ctx = useSocialCtx();
  const nav = useSocialNav();
  const openChat = useOpenChat();
  const openPerson = useOpenPerson();
  const id = nav.personId;
  const { user, attendedCount } = useAppState();
  const isSelf = id === ctx.meId;
  const { list: myHonors } = useMemberHonors(ctx.meId, ctx.live);
  const { data: userPosts } = useFeedData(
    () => (id ? socialFeedService.getPostsByAuthor(ctx, id) : Promise.resolve([])),
    [ctx, id],
    [],
  );
  const { data: p, loading, error } = useSocialData(
    () =>
      !id
        ? Promise.resolve(null)
        : isSelf
          ? socialService.selfProfile(
              ctx,
              { id: user.id, fullName: user.fullName, photoUrl: user.photoUrl, category: user.category, clubName: user.clubName, position: user.position, associationName: user.associationName },
              { honors: myHonors.map((m) => ({ honor_id: m.honor_id })), events: attendedCount ?? 0 },
            )
          : socialService.profile(ctx, id),
    [ctx, id, isSelf, myHonors, attendedCount],
    null,
  );
  const [menu, setMenu] = useState(false);
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [profileTab, setProfileTab] = useState<"posts" | "honors">("posts");
  const [activePostId, setActivePostId] = useState<string | null>(null);
  const [commentsPostId, setCommentsPostId] = useState<string | null>(null);

  const activePost: SocialPost | null = activePostId
    ? userPosts.find((post) => post.id === activePostId) ?? null
    : null;
  const commentsPost: SocialPost | null = commentsPostId
    ? userPosts.find((post) => post.id === commentsPostId) ?? null
    : null;

  const xp = useMemo(() => (p ? computeXp(p.xp) : null), [p]);
  const honors = useMemo(
    () => (p ? (p.xp.honors.map((h) => findHonor(h.honor_id)).filter(Boolean) as Honor[]) : []),
    [p],
  );

  const run = async (fn: () => Promise<unknown>, ok?: string) => {
    setBusy(true);
    try {
      await fn();
      if (ok) notify(ok);
    } catch (e) {
      notify(friendlySocialError(e));
    } finally {
      setBusy(false);
    }
  };

  if (loading && !p) {
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
        <ActivityIndicator color={theme.secondary} />
      </View>
    );
  }
  if (!p || !xp) {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <PageHeader title={nav.name ?? "Perfil"} back />
        <Text style={{ color: theme.muted, lineHeight: 20 }}>
          {error ? friendlySocialError(error) : "No puedes ver este perfil. Puede que haya un bloqueo o que sea un menor de otro club."}
        </Text>
      </ScrollView>
    );
  }

  const rank = rankFor(xp.total);
  const visible = showAll ? honors : honors.slice(0, 12);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <PageHeader
          title=""
          back
          action={
            p.friendship !== "self" ? (
              <Pressable onPress={() => setMenu(true)} style={[styles.moreBtn, { backgroundColor: theme.surface, borderColor: theme.line }]} accessibilityLabel="Más opciones">
                <MoreHorizontal size={18} color={theme.ink} />
              </Pressable>
            ) : undefined
          }
        />

        <Animated.View entering={FadeIn.duration(220)} style={{ alignItems: "center", gap: 6, marginTop: -18 }}>
          <Avatar name={p.fullName} photoUrl={p.photoUrl} size={104} ring={rank.rank.color} />
          <Text style={[styles.name, { color: theme.ink }]}>{p.fullName}</Text>
          <Text style={{ fontSize: 13, color: theme.muted, textAlign: "center" }}>
            {[p.category, p.position && p.position !== "Miembro" ? p.position : null].filter(Boolean).join(" · ")}
          </Text>
          <Text style={{ fontSize: 13, color: theme.secondary, fontWeight: "700", textAlign: "center" }}>
            {[p.clubName, p.associationName].filter(Boolean).join(" · ")}
          </Text>
          {p.bio ? <Text style={{ fontSize: 14, color: theme.ink, textAlign: "center", marginTop: 4, lineHeight: 20 }}>“{p.bio}”</Text> : null}
        </Animated.View>

        {/* Acciones */}
        {p.blocked ? (
          <Button variant="secondary" onPress={() => run(() => socialService.block(ctx, p.id, false), "Desbloqueado")}>
            <Ban size={16} color={theme.ink} />
            <Text style={{ color: theme.ink, fontWeight: "700" }}>Desbloquear</Text>
          </Button>
        ) : p.friendship === "self" ? null : (
          <View style={{ flexDirection: "row", gap: 10 }}>
            {p.friendship === "none" && (
              <Button style={{ flex: 1 }} disabled={busy || !p.canConnect} onPress={() => run(() => socialService.sendRequest(ctx, p.id), "Solicitud enviada")}>
                <UserPlus size={16} color={theme.primaryInk} />
                <Text style={{ color: theme.primaryInk, fontWeight: "800" }}>Agregar amigo</Text>
              </Button>
            )}
            {p.friendship === "sent" && (
              <Button style={{ flex: 1 }} variant="secondary" disabled={busy} onPress={() => p.friendshipId && run(() => socialService.removeFriendship(ctx, p.friendshipId!), "Solicitud cancelada")}>
                <Clock size={16} color={theme.ink} />
                <Text style={{ color: theme.ink, fontWeight: "700" }}>Solicitud enviada · Cancelar</Text>
              </Button>
            )}
            {p.friendship === "received" && (
              <>
                <Button style={{ flex: 1 }} disabled={busy} onPress={() => p.friendshipId && run(() => socialService.respond(ctx, p.friendshipId!, true), "Ahora son amigos")}>
                  <Check size={16} color={theme.primaryInk} />
                  <Text style={{ color: theme.primaryInk, fontWeight: "800" }}>Aceptar</Text>
                </Button>
                <Button variant="secondary" disabled={busy} onPress={() => p.friendshipId && run(() => socialService.respond(ctx, p.friendshipId!, false))}>
                  <X size={16} color={theme.ink} />
                </Button>
              </>
            )}
            {p.friendship === "friends" && (
              <>
                <Button style={{ flex: 1 }} onPress={() => openChat(p.id, p.fullName)}>
                  <MessageCircle size={16} color={theme.primaryInk} />
                  <Text style={{ color: theme.primaryInk, fontWeight: "800" }}>Mensaje</Text>
                </Button>
                <View style={[styles.friendsPill, { backgroundColor: theme.secondarySoft }]}>
                  <Check size={15} color={theme.secondary} />
                  <Text style={{ color: theme.secondary, fontWeight: "800", fontSize: 13 }}>Amigos</Text>
                </View>
              </>
            )}
          </View>
        )}
        {p.friendship === "none" && !p.canConnect && !p.blocked && (
          <Text style={{ fontSize: 12, color: theme.muted, textAlign: "center" }}>Solo puedes agregar a menores de tu mismo club.</Text>
        )}

        {/* Números */}
        <View style={[styles.stats, { backgroundColor: theme.surface, borderColor: theme.line }]}>
          {[
            [String(userPosts.length), "Publicaciones"],
            [String(p.friendCount), "Amigos"],
            [String(xp.honorCount), "Especialidades"],
          ].map(([v, l], i) => (
            <View key={l} style={[styles.stat, i > 0 && { borderLeftWidth: 1, borderLeftColor: theme.line }]}>
              <Text style={{ fontSize: 20, fontWeight: "800", color: theme.ink }}>{v}</Text>
              <Text style={{ fontSize: 11.5, color: theme.muted }}>{l}</Text>
            </View>
          ))}
        </View>

        <RankCard xp={xp} onPress={() => navigate("ranks")} />

        {/* Pestañas de perfil estilo Instagram: Publicaciones | Especialidades */}
        <View style={[styles.profileTabs, { borderBottomColor: theme.line }]}>
          {(
            [
              ["posts", "Publicaciones", Grid3X3],
              ["honors", "Especialidades", Award],
            ] as const
          ).map(([key, label, Icon]) => {
            const active = profileTab === key;
            return (
              <Pressable
                key={key}
                onPress={() => setProfileTab(key)}
                style={[
                  styles.profileTabBtn,
                  active && { borderBottomColor: theme.ink, borderBottomWidth: 2 },
                ]}
              >
                <Icon size={16} color={active ? theme.ink : theme.muted} strokeWidth={active ? 2.2 : 1.8} />
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: active ? "700" : "500",
                    color: active ? theme.ink : theme.muted,
                  }}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {profileTab === "posts" ? (
          userPosts.length === 0 ? (
            <Text style={{ color: theme.muted, fontSize: 13, textAlign: "center", paddingVertical: 20 }}>
              Todavía no tiene publicaciones.
            </Text>
          ) : (
            <View style={styles.postsGrid}>
              {userPosts.map((post) => (
                <Pressable
                  key={post.id}
                  onPress={() => setActivePostId(post.id)}
                  style={styles.postTile}
                >
                  <Image
                    source={resolveCampImage(post.imageUri, false, "formation")}
                    style={styles.postTileImg}
                    resizeMode="cover"
                  />
                </Pressable>
              ))}
            </View>
          )
        ) : (
          <View style={{ gap: 10 }}>
            {honors.length === 0 ? (
              <Text style={{ color: theme.muted, fontSize: 13, textAlign: "center", paddingVertical: 20 }}>
                Todavía no tiene especialidades registradas.
              </Text>
            ) : (
              <View style={styles.grid}>
                {visible.map((h, i) => (
                  <Animated.View key={h.id} entering={FadeInDown.delay(Math.min(i, 12) * 25).duration(200)} style={styles.cell}>
                    <HonorBadge honor={h} color={colorOf(h.category)} earned={false} size={56} />
                    <Text style={{ fontSize: 11, color: theme.ink, textAlign: "center", fontWeight: "600" }} numberOfLines={2}>
                      {h.name}
                    </Text>
                  </Animated.View>
                ))}
              </View>
            )}
            {honors.length > 12 && (
              <Pressable onPress={() => setShowAll((s) => !s)} style={{ alignSelf: "center", padding: 6 }}>
                <Text style={{ color: theme.secondary, fontWeight: "700" }}>{showAll ? "Ver menos" : `Ver las ${honors.length}`}</Text>
              </Pressable>
            )}
          </View>
        )}
      </ScrollView>

      <BottomSheet
        open={Boolean(activePost)}
        onClose={() => setActivePostId(null)}
        title="Publicación"
        subtitle={p.fullName}
      >
        {activePost ? (
          <View style={{ marginHorizontal: -20 }}>
            <PostCard
              post={activePost}
              isMine={activePost.authorId === user.id}
              onToggleLike={(postId, force) => socialFeedService.toggleLike(ctx, postId, force)}
              onToggleSave={(postId) => socialFeedService.toggleSave(ctx, postId)}
              onOpenComments={(post) => {
                setActivePostId(null);
                setCommentsPostId(post.id);
              }}
              onOpenAuthor={(authorId, authorName) => {
                setActivePostId(null);
                if (authorId !== id) openPerson(authorId, authorName);
              }}
              onDelete={async (postId) => {
                await socialFeedService.deletePost(ctx, postId);
                setActivePostId(null);
                notify("Publicación eliminada");
              }}
            />
          </View>
        ) : null}
      </BottomSheet>

      <CommentsSheet
        post={commentsPost}
        onClose={() => setCommentsPostId(null)}
        onSubmitComment={(postId, text) =>
          socialFeedService.addComment(
            ctx,
            postId,
            {
              id: user.id,
              fullName: user.fullName,
              photoUrl: user.photoUrl,
              clubName: user.clubName,
            },
            text,
          )
        }
        onOpenAuthor={(authorId, authorName) => {
          setCommentsPostId(null);
          if (authorId !== id) openPerson(authorId, authorName);
        }}
      />

      <BottomSheet open={menu} onClose={() => (setMenu(false), setReporting(false))} title={p.fullName} subtitle="Opciones">
        {reporting ? (
          <View style={{ gap: 10 }}>
            <Text style={{ color: theme.ink, fontSize: 13.5 }}>¿Qué pasó? Un organizador revisará el reporte.</Text>
            <TextInput
              value={reason}
              onChangeText={setReason}
              placeholder="Describe el problema"
              placeholderTextColor={theme.muted}
              multiline
              maxLength={500}
              style={[styles.input, { color: theme.ink, borderColor: theme.line, backgroundColor: theme.surface }]}
            />
            <Button
              variant="danger"
              disabled={busy || reason.trim().length < 3}
              onPress={() =>
                run(() => socialService.report(ctx, p.id, reason), "Reporte enviado. Gracias por avisar.").then(() => {
                  setReason("");
                  setReporting(false);
                  setMenu(false);
                })
              }
            >
              <Text style={{ color: "#FFFFFF", fontWeight: "800" }}>Enviar reporte</Text>
            </Button>
          </View>
        ) : (
          <View style={{ gap: 4 }}>
            {p.friendship === "friends" && p.friendshipId && (
              <MenuRow
                icon={<UserMinus size={18} color={theme.ink} />}
                label="Eliminar de amigos"
                onPress={() => run(() => socialService.removeFriendship(ctx, p.friendshipId!), "Ya no son amigos").then(() => setMenu(false))}
              />
            )}
            <MenuRow
              icon={<Ban size={18} color={theme.danger} />}
              label={p.blocked ? "Desbloquear" : "Bloquear"}
              danger={!p.blocked}
              onPress={() => run(() => socialService.block(ctx, p.id, !p.blocked), p.blocked ? "Desbloqueado" : "Bloqueado: ya no podrá escribirte").then(() => setMenu(false))}
            />
            <MenuRow icon={<Flag size={18} color={theme.danger} />} label="Reportar" danger onPress={() => setReporting(true)} />
          </View>
        )}
      </BottomSheet>
    </View>
  );
}

function MenuRow({ icon, label, onPress, danger }: { icon: React.ReactNode; label: string; onPress: () => void; danger?: boolean }) {
  const { theme } = useAppState();
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.menuRow, { backgroundColor: pressed ? theme.surface2 : "transparent" }]}>
      {icon}
      <Text style={{ fontSize: 15, fontWeight: "700", color: danger ? theme.danger : theme.ink }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 16, paddingBottom: 40 },
  moreBtn: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, alignItems: "center", justifyContent: "center" },
  name: { fontSize: 23, fontWeight: "800", letterSpacing: -0.5, textAlign: "center", marginTop: 6 },
  friendsPill: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 14, borderRadius: 14 },
  stats: { flexDirection: "row", borderWidth: 1, borderRadius: 18, paddingVertical: 12 },
  stat: { flex: 1, alignItems: "center", gap: 2 },
  section: { fontSize: 16, fontWeight: "800", letterSpacing: -0.2 },
  profileTabs: { flexDirection: "row", borderBottomWidth: StyleSheet.hairlineWidth },
  profileTabBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 11, borderBottomWidth: 2, borderBottomColor: "transparent" },
  postsGrid: { flexDirection: "row", flexWrap: "wrap", marginHorizontal: -1.5 },
  postTile: { width: "33.3333%", aspectRatio: 1, padding: 1.5 },
  postTileImg: { width: "100%", height: "100%", borderRadius: 3 },
  grid: { flexDirection: "row", flexWrap: "wrap", rowGap: 14 },
  cell: { width: "25%", alignItems: "center", gap: 6, paddingHorizontal: 4 },
  menuRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 14, paddingHorizontal: 8, borderRadius: 12 },
  input: { minHeight: 90, borderWidth: 1, borderRadius: 14, padding: 12, fontSize: 14, textAlignVertical: "top" },
});
