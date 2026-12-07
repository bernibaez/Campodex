import { CAMP_PHOTO_URI } from "../data/camporeePhotos";
import { uploadMediaToSupabaseStorage } from "./campconexApi";
import { storageService } from "./storageService";
import type { SocialContext } from "./socialService";

export type PostTag = "Campamento" | "Especialidad" | "Club" | "Devocional" | "Deporte";

export interface SocialComment {
  id: string;
  authorId: string;
  authorName: string;
  authorPhotoUrl?: string | null;
  clubName?: string | null;
  text: string;
  createdAt: string;
}

export interface SocialPost {
  id: string;
  authorId: string;
  authorName: string;
  authorPhotoUrl?: string | null;
  clubName?: string | null;
  associationCode?: string | null;
  category?: string | null;
  location?: string | null;
  imageUri: string;
  caption: string;
  tag?: PostTag | null;
  likesCount: number;
  likedByMe: boolean;
  savedByMe: boolean;
  comments: SocialComment[];
  createdAt: string;
}

export interface SocialStory {
  id: string;
  authorId: string;
  authorName: string;
  authorPhotoUrl?: string | null;
  clubName?: string | null;
  category?: string | null;
  imageUri: string;
  caption?: string | null;
  location?: string | null;
  createdAt: string;
  viewedByMe: boolean;
  myReaction?: string | null;
}

interface FeedState {
  posts: SocialPost[];
  stories: SocialStory[];
  seeded?: boolean;
}

export interface FeedAuthorInput {
  id: string;
  fullName: string;
  photoUrl?: string | null;
  clubName?: string | null;
  associationCode?: string | null;
  category?: string | null;
}

type Listener = () => void;
const listeners = new Set<Listener>();

export function onFeedChange(fn: Listener) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

function emit() {
  listeners.forEach((fn) => fn());
}

const feedKey = (meId: string) => `social_feed_v1_${meId}`;

function buildSeedState(): FeedState {
  const now = Date.now();
  const min = 60_000;
  const hr = 3_600_000;

  const stories: SocialStory[] = [
    {
      id: "st-sofia-1",
      authorId: "demo-p-sofia",
      authorName: "Sofía Peña",
      clubName: "Leones de Judá",
      category: "Conquistador",
      imageUri: CAMP_PHOTO_URI.setup,
      caption: "¡Ya armamos la carpa de la unidad antes del atardecer! ⛺✨",
      location: "Zona A · Camporee Nacional",
      createdAt: new Date(now - 25 * min).toISOString(),
      viewedByMe: false,
    },
    {
      id: "st-valeria-1",
      authorId: "demo-p-valeria",
      authorName: "Valeria Santos",
      clubName: "Águilas del Este",
      category: "Guía Mayor",
      imageUri: CAMP_PHOTO_URI.masterGuide,
      caption: "Listos para el taller de Naturaleza y observación de aves 🌿",
      location: "Pabellón de Especialidades",
      createdAt: new Date(now - 2 * hr).toISOString(),
      viewedByMe: false,
    },
    {
      id: "st-andres-1",
      authorId: "demo-p-andres",
      authorName: "Andrés Félix",
      clubName: "Estrellas del Norte",
      category: "Guía Mayor",
      imageUri: CAMP_PHOTO_URI.formation,
      caption: "Formación general del club. ¡Orgulloso de cada acampante!",
      location: "Explanada Central",
      createdAt: new Date(now - 4 * hr).toISOString(),
      viewedByMe: false,
    },
    {
      id: "st-mateo-1",
      authorId: "demo-p-mateo",
      authorName: "Mateo Guzmán",
      clubName: "Leones de Judá",
      category: "Conquistador",
      imageUri: CAMP_PHOTO_URI.volleyball,
      caption: "Partido amistoso entre clubes antes del culto vespertino 🏐",
      location: "Cancha Norte",
      createdAt: new Date(now - 5 * hr).toISOString(),
      viewedByMe: true,
    },
    {
      id: "st-kitchen-1",
      authorId: "demo-p-valeria",
      authorName: "Valeria Santos",
      clubName: "Águilas del Este",
      category: "Guía Mayor",
      imageUri: CAMP_PHOTO_URI.kitchenTeam,
      caption: "El mejor equipo de cocina del campamento 🍲💛",
      location: "Área de Comedor",
      createdAt: new Date(now - 6 * hr).toISOString(),
      viewedByMe: false,
    },
  ];

  const posts: SocialPost[] = [
    {
      id: "post-1",
      authorId: "demo-p-sofia",
      authorName: "Sofía Peña",
      clubName: "Leones de Judá",
      associationCode: "ACD",
      category: "Conquistador",
      location: "Explanada Central · Camporee",
      imageUri: CAMP_PHOTO_URI.formation,
      caption:
        "Qué bendición ver a todos los clubes reunidos bajo el mismo propósito. ¡Nuestra unidad dio el 100% en la formación de apertura!",
      tag: "Campamento",
      likesCount: 48,
      likedByMe: false,
      savedByMe: false,
      comments: [
        {
          id: "c-101",
          authorId: "demo-p-valeria",
          authorName: "Valeria Santos",
          clubName: "Águilas del Este",
          text: "¡Se vieron impecables en la marcha! Bendiciones 🙌",
          createdAt: new Date(now - 40 * min).toISOString(),
        },
        {
          id: "c-102",
          authorId: "demo-p-mateo",
          authorName: "Mateo Guzmán",
          clubName: "Leones de Judá",
          text: "¡El mejor club del camporee! 🦁",
          createdAt: new Date(now - 22 * min).toISOString(),
        },
      ],
      createdAt: new Date(now - 1.5 * hr).toISOString(),
    },
    {
      id: "post-2",
      authorId: "demo-p-valeria",
      authorName: "Valeria Santos",
      clubName: "Águilas del Este",
      associationCode: "ADOSE",
      category: "Guía Mayor",
      location: "Bosque de Pinos · Jarabacoa",
      imageUri: CAMP_PHOTO_URI.construction,
      caption:
        "Terminamos el pórtico con amarres cuadrados y diagonales sin un solo clavo. La especialidad de Pionería se disfruta más en equipo.",
      tag: "Especialidad",
      likesCount: 73,
      likedByMe: true,
      savedByMe: true,
      comments: [
        {
          id: "c-201",
          authorId: "demo-p-andres",
          authorName: "Andrés Félix",
          clubName: "Estrellas del Norte",
          text: "Excelente técnica en los amarres, instructora 👏",
          createdAt: new Date(now - 3 * hr).toISOString(),
        },
      ],
      createdAt: new Date(now - 4 * hr).toISOString(),
    },
    {
      id: "post-3",
      authorId: "demo-p-andres",
      authorName: "Andrés Félix",
      clubName: "Estrellas del Norte",
      associationCode: "ADN",
      category: "Guía Mayor",
      location: "Tarima Principal",
      imageUri: CAMP_PHOTO_URI.baptism,
      caption:
        "El momento más especial de todo el campamento. Celebrando nuevas decisiones para Cristo junto a nuestros clubes hermanos.",
      tag: "Devocional",
      likesCount: 129,
      likedByMe: false,
      savedByMe: false,
      comments: [
        {
          id: "c-301",
          authorId: "demo-p-sofia",
          authorName: "Sofía Peña",
          clubName: "Leones de Judá",
          text: "Amén 🙏 momento inolvidable",
          createdAt: new Date(now - 5 * hr).toISOString(),
        },
      ],
      createdAt: new Date(now - 7 * hr).toISOString(),
    },
    {
      id: "post-4",
      authorId: "demo-p-mateo",
      authorName: "Mateo Guzmán",
      clubName: "Leones de Judá",
      associationCode: "ACD",
      category: "Conquistador",
      location: "Campo Deportivo",
      imageUri: CAMP_PHOTO_URI.baseball,
      caption:
        "Tarde de recreación y compañerismo después de las evaluaciones de orden cerrado. ¡Buen juego contra Águilas del Este!",
      tag: "Deporte",
      likesCount: 34,
      likedByMe: false,
      savedByMe: false,
      comments: [],
      createdAt: new Date(now - 14 * hr).toISOString(),
    },
    {
      id: "post-5",
      authorId: "demo-p-valeria",
      authorName: "Valeria Santos",
      clubName: "Águilas del Este",
      associationCode: "ADOSE",
      category: "Guía Mayor",
      location: "Carpa de Estudio Bíblico",
      imageUri: CAMP_PHOTO_URI.bibleCards,
      caption:
        "Preparando las tarjetas de conexión bíblica para la final del sábado. ¿Quién más está repasando esta noche?",
      tag: "Club",
      likesCount: 61,
      likedByMe: false,
      savedByMe: false,
      comments: [
        {
          id: "c-501",
          authorId: "demo-p-sofia",
          authorName: "Sofía Peña",
          clubName: "Leones de Judá",
          text: "¡Nosotros también estamos repasando! Nos vemos allá 📖",
          createdAt: new Date(now - 20 * hr).toISOString(),
        },
      ],
      createdAt: new Date(now - 22 * hr).toISOString(),
    },
  ];

  return { posts, stories, seeded: true };
}

async function loadState(meId: string): Promise<FeedState> {
  const existing = await storageService.get<FeedState | null>(feedKey(meId), null);
  if (existing && existing.seeded) {
    return existing;
  }
  const seeded = buildSeedState();
  await storageService.set(feedKey(meId), seeded);
  return seeded;
}

async function saveState(meId: string, state: FeedState) {
  await storageService.set(feedKey(meId), state);
  emit();
}

async function resolveUploadUri(ctx: SocialContext, uri: string): Promise<string> {
  if (!uri || uri.startsWith("asset:") || uri.startsWith("http://") || uri.startsWith("https://")) {
    return uri;
  }
  if (ctx.live) {
    try {
      const uploaded = await uploadMediaToSupabaseStorage(uri, "club-photos", "social");
      return uploaded ?? uri;
    } catch {
      return uri;
    }
  }
  return uri;
}

export const socialFeedService = {
  async getPosts(ctx: SocialContext): Promise<SocialPost[]> {
    const s = await loadState(ctx.meId);
    return [...s.posts].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async getPostsByAuthor(ctx: SocialContext, authorId: string): Promise<SocialPost[]> {
    const all = await this.getPosts(ctx);
    return all.filter((p) => p.authorId === authorId);
  },

  async getStories(ctx: SocialContext): Promise<SocialStory[]> {
    const s = await loadState(ctx.meId);
    return [...s.stories].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  },

  async createPost(
    ctx: SocialContext,
    author: FeedAuthorInput,
    input: { imageUri: string; caption: string; location?: string; tag?: PostTag | null },
  ): Promise<SocialPost> {
    const s = await loadState(ctx.meId);
    const finalUri = await resolveUploadUri(ctx, input.imageUri);
    const post: SocialPost = {
      id: `post-${Date.now()}`,
      authorId: author.id,
      authorName: author.fullName,
      authorPhotoUrl: author.photoUrl ?? null,
      clubName: author.clubName ?? null,
      associationCode: author.associationCode ?? null,
      category: author.category ?? null,
      location: input.location?.trim() || null,
      imageUri: finalUri,
      caption: input.caption.trim(),
      tag: input.tag ?? "Campamento",
      likesCount: 0,
      likedByMe: false,
      savedByMe: false,
      comments: [],
      createdAt: new Date().toISOString(),
    };
    s.posts = [post, ...s.posts];
    await saveState(ctx.meId, s);
    return post;
  },

  async deletePost(ctx: SocialContext, postId: string) {
    const s = await loadState(ctx.meId);
    s.posts = s.posts.filter((p) => p.id !== postId);
    await saveState(ctx.meId, s);
  },

  async toggleLike(ctx: SocialContext, postId: string, forceLike?: boolean) {
    const s = await loadState(ctx.meId);
    s.posts = s.posts.map((p) => {
      if (p.id !== postId) return p;
      const next = forceLike !== undefined ? forceLike : !p.likedByMe;
      if (next === p.likedByMe) return p;
      return {
        ...p,
        likedByMe: next,
        likesCount: Math.max(0, p.likesCount + (next ? 1 : -1)),
      };
    });
    await saveState(ctx.meId, s);
  },

  async toggleSave(ctx: SocialContext, postId: string) {
    const s = await loadState(ctx.meId);
    s.posts = s.posts.map((p) => (p.id === postId ? { ...p, savedByMe: !p.savedByMe } : p));
    await saveState(ctx.meId, s);
  },

  async addComment(ctx: SocialContext, postId: string, author: FeedAuthorInput, text: string) {
    const clean = text.trim();
    if (!clean) return;
    const s = await loadState(ctx.meId);
    const comment: SocialComment = {
      id: `c-${Date.now()}`,
      authorId: author.id,
      authorName: author.fullName,
      authorPhotoUrl: author.photoUrl ?? null,
      clubName: author.clubName ?? null,
      text: clean.slice(0, 400),
      createdAt: new Date().toISOString(),
    };
    s.posts = s.posts.map((p) => (p.id === postId ? { ...p, comments: [...p.comments, comment] } : p));
    await saveState(ctx.meId, s);
  },

  async createStory(
    ctx: SocialContext,
    author: FeedAuthorInput,
    input: { imageUri: string; caption?: string; location?: string },
  ): Promise<SocialStory> {
    const s = await loadState(ctx.meId);
    const finalUri = await resolveUploadUri(ctx, input.imageUri);
    const story: SocialStory = {
      id: `st-${Date.now()}`,
      authorId: author.id,
      authorName: author.fullName,
      authorPhotoUrl: author.photoUrl ?? null,
      clubName: author.clubName ?? null,
      category: author.category ?? null,
      imageUri: finalUri,
      caption: input.caption?.trim() || null,
      location: input.location?.trim() || null,
      createdAt: new Date().toISOString(),
      viewedByMe: false,
    };
    s.stories = [story, ...s.stories];
    await saveState(ctx.meId, s);
    return story;
  },

  async markStoryViewed(ctx: SocialContext, storyId: string) {
    const s = await loadState(ctx.meId);
    let changed = false;
    s.stories = s.stories.map((st) => {
      if (st.id === storyId && !st.viewedByMe) {
        changed = true;
        return { ...st, viewedByMe: true };
      }
      return st;
    });
    if (changed) await saveState(ctx.meId, s);
  },

  async reactStory(ctx: SocialContext, storyId: string, emoji: string) {
    const s = await loadState(ctx.meId);
    s.stories = s.stories.map((st) => (st.id === storyId ? { ...st, myReaction: emoji } : st));
    await saveState(ctx.meId, s);
  },
};

export function relativeTime(iso: string): string {
  const diffMs = Math.max(0, Date.now() - new Date(iso).getTime());
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return "Ahora";
  if (mins < 60) return `${mins} min`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} h`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return "Ayer";
  if (days < 7) return `${days} d`;
  return new Date(iso).toLocaleDateString("es-DO", { day: "numeric", month: "short" });
}
