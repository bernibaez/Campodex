import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  Bookmark,
  Compass,
  Flame,
  Home,
  MessageCircle,
  PlusSquare,
  Search,
  Sparkles,
  UserPlus,
  Users,
} from "lucide-react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { useAppState } from "../../state/AppState";
import { BottomSheet } from "../../components/BottomSheet";
import { SearchInput } from "../../components/ui";
import { Avatar, RankIcon } from "../../components/SocialUI";
import { MissionsCard, ReflectionCard } from "../../components/DailyUI";
import { StoriesBar, type StoryGroup } from "../../components/social/StoriesBar";
import { StoryViewerModal } from "../../components/social/StoryViewerModal";
import { PostCard } from "../../components/social/PostCard";
import { CommentsSheet } from "../../components/social/CommentsSheet";
import { CreateSocialModal, type CreateMode } from "../../components/social/CreateSocialModal";
import { resolveCampImage } from "../../data/camporeePhotos";
import { rankFor } from "../../services/rankService";
import {
  friendlySocialError,
  socialService,
  type PersonSummary,
} from "../../services/socialService";
import {
  socialFeedService,
  type FeedAuthorInput,
  type PostTag,
  type SocialPost,
} from "../../services/socialFeedService";
import {
  useFeedData,
  useMyXp,
  useOpenChat,
  useOpenPerson,
  useSocialCtx,
  useSocialData,
  useTodayMissions,
} from "../../state/socialNav";

type Tab = "feed" | "explorar" | "solicitudes" | "mensajes";

/**
 * Red social minimalista estilo Instagram:
 * Historias, feed de publicaciones de acampantes, explorar, solicitudes y mensajes directos.
 */
export function SocialScreen() {
  const { theme, notify, user, navigate } = useAppState();
  const xp = useMyXp();
  const st = rankFor(xp.total);
  const doneMissions = useTodayMissions();
  const ctx = useSocialCtx();
  const openPerson = useOpenPerson();
  const openChat = useOpenChat();

  const [tab, setTab] = useState<Tab>("feed");
  const [onlySaved, setOnlySaved] = useState(false);
  const [dailySheetOpen, setDailySheetOpen] = useState(false);

  // Modales sociales
  const [activeStoryGroup, setActiveStoryGroup] = useState<StoryGroup | null>(null);
  const [commentsPostId, setCommentsPostId] = useState<string | null>(null);
  const [explorePostId, setExplorePostId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [createMode, setCreateMode] = useState<CreateMode>("post");

  // Datos de red social
  const posts = useFeedData(() => socialFeedService.getPosts(ctx), [ctx], []);
  const stories = useFeedData(() => socialFeedService.getStories(ctx), [ctx], []);
  const chats = useSocialData(() => socialService.conversations(ctx), [ctx], []);
  const friends = useSocialData(() => socialService.friends(ctx), [ctx], []);
  const suggested = useSocialData(() => socialService.suggestedPeople(ctx), [ctx], []);

  const incoming = friends.data.filter((f) => f.status === "pending" && f.direction === "received");
  const accepted = friends.data.filter((f) => f.status === "accepted");
  const sent = friends.data.filter((f) => f.status === "pending" && f.direction === "sent");

  // Búsqueda de personas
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
    }, 320);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, ctx]);

  const myAuthor: FeedAuthorInput = useMemo(
    () => ({
      id: user.id,
      fullName: user.fullName,
      photoUrl: user.photoUrl,
      clubName: user.clubName,
      associationCode: user.associationId,
      category: user.category,
    }),
    [user.id, user.fullName, user.photoUrl, user.clubName, user.associationId, user.category],
  );

  const visiblePosts = useMemo(
    () => (onlySaved ? posts.data.filter((p) => p.savedByMe) : posts.data),
    [posts.data, onlySaved],
  );

  const commentsPost: SocialPost | null = commentsPostId
    ? posts.data.find((p) => p.id === commentsPostId) ?? null
    : null;

  const explorePost: SocialPost | null = explorePostId
    ? posts.data.find((p) => p.id === explorePostId) ?? null
    : null;

  const unread = chats.data.reduce((n, c) => n + c.unread, 0);
  const err = chats.error || friends.error;

  const respond = (id: string, accept: boolean) =>
    socialService
      .respond(ctx, id, accept)
      .then(() => notify(accept ? "Ahora son amigos" : "Solicitud eliminada"))
      .catch((e) => notify(friendlySocialError(e)));

  const sendFriendRequest = (personId: string) =>
    socialService
      .sendRequest(ctx, personId)
      .then(() => notify("Solicitud enviada"))
      .catch((e) => notify(friendlySocialError(e)));

  const openComposer = (mode: CreateMode) => {
    setCreateMode(mode);
    setCreateOpen(true);
  };

  const handlePublishPost = async (input: {
    imageUri: string;
    caption: string;
    location?: string;
    tag?: PostTag;
  }) => {
    await socialFeedService.createPost(ctx, myAuthor, input);
    setTab("feed");
    setOnlySaved(false);
    notify("Publicación compartida en el feed");
  };

  const handlePublishStory = async (input: {
    imageUri: string;
    caption?: string;
    location?: string;
  }) => {
    await socialFeedService.createStory(ctx, myAuthor, input);
    setTab("feed");
    notify("Tu historia ya está visible");
  };

  const handleDeletePost = async (postId: string) => {
    await socialFeedService.deletePost(ctx, postId);
    if (explorePostId === postId) setExplorePostId(null);
    notify("Publicación eliminada");
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.bg }]}>
      {/* Cabecera minimalista estilo Instagram */}
      <View style={[styles.topBar, { borderBottomColor: theme.line }]}>
        <View style={styles.topLeft}>
          <Text style={[styles.brandTitle, { color: theme.ink }]}>Social</Text>
          <Pressable
            onPress={() => navigate("ranks")}
            style={[
              styles.rankPill,
              { backgroundColor: theme.surface, borderColor: theme.line },
            ]}
            accessibilityLabel={`Rango ${st.rank.name}, ${xp.total} XP`}
          >
            <RankIcon rank={st.rank} size={13} />
            <Text style={{ fontSize: 11.5, fontWeight: "700", color: theme.ink }}>
              {xp.total.toLocaleString("es-DO")} XP
            </Text>
          </Pressable>
        </View>

        <View style={styles.topActions}>
          <Pressable
            onPress={() => openComposer("post")}
            style={styles.topIconBtn}
            accessibilityLabel="Crear publicación o historia"
          >
            <PlusSquare size={22} color={theme.ink} strokeWidth={1.9} />
          </Pressable>

          <Pressable
            onPress={() => setTab("solicitudes")}
            style={styles.topIconBtn}
            accessibilityLabel="Solicitudes de amistad"
          >
            <UserPlus
              size={21}
              color={tab === "solicitudes" ? theme.secondary : theme.ink}
              strokeWidth={1.9}
            />
            {incoming.length > 0 && (
              <View style={[styles.dotBadge, { backgroundColor: theme.danger }]}>
                <Text style={styles.dotBadgeText}>
                  {incoming.length > 9 ? "9+" : incoming.length}
                </Text>
              </View>
            )}
          </Pressable>

          <Pressable
            onPress={() => setTab("mensajes")}
            style={styles.topIconBtn}
            accessibilityLabel="Mensajes directos"
          >
            <MessageCircle
              size={21}
              color={tab === "mensajes" ? theme.secondary : theme.ink}
              strokeWidth={1.9}
            />
            {unread > 0 && (
              <View style={[styles.dotBadge, { backgroundColor: theme.accent }]}>
                <Text style={[styles.dotBadgeText, { color: theme.accentInk }]}>
                  {unread > 9 ? "9+" : unread}
                </Text>
              </View>
            )}
          </Pressable>
        </View>
      </View>

      {/* Sub-navegación limpia con línea inferior */}
      <View style={[styles.tabStrip, { borderBottomColor: theme.line }]}>
        {(
          [
            ["feed", "Feed", Home, 0],
            ["explorar", "Explorar", Compass, 0],
            ["solicitudes", "Solicitudes", Users, incoming.length],
            ["mensajes", "Mensajes", MessageCircle, unread],
          ] as const
        ).map(([k, label, Icon, badge]) => {
          const active = tab === k;
          return (
            <Pressable
              key={k}
              onPress={() => setTab(k)}
              style={[
                styles.tabBtn,
                active && { borderBottomColor: theme.ink, borderBottomWidth: 2 },
              ]}
            >
              <Icon
                size={15}
                color={active ? theme.ink : theme.muted}
                strokeWidth={active ? 2.2 : 1.8}
              />
              <Text
                style={{
                  fontSize: 12.5,
                  fontWeight: active ? "700" : "500",
                  color: active ? theme.ink : theme.muted,
                }}
              >
                {label}
              </Text>
              {badge > 0 && (
                <View style={[styles.miniDot, { backgroundColor: theme.danger }]} />
              )}
            </Pressable>
          );
        })}
      </View>

      {/* ==================== TAB 1: FEED ==================== */}
      {tab === "feed" && (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingBottom: 42 }}
          keyboardShouldPersistTaps="handled"
        >
          {/* Barra de historias */}
          <StoriesBar
            stories={stories.data}
            onOpenGroup={(g) => setActiveStoryGroup(g)}
            onCreateStory={() => openComposer("story")}
          />

          {/* Acceso discreto a Reflexión & Misiones diarias + filtro Guardados */}
          <View style={[styles.utilityRow, { borderBottomColor: theme.line }]}>
            <Pressable
              onPress={() => setDailySheetOpen(true)}
              style={({ pressed }) => [
                styles.dailyPill,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.line,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Sparkles size={14} color={theme.amber} />
              <Text style={{ fontSize: 12.5, fontWeight: "700", color: theme.ink }}>
                Reflexión y misiones
              </Text>
              <View style={[styles.xpMiniBadge, { backgroundColor: theme.secondarySoft }]}>
                <Flame size={11} color={theme.secondary} />
                <Text style={{ fontSize: 11, fontWeight: "700", color: theme.secondary }}>
                  {doneMissions.length}/4
                </Text>
              </View>
            </Pressable>

            <Pressable
              onPress={() => setOnlySaved((v) => !v)}
              style={[
                styles.savedChip,
                {
                  backgroundColor: onlySaved ? theme.primary : theme.surface,
                  borderColor: onlySaved ? theme.primary : theme.line,
                },
              ]}
              accessibilityLabel="Filtrar guardados"
            >
              <Bookmark
                size={13}
                color={onlySaved ? theme.primaryInk : theme.ink}
                fill={onlySaved ? theme.primaryInk : "none"}
              />
              <Text
                style={{
                  fontSize: 12,
                  fontWeight: "600",
                  color: onlySaved ? theme.primaryInk : theme.ink,
                }}
              >
                Guardados
              </Text>
            </Pressable>
          </View>

          {posts.loading ? (
            <ActivityIndicator color={theme.secondary} style={{ marginTop: 32 }} />
          ) : visiblePosts.length === 0 ? (
            <View style={{ padding: 28 }}>
              <EmptyState
                icon={
                  onlySaved ? (
                    <Bookmark size={26} color={theme.muted} />
                  ) : (
                    <PlusSquare size={26} color={theme.muted} />
                  )
                }
                title={onlySaved ? "Sin publicaciones guardadas" : "Tu feed está listo"}
                text={
                  onlySaved
                    ? "Toca el ícono de guardar en cualquier publicación para verla aquí."
                    : "Comparte la primera foto de tu club o de tu especialidad."
                }
              />
            </View>
          ) : (
            <Animated.View entering={FadeIn.duration(200)}>
              {visiblePosts.map((post) => (
                <PostCard
                  key={post.id}
                  post={post}
                  isMine={post.authorId === user.id}
                  onToggleLike={(id, force) => socialFeedService.toggleLike(ctx, id, force)}
                  onToggleSave={(id) => socialFeedService.toggleSave(ctx, id)}
                  onOpenComments={(p) => setCommentsPostId(p.id)}
                  onOpenAuthor={(id, name) => openPerson(id, name)}
                  onDelete={handleDeletePost}
                />
              ))}
            </Animated.View>
          )}
        </ScrollView>
      )}

      {/* ==================== TAB 2: EXPLORAR ==================== */}
      {tab === "explorar" && (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.paddedTab}
          keyboardShouldPersistTaps="handled"
        >
          <SearchInput
            value={query}
            onChangeText={setQuery}
            placeholder="Buscar acampantes, clubes o código..."
          />

          {query.trim().length >= 2 ? (
            <Animated.View entering={FadeIn.duration(160)} style={{ gap: 8 }}>
              <Text style={{ fontSize: 11.5, color: theme.muted, lineHeight: 16 }}>
                Por seguridad, los menores de 18 años solo pueden conectar con personas de su mismo club.
              </Text>
              {searching && <ActivityIndicator color={theme.secondary} />}
              {!searching && results.length === 0 && (
                <Text style={{ color: theme.muted, fontSize: 13, marginTop: 8 }}>
                  No se encontró a nadie con «{query}».
                </Text>
              )}
              {results.map((p) => (
                <PersonRow
                  key={p.id}
                  person={p}
                  onPress={() => openPerson(p.id, p.fullName)}
                />
              ))}
            </Animated.View>
          ) : (
            <Animated.View entering={FadeIn.duration(180)} style={{ gap: 14 }}>
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: theme.ink }]}>
                  Momentos del camporee
                </Text>
                <Text style={{ fontSize: 12, color: theme.muted }}>
                  {posts.data.length} fotos
                </Text>
              </View>

              {/* Grid 3 columnas estilo Instagram Explore */}
              <View style={styles.exploreGrid}>
                {posts.data.map((p) => (
                  <Pressable
                    key={p.id}
                    onPress={() => setExplorePostId(p.id)}
                    style={styles.exploreCell}
                  >
                    <Image
                      source={resolveCampImage(p.imageUri, false, "formation")}
                      style={styles.exploreImg}
                      resizeMode="cover"
                    />
                  </Pressable>
                ))}
              </View>
            </Animated.View>
          )}
        </ScrollView>
      )}

      {/* ==================== TAB 3: SOLICITUDES Y AMIGOS ==================== */}
      {tab === "solicitudes" && (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.paddedTab}
          keyboardShouldPersistTaps="handled"
        >
          {err ? (
            <Text style={{ color: theme.danger, fontSize: 13 }}>{friendlySocialError(err)}</Text>
          ) : null}

          {/* Solicitudes recibidas */}
          {incoming.length > 0 && (
            <View style={{ gap: 10 }}>
              <Text style={[styles.sectionTitle, { color: theme.ink }]}>
                Solicitudes ({incoming.length})
              </Text>
              {incoming.map((f) => (
                <View
                  key={f.friendshipId}
                  style={[
                    styles.requestRow,
                    { backgroundColor: theme.surface, borderColor: theme.line },
                  ]}
                >
                  <Pressable
                    onPress={() => openPerson(f.person.id, f.person.fullName)}
                    style={{ flexDirection: "row", alignItems: "center", gap: 12, flex: 1 }}
                  >
                    <Avatar name={f.person.fullName} photoUrl={f.person.photoUrl} size={46} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.rowName, { color: theme.ink }]} numberOfLines={1}>
                        {f.person.fullName}
                      </Text>
                      <Text style={{ fontSize: 12, color: theme.muted }} numberOfLines={1}>
                        {f.person.clubName ?? "Quiere conectar contigo"}
                      </Text>
                    </View>
                  </Pressable>
                  <View style={{ flexDirection: "row", gap: 6 }}>
                    <Pressable
                      onPress={() => respond(f.friendshipId, true)}
                      style={[styles.confirmBtn, { backgroundColor: theme.primary }]}
                    >
                      <Text style={{ color: theme.primaryInk, fontSize: 12.5, fontWeight: "700" }}>
                        Confirmar
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => respond(f.friendshipId, false)}
                      style={[styles.declineBtn, { backgroundColor: theme.surface2 }]}
                    >
                      <Text style={{ color: theme.ink, fontSize: 12.5, fontWeight: "600" }}>
                        Eliminar
                      </Text>
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Sugerencias para ti */}
          {suggested.data.length > 0 && (
            <View style={{ gap: 10 }}>
              <Text style={[styles.sectionTitle, { color: theme.ink }]}>
                Acampantes sugeridos
              </Text>
              {suggested.data.map((p) => (
                <PersonRow
                  key={p.id}
                  person={p}
                  onPress={() => openPerson(p.id, p.fullName)}
                >
                  <Pressable
                    onPress={() => sendFriendRequest(p.id)}
                    style={[styles.confirmBtn, { backgroundColor: theme.primary }]}
                  >
                    <Text style={{ color: theme.primaryInk, fontSize: 12.5, fontWeight: "700" }}>
                      Agregar
                    </Text>
                  </Pressable>
                </PersonRow>
              ))}
            </View>
          )}

          {/* Tus amigos */}
          <View style={{ gap: 10 }}>
            <Text style={[styles.sectionTitle, { color: theme.ink }]}>
              Tus amigos ({accepted.length})
            </Text>
            {!friends.loading && accepted.length === 0 ? (
              <EmptyState
                icon={<Users size={24} color={theme.muted} />}
                title="Aún no tienes amigos conectados"
                text="Usa la pestaña Explorar para buscar a miembros de tu club."
              />
            ) : (
              accepted.map((f) => (
                <PersonRow
                  key={f.friendshipId}
                  person={f.person}
                  onPress={() => openPerson(f.person.id, f.person.fullName)}
                >
                  <Pressable
                    onPress={() => openChat(f.person.id, f.person.fullName)}
                    style={[styles.declineBtn, { backgroundColor: theme.surface2 }]}
                  >
                    <Text style={{ color: theme.ink, fontSize: 12.5, fontWeight: "700" }}>
                      Mensaje
                    </Text>
                  </Pressable>
                </PersonRow>
              ))
            )}
          </View>

          {/* Solicitudes enviadas */}
          {sent.length > 0 && (
            <View style={{ gap: 10 }}>
              <Text style={[styles.sectionTitle, { color: theme.ink }]}>
                Enviadas ({sent.length})
              </Text>
              {sent.map((f) => (
                <PersonRow
                  key={f.friendshipId}
                  person={f.person}
                  onPress={() => openPerson(f.person.id, f.person.fullName)}
                >
                  <Text style={{ fontSize: 12, color: theme.muted, fontWeight: "600" }}>
                    Pendiente
                  </Text>
                </PersonRow>
              ))}
            </View>
          )}
        </ScrollView>
      )}

      {/* ==================== TAB 4: MENSAJES ==================== */}
      {tab === "mensajes" && (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.paddedTab}
          keyboardShouldPersistTaps="handled"
        >
          {/* Barra rápida de amigos para iniciar chat */}
          {accepted.length > 0 && (
            <View style={{ gap: 10 }}>
              <Text style={{ fontSize: 12, fontWeight: "700", color: theme.muted }}>
                EN LÍNEA · AMIGOS
              </Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 14 }}>
                {accepted.map((f) => (
                  <Pressable
                    key={f.friendshipId}
                    onPress={() => openChat(f.person.id, f.person.fullName)}
                    style={{ alignItems: "center", width: 64, gap: 5 }}
                  >
                    <Avatar name={f.person.fullName} photoUrl={f.person.photoUrl} size={52} />
                    <Text
                      style={{ fontSize: 11.5, color: theme.ink, fontWeight: "500" }}
                      numberOfLines={1}
                    >
                      {f.person.fullName.split(" ")[0]}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          )}

          <Text style={[styles.sectionTitle, { color: theme.ink }]}>Conversaciones</Text>

          {chats.loading && <ActivityIndicator color={theme.secondary} />}
          {!chats.loading && chats.data.length === 0 && (
            <EmptyState
              icon={<MessageCircle size={25} color={theme.muted} />}
              title="Bandeja vacía"
              text="Toca el perfil de un amigo y pulsa «Mensaje» para empezar a conversar."
            />
          )}

          {chats.data.map((c, i) => (
            <Animated.View
              key={c.person.id}
              entering={FadeInDown.delay(Math.min(i, 8) * 28).duration(180)}
            >
              <Pressable
                onPress={() => openChat(c.person.id, c.person.fullName)}
                style={({ pressed }) => [
                  styles.chatRow,
                  {
                    borderBottomColor: theme.line,
                    opacity: pressed ? 0.72 : 1,
                  },
                ]}
              >
                <Avatar name={c.person.fullName} photoUrl={c.person.photoUrl} size={48} />
                <View style={{ flex: 1, gap: 2 }}>
                  <View style={{ flexDirection: "row", alignItems: "center" }}>
                    <Text
                      style={{
                        flex: 1,
                        fontSize: 14.5,
                        fontWeight: c.unread ? "800" : "600",
                        color: theme.ink,
                      }}
                      numberOfLines={1}
                    >
                      {c.person.fullName}
                    </Text>
                    <Text
                      style={{
                        fontSize: 11.5,
                        color: c.unread ? theme.secondary : theme.muted,
                        fontWeight: c.unread ? "700" : "400",
                      }}
                    >
                      {shortTime(c.lastAt)}
                    </Text>
                  </View>
                  <View style={{ flexDirection: "row", alignItems: "center", gap: 8 }}>
                    <Text
                      style={{
                        flex: 1,
                        fontSize: 13,
                        color: c.unread ? theme.ink : theme.muted,
                        fontWeight: c.unread ? "600" : "400",
                      }}
                      numberOfLines={1}
                    >
                      {c.lastFromMe ? "Tú: " : ""}
                      {c.lastBody}
                    </Text>
                    {c.unread > 0 && (
                      <View style={[styles.unreadPill, { backgroundColor: theme.secondary }]}>
                        <Text style={{ color: "#FFFFFF", fontSize: 10.5, fontWeight: "800" }}>
                          {c.unread}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              </Pressable>
            </Animated.View>
          ))}
        </ScrollView>
      )}

      {/* ==================== MODALES Y SHEETS ==================== */}
      <StoryViewerModal
        group={activeStoryGroup}
        onClose={() => setActiveStoryGroup(null)}
        onMarkViewed={(id) => socialFeedService.markStoryViewed(ctx, id)}
        onReact={(id, emoji) => {
          socialFeedService.reactStory(ctx, id, emoji);
          notify(`Reaccionaste ${emoji}`);
        }}
        onOpenAuthor={(id, name) => openPerson(id, name)}
      />

      <CommentsSheet
        post={commentsPost}
        onClose={() => setCommentsPostId(null)}
        onSubmitComment={(postId, text) => socialFeedService.addComment(ctx, postId, myAuthor, text)}
        onOpenAuthor={(id, name) => openPerson(id, name)}
      />

      <CreateSocialModal
        open={createOpen}
        initialMode={createMode}
        onClose={() => setCreateOpen(false)}
        onPublishPost={handlePublishPost}
        onPublishStory={handlePublishStory}
      />

      {/* Detalle de publicación desde Explorar */}
      <BottomSheet
        open={Boolean(explorePost)}
        onClose={() => setExplorePostId(null)}
        title="Publicación"
        subtitle={explorePost?.authorName}
      >
        {explorePost ? (
          <View style={{ marginHorizontal: -20 }}>
            <PostCard
              post={explorePost}
              isMine={explorePost.authorId === user.id}
              onToggleLike={(id, force) => socialFeedService.toggleLike(ctx, id, force)}
              onToggleSave={(id) => socialFeedService.toggleSave(ctx, id)}
              onOpenComments={(p) => {
                setExplorePostId(null);
                setCommentsPostId(p.id);
              }}
              onOpenAuthor={(id, name) => {
                setExplorePostId(null);
                openPerson(id, name);
              }}
              onDelete={handleDeletePost}
            />
          </View>
        ) : null}
      </BottomSheet>

      {/* Sheet de Reflexión del día y Misiones */}
      <BottomSheet
        open={dailySheetOpen}
        onClose={() => setDailySheetOpen(false)}
        title="Tu día en CampoDex"
        subtitle="Reflexión diaria y misiones de XP"
      >
        <View style={{ gap: 14 }}>
          <ReflectionCard />
          <MissionsCard />
        </View>
      </BottomSheet>
    </View>
  );
}

function PersonRow({
  person,
  onPress,
  children,
}: {
  person: PersonSummary;
  onPress: () => void;
  children?: React.ReactNode;
}) {
  const { theme } = useAppState();
  return (
    <View style={[styles.personRow, { backgroundColor: theme.surface, borderColor: theme.line }]}>
      <Pressable
        onPress={onPress}
        style={{ flexDirection: "row", alignItems: "center", gap: 12, flex: 1 }}
        accessibilityRole="button"
      >
        <Avatar name={person.fullName} photoUrl={person.photoUrl} size={44} />
        <View style={{ flex: 1 }}>
          <Text style={[styles.rowName, { color: theme.ink }]} numberOfLines={1}>
            {person.fullName}
          </Text>
          <Text style={{ fontSize: 12, color: theme.muted }} numberOfLines={1}>
            {[person.category, person.clubName, person.associationCode].filter(Boolean).join(" · ")}
          </Text>
        </View>
      </Pressable>
      {children}
    </View>
  );
}

function EmptyState({
  icon,
  title,
  text,
}: {
  icon: React.ReactNode;
  title: string;
  text: string;
}) {
  const { theme } = useAppState();
  return (
    <View style={[styles.empty, { borderColor: theme.line }]}>
      {icon}
      <Text style={{ fontWeight: "700", color: theme.ink, fontSize: 14.5 }}>{title}</Text>
      <Text style={{ color: theme.muted, fontSize: 12.5, textAlign: "center", lineHeight: 18 }}>
        {text}
      </Text>
    </View>
  );
}

export function shortTime(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString("es-DO", { hour: "numeric", minute: "2-digit" });
  }
  const diff = (now.getTime() - d.getTime()) / 86400000;
  if (diff < 7) return d.toLocaleDateString("es-DO", { weekday: "short" });
  return d.toLocaleDateString("es-DO", { day: "numeric", month: "short" });
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  topLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  brandTitle: {
    fontSize: 22,
    fontWeight: "800",
    letterSpacing: -0.6,
  },
  rankPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  topActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  topIconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    position: "relative",
  },
  dotBadge: {
    position: "absolute",
    top: 3,
    right: 2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  dotBadgeText: {
    color: "#FFFFFF",
    fontSize: 9.5,
    fontWeight: "800",
  },
  tabStrip: {
    flexDirection: "row",
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tabBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingVertical: 11,
    borderBottomWidth: 2,
    borderBottomColor: "transparent",
  },
  miniDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  utilityRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  dailyPill: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  xpMiniBadge: {
    marginLeft: "auto",
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  savedChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  paddedTab: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 42,
    gap: 16,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: {
    fontSize: 15.5,
    fontWeight: "800",
    letterSpacing: -0.2,
  },
  exploreGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    marginHorizontal: -1.5,
  },
  exploreCell: {
    width: "33.3333%",
    aspectRatio: 1,
    padding: 1.5,
  },
  exploreImg: {
    width: "100%",
    height: "100%",
    borderRadius: 3,
  },
  requestRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
  },
  personRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 11,
    borderRadius: 14,
    borderWidth: 1,
  },
  rowName: {
    fontSize: 14.5,
    fontWeight: "700",
  },
  confirmBtn: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  declineBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  chatRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  unreadPill: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  empty: {
    borderWidth: 1,
    borderStyle: "dashed",
    borderRadius: 16,
    padding: 24,
    alignItems: "center",
    gap: 8,
  },
});
