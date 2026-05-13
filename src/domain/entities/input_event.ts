export interface TapEvent {
  readonly type: 'tap';
  readonly x: number;
  readonly y: number;
}

export interface SwipeEvent {
  readonly type: 'swipe';
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly durationMs: number;
}

export interface KeyEvent {
  readonly type: 'key';
  readonly keycode: number;
}

export interface TextEvent {
  readonly type: 'text';
  readonly text: string;
}

export type InputEvent = TapEvent | SwipeEvent | KeyEvent | TextEvent;
