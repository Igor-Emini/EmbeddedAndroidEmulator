import type { Frame } from '../entities/frame.js';
import type { StreamingRepository } from '../repositories/streaming_repository.js';

export class StreamDevice {
  constructor(private readonly _repository: StreamingRepository) {}

  execute(deviceId: string): AsyncIterable<Frame> {
    return this._repository.streamFrames(deviceId);
  }
}
