import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { io as createClient, type Socket } from "socket.io-client";
import type { TableState } from "@hokm/shared";
import { start } from "./app.js";
import { SEATS, TEAM_A_SEATS, TEAM_B_SEATS } from "@hokm/shared";

const TABLE_ID = "test-table";

describe("TableState (4 tabs join)", () => {
  let serverPort: number;
  let clients: Socket[] = [];
  const states: TableState[] = [];
  const receivedHands: string[][] = [];

  beforeAll(async () => {
    serverPort = await start(0);
  });

  afterAll(() => {
    clients.forEach((c) => c.close());
    clients = [];
  });

  it("four clients join same table and see PLAYING, turnSeat 0, seats 0-3, teams A/B", async () => {
    const baseUrl = `http://localhost:${serverPort}`;
    let lastState: TableState | undefined;

    for (let i = 0; i < 4; i++) {
      const client = createClient(baseUrl, {
        transports: ["websocket"],
        autoConnect: true,
      });
      clients.push(client);

      await new Promise<void>((resolve) => client.on("connect", () => resolve()));

      client.on("table:state", (s: TableState) => {
        lastState = s;
        states.push(s);
      });
      client.on("game:hand", (hand: string[]) => { receivedHands[i] = hand; });

      client.emit("table:join", {
        tableId: TABLE_ID,
        playerName: `Player${i}`,
      });

      await new Promise((r) => setTimeout(r, 30));
    }

    await new Promise((r) => setTimeout(r, 150));

    expect(lastState).toBeDefined();
    const s = lastState!;
    expect(s.tableId).toBe(TABLE_ID);
    expect(s.phase).toBe("PLAYING");
    expect(s.turnSeat).toBe(0);
    expect(s.players).toHaveLength(SEATS);

    const seats = s.players.map((p) => p.seat).sort((a, b) => a - b);
    expect(seats).toEqual([0, 1, 2, 3]);

    const teamA = s.players.filter((p) =>
      (TEAM_A_SEATS as readonly number[]).includes(p.seat)
    );
    const teamB = s.players.filter((p) =>
      (TEAM_B_SEATS as readonly number[]).includes(p.seat)
    );
    expect(teamA).toHaveLength(2);
    expect(teamB).toHaveLength(2);
    expect(teamA.map((p) => p.seat).sort()).toEqual([0, 2]);
    expect(teamB.map((p) => p.seat).sort()).toEqual([1, 3]);

    const names = s.players.map((p) => p.name).sort();
    expect(names).toEqual(["Player0", "Player1", "Player2", "Player3"]);
    expect(s.players.every((p) => p.connected === true)).toBe(true);

    expect(s.currentTrick).toBeDefined();
    expect(s.currentTrick.length).toBe(SEATS);
    expect(s.currentTrick.every((c) => c === null)).toBe(true);
  });

  it("each client receives game:hand with 13 cards after 4 join", async () => {
    clients.forEach((c, i) => {
      c.on("game:hand", (hand: string[]) => { receivedHands[i] = hand; });
    });
    await new Promise((r) => setTimeout(r, 100));
    expect(clients.length).toBe(4);
    expect(receivedHands.filter(Boolean).length).toBe(4);
    receivedHands.forEach((h) => {
      expect(h).toHaveLength(13);
      expect(new Set(h).size).toBe(13);
    });
  });

  it("playCard from turnSeat updates currentTrick and turnSeat, sends updated hand to player", async () => {
    const client0 = clients[0];
    let lastState: TableState | undefined;
    let lastHand: string[] | undefined;
    client0.on("table:state", (s: TableState) => { lastState = s; });
    client0.on("game:hand", (h: string[]) => { lastHand = h; });

    const cardToPlay = receivedHands[0]?.[0];
    expect(cardToPlay).toBeDefined();
    client0.emit("game:playCard", { tableId: TABLE_ID, cardId: cardToPlay });

    await new Promise((r) => setTimeout(r, 100));

    expect(lastState?.currentTrick[0]).toBe(cardToPlay);
    expect(lastState?.turnSeat).toBe(1);
    expect(lastHand).toHaveLength(12);
    expect(lastHand).not.toContain(cardToPlay);
  });
});
