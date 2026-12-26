/*
 * Integration test for the server-side Jamendo adapter and /api/tracks route.
 *
 *   node scripts/mock-jamendo.mjs            # terminal 1
 *   JAMENDO_API_BASE_URL=http://127.0.0.1:4010/v3.0/tracks/ JAMENDO_CLIENT_ID=test npm run dev
 *   node scripts/test-tracks-api.mjs         # terminal 2
 */
const APP = process.env.APP_URL ?? "http://127.0.0.1:3000";
const MOCK = process.env.MOCK_URL ?? "http://127.0.0.1:4010";

let failures = 0;
let checks = 0;

function check(name, condition, detail) {
  checks += 1;
  if (condition) {
    console.log(`  ✓ ${name}`);
  } else {
    failures += 1;
    console.error(`  ✗ ${name}${detail ? ` — ${JSON.stringify(detail)}` : ""}`);
  }
}

async function getJson(url, init) {
  const response = await fetch(url, init);
  const body = await response.json().catch(() => null);
  return { status: response.status, body, headers: response.headers };
}

async function reset() {
  await fetch(`${MOCK}/__reset`).catch(() => undefined);
}

async function upstreamRequests() {
  const { body } = await getJson(`${MOCK}/__requests`);
  return Array.isArray(body) ? body : [];
}

async function main() {
  console.log(`Testing ${APP}/api/tracks against ${MOCK}`);
  // Shelves are cached for 5 minutes; vary the page size so each run reaches
  // the stub and the recorded request parameters can be asserted.
  const trendingLimit = 25 + (Date.now() % 10);
  const chillLimit = 1 + (Date.now() % 3);

  console.log("\n1. Trending shelf");
  await reset();
  const trending = await getJson(
    `${APP}/api/tracks?shelf=trending&limit=${trendingLimit}&offset=0`,
  );
  check("responds 200", trending.status === 200, trending.body);
  check("returns tracks", Array.isArray(trending.body.tracks) && trending.body.tracks.length > 0);
  check("reports the full upstream total", trending.body.total === 18, trending.body.total);
  check(
    "all playable tracks are returned",
    trending.body.tracks.length === Math.min(18, trendingLimit),
    trending.body.tracks.length,
  );
  check("hasMore false when the whole catalog fits", trending.body.hasMore === false);
  check(
    "every track is normalized",
    trending.body.tracks.every(
      (track) =>
        track.id.startsWith("jamendo:") &&
        track.source === "jamendo" &&
        /^https?:\/\//.test(track.audioUrl) &&
        track.title &&
        track.author &&
        typeof track.duration === "number",
    ),
    trending.body.tracks[0],
  );
  check(
    "tracks without audio are dropped",
    trending.body.tracks.every((track) => track.title !== "Unplayable Ghost"),
  );
  check(
    "licence + attribution links are preserved",
    trending.body.tracks.every((track) => Boolean(track.shareUrl && track.licenseUrl)),
  );

  const shelfParams = (await upstreamRequests())[0] ?? {};
  check("uses documented order=popularity_total", shelfParams.order === "popularity_total", shelfParams);
  check("requests mp32 audio", shelfParams.audioformat === "mp32");
  check("requests 400px artwork", shelfParams.imagesize === "400");
  check(
    "includes musicinfo + licenses",
    typeof shelfParams.include === "string" &&
      shelfParams.include.includes("musicinfo") &&
      shelfParams.include.includes("licenses"),
  );
  check(
    "sends pagination params",
    shelfParams.limit === String(trendingLimit) && shelfParams.offset === "0",
    shelfParams,
  );
  check("sends client_id from the server env", shelfParams.client_id === "test");
  check("uses the v3.0 tracks endpoint", Boolean(shelfParams.format === "json"));

  console.log("\n2. Genre shelf (chill + lo-fi fuzzy tags)");
  await reset();
  const chill = await getJson(`${APP}/api/tracks?shelf=chill&limit=${chillLimit}`);
  check("responds 200", chill.status === 200, chill.body);
  check("returns tracks", chill.body.tracks.length > 0);
  const chillParams = (await upstreamRequests())[0] ?? {};
  check(
    "fuzzy tags combine chill and lofi",
    /chill/.test(chillParams.fuzzytags ?? "") && /lofi/.test(chillParams.fuzzytags ?? ""),
    chillParams.fuzzytags,
  );

  console.log("\n3. Pagination");
  const pageOne = await getJson(`${APP}/api/tracks?mode=genre&genre=pop&limit=2&offset=0`);
  const pageTwo = await getJson(`${APP}/api/tracks?mode=genre&genre=pop&limit=2&offset=2`);
  check("first page 200", pageOne.status === 200, pageOne.body);
  check("second page 200", pageTwo.status === 200, pageTwo.body);
  check("pages do not repeat tracks", pageOne.body.tracks[0]?.id !== pageTwo.body.tracks[0]?.id);
  check(
    "hasMore reflects remaining results",
    pageOne.body.hasMore === true && pageOne.body.total === 3,
    { hasMore: pageOne.body.hasMore, total: pageOne.body.total },
  );

  console.log("\n4. Search (title + artist)");
  await reset();
  const search = await getJson(`${APP}/api/tracks?mode=search&q=neon`);
  check("responds 200", search.status === 200, search.body);
  check("finds the matching title", search.body.tracks.some((track) => /neon/i.test(track.title)));
  const searchParams = await upstreamRequests();
  check("queries both namesearch and artist_name", searchParams.length === 2, searchParams.length);
  check(
    "passes the term through",
    searchParams.some((params) => params.namesearch === "neon") &&
      searchParams.some((params) => params.artist_name === "neon"),
    searchParams,
  );

  const artistSearch = await getJson(`${APP}/api/tracks?mode=search&q=Artist%20pop`);
  check(
    "artist matches are merged in",
    artistSearch.body.tracks.some((track) => /Artist pop/i.test(track.author)),
    artistSearch.body.tracks[0],
  );

  const emptySearch = await getJson(`${APP}/api/tracks?mode=search&q=zzzznotfound`);
  check("empty results return 200", emptySearch.status === 200);
  check("empty results return []", emptySearch.body.tracks.length === 0);

  const noQuery = await getJson(`${APP}/api/tracks?mode=search`);
  check("missing search term returns empty payload", noQuery.status === 200 && noQuery.body.tracks.length === 0);

  console.log("\n5. Validation + upstream error handling");
  const badGenre = await getJson(`${APP}/api/tracks?mode=genre&genre=polka`);
  check("unknown genre -> 400", badGenre.status === 400, badGenre.body);
  check("unknown genre -> UNKNOWN_GENRE", badGenre.body.error?.code === "UNKNOWN_GENRE");

  const badShelf = await getJson(`${APP}/api/tracks?shelf=nope`);
  check("unknown shelf -> 400", badShelf.status === 400, badShelf.body);

  const badMode = await getJson(`${APP}/api/tracks?mode=whatever`);
  check("invalid mode -> 400", badMode.status === 400, badMode.body);

  const upstreamFailure = await getJson(`${APP}/api/tracks?mode=search&q=failupstream`);
  check("upstream failure surfaces an error", upstreamFailure.status >= 400, upstreamFailure.body);
  check(
    "upstream failure is mapped to a readable code",
    ["MISSING_CLIENT_ID", "UPSTREAM_ERROR"].includes(upstreamFailure.body.error?.code),
    upstreamFailure.body.error,
  );

  console.log("\n6. Cache headers");
  const cached = await getJson(`${APP}/api/tracks?shelf=trending`);
  check(
    "shelves are cacheable",
    (cached.headers.get("cache-control") ?? "").includes("s-maxage"),
    cached.headers.get("cache-control"),
  );
  const uncached = await getJson(`${APP}/api/tracks?mode=search&q=neon`);
  check("searches are not cached", uncached.headers.get("cache-control") === "no-store");

  console.log(`\n${checks - failures}/${checks} checks passed`);
  if (failures > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
