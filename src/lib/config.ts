const DEFAULT_GAME_SERVER_URL = "http://localhost:4000";

export const GAME_SERVER_URL: string =
  typeof process !== "undefined" &&
  process.env &&
  typeof process.env.NEXT_PUBLIC_GAME_SERVER_URL === "string" &&
  process.env.NEXT_PUBLIC_GAME_SERVER_URL.trim().length > 0
    ? process.env.NEXT_PUBLIC_GAME_SERVER_URL
    : DEFAULT_GAME_SERVER_URL;

