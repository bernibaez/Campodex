import React, { useRef, useState } from "react";
import { Image, Pressable, Share, StyleSheet, Text, View } from "react-native";
import {
  Bookmark,
  Heart,
  MessageCircle,
  MoreHorizontal,
  Send,
  Trash2,
} from "lucide-react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { resolveCampImage } from "../../data/camporeePhotos";
import { useAppState } from "../../state/AppState";
import { relativeTime, type SocialPost } from "../../services/socialFeedService";
import { Avatar } from "../SocialUI";

interface PostCardProps {
  post: SocialPost;
  isMine: boolean;
  onToggleLike: (postId: string, forceLike?: boolean) => void;
  onToggleSave: (postId: string) => void;
  onOpenComments: (post: SocialPost) => void;
  onOpenAuthor: (authorId: string, authorName: string) => void;
  onDelete?: (postId: string) => void;
}

export function PostCard({
  post,
  isMine,
  onToggleLike,
  onToggleSave,
  onOpenComments,
  onOpenAuthor,
  onDelete,
}: PostCardProps) {
  const { theme } = useAppState();
  const [expanded, setExpanded] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const lastTap = useRef<number>(0);

  // Animación del botón de me gusta
  const likeScale = useSharedValue(1);
  const likeIconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: likeScale.value }],
  }));

  // Animación de doble toque sobre la foto
  const burstScale = useSharedValue(0);
  const burstOpacity = useSharedValue(0);
  const burstStyle = useAnimatedStyle(() => ({
    opacity: burstOpacity.value,
    transform: [{ scale: burstScale.value }],
  }));

  const triggerLike = (forceLike?: boolean) => {
    likeScale.value = withSequence(
      withTiming(0.78, { duration: 80 }),
      withSpring(1.18, { damping: 10, stiffness: 320 }),
      withSpring(1, { damping: 14, stiffness: 260 }),
    );
    onToggleLike(post.id, forceLike);
  };

  const handlePhotoPress = () => {
    const now = Date.now();
    if (now - lastTap.current < 280) {
      burstOpacity.value = withSequence(
        withTiming(1, { duration: 90 }),
        withDelay(420, withTiming(0, { duration: 240 })),
      );
      burstScale.value = withSequence(
        withTiming(0.5, { duration: 10 }),
        withSpring(1.15, { damping: 11, stiffness: 260 }),
        withDelay(320, withTiming(0.9, { duration: 200 })),
      );
      triggerLike(true);
      lastTap.current = 0;
    } else {
      lastTap.current = now;
    }
  };

  const handleShare = async () => {
    try {
      await Share.share({
        message: `${post.authorName}${post.clubName ? ` (${post.clubName})` : ""}: ${post.caption}\n— CampoDex`,
      });
    } catch {
      // Cancelado por el usuario
    }
  };

  const subtitle = [post.location || post.clubName, post.associationCode].filter(Boolean).join(" · ");
  const isLongCaption = post.caption.length > 125;

  return (
    <View style={[styles.card, { borderBottomColor: theme.line }]}>
      {/* Cabecera minimalista */}
      <View style={styles.header}>
        <Pressable
          onPress={() => onOpenAuthor(post.authorId, post.authorName)}
          style={styles.authorBtn}
          accessibilityLabel={`Ver perfil de ${post.authorName}`}
        >
          <Avatar name={post.authorName} photoUrl={post.authorPhotoUrl} size={36} />
          <View style={{ flex: 1 }}>
            <Text style={[styles.authorName, { color: theme.ink }]} numberOfLines={1}>
              {post.authorName}
            </Text>
            {subtitle ? (
              <Text style={[styles.subtitle, { color: theme.muted }]} numberOfLines={1}>
                {subtitle}
              </Text>
            ) : null}
          </View>
        </Pressable>

        <View style={styles.headerRight}>
          <Text style={[styles.time, { color: theme.muted }]}>{relativeTime(post.createdAt)}</Text>
          {isMine && onDelete ? (
            <Pressable
              onPress={() => setShowOptions((v) => !v)}
              hitSlop={8}
              style={styles.moreBtn}
              accessibilityLabel="Opciones de publicación"
            >
              <MoreHorizontal size={18} color={theme.muted} />
            </Pressable>
          ) : null}
        </View>
      </View>

      {showOptions && isMine && onDelete ? (
        <View style={[styles.optionsBar, { backgroundColor: theme.surface2, borderColor: theme.line }]}>
          <Pressable
            onPress={() => {
              setShowOptions(false);
              onDelete(post.id);
            }}
            style={styles.deleteBtn}
          >
            <Trash2 size={14} color={theme.danger} />
            <Text style={{ fontSize: 12.5, fontWeight: "700", color: theme.danger }}>
              Eliminar publicación
            </Text>
          </Pressable>
        </View>
      ) : null}

      {/* Fotografía principal con doble toque */}
      <Pressable onPress={handlePhotoPress} style={styles.mediaWrap}>
        <Image
          source={resolveCampImage(post.imageUri, false, "formation")}
          style={[styles.media, { backgroundColor: theme.surface2 }]}
          resizeMode="cover"
        />

        {post.tag ? (
          <View style={styles.tagPill} pointerEvents="none">
            <Text style={styles.tagText}>{post.tag}</Text>
          </View>
        ) : null}

        <Animated.View style={[styles.heartBurst, burstStyle]} pointerEvents="none">
          <Heart size={82} color="#FFFFFF" fill="#FFFFFF" />
        </Animated.View>
      </Pressable>

      {/* Barra de acciones estilo Instagram */}
      <View style={styles.actions}>
        <View style={styles.actionsLeft}>
          <Pressable
            onPress={() => triggerLike()}
            hitSlop={8}
            accessibilityLabel={post.likedByMe ? "Quitar me gusta" : "Me gusta"}
            style={styles.iconAction}
          >
            <Animated.View style={likeIconStyle}>
              <Heart
                size={23}
                color={post.likedByMe ? theme.danger : theme.ink}
                fill={post.likedByMe ? theme.danger : "none"}
                strokeWidth={1.9}
              />
            </Animated.View>
          </Pressable>

          <Pressable
            onPress={() => onOpenComments(post)}
            hitSlop={8}
            accessibilityLabel="Comentarios"
            style={styles.iconAction}
          >
            <MessageCircle size={22} color={theme.ink} strokeWidth={1.9} />
          </Pressable>

          <Pressable
            onPress={handleShare}
            hitSlop={8}
            accessibilityLabel="Compartir"
            style={styles.iconAction}
          >
            <Send size={21} color={theme.ink} strokeWidth={1.9} />
          </Pressable>
        </View>

        <Pressable
          onPress={() => onToggleSave(post.id)}
          hitSlop={8}
          accessibilityLabel={post.savedByMe ? "Quitar de guardados" : "Guardar"}
          style={styles.iconAction}
        >
          <Bookmark
            size={22}
            color={post.savedByMe ? theme.ink : theme.ink}
            fill={post.savedByMe ? theme.ink : "none"}
            strokeWidth={1.9}
          />
        </Pressable>
      </View>

      {/* Conteo de likes, pie de foto y comentarios */}
      <View style={styles.body}>
        <Text style={[styles.likesText, { color: theme.ink }]}>
          {post.likesCount === 1
            ? "1 Me gusta"
            : `${post.likesCount.toLocaleString("es-DO")} Me gusta`}
        </Text>

        {post.caption ? (
          <Pressable disabled={!isLongCaption} onPress={() => setExpanded((e) => !e)}>
            <Text
              style={[styles.caption, { color: theme.ink }]}
              numberOfLines={expanded ? undefined : 2}
            >
              <Text style={styles.captionAuthor}>{post.authorName} </Text>
              {post.caption}
            </Text>
            {isLongCaption && !expanded ? (
              <Text style={[styles.moreCaption, { color: theme.muted }]}>más</Text>
            ) : null}
          </Pressable>
        ) : null}

        {post.comments.length > 0 ? (
          <Pressable onPress={() => onOpenComments(post)} style={{ marginTop: 2 }}>
            <Text style={[styles.commentsLink, { color: theme.muted }]}>
              {post.comments.length === 1
                ? "Ver 1 comentario"
                : `Ver los ${post.comments.length} comentarios`}
            </Text>
          </Pressable>
        ) : (
          <Pressable onPress={() => onOpenComments(post)} style={{ marginTop: 2 }}>
            <Text style={[styles.commentsLink, { color: theme.muted }]}>
              Agrega un comentario...
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingBottom: 14,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
  },
  authorBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  authorName: {
    fontSize: 14,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  subtitle: {
    fontSize: 11.5,
    marginTop: 1,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  time: {
    fontSize: 11.5,
    fontWeight: "500",
  },
  moreBtn: {
    width: 28,
    height: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  optionsBar: {
    marginHorizontal: 14,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "flex-end",
  },
  deleteBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  mediaWrap: {
    width: "100%",
    aspectRatio: 1,
    position: "relative",
    overflow: "hidden",
  },
  media: {
    width: "100%",
    height: "100%",
  },
  tagPill: {
    position: "absolute",
    left: 12,
    bottom: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    backgroundColor: "rgba(16,44,54,0.68)",
  },
  tagText: {
    color: "#F7F8F5",
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.2,
  },
  heartBurst: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  actions: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 6,
  },
  actionsLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  iconAction: {
    minWidth: 28,
    minHeight: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    paddingHorizontal: 14,
    gap: 4,
  },
  likesText: {
    fontSize: 13.5,
    fontWeight: "700",
    letterSpacing: -0.1,
  },
  caption: {
    fontSize: 13.5,
    lineHeight: 19,
  },
  captionAuthor: {
    fontWeight: "700",
  },
  moreCaption: {
    fontSize: 12.5,
    fontWeight: "600",
    marginTop: 1,
  },
  commentsLink: {
    fontSize: 12.5,
    fontWeight: "500",
  },
});
