/** Game server URL for Socket.IO. Set NEXT_PUBLIC_GAME_SERVER_URL or defaults to http://localhost:3001 */
export function getGameServerUrl(): string {
  return process.env.NEXT_PUBLIC_GAME_SERVER_URL ?? "http://localhost:3001";
}
