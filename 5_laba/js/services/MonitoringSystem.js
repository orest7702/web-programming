// Система моніторингу: володіє колекцією датчиків (композиція MonitoringSystem -> NoiseSensor[]).
// Відповідає за додавання, пошук, фільтрацію та агрегацію; DOM і правила класифікації не знає.

import { NoiseSensor } from "../models/NoiseSensor.js";
import { SENSOR_STATUS } from "../models/noiseRules.js";

export class MonitoringSystem {
  constructor() {
    this.sensors = [];
  }

  // Приймає лише екземпляри NoiseSensor (і похідних класів); дубль id — помилка.
  addSensor(sensor) {
    if (!(sensor instanceof NoiseSensor)) {
      throw new TypeError("Можна додавати лише об'єкти NoiseSensor");
    }

    const sensorExists = this.sensors.some(item => item.id === sensor.id);
    if (sensorExists) {
      throw new Error(`Датчик ${sensor.id} вже існує`);
    }

    this.sensors.push(sensor);
  }

  // Якщо датчика немає — явно повертаємо null (а не undefined).
  findSensorById(id) {
    return this.sensors.find(sensor => sensor.id === id) ?? null;
  }

  // Копія колекції: зовнішній код не змінить внутрішній масив.
  getAllSensors() {
    return [...this.sensors];
  }

  // filter повертає новий масив.
  getSensorsByDistrict(district) {
    return this.sensors.filter(sensor => sensor.district === district);
  }

  // Умова класифікації не дублюється: питаємо сам датчик.
  getCriticalSensors() {
    return this.sensors.filter(sensor => sensor.getStatus() === SENSOR_STATUS.CRITICAL);
  }

  // Для порожньої колекції повертаємо null: «середнього немає», а не 0 dB.
  // reduce обрано, бо це одна згортка масиву в число без допоміжних змінних.
  getAverageNoiseLevel() {
    if (this.sensors.length === 0) {
      return null;
    }
    const total = this.sensors.reduce((sum, sensor) => sum + sensor.noiseLevel, 0);
    return total / this.sensors.length;
  }

  // Унікальні райони у порядку першої появи.
  getDistricts() {
    return [...new Set(this.sensors.map(sensor => sensor.district))];
  }
}
