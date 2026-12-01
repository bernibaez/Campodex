import type { ImageSourcePropType } from "react-native";

export const CAMP_PHOTOS = {
  formation: require("../../assets/camporee/camp-formation.jpg"),
  masterGuide: require("../../assets/camporee/camp-master-guide.jpg"),
  stageTeam: require("../../assets/camporee/camp-stage-team.jpg"),
  bibleCards: require("../../assets/camporee/camp-bible-cards.jpg"),
  baptism: require("../../assets/camporee/camp-baptism.jpg"),
  kitchenTeam: require("../../assets/camporee/camp-kitchen-team.jpg"),
  construction: require("../../assets/camporee/camp-construction.jpg"),
  setup: require("../../assets/camporee/camp-setup.jpg"),
  baseball: require("../../assets/camporee/camp-baseball.jpg"),
  volleyball: require("../../assets/camporee/camp-volleyball.jpg"),
} as const;

export type CampPhotoKey = keyof typeof CAMP_PHOTOS;

export const CAMP_PHOTO_URI: Record<CampPhotoKey, string> = {
  formation: "asset:formation",
  masterGuide: "asset:masterGuide",
  stageTeam: "asset:stageTeam",
  bibleCards: "asset:bibleCards",
  baptism: "asset:baptism",
  kitchenTeam: "asset:kitchenTeam",
  construction: "asset:construction",
  setup: "asset:setup",
  baseball: "asset:baseball",
  volleyball: "asset:volleyball",
};

const LEGACY_UNSPLASH_MAP: Record<string, CampPhotoKey> = {
  "1504280390367": "setup",
  "1478131143081": "construction",
  "1523987355523": "kitchenTeam",
  "1510312305653": "stageTeam",
  "1441974231531": "formation",
  "1529156069898": "bibleCards",
  "1464822759023": "volleyball",
  "1517824806704": "kitchenTeam",
};

/**
 * Resuelve cualquier referencia de imagen de Campodex:
 * - "asset:<key>" -> asset local empaquetado de fotos reales del camporee
 * - URLs legadas de Unsplash cacheadas -> foto real equivalente del camporee
 * - "https://..." / "file://..." / "data:..." -> URI remota o local (ej. Supabase Storage)
 * - fallback -> foto oficial de formación del camporee
 */
export function resolveCampImage(
  uri?: string | null,
  useLocalHero?: boolean,
  fallbackKey: CampPhotoKey = "formation",
): ImageSourcePropType {
  if (useLocalHero) return CAMP_PHOTOS.formation;
  if (uri && uri.startsWith("asset:")) {
    const key = uri.slice("asset:".length) as CampPhotoKey;
    if (key in CAMP_PHOTOS) {
      return CAMP_PHOTOS[key];
    }
  }
  if (uri && uri.includes("images.unsplash.com")) {
    for (const [token, key] of Object.entries(LEGACY_UNSPLASH_MAP)) {
      if (uri.includes(token)) return CAMP_PHOTOS[key];
    }
    return CAMP_PHOTOS[fallbackKey];
  }
  if (uri && uri.trim().length > 0) {
    return { uri: uri.trim() };
  }
  return CAMP_PHOTOS[fallbackKey];
}
