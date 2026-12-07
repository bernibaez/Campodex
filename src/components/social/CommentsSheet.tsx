import React, { useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Send } from "lucide-react-native";
import { useAppState } from "../../state/AppState";
import { relativeTime, type SocialPost } from "../../services/socialFeedService";
import { BottomSheet } from "../BottomSheet";
import { Avatar } from "../SocialUI";

interface CommentsSheetProps {
  post: SocialPost | null;
  onClose: () => void;
  onSubmitComment: (postId: string, text: string) => Promise<void>;
  onOpenAuthor: (authorId: string, authorName: string) => void;
}

export function CommentsSheet({
  post,
  onClose,
  onSubmitComment,
  onOpenAuthor,
}: CommentsSheetProps) {
  const { theme, user } = useAppState();
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  const handleSend = async () => {
    if (!post || !text.trim() || sending) return;
    setSending(true);
    try {
      await onSubmitComment(post.id, text);
      setText("");
    } finally {
      setSending(false);
    }
  };

  return (
    <BottomSheet
      open={Boolean(post)}
      onClose={onClose}
      title="Comentarios"
      subtitle={post ? `${post.authorName} · ${post.comments.length}` : undefined}
    >
      {post ? (
        <View style={{ gap: 14 }}>
          {post.comments.length === 0 ? (
            <View style={styles.empty}>
              <Text style={{ fontSize: 14, fontWeight: "700", color: theme.ink }}>
                Aún no hay comentarios
              </Text>
              <Text style={{ fontSize: 12.5, color: theme.muted, textAlign: "center" }}>
                Inicia la conversación con un mensaje edificante para {post.authorName.split(" ")[0]}.
              </Text>
            </View>
          ) : (
            <View style={{ gap: 14 }}>
              {post.comments.map((c) => (
                <View key={c.id} style={styles.commentRow}>
                  <Pressable
                    onPress={() => {
                      onClose();
                      onOpenAuthor(c.authorId, c.authorName);
                    }}
                  >
                    <Avatar name={c.authorName} photoUrl={c.authorPhotoUrl} size={34} />
                  </Pressable>
                  <View style={{ flex: 1, gap: 2 }}>
                    <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
                      <Text style={{ fontSize: 13, fontWeight: "700", color: theme.ink }}>
                        {c.authorName}
                      </Text>
                      <Text style={{ fontSize: 11, color: theme.muted }}>
                        {relativeTime(c.createdAt)}
                      </Text>
                    </View>
                    {c.clubName ? (
                      <Text style={{ fontSize: 11, color: theme.secondary, fontWeight: "600" }}>
                        {c.clubName}
                      </Text>
                    ) : null}
                    <Text style={{ fontSize: 13.5, color: theme.ink, lineHeight: 19, marginTop: 2 }}>
                      {c.text}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          {/* Compositor */}
          <View style={[styles.composer, { borderTopColor: theme.line }]}>
            <Avatar name={user.fullName} photoUrl={user.photoUrl} size={32} />
            <TextInput
              value={text}
              onChangeText={setText}
              placeholder="Agrega un comentario..."
              placeholderTextColor={theme.muted}
              maxLength={400}
              style={[
                styles.input,
                { backgroundColor: theme.bg, borderColor: theme.line, color: theme.ink },
              ]}
              onSubmitEditing={handleSend}
            />
            <Pressable
              onPress={handleSend}
              disabled={!text.trim() || sending}
              accessibilityLabel="Enviar comentario"
              style={[
                styles.sendBtn,
                { backgroundColor: theme.primary, opacity: !text.trim() || sending ? 0.4 : 1 },
              ]}
            >
              <Send size={15} color={theme.primaryInk} />
            </Pressable>
          </View>
        </View>
      ) : null}
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  empty: {
    paddingVertical: 26,
    alignItems: "center",
    gap: 6,
  },
  commentRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
  },
  composer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  input: {
    flex: 1,
    minHeight: 40,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 13.5,
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
});
