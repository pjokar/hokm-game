# Testplan: Minimales Kartensystem

## Automatische Tests (Server)

```bash
pnpm run -F @hokm/shared build && cd server && pnpm test
```

- **4 Join → PLAYING**: Vier Clients joinen dieselbe Tabelle; alle sehen `phase: "PLAYING"`, `turnSeat: 0`, `currentTrick: [null,null,null,null]`.
- **game:hand**: Jeder der 4 Clients erhält einmalig `game:hand` mit genau 13 eindeutigen Card-IDs (z. B. `"AS"`, `"10H"`).
- **game:playCard**: Client (Seat 0) spielt eine Karte; danach `currentTrick[0] === cardId`, `turnSeat === 1`, Client erhält neues `game:hand` mit 12 Karten (gespielte Karte fehlt).

## Manuelle Checks (Client)

1. **Lobby + Join**  
   Vier Tabs/Browser: gleiche Table-ID, unterschiedliche Namen → alle 4 sehen Seats/Teams und Phase „PLAYING“.

2. **Eigene Hand (Pixi)**  
   Nach Join: Hand nur in der Pixi-Ansicht sichtbar (13 Karten im Bogen), keine Karten bei anderen Spielern.

3. **Zug & Klick**  
   Nur der Spieler mit „← turn“ darf klicken. Klick auf eine Karte:
   - Karte erscheint in der Tischmitte (currentTrick) am Slot für den eigenen Seat.
   - Turn wechselt (nächster Seat markiert).
   - Eigene Hand hat eine Karte weniger.

4. **Trick-Anzeige**  
   Vier Kartenplätze um die Tischmitte (0=oben, 1=rechts, 2=unten, 3=links). Gespielte Karten erscheinen am richtigen Slot; nach 4 gespielten Karten wird der Trick geleert und der nächste Zug beginnt.

5. **Validierung**  
   - Spieler B (nicht dran) klickt auf Karte → nichts passiert (kein `game:playCard` oder Server ignoriert).
   - Ungültige `cardId` oder falsche `tableId` → Server ignoriert, Hand/Trick unverändert.

## Geänderte/Neue Dateien (Übersicht)

| Bereich   | Datei | Änderung |
|----------|--------|----------|
| Shared   | `packages/shared/src/index.ts` | `CardId`, `buildDeck()`, `TableState.currentTrick`, `PlayCardPayload`, Events `game:playCard` / `game:hand` |
| Server   | `server/src/app.ts` | Deal bei 4. Join, `hands`/`currentTrick`, `game:playCard`-Handler, private `game:hand` |
| Client   | `src/lib/hokm/cards.ts` | `cardIdToCard()` für Anzeige |
| Client   | `src/lib/hokm/tableLayout.ts` | `getTrickCardPosition(seat)` |
| Client   | `src/app/table/TableLobby.tsx` | `socketId`, `hand`, `game:hand`, PixiTable mit hand/tableState/onPlayCard |
| Client   | `src/app/table/PixiTable.tsx` | Props hand/tableState/mySeat/onPlayCard, Hand aus `hand`, currentTrick-Slots, Klick → `onPlayCard(cardId)` |
| Client   | `src/app/table/page.tsx` | Nur noch TableLobby (PixiTable darin) |
| Tests    | `server/src/table-state.test.ts` | Assertions zu `currentTrick`, Test game:hand (13 Karten), Test playCard |
