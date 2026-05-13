import type { DeviceRepository } from '../repositories/device_repository.js';

export class StopDevice {
  constructor(private readonly _repository: DeviceRepository) {}

  execute(deviceId: string): Promise<void> {
    return this._repository.stopDevice(deviceId);
  }
}
