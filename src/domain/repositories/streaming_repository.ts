import type { Frame } from '../entities/frame.js';
import type { InputEvent } from '../entities/input_event.js';

export interface StreamingRepository {
  streamFrames(deviceId: string): AsyncIterable<Frame>;
  sendInput(deviceId: string, event: InputEvent): Promise<void>;
  stopStream(deviceId: string): Promise<void>;
}
