// Самоперевірка моделі та консольні експерименти з prototype.
// Працює на окремих екземплярах (createSystem повертає нову систему),
// тому дані на сторінці не змінюються.

import { NoiseSensor } from "./models/NoiseSensor.js";
import { MobileNoiseSensor } from "./models/MobileNoiseSensor.js";
import { NoiseMeasurement } from "./models/NoiseMeasurement.js";
import { MonitoringSystem } from "./services/MonitoringSystem.js";

function throws(action) {
  try {
    action();
    return false;
  } catch {
    return true;
  }
}

export function runChecks(createSystem) {
  const rows = [];
  const check = (name, condition) => {
    rows.push({ "Перевірка": name, "Результат": condition ? "OK" : "ПОМИЛКА" });
    console.assert(condition, `Не пройдено: ${name}`);
  };

  // Контрольні значення з методичних вказівок: три стартові датчики.
  const starter = createSystem(false);
  const [sensorA, sensorB, sensorC] = starter.sensors;

  check("NS-01 (58 dB) має статус warning", sensorA.getStatus() === "warning");
  check("NS-02 (74 dB) має статус critical", sensorB.getStatus() === "critical");
  check("NS-03 (83 dB) має статус critical", sensorC.getStatus() === "critical");
  check("Середній рівень стартових даних ≈ 71.67", starter.getAverageNoiseLevel().toFixed(2) === "71.67");
  check("findSensorById знаходить NS-02", starter.findSensorById("NS-02") === sensorB);
  check("findSensorById повертає null для невідомого id", starter.findSensorById("NS-99") === null);
  check("getSensorsByDistrict повертає датчики району", starter.getSensorsByDistrict("Галицький").length === 1);
  check("getSensorsByDistrict повертає новий масив", starter.getSensorsByDistrict("Галицький") !== starter.sensors);
  check("getCriticalSensors повертає NS-02 і NS-03", starter.getCriticalSensors().map(s => s.id).join() === "NS-02,NS-03");
  check("getAllSensors повертає копію колекції", starter.getAllSensors() !== starter.sensors);
  check("Порожня система: середнє = null", new MonitoringSystem().getAverageNoiseLevel() === null);
  check("addSensor відхиляє дубль id", throws(() => starter.addSensor(NoiseSensor.fromObject({
    id: "NS-01", district: "X", location: "Y", noiseLevel: 40 }))));
  check("addSensor відхиляє plain object", throws(() => starter.addSensor({ id: "NS-77" })));

  // Стан екземплярів незалежний; некоректне значення стан не змінює.
  const fresh = createSystem(false);
  const [freshA, freshB] = fresh.sensors;
  freshA.updateNoiseLevel(40);
  check("Зміна одного датчика не впливає на інший", freshB.noiseLevel === 74);
  check("updateNoiseLevel(-5) кидає помилку", throws(() => freshB.updateNoiseLevel(-5)));
  check("Після помилки стан не змінився", freshB.noiseLevel === 74);

  // Нове вимірювання оновлює рівень і статус.
  const target = fresh.findSensorById("NS-01");
  target.addMeasurement(new NoiseMeasurement(90));
  check("addMeasurement оновлює noiseLevel", target.noiseLevel === 90);
  check("addMeasurement змінює статус на critical", target.getStatus() === "critical");
  check("Вимірювання потрапило в історію", target.measurements.length === 1);
  check("addMeasurement відхиляє не NoiseMeasurement", throws(() => target.addMeasurement(90)));
  check("addMeasurement відхиляє 250 dB", throws(() => target.addMeasurement(new NoiseMeasurement(250))));

  // Межі класифікації: 55 і 70 належать нижчому класу.
  const edge = level => NoiseSensor.fromObject({ id: "E", district: "d", location: "l", noiseLevel: level }).getStatus();
  check("55 dB — normal, 56 dB — warning", edge(55) === "normal" && edge(56) === "warning");
  check("70 dB — warning, 71 dB — critical", edge(70) === "warning" && edge(71) === "critical");
  check("static isValidNoiseLevel: 74 — так, NaN і -1 — ні",
    NoiseSensor.isValidNoiseLevel(74) && !NoiseSensor.isValidNoiseLevel(NaN) && !NoiseSensor.isValidNoiseLevel(-1));

  // Наслідування.
  const mobile = createSystem(true).findSensorById("NS-M1");
  check("MobileNoiseSensor є і NoiseSensor", mobile instanceof MobileNoiseSensor && mobile instanceof NoiseSensor);
  check("Мобільний датчик має getStatus() від батька", mobile.getStatus() === "normal");
  check("needsCharging() при заряді 15% — true", mobile.needsCharging() === true);
  check("Заряд поза 0–100 % відхиляється", throws(() => new MobileNoiseSensor("M", "d", "l", 50, 120)));

  // Прототип: метод спільний, а стан власний.
  check("Метод getStatus спільний для двох екземплярів (prototype)", sensorA.getStatus === sensorB.getStatus);
  check("noiseLevel — власна властивість екземпляра", Object.hasOwn(sensorA, "noiseLevel"));
  check("getStatus — не власна властивість екземпляра", !Object.hasOwn(sensorA, "getStatus"));

  console.groupCollapsed("Лабораторна 5: перевірка моделі та експерименти");
  console.table(rows);

  // Експеримент 7.1 з методичних вказівок.
  const sameMethod = sensorA.getStatus === sensorB.getStatus;
  console.table({
    "sensorA.getStatus === sensorB.getStatus": { "Результат": sameMethod, "Пояснення": "один метод у NoiseSensor.prototype" },
    'Object.hasOwn(sensorA, "noiseLevel")': { "Результат": Object.hasOwn(sensorA, "noiseLevel"), "Пояснення": "записано в this у constructor" },
    'Object.hasOwn(sensorA, "getStatus")': { "Результат": Object.hasOwn(sensorA, "getStatus"), "Пояснення": "метод лежить у прототипі" },
    "Object.hasOwn(NoiseSensor.prototype, 'getStatus')": { "Результат": Object.hasOwn(NoiseSensor.prototype, "getStatus"), "Пояснення": "саме тут оголошено метод" },
    "Object.getPrototypeOf(sensorA) === NoiseSensor.prototype": { "Результат": Object.getPrototypeOf(sensorA) === NoiseSensor.prototype, "Пояснення": "ланцюжок прототипів" },
    "Object.getPrototypeOf(MobileNoiseSensor.prototype) === NoiseSensor.prototype": { "Результат": Object.getPrototypeOf(MobileNoiseSensor.prototype) === NoiseSensor.prototype, "Пояснення": "extends" }
  });

  // Втрата this при відокремленні методу від об'єкта.
  const detached = sensorA.getStatus;
  try {
    detached();
  } catch (error) {
    console.log(`const fn = sensor.getStatus; fn() → ${error.name}: ${error.message}`);
  }

  console.groupEnd();
}
