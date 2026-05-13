export type FrameFormat = 'png' | 'jpeg' | 'h264';

export interface Frame {
  readonly format: FrameFormat;
  readonly data: Uint8Array;
  readonly width: number;
  readonly height: number;
  readonly timestampMs: number;
}
