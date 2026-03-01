# Testszenario: Reconnect MVP

## Ablauf (Tab schließen, neu öffnen)

1. **4 Spieler joinen** eine Tabelle (z. B. Table-ID `abc`).
   - Jeder erhält vom Server ein **playerToken** (über Event `table:joined`).
   - Client speichert pro Table-ID in **localStorage**: `token` und `playerId` (Key: `hokm_table_<tableId>`).

2. **Einen Tab schließen** (z. B. Spieler 2).
   - Server entfernt den Spieler **nicht sofort**.
   - Spieler bleibt in `table:state` mit **`connected: false`** (UI zeigt z. B. „(offline)“).
   - Server startet einen **60-Sekunden-Cleanup-Timer** für diesen Spieler.

3. **Gleichen Tab neu öffnen** (innerhalb von 60 s).
   - URL: `/table` oder `/table?table=abc`.
   - Wenn **Table-ID** (z. B. aus URL oder Eingabe) gesetzt ist und ein **gespeichertes Token** für diese Tabelle existiert:
     - Client führt **Auto-Join** aus: `table:join` mit `{ tableId, playerToken }` (ohne `playerName`).
   - Server erkennt das Token, ordnet den neuen Socket dem **bestehenden Spieler** zu (gleicher Seat, gleiche Hand).
   - `table:joined` wird erneut gesendet; Client aktualisiert ggf. den Speicher.
   - **table:state** und ggf. **game:hand** stellen die UI wieder her (Phase, Trick, eigene Hand).

4. **Button „Rejoin“**
   - Wenn für die eingegebene Table-ID ein Token in localStorage liegt, erscheint der Button als **„Rejoin“** statt „Join“.
   - Klick sendet `table:join` mit `playerToken` (Name ist optional).

5. **Nach 60 s ohne Reconnect**
   - Server entfernt den Spieler endgültig (Cleanup).
   - Nächster `table:state` hat nur noch 3 Spieler; Phase wechselt ggf. zu LOBBY.

## Manuelle Checks

| Schritt | Erwartung |
|--------|-----------|
| Nach erstem Join | In DevTools → Application → Local Storage: Eintrag `hokm_table_<tableId>` mit `token` und `playerId`. |
| Tab geschlossen | Andere Tabs sehen den Spieler weiterhin mit „(offline)“. |
| Tab neu geöffnet mit `/table?table=abc` | Automatischer Join, gleicher Seat, gleiche Hand, Spiel läuft weiter. |
| Rejoin-Button | Bei gleicher Table-ID und gespeichertem Token: Button „Rejoin“, Klick ohne Name möglich. |
| 60 s warten ohne Reconnect | Spieler verschwindet aus der Liste, Phase ggf. LOBBY. |

## Geänderte/Neue Dateien

| Datei | Änderung |
|-------|----------|
| `packages/shared/src/index.ts` | `Player.connected`, `TableJoinPayload.playerName?` + `playerToken?`, `TableJoinedPayload`, Event `table:joined` |
| `server/src/app.ts` | `PlayerRecord` (id, token, socketId), 60s Cleanup, Reconnect per Token, `table:joined` senden |
| `src/lib/table-storage.ts` | **Neu**: getStoredPlayer / setStoredPlayer / clearStoredPlayer (localStorage pro tableId) |
| `src/app/table/TableLobby.tsx` | URL `?table=`, Speichern bei `table:joined`, Auto-Join bei Token, myPlayerId/effectiveMyPlayerId, „Rejoin“, Anzeige „(offline)“ |
| `server/src/table-state.test.ts` | Assertion `players.every(p => p.connected === true)` |
