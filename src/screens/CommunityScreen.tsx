import React, { useMemo, useState } from "react";
import {
  Image,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  Bookmark,
  Heart,
  MessageCircle,
  Send,
  Share2,
  ShieldCheck,
} from "lucide-react-native";
import { resolveCampImage } from "../data";
import { useAppState } from "../state/AppState";
import type { CommunityPost, PostType } from "../types";
import { BottomSheet } from "../components/BottomSheet";
import { Button, Chip, PageHeader } from "../components/ui";

const TYPES: ("Todas" | PostType)[] = [
  "Todas",
  "Noticia oficial",
  "Comunicado",
  "Resultados",
  "Galería",
];

export function CommunityScreen() {
  const { theme, posts, toggleLikePost, toggleSavePost, addCommentToPost } = useAppState();
  const [typeFilter, setTypeFilter] = useState<"Todas" | PostType>("Todas");
  const [onlySaved, setOnlySaved] = useState(false);
  const [activePostId, setActivePostId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState("");

  const filtered = useMemo(
    () =>
      posts.filter((p) => {
        if (onlySaved && !p.savedByMe) return false;
        if (typeFilter !== "Todas" && p.type !== typeFilter) return false;
        return true;
      }),
    [posts, onlySaved, typeFilter],
  );

  const activePost: CommunityPost | null = activePostId
    ? posts.find((p) => p.id === activePostId) || null
    : null;

  const handleShare = async (post: CommunityPost) => {
    try {
      await Share.share({
        title: post.title,
        message: `${post.title}\n\n${post.body}\n— Campodex (Firmes en la Fe 2027)`,
      });
    } catch {
      // Cancelled
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
      <PageHeader
        title="Comunidad"
        subtitle="Noticias oficiales y resultados"
        back
        action={
          <Pressable
            onPress={() => setOnlySaved((v) => !v)}
            style={[
              styles.saveBtn,
              {
                backgroundColor: onlySaved ? theme.primary : theme.surface,
                borderColor: onlySaved ? theme.primary : theme.line,
              },
            ]}
          >
            <Bookmark
              size={13}
              color={onlySaved ? theme.primaryInk : theme.ink}
              fill={onlySaved ? theme.primaryInk : "none"}
            />
            <Text style={{ fontSize: 12, fontWeight: "600", color: onlySaved ? theme.primaryInk : theme.ink }}>
              Guardados
            </Text>
          </Pressable>
        }
      />

      <View style={[styles.safeBox, { backgroundColor: theme.surface, borderColor: theme.line }]}>
        <ShieldCheck size={15} color={theme.secondary} />
        <Text style={{ flex: 1, fontSize: 12, color: theme.muted, lineHeight: 17 }}>
          Espacio editorial moderado. La mensajería privada abierta entre adultos y menores está deshabilitada.
        </Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {TYPES.map((t) => (
          <Chip key={t} label={t} active={typeFilter === t} onPress={() => setTypeFilter(t)} />
        ))}
      </ScrollView>

      <View style={{ gap: 14 }}>
        {filtered.map((post) => (
          <View
            key={post.id}
            style={[
              styles.postCard,
              { backgroundColor: theme.surface, borderColor: theme.line },
            ]}
          >
            {(post.useLocalHero || post.image) && (
              <Image
                source={resolveCampImage(post.image, post.useLocalHero, "stageTeam")}
                style={styles.postImg}
                resizeMode="cover"
              />
            )}
            <View style={{ padding: 15 }}>
              <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                <Text style={{ fontSize: 10, fontWeight: "700", color: theme.secondary, letterSpacing: 0.6 }}>
                  {post.type.toUpperCase()} · {post.association}
                </Text>
                <Text style={{ fontSize: 11, color: theme.muted }}>{post.timeAgo}</Text>
              </View>
              <Text style={{ fontSize: 16, fontWeight: "700", color: theme.ink, marginTop: 6 }}>
                {post.title}
              </Text>
              <Text style={{ fontSize: 13, color: theme.muted, marginTop: 6, lineHeight: 19 }}>
                {post.body}
              </Text>

              <View style={[styles.actions, { borderTopColor: theme.line }]}>
                <View style={{ flexDirection: "row", gap: 16 }}>
                  <Pressable onPress={() => toggleLikePost(post.id)} style={styles.actBtn}>
                    <Heart
                      size={16}
                      color={post.likedByMe ? theme.danger : theme.muted}
                      fill={post.likedByMe ? theme.danger : "none"}
                    />
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: "600",
                        color: post.likedByMe ? theme.danger : theme.muted,
                      }}
                    >
                      {post.likes}
                    </Text>
                  </Pressable>
                  <Pressable onPress={() => setActivePostId(post.id)} style={styles.actBtn}>
                    <MessageCircle size={16} color={theme.muted} />
                    <Text style={{ fontSize: 12, fontWeight: "600", color: theme.muted }}>
                      {post.comments.length}
                    </Text>
                  </Pressable>
                </View>

                <View style={{ flexDirection: "row", gap: 14 }}>
                  <Pressable onPress={() => toggleSavePost(post.id)} style={styles.actBtn}>
                    <Bookmark
                      size={16}
                      color={post.savedByMe ? theme.secondary : theme.muted}
                      fill={post.savedByMe ? theme.secondary : "none"}
                    />
                  </Pressable>
                  <Pressable onPress={() => handleShare(post)} style={styles.actBtn}>
                    <Share2 size={16} color={theme.muted} />
                  </Pressable>
                </View>
              </View>
            </View>
          </View>
        ))}
      </View>

      <BottomSheet
        open={Boolean(activePost)}
        onClose={() => setActivePostId(null)}
        title="Comentarios moderados"
        subtitle={activePost?.title}
      >
        {activePost && (
          <View style={{ gap: 12 }}>
            {activePost.comments.length === 0 ? (
              <Text style={{ fontSize: 13, color: theme.muted, textAlign: "center", padding: 16 }}>
                Sé el primero en compartir un mensaje edificante.
              </Text>
            ) : (
              activePost.comments.map((c) => (
                <View
                  key={c.id}
                  style={[
                    styles.commentCard,
                    { backgroundColor: theme.bg, borderColor: theme.line },
                  ]}
                >
                  <Text style={{ fontSize: 12, fontWeight: "700", color: theme.ink }}>
                    {c.author} · <Text style={{ color: theme.secondary }}>{c.club}</Text>
                  </Text>
                  <Text style={{ fontSize: 13, color: theme.ink, marginTop: 4 }}>{c.text}</Text>
                </View>
              ))
            )}
            <View style={{ flexDirection: "row", gap: 8 }}>
              <TextInput
                value={commentText}
                onChangeText={setCommentText}
                placeholder="Escribe un comentario respetuoso..."
                placeholderTextColor={theme.muted}
                style={[
                  styles.commentInput,
                  { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink },
                ]}
              />
              <Button
                size="sm"
                onPress={() => {
                  if (!commentText.trim()) return;
                  addCommentToPost(activePost.id, commentText);
                  setCommentText("");
                }}
              >
                <Send size={15} color={theme.primaryInk} />
              </Button>
            </View>
          </View>
        )}
      </BottomSheet>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { paddingHorizontal: 20, paddingTop: 8, gap: 14, paddingBottom: 32 },
  saveBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    minHeight: 36,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1,
  },
  safeBox: {
    flexDirection: "row",
    gap: 10,
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  postCard: { borderRadius: 16, borderWidth: 1, overflow: "hidden" },
  postImg: { width: "100%", height: 156 },
  actions: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: 12,
    paddingTop: 10,
  },
  actBtn: { flexDirection: "row", alignItems: "center", gap: 5, minHeight: 30 },
  commentCard: { padding: 12, borderRadius: 12, borderWidth: 1 },
  commentInput: {
    flex: 1,
    minHeight: 42,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13,
  },
});
