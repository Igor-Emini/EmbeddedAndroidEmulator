import type { InputEvent } from '../entities/input_event.js';
import type { StreamingRepository } from '../repositories/streaming_repository.js';

export class SendInput {
  constructor(private readonly _repository: StreamingRepository) {}

  execute(deviceId: string, event: InputEvent): Promise<void> {
    return this._repository.sendInput(deviceId, event);
  }
}
