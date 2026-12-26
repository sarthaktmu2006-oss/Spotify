/*
 * Local Jamendo API stub used to verify the /api/tracks integration without
 * network access. It mirrors the documented v3.0 /tracks response shape,
 * including licence fields, pagination headers and a deliberately unplayable
 * track (empty audio URL) that the adapter must filter out.
 *
 * Usage:
 *   node scripts/mock-jamendo.mjs
 *   JAMENDO_API_BASE_URL=http://127.0.0.1:4010/v3.0/tracks/ JAMENDO_CLIENT_ID=test npm run dev
 */
import http from "node:http";

const PORT = Number(process.env.MOCK_JAMENDO_PORT ?? 4010);
const BASE = `http://127.0.0.1:${PORT}`;

const GENRES = [
  { tag: "pop", names: ["Neon Hearts", "Paper Planes", "Golden Hour"] },
  { tag: "chill", names: ["Slow Water", "Midnight Tea"] },
  { tag: "lofi", names: ["Tape Hiss", "Sunday Loop"] },
  { tag: "electronic", names: ["Circuit Bloom", "Voltage"] },
  { tag: "beats", names: ["Broken Grid"] },
  { tag: "rock", names: ["Static Youth", "Highway Signs"] },
  { tag: "alternative", names: ["Undertow"] },
  { tag: "hiphop", names: ["Concrete Poets"] },
  { tag: "jazz", names: ["Blue Alley"] },
  { tag: "classical", names: ["Prelude in D"] },
  { tag: "ambient", names: ["Glacier Field"] },
  { tag: "dance", names: ["Hands Up"] },
];

let idCounter = 1000;
const CATALOG = GENRES.flatMap((genre, genreIndex) =>
  genre.names.map((name, index) => ({
    id: String(idCounter++),
    name,
    duration: 120 + genreIndex * 7 + index,
    artist_name: `Artist ${genre.tag} ${index + 1}`,
    image: `${BASE}/art/${genre.tag}-${index}.jpg`,
    album_image: `${BASE}/art/${genre.tag}-${index}.jpg`,
    audio: `${BASE}/audio/sample.wav`,
    audiodownload: `${BASE}/audio/sample.wav`,
    audiodownload_allowed: true,
    shareurl: `https://www.jamendo.com/track/${idCounter}`,
    license_ccurl: "https://creativecommons.org/licenses/by-sa/3.0/",
    tags: [genre.tag],
    popularity: 100 - genreIndex,
  })),
);

const requests = [];

function filteredResults(params) {
  const fuzzytags = (params.get("fuzzytags") ?? "")
    .split(/[+\s,]+/)
    .filter(Boolean);
  const namesearch = (params.get("namesearch") ?? "").toLowerCase();
  const artistName = (params.get("artist_name") ?? "").toLowerCase();

  let results = [...CATALOG];

  if (namesearch) {
    results = results.filter((track) => track.name.toLowerCase().includes(namesearch));
  }
  if (artistName) {
    results = results.filter((track) => track.artist_name.toLowerCase().includes(artistName));
  }
  if (fuzzytags.length > 0) {
    results = results.filter((track) => track.tags.some((tag) => fuzzytags.includes(tag)));
  }
  if (params.get("order") === "popularity_total") {
    results.sort((a, b) => b.popularity - a.popularity);
  }
  return results;
}

const server = http.createServer((request, response) => {
  const url = new URL(request.url ?? "/", BASE);

  if (url.pathname === "/v3.0/tracks/" || url.pathname === "/v3.0/tracks") {
    const params = url.searchParams;
    requests.push(Object.fromEntries(params.entries()));

    if (params.get("client_id") === "ratelimited") {
      response.writeHead(429, { "Content-Type": "application/json" });
      response.end(JSON.stringify({ headers: { status: "failed", code: 429 } }));
      return;
    }

    if (
      params.get("namesearch") === "failupstream" ||
      params.get("artist_name") === "failupstream"
    ) {
      response.writeHead(200, { "Content-Type": "application/json" });
      response.end(
        JSON.stringify({
          headers: { status: "failed", code: 5, error_message: "invalid client id" },
          results: [],
        }),
      );
      return;
    }

    const filtered = filteredResults(params);
    const offset = Number(params.get("offset") ?? 0);
    const limit = Math.min(Number(params.get("limit") ?? 10), 200);
    const page = filtered.slice(offset, offset + limit).map((track) => ({
      id: track.id,
      name: track.name,
      duration: track.duration,
      artist_name: track.artist_name,
      image: track.image,
      album_image: track.album_image,
      audio: track.audio,
      audiodownload: track.audiodownload,
      audiodownload_allowed: track.audiodownload_allowed,
      shareurl: track.shareurl,
      license_ccurl: track.license_ccurl,
    }));

    // A track without a streamable URL: clients must drop it.
    page.push({
      id: "999999",
      name: "Unplayable Ghost",
      duration: 30,
      artist_name: "Nobody",
      image: "",
      audio: "",
      shareurl: "",
    });

    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(
      JSON.stringify({
        headers: {
          status: "success",
          code: 0,
          results_count: page.length,
          results_fullcount: filtered.length,
        },
        results: page,
      }),
    );
    return;
  }

  if (url.pathname === "/__requests") {
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify(requests));
    return;
  }

  if (url.pathname === "/__reset") {
    requests.length = 0;
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end(JSON.stringify({ ok: true }));
    return;
  }

  if (url.pathname === "/audio/sample.wav") {
    // 1 second, 8 kHz mono silence — enough for HTML5 playback checks.
    const sampleRate = 8000;
    const numSamples = sampleRate;
    const dataSize = numSamples * 2;
    const buffer = Buffer.alloc(44 + dataSize);
    buffer.write("RIFF", 0);
    buffer.writeUInt32LE(36 + dataSize, 4);
    buffer.write("WAVE", 8);
    buffer.write("fmt ", 12);
    buffer.writeUInt32LE(16, 16);
    buffer.writeUInt16LE(1, 20);
    buffer.writeUInt16LE(1, 22);
    buffer.writeUInt32LE(sampleRate, 24);
    buffer.writeUInt32LE(sampleRate * 2, 28);
    buffer.writeUInt16LE(2, 32);
    buffer.writeUInt16LE(16, 34);
    buffer.write("data", 36);
    buffer.writeUInt32LE(dataSize, 40);
    response.writeHead(200, {
      "Content-Type": "audio/wav",
      "Content-Length": buffer.length,
      "Accept-Ranges": "bytes",
    });
    response.end(buffer);
    return;
  }

  response.writeHead(404, { "Content-Type": "application/json" });
  response.end(JSON.stringify({ error: "not found" }));
});

server.listen(PORT, "0.0.0.0", () => {
  console.log(`[mock-jamendo] listening on ${BASE} with ${CATALOG.length} tracks`);
});
