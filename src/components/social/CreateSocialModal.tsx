import React, { useEffect, useState } from "react";
import {
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import * as ImagePicker from "expo-image-picker";
import { Camera, Image as ImageIcon, MapPin, X } from "lucide-react-native";
import { CAMP_PHOTO_URI, resolveCampImage, type CampPhotoKey } from "../../data/camporeePhotos";
import { useAppState } from "../../state/AppState";
import type { PostTag } from "../../services/socialFeedService";

export type CreateMode = "post" | "story";

const TAGS: PostTag[] = ["Campamento", "Especialidad", "Club", "Devocional", "Deporte"];
const PRESET_PHOTOS: { key: CampPhotoKey; label: string }[] = [
  { key: "setup", label: "Carpa" },
  { key: "formation", label: "Formación" },
  { key: "construction", label: "Pionería" },
  { key: "baptism", label: "Culto" },
  { key: "volleyball", label: "Deporte" },
  { key: "bibleCards", label: "Biblia" },
];

interface CreateSocialModalProps {
  open: boolean;
  initialMode?: CreateMode;
  onClose: () => void;
  onPublishPost: (input: {
    imageUri: string;
    caption: string;
    location?: string;
    tag?: PostTag;
  }) => Promise<void>;
  onPublishStory: (input: {
    imageUri: string;
    caption?: string;
    location?: string;
  }) => Promise<void>;
}

export function CreateSocialModal({
  open,
  initialMode = "post",
  onClose,
  onPublishPost,
  onPublishStory,
}: CreateSocialModalProps) {
  const { theme, notify } = useAppState();
  const [mode, setMode] = useState<CreateMode>(initialMode);
  const [imageUri, setImageUri] = useState<string>(CAMP_PHOTO_URI.setup);
  const [caption, setCaption] = useState("");
  const [location, setLocation] = useState("");
  const [tag, setTag] = useState<PostTag>("Campamento");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (open) {
      setMode(initialMode);
      setCaption("");
      setLocation("");
      setImageUri(initialMode === "story" ? CAMP_PHOTO_URI.setup : CAMP_PHOTO_URI.formation);
    }
  }, [open, initialMode]);

  const pickFromLibrary = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        quality: 0.75,
        allowsEditing: true,
        aspect: mode === "story" ? [9, 16] : [1, 1],
        mediaTypes: ["images"],
      });
      if (!res.canceled && res.assets[0]) {
        setImageUri(res.assets[0].uri);
      }
    } catch {
      notify("No se pudo abrir la galería.");
    }
  };

  const handlePublish = async () => {
    if (busy || !imageUri) return;
    if (mode === "post" && !caption.trim()) {
      notify("Escribe un pie de foto breve para publicar.");
      return;
    }
    setBusy(true);
    try {
      if (mode === "post") {
        await onPublishPost({ imageUri, caption, location, tag });
      } else {
        await onPublishStory({ imageUri, caption, location });
      }
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={open} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={[styles.root, { backgroundColor: theme.bg }]}>
        {/* Top bar minimalista */}
        <View style={[styles.topBar, { borderBottomColor: theme.line }]}>
          <Pressable onPress={onClose} style={styles.closeBtn} accessibilityLabel="Cancelar">
            <X size={22} color={theme.ink} />
          </Pressable>
          <Text style={[styles.topTitle, { color: theme.ink }]}>
            {mode === "post" ? "Nueva publicación" : "Nueva historia"}
          </Text>
          <Pressable
            onPress={handlePublish}
            disabled={busy}
            style={[
              styles.publishBtn,
              { backgroundColor: theme.primary, opacity: busy ? 0.5 : 1 },
            ]}
          >
            <Text style={{ color: theme.primaryInk, fontSize: 13, fontWeight: "700" }}>
              {busy ? "..." : "Publicar"}
            </Text>
          </Pressable>
        </View>

        <ScrollView
          contentContainerStyle={styles.body}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Switch Publicación / Historia */}
          <View style={[styles.modeBar, { backgroundColor: theme.surface2 }]}>
            {(
              [
                ["post", "Publicación"],
                ["story", "Historia 24h"],
              ] as const
            ).map(([k, label]) => (
              <Pressable
                key={k}
                onPress={() => setMode(k)}
                style={[styles.modeBtn, mode === k && { backgroundColor: theme.surface }]}
              >
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: mode === k ? "700" : "600",
                    color: mode === k ? theme.ink : theme.muted,
                  }}
                >
                  {label}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Vista previa */}
          <View
            style={[
              styles.previewWrap,
              {
                aspectRatio: mode === "story" ? 4 / 5 : 1,
                backgroundColor: theme.surface2,
                borderColor: theme.line,
              },
            ]}
          >
            <Image
              source={resolveCampImage(imageUri, false, "setup")}
              style={styles.previewImg}
              resizeMode="cover"
            />
            <Pressable
              onPress={pickFromLibrary}
              style={styles.galleryFab}
              accessibilityLabel="Elegir foto del dispositivo"
            >
              <ImageIcon size={15} color="#FFFFFF" />
              <Text style={{ color: "#FFFFFF", fontSize: 12, fontWeight: "700" }}>
                Elegir de galería
              </Text>
            </Pressable>
          </View>

          {/* Fotos rápidas del camporee */}
          <View style={{ gap: 8 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
              <Camera size={14} color={theme.muted} />
              <Text style={{ fontSize: 12, fontWeight: "600", color: theme.muted }}>
                O usa una foto del camporee
              </Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {PRESET_PHOTOS.map((preset) => {
                const uri = CAMP_PHOTO_URI[preset.key];
                const active = imageUri === uri;
                return (
                  <Pressable
                    key={preset.key}
                    onPress={() => setImageUri(uri)}
                    style={[
                      styles.presetThumbWrap,
                      {
                        borderColor: active ? theme.accent : "transparent",
                      },
                    ]}
                  >
                    <Image
                      source={resolveCampImage(uri, false, preset.key)}
                      style={styles.presetThumb}
                    />
                    <Text style={[styles.presetLabel, { color: active ? theme.ink : theme.muted }]}>
                      {preset.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Pie de foto */}
          <TextInput
            value={caption}
            onChangeText={setCaption}
            placeholder={
              mode === "post"
                ? "Escribe un pie de foto sobre este momento..."
                : "Agrega un mensaje corto a tu historia (opcional)..."
            }
            placeholderTextColor={theme.muted}
            multiline
            maxLength={500}
            style={[
              styles.captionInput,
              { backgroundColor: theme.surface, borderColor: theme.line, color: theme.ink },
            ]}
          />

          {/* Ubicación */}
          <View
            style={[
              styles.locationBox,
              { backgroundColor: theme.surface, borderColor: theme.line },
            ]}
          >
            <MapPin size={16} color={theme.muted} />
            <TextInput
              value={location}
              onChangeText={setLocation}
              placeholder="Agregar ubicación (ej. Camporee Nacional)"
              placeholderTextColor={theme.muted}
              maxLength={80}
              style={{ flex: 1, fontSize: 14, color: theme.ink, minHeight: 40 }}
            />
          </View>

          {/* Etiqueta (solo publicaciones) */}
          {mode === "post" ? (
            <View style={{ gap: 8 }}>
              <Text style={{ fontSize: 12, fontWeight: "600", color: theme.muted }}>
                Categoría
              </Text>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {TAGS.map((t) => {
                  const active = tag === t;
                  return (
                    <Pressable
                      key={t}
                      onPress={() => setTag(t)}
                      style={[
                        styles.tagChip,
                        {
                          backgroundColor: active ? theme.primary : theme.surface,
                          borderColor: active ? theme.primary : theme.line,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: 12.5,
                          fontWeight: "600",
                          color: active ? theme.primaryInk : theme.ink,
                        }}
                      >
                        {t}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ) : null}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  closeBtn: {
    width: 36,
    height: 36,
    alignItems: "center",
    justifyContent: "center",
  },
  topTitle: {
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: -0.2,
  },
  publishBtn: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  body: {
    padding: 16,
    gap: 16,
    paddingBottom: 40,
  },
  modeBar: {
    flexDirection: "row",
    padding: 3,
    borderRadius: 12,
  },
  modeBtn: {
    flex: 1,
    minHeight: 36,
    borderRadius: 9,
    alignItems: "center",
    justifyContent: "center",
  },
  previewWrap: {
    width: "100%",
    borderRadius: 14,
    overflow: "hidden",
    borderWidth: 1,
    position: "relative",
  },
  previewImg: {
    width: "100%",
    height: "100%",
  },
  galleryFab: {
    position: "absolute",
    right: 12,
    bottom: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: "rgba(16,44,54,0.82)",
  },
  presetThumbWrap: {
    alignItems: "center",
    gap: 4,
    borderWidth: 2,
    borderRadius: 10,
    padding: 2,
  },
  presetThumb: {
    width: 54,
    height: 54,
    borderRadius: 7,
  },
  presetLabel: {
    fontSize: 10.5,
    fontWeight: "600",
  },
  captionInput: {
    minHeight: 92,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    fontSize: 14,
    textAlignVertical: "top",
  },
  locationBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
  },
  tagChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
});
