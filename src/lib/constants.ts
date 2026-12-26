export interface GenreDefinition {
  slug: string;
  label: string;
  /** Jamendo fuzzy tag used for the genre shelf. */
  tag: string;
  /** Tailwind gradient used by the browse cards. */
  gradient: string;
}

export const GENRES: GenreDefinition[] = [
  { slug: "pop", label: "Pop", tag: "pop", gradient: "from-pink-500 to-rose-700" },
  {
    slug: "electronic",
    label: "Electronic",
    tag: "electronic",
    gradient: "from-indigo-500 to-blue-800",
  },
  {
    slug: "hip-hop",
    label: "Hip-Hop",
    tag: "hiphop",
    gradient: "from-amber-500 to-orange-700",
  },
  { slug: "rock", label: "Rock", tag: "rock", gradient: "from-red-500 to-red-900" },
  { slug: "jazz", label: "Jazz", tag: "jazz", gradient: "from-teal-400 to-teal-800" },
  {
    slug: "classical",
    label: "Classical",
    tag: "classical",
    gradient: "from-violet-400 to-purple-800",
  },
  { slug: "chill", label: "Chill", tag: "chill", gradient: "from-sky-400 to-cyan-700" },
  {
    slug: "ambient",
    label: "Ambient",
    tag: "ambient",
    gradient: "from-emerald-400 to-emerald-800",
  },
];

export function findGenre(slug: string | undefined): GenreDefinition | undefined {
  if (!slug) return undefined;
  return GENRES.find((genre) => genre.slug === slug);
}

export interface ShelfDefinition {
  id: string;
  title: string;
  subtitle: string;
  /** Jamendo fuzzy tags (OR semantics) used to build the shelf. */
  fuzzytags?: string;
  order?: string;
  /** Use community uploads instead of the Jamendo catalog. */
  source?: "community";
}

export const HOME_SHELVES: ShelfDefinition[] = [
  {
    id: "trending",
    title: "Trending Now",
    subtitle: "The most played tracks on Jamendo right now",
    order: "popularity_total",
  },
  {
    id: "chill",
    title: "Chill & Lo-Fi",
    subtitle: "Soft beats for focus and late nights",
    fuzzytags: "chill+lofi",
  },
  {
    id: "electronic",
    title: "Electronic & Beats",
    subtitle: "Synths, house and broken beats",
    fuzzytags: "electronic+beats",
  },
  {
    id: "pop",
    title: "Pop Music",
    subtitle: "Hooks you will hum all day",
    fuzzytags: "pop",
  },
  {
    id: "rock",
    title: "Rock & Alternative",
    subtitle: "Guitars turned all the way up",
    fuzzytags: "rock+alternative",
  },
  {
    id: "hiphop",
    title: "Hip-Hop",
    subtitle: "Flows, bars and heavy low end",
    fuzzytags: "hiphop+hip-hop",
  },
  {
    id: "jazz-classical",
    title: "Jazz & Classical",
    subtitle: "Timeless playing from both ends of the spectrum",
    fuzzytags: "jazz+classical",
  },
  {
    id: "ambient-dance",
    title: "Ambient & Dance",
    subtitle: "From weightless textures to full floors",
    fuzzytags: "ambient+dance",
  },
  {
    id: "community",
    title: "Community Uploads",
    subtitle: "Fresh tracks uploaded by Soundify listeners",
    source: "community",
  },
];

export const AUDIO_MAX_BYTES = 20 * 1024 * 1024; // 20 MB
export const IMAGE_MAX_BYTES = 4 * 1024 * 1024; // 4 MB
export const AUDIO_MIME_TYPES = ["audio/mpeg", "audio/mp3", "audio/mpeg3", "audio/x-mpeg-3"];
export const IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];
