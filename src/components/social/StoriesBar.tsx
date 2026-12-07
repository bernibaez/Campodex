import React, { useMemo } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Plus } from "lucide-react-native";
import { useAppState } from "../../state/AppState";
import { Avatar } from "../SocialUI";
import type { SocialStory } from "../../services/socialFeedService";

export interface StoryGroup {
  authorId: string;
  authorName: string;
  authorPhotoUrl?: string | null;
  clubName?: string | null;
  stories: SocialStory[];
  hasUnseen: boolean;
}

export function groupStoriesByAuthor(stories: SocialStory[], meId: string): {
  myGroup: StoryGroup | null;
  otherGroups: StoryGroup[];
} {
  const map = new Map<string, StoryGroup>();
  for (const st of stories) {
    const existing = map.get(st.authorId);
    if (existing) {
      existing.stories.push(st);
      if (!st.viewedByMe) existing.hasUnseen = true;
    } else {
      map.set(st.authorId, {
        authorId: st.authorId,
        authorName: st.authorName,
        authorPhotoUrl: st.authorPhotoUrl,
        clubName: st.clubName,
        stories: [st],
        hasUnseen: !st.viewedByMe,
      });
    }
  }
  const myGroup = map.get(meId) ?? null;
  const otherGroups = [...map.values()]
    .filter((g) => g.authorId !== meId)
    .sort((a, b) => Number(b.hasUnseen) - Number(a.hasUnseen));

  return { myGroup, otherGroups };
}

interface StoriesBarProps {
  stories: SocialStory[];
  onOpenGroup: (group: StoryGroup) => void;
  onCreateStory: () => void;
}

export function StoriesBar({ stories, onOpenGroup, onCreateStory }: StoriesBarProps) {
  const { theme, user } = useAppState();
  const { myGroup, otherGroups } = useMemo(
    () => groupStoriesByAuthor(stories, user.id),
    [stories, user.id],
  );

  return (
    <View style={[styles.wrap, { borderBottomColor: theme.line }]}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        {/* Tu historia */}
        <Pressable
          onPress={() => (myGroup ? onOpenGroup(myGroup) : onCreateStory())}
          style={({ pressed }) => [styles.item, { opacity: pressed ? 0.78 : 1 }]}
          accessibilityLabel={myGroup ? "Ver tu historia" : "Agregar a tu historia"}
        >
          <View style={styles.ringWrap}>
            <View
              style={[
                styles.ring,
                {
                  borderColor: myGroup
                    ? myGroup.hasUnseen
                      ? theme.accent
                      : theme.line
                    : "transparent",
                  backgroundColor: theme.bg,
                },
              ]}
            >
              <Avatar name={user.fullName} photoUrl={user.photoUrl} size={60} />
            </View>
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onCreateStory();
              }}
              hitSlop={6}
              accessibilityLabel="Crear historia"
              style={[
                styles.plusBadge,
                { backgroundColor: theme.primary, borderColor: theme.bg },
              ]}
            >
              <Plus size={12} color={theme.primaryInk} strokeWidth={3} />
            </Pressable>
          </View>
          <Text style={[styles.name, { color: theme.muted }]} numberOfLines={1}>
            Tu historia
          </Text>
        </Pressable>

        {/* Historias de acampantes */}
        {otherGroups.map((group) => {
          const firstName = group.authorName.split(" ")[0];
          const ringColor = group.hasUnseen ? theme.accent : theme.line;
          return (
            <Pressable
              key={group.authorId}
              onPress={() => onOpenGroup(group)}
              style={({ pressed }) => [styles.item, { opacity: pressed ? 0.78 : 1 }]}
              accessibilityLabel={`Ver historia de ${group.authorName}`}
            >
              <View style={styles.ringWrap}>
                <View
                  style={[
                    styles.ring,
                    {
                      borderColor: ringColor,
                      borderWidth: group.hasUnseen ? 2.2 : 1.25,
                      backgroundColor: theme.bg,
                    },
                  ]}
                >
                  <Avatar name={group.authorName} photoUrl={group.authorPhotoUrl} size={60} />
                </View>
              </View>
              <Text
                style={[
                  styles.name,
                  {
                    color: group.hasUnseen ? theme.ink : theme.muted,
                    fontWeight: group.hasUnseen ? "600" : "500",
                  },
                ]}
                numberOfLines={1}
              >
                {firstName}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: 12,
  },
  scroll: {
    paddingHorizontal: 16,
    gap: 14,
  },
  item: {
    width: 72,
    alignItems: "center",
    gap: 6,
  },
  ringWrap: {
    position: "relative",
    width: 68,
    height: 68,
    alignItems: "center",
    justifyContent: "center",
  },
  ring: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 2.2,
    alignItems: "center",
    justifyContent: "center",
  },
  plusBadge: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  name: {
    fontSize: 11.5,
    letterSpacing: -0.1,
    textAlign: "center",
    width: 72,
  },
});
