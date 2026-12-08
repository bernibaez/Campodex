import React, { useEffect, useRef, useState } from "react";
import { Image, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { MapPin, X } from "lucide-react-native";
import { resolveCampImage } from "../../data/camporeePhotos";
import { relativeTime, type SocialStory } from "../../services/socialFeedService";
import { Avatar } from "../SocialUI";
import { GradientOverlay, type GradientStop } from "../GradientOverlay";
import type { StoryGroup } from "./StoriesBar";

const STORY_GRADIENT: GradientStop[] = [
  { offset: "0%", color: "#081419", opacity: 0.62 },
  { offset: "22%", color: "#081419", opacity: 0.05 },
  { offset: "58%", color: "#081419", opacity: 0.05 },
  { offset: "82%", color: "#081419", opacity: 0.58 },
  { offset: "100%", color: "#081419", opacity: 0.88 },
];

const STORY_DURATION_MS = 5500;
const REACTIONS = ["🙏", "🔥", "🏕️", "❤️"];

interface StoryViewerModalProps {
  group: StoryGroup | null;
  onClose: () => void;
  onMarkViewed: (storyId: string) => void;
  onReact: (storyId: string, emoji: string) => void;
  onOpenAuthor: (authorId: string, authorName: string) => void;
}

export function StoryViewerModal({
  group,
  onClose,
  onMarkViewed,
  onReact,
  onOpenAuthor,
}: StoryViewerModalProps) {
  const [index, setIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);
  pausedRef.current = paused;

  useEffect(() => {
    setIndex(0);
    setProgress(0);
    setPaused(false);
  }, [group?.authorId]);

  const story: SocialStory | null = group ? group.stories[index] ?? null : null;

  useEffect(() => {
    if (story && !story.viewedByMe) {
      onMarkViewed(story.id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [story?.id]);

  useEffect(() => {
    if (!group || !story) return;
    setProgress(0);
    const stepMs = 50;
    const increment = stepMs / STORY_DURATION_MS;
    const timer = setInterval(() => {
      if (pausedRef.current) return;
      setProgress((prev) => {
        const next = prev + increment;
        if (next >= 1) {
          if (index < group.stories.length - 1) {
            setIndex((i) => i + 1);
            return 0;
          } else {
            onClose();
            return 1;
          }
        }
        return next;
      });
    }, stepMs);
    return () => clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [group?.authorId, index, story?.id]);

  if (!group || !story) return null;

  const goPrev = () => {
    if (index > 0) {
      setIndex((i) => i - 1);
      setProgress(0);
    } else {
      setProgress(0);
    }
  };

  const goNext = () => {
    if (index < group.stories.length - 1) {
      setIndex((i) => i + 1);
      setProgress(0);
    } else {
      onClose();
    }
  };

  return (
    <Modal visible={Boolean(group)} animationType="fade" statusBarTranslucent onRequestClose={onClose}>
      <View style={styles.root}>
        <Image
          source={resolveCampImage(story.imageUri, false, "setup")}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
        />

        {/* Degradado suave superior e inferior para legibilidad */}
        <GradientOverlay stops={STORY_GRADIENT} />

        {/* Zonas táctiles izquierda / derecha + pausa al mantener */}
        <View style={styles.tapZones}>
          <Pressable
            style={styles.tapHalf}
            onPress={goPrev}
            onLongPress={() => setPaused(true)}
            onPressOut={() => setPaused(false)}
          />
          <Pressable
            style={styles.tapHalf}
            onPress={goNext}
            onLongPress={() => setPaused(true)}
            onPressOut={() => setPaused(false)}
          />
        </View>

        <SafeAreaView style={styles.overlay} pointerEvents="box-none">
          {/* Barras de progreso */}
          <View style={styles.progressRow}>
            {group.stories.map((st, i) => {
              const fill = i < index ? 1 : i === index ? progress : 0;
              return (
                <View key={st.id} style={styles.progressTrack}>
                  <View style={[styles.progressFill, { width: `${Math.round(fill * 100)}%` }]} />
                </View>
              );
            })}
          </View>

          {/* Cabecera del autor */}
          <View style={styles.header}>
            <Pressable
              onPress={() => {
                onClose();
                onOpenAuthor(story.authorId, story.authorName);
              }}
              style={styles.authorRow}
            >
              <Avatar name={story.authorName} photoUrl={story.authorPhotoUrl} size={36} />
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                  <Text style={styles.authorName} numberOfLines={1}>
                    {story.authorName}
                  </Text>
                  <Text style={styles.timeText}>{relativeTime(story.createdAt)}</Text>
                </View>
                {story.clubName ? (
                  <Text style={styles.clubText} numberOfLines={1}>
                    {story.clubName}
                  </Text>
                ) : null}
              </View>
            </Pressable>
            <Pressable onPress={onClose} style={styles.closeBtn} accessibilityLabel="Cerrar historia">
              <X size={22} color="#FFFFFF" />
            </Pressable>
          </View>

          <View style={{ flex: 1 }} pointerEvents="none" />

          {/* Pie: ubicación, texto y reacciones rápidas */}
          <View style={styles.footer}>
            {story.location ? (
              <View style={styles.locationPill}>
                <MapPin size={12} color="#EFC43B" />
                <Text style={styles.locationText}>{story.location}</Text>
              </View>
            ) : null}

            {story.caption ? <Text style={styles.caption}>{story.caption}</Text> : null}

            <View style={styles.reactionsRow}>
              {REACTIONS.map((emoji) => {
                const active = story.myReaction === emoji;
                return (
                  <Pressable
                    key={emoji}
                    onPress={() => onReact(story.id, emoji)}
                    style={({ pressed }) => [
                      styles.reactionBtn,
                      active && styles.reactionBtnActive,
                      { opacity: pressed ? 0.75 : 1 },
                    ]}
                  >
                    <Text style={styles.reactionEmoji}>{emoji}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#081419",
  },
  tapZones: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
  },
  tapHalf: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 16,
  },
  progressRow: {
    flexDirection: "row",
    gap: 5,
    marginBottom: 12,
  },
  progressTrack: {
    flex: 1,
    height: 2.5,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.28)",
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#FFFFFF",
    borderRadius: 999,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  authorRow: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  authorName: {
    color: "#FFFFFF",
    fontSize: 14.5,
    fontWeight: "700",
  },
  timeText: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 12,
    fontWeight: "500",
  },
  clubText: {
    color: "rgba(255,255,255,0.78)",
    fontSize: 12,
  },
  closeBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.28)",
  },
  footer: {
    gap: 10,
    paddingHorizontal: 2,
  },
  locationPill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    backgroundColor: "rgba(16,44,54,0.72)",
  },
  locationText: {
    color: "#F7F8F5",
    fontSize: 12,
    fontWeight: "600",
  },
  caption: {
    color: "#FFFFFF",
    fontSize: 15,
    lineHeight: 21,
    fontWeight: "500",
  },
  reactionsRow: {
    flexDirection: "row",
    gap: 10,
    marginTop: 4,
  },
  reactionBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.14)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
  },
  reactionBtnActive: {
    backgroundColor: "rgba(239,196,59,0.28)",
    borderColor: "#EFC43B",
  },
  reactionEmoji: {
    fontSize: 20,
  },
});
