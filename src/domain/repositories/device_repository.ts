import type { Device } from '../entities/device.js';

export interface DeviceRepository {
  listDevices(): Promise<ReadonlyArray<Device>>;
  startDevice(deviceId: string): Promise<void>;
  stopDevice(deviceId: string): Promise<void>;
}
