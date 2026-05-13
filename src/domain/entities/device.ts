export type DeviceKind = 'android' | 'ios';

export type DeviceState = 'stopped' | 'starting' | 'running' | 'error';

export interface Device {
  readonly id: string;
  readonly name: string;
  readonly kind: DeviceKind;
  readonly state: DeviceState;
  readonly apiLevel?: number;
  readonly runtime?: string;
}
