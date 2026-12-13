// Мобільний датчик є різновидом датчика шуму («є» — is-a): має все те саме,
// що NoiseSensor, і додатково стан батареї.

import { NoiseSensor } from "./NoiseSensor.js";

export class MobileNoiseSensor extends NoiseSensor {
  // Поріг заряду (%), нижче якого потрібна зарядка (включно).
  static LOW_BATTERY_LEVEL = 20;

  constructor(id, district, location, noiseLevel, batteryLevel) {
    // До виклику super() звертатися до this не можна.
    super(id, district, location, noiseLevel);

    if (!MobileNoiseSensor.isValidBatteryLevel(batteryLevel)) {
      throw new RangeError(`Датчик ${id}: заряд батареї має бути від 0 до 100 %`);
    }
    this.batteryLevel = batteryLevel;
  }

  needsCharging() {
    return this.batteryLevel <= MobileNoiseSensor.LOW_BATTERY_LEVEL;
  }

  static isValidBatteryLevel(value) {
    return Number.isFinite(value) && value >= 0 && value <= 100;
  }

  static fromObject(data) {
    NoiseSensor.assertHasFields(data, [
      "id", "district", "location", "noiseLevel", "batteryLevel"
    ]);
    return new MobileNoiseSensor(
      data.id, data.district, data.location, data.noiseLevel, data.batteryLevel
    );
  }
}
