const json = (data, status = 200, origin = "https://alisafai.com") =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "access-control-allow-origin": origin,
      "access-control-allow-methods": "GET, OPTIONS",
      "access-control-allow-headers": "Content-Type",
      "cache-control": "public, max-age=60"
    }
  });

async function youtubeCount(handle, apiKey) {
  if (!apiKey) return null;
  const url = new URL("https://www.googleapis.com/youtube/v3/channels");
  url.search = new URLSearchParams({
    part: "statistics",
    forHandle: handle,
    key: apiKey
  });
  const response = await fetch(url);
  if (!response.ok) throw new Error("YouTube API returned " + response.status);
  const body = await response.json();
  const raw = body.items?.[0]?.statistics?.subscriberCount;
  return raw == null ? null : Number(raw);
}

async function twitchCount(env) {
  if (!env.TWITCH_CLIENT_ID || !env.TWITCH_USER_ACCESS_TOKEN) return null;
  const headers = {
    "Client-Id": env.TWITCH_CLIENT_ID,
    "Authorization": "Bearer " + env.TWITCH_USER_ACCESS_TOKEN
  };
  const userResponse = await fetch("https://api.twitch.tv/helix/users?login=alisf98", { headers });
  if (!userResponse.ok) throw new Error("Twitch user lookup returned " + userResponse.status);
  const user = (await userResponse.json()).data?.[0];
  if (!user?.id) return null;
  const followersResponse = await fetch(
    "https://api.twitch.tv/helix/channels/followers?broadcaster_id=" + encodeURIComponent(user.id),
    { headers }
  );
  if (!followersResponse.ok) throw new Error("Twitch followers returned " + followersResponse.status);
  const body = await followersResponse.json();
  return Number.isFinite(body.total) ? body.total : null;
}

async function instagramCount(env) {
  if (!env.INSTAGRAM_ACCESS_TOKEN || !env.INSTAGRAM_USER_ID) return null;
  const version = env.INSTAGRAM_API_VERSION || "v27.0";
  const url = new URL("https://graph.instagram.com/" + version + "/" + env.INSTAGRAM_USER_ID);
  url.search = new URLSearchParams({
    fields: "username,followers_count",
    access_token: env.INSTAGRAM_ACCESS_TOKEN
  });
  const response = await fetch(url);
  if (!response.ok) throw new Error("Instagram API returned " + response.status);
  const body = await response.json();
  return Number.isFinite(body.followers_count) ? body.followers_count : null;
}

async function tiktokCount(env) {
  if (!env.TIKTOK_ACCESS_TOKEN) return null;
  const response = await fetch(
    "https://open.tiktokapis.com/v2/user/info/?fields=follower_count",
    { headers: { "Authorization": "Bearer " + env.TIKTOK_ACCESS_TOKEN } }
  );
  if (!response.ok) throw new Error("TikTok API returned " + response.status);
  const body = await response.json();
  const count = body.data?.user?.follower_count;
  return Number.isFinite(count) ? count : null;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const allowed = new Set(["https://alisafai.com", "https://www.alisafai.com"]);
    if (origin && !allowed.has(origin)) return new Response("Forbidden", { status: 403 });
    const corsOrigin = origin || "https://alisafai.com";
    if (request.method === "OPTIONS") {
      return new Response(null, {
        headers: {
          "access-control-allow-origin": corsOrigin,
          "access-control-allow-methods": "GET, OPTIONS",
          "access-control-allow-headers": "Content-Type",
          "access-control-max-age": "86400"
        }
      });
    }
    const url = new URL(request.url);
    if (request.method !== "GET" || url.pathname !== "/api/stats") {
      return json({ error: "Not found" }, 404, corsOrigin);
    }

    const cacheKey = new Request(new URL("/api/stats", request.url).toString(), request);
    const cached = await caches.default.match(cacheKey);
    if (cached) {
      const headers = new Headers(cached.headers);
      headers.set("access-control-allow-origin", corsOrigin);
      return new Response(cached.body, { status: cached.status, headers });
    }

    const results = await Promise.allSettled([
      youtubeCount("@MUSICIRANO", env.YOUTUBE_API_KEY),
      youtubeCount("@alisf98", env.YOUTUBE_API_KEY),
      twitchCount(env),
      instagramCount(env),
      tiktokCount(env)
    ]);
    const values = results.map(result => result.status === "fulfilled" ? result.value : null);
    const data = {
      youtube_music: values[0],
      youtube_gaming: values[1],
      twitch: values[2],
      instagram: values[3],
      tiktok: values[4],
      updated_at: new Date().toISOString(),
      connected: {
        youtube_music: values[0] !== null,
        youtube_gaming: values[1] !== null,
        twitch: values[2] !== null,
        instagram: values[3] !== null,
        tiktok: values[4] !== null
      }
    };
    const response = json(data, 200, corsOrigin);
    await caches.default.put(cacheKey, response.clone());
    return response;
  }
};
