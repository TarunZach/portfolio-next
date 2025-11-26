import { NextResponse } from "next/server";

const SPOTIFY_CLIENT_ID = process.env.SPOTIFY_CLIENT_ID;
const SPOTIFY_CLIENT_SECRET = process.env.SPOTIFY_CLIENT_SECRET;
const SPOTIFY_REFRESH_TOKEN = process.env.SPOTIFY_REFRESH_TOKEN;

let accessToken: string | null = null;
let tokenExpireTime = 0;

async function getAccessToken() {
  // Return cached token if still valid
  if (accessToken && Date.now() < tokenExpireTime) {
    return accessToken;
  }

  const authString = Buffer.from(
    `${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`
  ).toString("base64");

  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${authString}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=refresh_token&refresh_token=" + SPOTIFY_REFRESH_TOKEN,
  });

  const data = (await response.json()) as {
    access_token: string;
    expires_in: number;
  };
  accessToken = data.access_token;
  tokenExpireTime = Date.now() + data.expires_in * 1000;

  return accessToken;
}

export async function GET() {
  try {
    if (
      !SPOTIFY_CLIENT_ID ||
      !SPOTIFY_CLIENT_SECRET ||
      !SPOTIFY_REFRESH_TOKEN
    ) {
      return NextResponse.json(
        { error: "Spotify credentials not configured" },
        { status: 500 }
      );
    }

    const token = await getAccessToken();

    const response = await fetch(
      "https://api.spotify.com/v1/me/player/currently-playing",
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    if (response.status === 204 || response.status === 401) {
      // No track currently playing or unauthorized
      return NextResponse.json({
        isPlaying: false,
        isOffline: true,
        title: "Not playing",
        artist: "Spotify",
        albumImageUrl: "",
        songUrl: "",
        timePlayed: 0,
        timeTotal: 0,
      });
    }

    if (!response.ok) {
      throw new Error("Failed to fetch currently playing track");
    }

    const data = (await response.json()) as {
      item: {
        name: string;
        artists: Array<{ name: string }>;
        album: { images: Array<{ url: string }> };
        external_urls: { spotify: string };
        duration_ms: number;
      } | null;
      progress_ms: number;
      is_playing: boolean;
    };

    if (!data.item) {
      return NextResponse.json({
        isPlaying: false,
        isOffline: true,
        title: "Not playing",
        artist: "Spotify",
        albumImageUrl: "",
        songUrl: "",
        timePlayed: 0,
        timeTotal: 0,
      });
    }

    return NextResponse.json({
      isPlaying: data.is_playing,
      isOffline: false,
      title: data.item.name,
      artist: data.item.artists.map((a) => a.name).join(", "),
      albumImageUrl: data.item.album.images[0]?.url || "",
      songUrl: data.item.external_urls.spotify,
      timePlayed: data.progress_ms || 0,
      timeTotal: data.item.duration_ms || 0,
    });
  } catch (error) {
    console.error("Spotify API error:", error);
    return NextResponse.json(
      { error: "Failed to fetch Spotify data" },
      { status: 500 }
    );
  }
}
