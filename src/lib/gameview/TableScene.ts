import {
  Application,
  Container,
  Graphics,
  Text,
  type FederatedPointerEvent,
} from "pixi.js";
import { cardIdToCard, getCardLabel } from "@/lib/hokm/cards";
import { getHandFanLayout, getTrickCardPosition, TABLE_CENTER } from "@/lib/hokm/tableLayout";
import { runTween } from "@/lib/hokm/tween";
import type { CardId, TableState } from "@hokm/shared";

const GREEN_TABLE = 0x228b22;
const CARD_WIDTH = 48;
const CARD_HEIGHT = 68;
const CARD_RADIUS = 6;

interface HandOptions {
  interactive: boolean;
  onPlayCard?: (cardId: CardId) => void;
}

interface CardViewState {
  id: CardId;
  container: Container;
  baseX: number;
  baseY: number;
  baseRotation: number;
  hoverOffset: number;
  hoverCancel?: () => void;
  animCancel?: () => void;
  animPos?: {
    x: number;
    y: number;
    rotation: number;
  };
  isAnimating: boolean;
}

export class TableScene {
  private app: Application;
  private root: Container;
  private background: Graphics;
  private title: Text;
  private handContainer: Container;
  private trickContainer: Container;
  private width: number;
  private height: number;
  private handCards: Map<Container, CardViewState> = new Map();
  private interactive = false;
  private onPlayCard?: (cardId: CardId) => void;

  constructor(app: Application, width: number, height: number) {
    this.app = app;
    this.width = width;
    this.height = height;

    this.root = new Container();
    this.app.stage.addChild(this.root);

    this.background = new Graphics();
    this.title = new Text("Hokm Table", {
      fontSize: 24,
      fill: 0xffffff,
      fontFamily: "Arial",
    });
    this.title.position.set(16, 16);

    this.trickContainer = new Container();
    this.handContainer = new Container();

    this.root.addChild(this.background, this.title, this.trickContainer, this.handContainer);

    this.drawBackground();
  }

  resize(width: number, height: number) {
    if (width <= 0 || height <= 0) {
      // Avoid updating when canvas has no size yet.
      return;
    }
    this.width = width;
    this.height = height;
    this.drawBackground();
  }

  setHand(cards: CardId[], options?: HandOptions) {
    this.interactive = options?.interactive ?? false;
    this.onPlayCard = options?.onPlayCard;
    this.buildHand(cards);
  }

  setTableState(tableState: TableState) {
    const trick = tableState.currentTrick ?? [];
    this.buildTrick(trick);
  }

  destroy() {
    this.clearHand();
    this.trickContainer.removeChildren().forEach((c) => c.destroy({ children: true }));
    this.root.removeFromParent();
    this.root.destroy({ children: true });
    this.handCards.clear();
    this.onPlayCard = undefined;
  }

  private drawBackground() {
    this.background.clear();
    this.background.beginFill(GREEN_TABLE);
    this.background.drawRect(0, 0, this.width, this.height);
    this.background.endFill();
  }

  private clearHand() {
    this.handCards.forEach((state, container) => {
      container.removeAllListeners();
      state.hoverCancel?.();
      state.animCancel?.();
      container.destroy({ children: true });
    });
    this.handCards.clear();
    this.handContainer.removeChildren();
  }

  private buildHand(cards: CardId[]) {
    this.clearHand();

    const layouts = getHandFanLayout(cards.length);

    cards.forEach((cardId, index) => {
      const layout = layouts[index];
      const card = cardIdToCard(cardId);
      const label = getCardLabel(card);
      const isRed = card.suit === "♥" || card.suit === "♦";

      const container = new Container();
      container.pivot.set(CARD_WIDTH / 2, CARD_HEIGHT / 2);
      container.position.set(layout.x, layout.y);
      container.rotation = layout.rotation;

      const graphics = new Graphics();
      graphics.clear();
      graphics.lineStyle(1, 0x333333, 1);
      graphics.beginFill(0xffffff);
      graphics.drawRoundedRect(0, 0, CARD_WIDTH, CARD_HEIGHT, CARD_RADIUS);
      graphics.endFill();

      const text = new Text(label, {
        fontSize: 14,
        fill: isRed ? 0xcc0000 : 0x111111,
        fontFamily: "Arial",
      });
      text.position.set(6, 6);

      container.addChild(graphics, text);

      const state: CardViewState = {
        id: cardId,
        container,
        baseX: layout.x,
        baseY: layout.y,
        baseRotation: layout.rotation,
        hoverOffset: 0,
        isAnimating: false,
      };

      this.handCards.set(container, state);
      this.attachCardEvents(container);
      this.handContainer.addChild(container);
      this.applyCardTransform(state);
    });
  }

  private buildTrick(trick: (CardId | null)[]) {
    this.trickContainer.removeChildren().forEach((c) => c.destroy({ children: true }));

    trick.forEach((cardId, seat) => {
      if (!cardId) return;

      const card = cardIdToCard(cardId);
      const label = getCardLabel(card);
      const isRed = card.suit === "♥" || card.suit === "♦";
      const pos = getTrickCardPosition(seat);

      const container = new Container();
      container.pivot.set(CARD_WIDTH / 2, CARD_HEIGHT / 2);
      container.position.set(pos.x, pos.y);

      const graphics = new Graphics();
      graphics.clear();
      graphics.lineStyle(1, 0x333333, 1);
      graphics.beginFill(0xffffff);
      graphics.drawRoundedRect(0, 0, CARD_WIDTH, CARD_HEIGHT, CARD_RADIUS);
      graphics.endFill();

      const text = new Text(label, {
        fontSize: 14,
        fill: isRed ? 0xcc0000 : 0x111111,
        fontFamily: "Arial",
      });
      text.position.set(6, 6);

      container.addChild(graphics, text);
      this.trickContainer.addChild(container);
    });
  }

  private attachCardEvents(container: Container) {
    container.eventMode = this.interactive ? "static" : "none";
    container.cursor = this.interactive ? "pointer" : "default";

    const over = (e: FederatedPointerEvent) => {
      this.handlePointerOver(container, e);
    };
    const out = (e: FederatedPointerEvent) => {
      this.handlePointerOut(container, e);
    };
    const tap = (e: FederatedPointerEvent) => {
      this.handlePointerTap(container, e);
    };

    container.on("pointerover", over);
    container.on("pointerout", out);
    container.on("pointertap", tap);
  }

  private applyCardTransform(state: CardViewState) {
    const x = state.animPos?.x ?? state.baseX;
    const baseY = state.animPos?.y ?? state.baseY;
    const rotation = state.animPos?.rotation ?? state.baseRotation;
    state.container.position.set(x, baseY + state.hoverOffset);
    state.container.rotation = rotation;
  }

  private handlePointerOver(container: Container, _e: FederatedPointerEvent) {
    const state = this.handCards.get(container);
    if (!state || !this.interactive || state.isAnimating) return;
    this.startHoverTween(state, -12);
  }

  private handlePointerOut(container: Container, _e: FederatedPointerEvent) {
    const state = this.handCards.get(container);
    if (!state || !this.interactive || state.isAnimating) return;
    this.startHoverTween(state, 0);
  }

  private handlePointerTap(container: Container, _e: FederatedPointerEvent) {
    const state = this.handCards.get(container);
    if (!state || !this.interactive || state.isAnimating) return;

    state.isAnimating = true;
    state.hoverCancel?.();
    state.hoverOffset = 0;

    const start = {
      x: state.animPos?.x ?? state.baseX,
      y: state.animPos?.y ?? state.baseY,
      rotation: state.animPos?.rotation ?? state.baseRotation,
    };
    const target = {
      x: TABLE_CENTER.x,
      y: TABLE_CENTER.y,
      rotation: 0,
    };

    state.animCancel?.();
    state.animCancel = runTween(
      300,
      (t) => {
        state.animPos = {
          x: start.x + (target.x - start.x) * t,
          y: start.y + (target.y - start.y) * t,
          rotation: start.rotation + (target.rotation - start.rotation) * t,
        };
        this.applyCardTransform(state);
      },
      undefined,
      () => {
        state.isAnimating = false;
        if (this.onPlayCard) {
          this.onPlayCard(state.id);
        }
      }
    );
  }

  private startHoverTween(state: CardViewState, targetOffset: number) {
    const startOffset = state.hoverOffset;
    const delta = targetOffset - startOffset;

    state.hoverCancel?.();
    state.hoverCancel = runTween(150, (t) => {
      state.hoverOffset = startOffset + delta * t;
      this.applyCardTransform(state);
    });
  }
}

