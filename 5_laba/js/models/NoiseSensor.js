// Датчик шуму в конкретній точці міста: ідентичність, стан і поведінка одного сенсора.
// Пошук серед усіх датчиків і побудова HTML сюди не належать.

import { NoiseMeasurement } from "./NoiseMeasurement.js";
import { NOISE_LIMITS, NOISE_RANGE, SENSOR_STATUS } from "./noiseRules.js";

export class NoiseSensor {
  constructor(id, district, location, noiseLevel) {
    if (!NoiseSensor.isValidNoiseLevel(noiseLevel)) {
      throw new RangeError(`Датчик ${id}: некоректний рівень шуму ${noiseLevel}`);
    }

    // Власний стан екземпляра: у кожного датчика свої значення і свій масив історії.
    this.id = id;
    this.district = district;
    this.location = location;
    this.noiseLevel = noiseLevel;
    this.measurements = [];
  }

  // Статус визначається лише за NOISE_LIMITS: правило змінюється в одному місці.
  getStatus() {
    if (this.noiseLevel <= NOISE_LIMITS.normalMax) {
      return SENSOR_STATUS.NORMAL;
    }
    if (this.noiseLevel <= NOISE_LIMITS.warningMax) {
      return SENSOR_STATUS.WARNING;
    }
    return SENSOR_STATUS.CRITICAL;
  }

  // Спочатку перевірка, і лише потім зміна стану.
  updateNoiseLevel(value) {
    if (!NoiseSensor.isValidNoiseLevel(value)) {
      throw new RangeError(
        `Датчик ${this.id}: рівень шуму має бути числом від ${NOISE_RANGE.min} до ${NOISE_RANGE.max} dB`
      );
    }
    this.noiseLevel = value;
  }

  // Композиція: датчик містить власну історію вимірювань.
  addMeasurement(measurement) {
    if (!(measurement instanceof NoiseMeasurement)) {
      throw new TypeError("Очікується об'єкт NoiseMeasurement");
    }
    if (!measurement.isValid()) {
      throw new Error(`Датчик ${this.id}: некоректне вимірювання`);
    }

    // updateNoiseLevel кидає помилку до будь-якої зміни: стан не буде частково оновлений.
    this.updateNoiseLevel(measurement.value);
    this.measurements.push(measurement);
  }

  getLastMeasurement() {
    return this.measurements.length > 0
      ? this.measurements[this.measurements.length - 1]
      : null;
  }

  // static: перевірці не потрібен жоден конкретний датчик (немає this),
  // тому її викликають через клас: NoiseSensor.isValidNoiseLevel(74).
  static isValidNoiseLevel(value) {
    return (
      Number.isFinite(value) && value >= NOISE_RANGE.min && value <= NOISE_RANGE.max
    );
  }

  // static: перевірка обов'язкових полів вхідного об'єкта, спільна для фабрик.
  static assertHasFields(data, fields) {
    if (data === null || typeof data !== "object") {
      throw new TypeError("Очікується об'єкт з даними датчика");
    }
    const missing = fields.filter(
      field => data[field] === undefined || data[field] === null || data[field] === ""
    );
    if (missing.length > 0) {
      throw new Error(`У даних датчика не вистачає полів: ${missing.join(", ")}`);
    }
  }

  // static-фабрика: plain object -> екземпляр NoiseSensor.
  static fromObject(data) {
    NoiseSensor.assertHasFields(data, ["id", "district", "location", "noiseLevel"]);
    return new NoiseSensor(data.id, data.district, data.location, data.noiseLevel);
  }
}
