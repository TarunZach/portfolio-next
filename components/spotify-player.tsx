"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

interface NowPlaying {
  isPlaying: boolean;
  isOffline: boolean;
  title: string;
  artist: string;
  albumImageUrl: string;
  songUrl: string;
  timePlayed: number;
  timeTotal: number;
}

export function SpotifyPlayer() {
  const [nowPlaying, setNowPlaying] = useState<NowPlaying | null>(null);
  const [playerState, setPlayerState] = useState<
    "PLAY" | "PAUSE" | "OFFLINE" | "ERROR"
  >("ERROR");
  const intervalRef = useRef<NodeJS.Timeout>(null);

  const pad = (n: number) => (n < 10 ? "0" + n : n);

  const fetchNowPlaying = async () => {
    try {
      const response = await fetch("/api/spotify", {
        cache: "no-store",
      });
      if (!response.ok) {
        setPlayerState("ERROR");
        return null;
      }
      const data: NowPlaying = await response.json();
      setNowPlaying(data);

      if (!data) {
        setPlayerState("ERROR");
      } else if (data.isOffline) {
        setPlayerState("OFFLINE");
      } else {
        setPlayerState(data.isPlaying ? "PLAY" : "PAUSE");
      }

      return data;
    } catch (error) {
      console.error("Error fetching Spotify data:", error);
      setPlayerState("ERROR");
      return null;
    }
  };

  useEffect(() => {
    fetchNowPlaying();
    intervalRef.current = setInterval(fetchNowPlaying, 3000);

    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  if (!nowPlaying) {
    return null;
  }

  let minutesPlayed = 0,
    secondsPlayed = 0;
  let minutesTotal = 0,
    secondsTotal = 0;

  if (playerState === "PLAY" || playerState === "PAUSE") {
    secondsPlayed = Math.floor(nowPlaying.timePlayed / 1000);
    minutesPlayed = Math.floor(secondsPlayed / 60);
    secondsPlayed = secondsPlayed % 60;

    secondsTotal = Math.floor(nowPlaying.timeTotal / 1000);
    minutesTotal = Math.floor(secondsTotal / 60);
    secondsTotal = secondsTotal % 60;
  }

  return (
    <>
      {playerState !== "OFFLINE" && (
        <a
          href={nowPlaying.songUrl || "#"}
          target="_blank"
          rel="noopener noreferrer"
          className="group block mt-8"
        >
          <div className="flex gap-4 p-4 items-center rounded-lg border border-border hover:border-muted-foreground/50 transition-all duration-300 hover:shadow-sm bg-card/50">
            {nowPlaying.albumImageUrl && (
              <div className="w-16 h-16 rounded shrink-0 overflow-hidden">
                <Image
                  src={
                    nowPlaying.albumImageUrl ||
                    "/placeholder.svg?height=64&width=64&query=album-art"
                  }
                  alt="Album Art"
                  className="w-full h-full object-cover"
                  width={15}
                  height={15}
                />
              </div>
            )}

            <div className="flex-1 flex flex-col justify-between min-w-0">
              <div className="space-y-1">
                <div className="text-sm font-medium truncate">
                  {nowPlaying.title}
                </div>
                <div className="text-xs text-muted-foreground truncate">
                  {nowPlaying.artist}
                </div>
              </div>

              {playerState === "PLAY" || playerState === "PAUSE" ? (
                <div className="text-xs text-muted-foreground">
                  {pad(minutesPlayed)}:{pad(secondsPlayed)} /{" "}
                  {pad(minutesTotal)}:{pad(secondsTotal)}
                </div>
              ) : null}
            </div>

            <div className="flex items-center justify-center w-8 h-8 shrink-0">
              {playerState === "PLAY" ? (
                <div className="flex gap-0.5 items-end h-4">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="w-1 bg-foreground rounded-full animate-pulse"
                      style={{
                        height: `${40 + i * 10}%`,
                        animationDelay: `${i * 0.1}s`,
                      }}
                    />
                  ))}
                </div>
              ) : playerState === "PAUSE" ? (
                <span className="text-s">⏸</span>
              ) : (
                <span className="text-s">❌</span>
              )}
            </div>
          </div>
        </a>
      )}
    </>
  );
}
