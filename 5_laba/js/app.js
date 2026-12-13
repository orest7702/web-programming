// Точка входу: створює екземпляри класів, будує MonitoringSystem і показує датчики на сторінці.
// Тут лише інтеграція з DOM; бізнес-правила живуть у models/ і services/.

import { NoiseSensor } from "./models/NoiseSensor.js";
import { MobileNoiseSensor } from "./models/MobileNoiseSensor.js";
import { NoiseMeasurement } from "./models/NoiseMeasurement.js";
import { SENSOR_STATUS } from "./models/noiseRules.js";
import { MonitoringSystem } from "./services/MonitoringSystem.js";
import { sensorsData, mobileSensorsData } from "./data/sensorsData.js";
import { runChecks } from "./checks.js";

// ---------------------------------------------------------------------------
// Створення системи з plain objects
// ---------------------------------------------------------------------------

// map підходить, бо кожному об'єкту даних відповідає рівно один екземпляр.
// Фабрика fromObject (а не голий new) перевіряє поля й повертає готовий NoiseSensor;
// викликаємо її в стрілці, щоб не залежати від того, чи використовує метод this.
function createSystem(includeMobile = true) {
  const system = new MonitoringSystem();
  const sensors = sensorsData.map(data => NoiseSensor.fromObject(data));

  if (includeMobile) {
    sensors.push(...mobileSensorsData.map(data => MobileNoiseSensor.fromObject(data)));
  }

  sensors.forEach(sensor => system.addSensor(sensor));
  return system;
}

const system = createSystem();

// ---------------------------------------------------------------------------
// Представлення (презентаційний шар, не частина моделі)
// ---------------------------------------------------------------------------

// Назви й класи кольорів статусів. Числа порогів тут не з'являються.
const STATUS_VIEW = {
  [SENSOR_STATUS.NORMAL]: { label: "Норма", tag: "normal" },
  [SENSOR_STATUS.WARNING]: { label: "Попередження", tag: "warning" },
  [SENSOR_STATUS.CRITICAL]: { label: "Критичний", tag: "alert" }
};

const filters = { district: "", criticalOnly: false };

const sensorList = document.querySelector("#sensor-list");
const sensorSummary = document.querySelector("#sensor-summary");
const sensorMessage = document.querySelector("#sensor-message");
const districtFilter = document.querySelector("#district-filter");
const criticalOnlyFilter = document.querySelector("#critical-only");

function createElement(tagName, className = "", text = "") {
  const element = document.createElement(tagName);
  if (className) {
    element.className = className;
  }
  if (text) {
    element.textContent = text;
  }
  return element;
}

function formatAverage(value) {
  return value === null
    ? "немає даних"
    : `${value.toLocaleString("uk-UA", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} dB`;
}

// Створення HTML — логіка інтерфейсу, тому це функція, а не метод NoiseSensor.
// CSS-клас статусу береться з sensor.getStatus(); правил 55 / 70 тут немає.
function renderSensorCard(sensor) {
  const status = sensor.getStatus();
  const view = STATUS_VIEW[status];

  const card = createElement("article", `sensor-card ${status}`);
  card.dataset.sensorId = sensor.id;

  const head = createElement("div", "sensor-card__head");
  const statusTag = createElement("span", "status-tag", view.label);
  statusTag.dataset.status = view.tag;
  head.append(createElement("h3", "", sensor.id), statusTag);

  const place = createElement("p", "sensor-card__place", `${sensor.district} район, ${sensor.location}`);
  const level = createElement("p", "sensor-card__level");
  level.append(createElement("strong", "", `${sensor.noiseLevel} dB`));

  const history = createElement("p", "sensor-card__meta", `Вимірювань: ${sensor.measurements.length}`);
  const last = sensor.getLastMeasurement();
  if (last !== null) {
    history.textContent += `. Останнє: ${last}`;
  }

  card.append(head, place, level, history);

  if (sensor instanceof MobileNoiseSensor) {
    const battery = createElement(
      "p",
      "sensor-card__meta",
      `Заряд батареї: ${sensor.batteryLevel}%${sensor.needsCharging() ? " — потрібна зарядка" : ""}`
    );
    card.append(battery);
  }

  card.append(renderMeasurementForm(sensor));
  return card;
}

function renderMeasurementForm(sensor) {
  const inputId = `measurement-${sensor.id}`;

  const form = createElement("form", "measurement-form");
  form.dataset.sensorId = sensor.id;
  form.noValidate = true; // перевірку значення виконує модель, а не браузер

  const label = createElement("label", "", "Нове вимірювання, dB");
  label.htmlFor = inputId;

  const input = createElement("input");
  input.id = inputId;
  input.name = "value";
  input.type = "number";
  input.step = "any";
  input.inputMode = "decimal";

  const button = createElement("button", "", "Додати");
  button.type = "submit";

  const row = createElement("div", "measurement-form__row");
  row.append(input, button);
  form.append(label, row);
  return form;
}

// Дані беремо через методи системи, а не з окремих копій масивів.
function getVisibleSensors() {
  let sensors = filters.district
    ? system.getSensorsByDistrict(filters.district)
    : system.getAllSensors();

  if (filters.criticalOnly) {
    const critical = new Set(system.getCriticalSensors());
    sensors = sensors.filter(sensor => critical.has(sensor));
  }
  return sensors;
}

function renderSensors() {
  const visible = getVisibleSensors();

  if (visible.length === 0) {
    sensorList.replaceChildren(
      createElement("p", "sensor-empty", "За вибраними умовами датчиків немає.")
    );
  } else {
    sensorList.replaceChildren(...visible.map(renderSensorCard));
  }

  const criticalCount = system.getCriticalSensors().length;
  sensorSummary.textContent =
    `Показано ${visible.length} з ${system.sensors.length} датчиків. ` +
    `Середній рівень усіх датчиків: ${formatAverage(system.getAverageNoiseLevel())}. ` +
    `Критичних: ${criticalCount}.`;
}

function setMessage(text, type) {
  sensorMessage.textContent = text;
  sensorMessage.className = `sensor-message is-${type}`;
}

// ---------------------------------------------------------------------------
// Події
// ---------------------------------------------------------------------------

function fillDistrictFilter() {
  for (const district of system.getDistricts()) {
    districtFilter.append(new Option(district, district));
  }
}

districtFilter.addEventListener("change", () => {
  filters.district = districtFilter.value;
  renderSensors();
});

criticalOnlyFilter.addEventListener("change", () => {
  filters.criticalOnly = criticalOnlyFilter.checked;
  renderSensors();
});

// Делегування: один обробник на контейнер, форми створюються заново при кожному рендері.
sensorList.addEventListener("submit", event => {
  event.preventDefault();

  const form = event.target;
  const sensor = system.findSensorById(form.dataset.sensorId);
  const value = form.elements.value.valueAsNumber;

  if (sensor === null) {
    setMessage(`Датчик ${form.dataset.sensorId} не знайдено.`, "error");
    return;
  }
  if (Number.isNaN(value)) {
    setMessage(`${sensor.id}: введіть числове значення.`, "error");
    return;
  }

  const statusBefore = sensor.getStatus();
  try {
    sensor.addMeasurement(new NoiseMeasurement(value));
  } catch (error) {
    setMessage(error.message, "error");
    return;
  }

  const statusAfter = sensor.getStatus();
  const change = statusBefore === statusAfter
    ? `Статус: ${STATUS_VIEW[statusAfter].label}.`
    : `Статус: ${STATUS_VIEW[statusBefore].label} → ${STATUS_VIEW[statusAfter].label}.`;
  setMessage(`${sensor.id}: додано вимірювання ${sensor.getLastMeasurement()}. ${change}`, "success");

  renderSensors();
  const nextInput = sensorList.querySelector(`#${CSS.escape(`measurement-${sensor.id}`)}`);
  if (nextInput) {
    nextInput.focus();
  }
});

// ---------------------------------------------------------------------------
// Запуск
// ---------------------------------------------------------------------------

fillDistrictFilter();
renderSensors();

// Доступ з Console: window.acousticWatch.system.getCriticalSensors() тощо.
window.acousticWatch = { system, NoiseSensor, MobileNoiseSensor, NoiseMeasurement };

// Самоперевірка моделі та експерименти з prototype — у згорнутій групі консолі.
runChecks(createSystem);
