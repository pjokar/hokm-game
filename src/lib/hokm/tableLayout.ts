export interface CardLayout {
  x: number;
  y: number;
  rotation: number;
}

/** Kreisbogen = oberer Teil des Kreises (Mittelpunkt unter dem Bogen). */
const ARC_CENTER_X = 400;
/** Mittelpunkt weit unter dem Tisch = Bogen ganz unten (Tischhöhe 450). */
const ARC_CENTER_Y = 750;
/** Großer Radius = flacher Bogen, Karten weniger stark gekrümmt. */
const ARC_RADIUS = 400;
/** Kleine Winkel-Spanne = Karten näher beieinander (11:30 bis 12:30). */
const ARC_START_DEG = 112;
const ARC_END_DEG = 68;

/** Karten auf dem oberen Kreisbogen (0 = links/11h, Mitte = 12h, 12 = rechts/1h). */
export function getHandFanLayout(count: number): CardLayout[] {
  const layouts: CardLayout[] = [];
  const spanDeg = ARC_START_DEG - ARC_END_DEG;
  for (let i = 0; i < count; i++) {
    const t = count <= 1 ? 0.5 : i / (count - 1);
    const angleDeg = ARC_START_DEG - t * spanDeg;
    const angleRad = (angleDeg * Math.PI) / 180;
    // Punkt auf dem Kreis (12 Uhr = kleinste y)
    const x = ARC_CENTER_X + ARC_RADIUS * Math.cos(angleRad);
    const y = ARC_CENTER_Y - ARC_RADIUS * Math.sin(angleRad);
    // Rotation tangential zum Bogen
    const rotation = Math.PI / 2 - angleRad;
    layouts.push({ x, y, rotation });
  }
  return layouts;
}

export const TABLE_CENTER = { x: 400, y: 225 };

/** Offset from table center for each seat's card in the trick (0=top, 1=right, 2=bottom, 3=left) */
const TRICK_OFFSETS = [
  { x: 0, y: -45 },
  { x: 55, y: 0 },
  { x: 0, y: 45 },
  { x: -55, y: 0 },
];

export function getTrickCardPosition(seatIndex: number): { x: number; y: number } {
  const o = TRICK_OFFSETS[seatIndex] ?? { x: 0, y: 0 };
  return { x: TABLE_CENTER.x + o.x, y: TABLE_CENTER.y + o.y };
}
