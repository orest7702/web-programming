# Звіт до лабораторної роботи № 5

### Проєктування системи класів у JavaScript на прикладі «Акустичної варти»

---
---

## Тема

Проєктування системи класів у JavaScript: `NoiseSensor`, `NoiseMeasurement`, `MonitoringSystem` та наслідування `MobileNoiseSensor`. Інтеграція моделі в сайт «Акустична варта».

## Мета роботи

Перейти від окремих об'єктів і функцій до системи взаємопов'язаних класів: виділити сутності, розподілити відповідальності, побудувати композицію, обґрунтовано застосувати наслідування та показати результат на наявній сторінці.

## Виконання роботи

### 1. Що рефакторилось у попередній версії

За основу взято проєкт з `4_laba`: HTML, SCSS і CSS залишились, додано секцію «Датчики шуму». Скрипт `monitoring.js` з лабораторної № 4 замінено модульною структурою. Три операції з нього перенесено в класи:

| Було (лабораторна № 4) | Стало |
|---|---|
| `isValidLevel(level, min, max)` — перевірка значення | `static NoiseSensor.isValidNoiseLevel(value)` |
| `countByCategory` + порогові умови | `NoiseSensor.getStatus()` та єдина константа `NOISE_LIMITS` |
| `calculateAverage(data, ...)` | `MonitoringSystem.getAverageNoiseLevel()` |
| `findFirstCritical` (фільтрація критичних) | `MonitoringSystem.getCriticalSensors()` |

У цій роботі діють інші пороги (55 і 70 dB), ніж у лабораторній № 4 (70 і 85 dB), бо так сказано у методичних вказівках.

### 2. Таблиця відповідальностей

| Клас | Що моделює | Стан | Поведінка | З ким взаємодіє |
|---|---|---|---|---|
| `NoiseSensor` | Датчик у точці міста | `id`, `district`, `location`, `noiseLevel`, `measurements` | `getStatus()`, `updateNoiseLevel()`, `addMeasurement()`, `getLastMeasurement()`; static: `isValidNoiseLevel()`, `fromObject()` | `NoiseMeasurement`, `MonitoringSystem` |
| `NoiseMeasurement` | Одне вимірювання | `value`, `measuredAt` | `isValid()`, `toString()` | `NoiseSensor` |
| `MonitoringSystem` | Колекція датчиків | `sensors` | `addSensor()`, `findSensorById()`, `getSensorsByDistrict()`, `getCriticalSensors()`, `getAverageNoiseLevel()` | `NoiseSensor` |
| `MobileNoiseSensor` | Мобільний різновид датчика | + `batteryLevel` | `needsCharging()` | успадковує `NoiseSensor` |

```mermaid
classDiagram
  MonitoringSystem o-- NoiseSensor : sensors
  NoiseSensor *-- NoiseMeasurement : measurements
  NoiseSensor <|-- MobileNoiseSensor
```

Відповіді на питання до власної моделі (п. 4.2):

1. Кожен клас має власний стан, правила й поведінку. Окремого класу `District` немає: район у цій версії — лише рядок.
2. `NoiseSensor` відповідає за один датчик, `NoiseMeasurement` — за одне вимірювання, `MonitoringSystem` — за колекцію.
3. Датчик не шукає серед інших датчиків і не будує HTML. Система не знає порогів класифікації. Вимірювання не вирішує, чи значення в діапазоні датчика.
4. Колекцію зберігає `MonitoringSystem` (поле `sensors`).
5. Композиція: `MonitoringSystem → NoiseSensor[]` і `NoiseSensor → NoiseMeasurement[]`.
6. Наслідування потрібне для `MobileNoiseSensor`: мобільний датчик **є різновидом** датчика шуму, має все те саме й додатково заряд батареї.

### 3. Структура проєкту

```
5_laba/
├── index.html
├── css/main.css            (скомпільовано з scss/)
├── scss/                   (додано стилі карток у _components.scss)
├── assets/images/sensor.svg
└── js/
    ├── app.js              — створення системи, рендер карток, події
    ├── checks.js           — самоперевірка моделі й експерименти з prototype
    ├── data/sensorsData.js — початкові plain objects
    ├── models/
    │   ├── noiseRules.js        — NOISE_LIMITS, NOISE_RANGE, SENSOR_STATUS
    │   ├── NoiseSensor.js
    │   ├── NoiseMeasurement.js
    │   └── MobileNoiseSensor.js
    └── services/MonitoringSystem.js
```

* бізнес-правило класифікації задано один раз у `Object.freeze` об'єкті `NOISE_LIMITS`; числа 55 і 70 більше ніде не зустрічаються;
* дані перетворюються на екземпляри через `map` і `NoiseSensor.fromObject()`: фабрика перевіряє обов'язкові поля, а `map` підходить, бо кожному об'єкту відповідає один екземпляр;
* `addSensor()` приймає лише `NoiseSensor` (у тому числі похідні) і відхиляє дубль `id`; `findSensorById()` повертає `null`, якщо датчика немає; `getAverageNoiseLevel()` для порожньої системи повертає `null`;
* середнє обчислюється через `reduce`, бо це одна згортка масиву в число;
* `renderSensorCard(sensor)` — окрема функція в `app.js`, а не метод датчика, бо створення HTML не є поведінкою датчика. Клас картки береться з `sensor.getStatus()`;
* на сторінці є фільтр за районом, фільтр «Лише критичні», середній рівень, кількість критичних і поле «Нове вимірювання» в кожній картці. Після додавання вимірювання оновлюється `noiseLevel`, статус і колір картки.

### 4. Перевірка

Модуль `checks.js` виконує перевірки на окремих екземплярах і виводить їх у згорнуту групу консолі «Лабораторна 5: перевірка моделі та експерименти». `console.assert` мовчить, якщо все гаразд. Контрольні значення з методички збігаються:

* NS-01 (58 dB) — `warning`, NS-02 (74 dB) і NS-03 (83 dB) — `critical`;
* середній рівень трьох стартових датчиків — 71,67 dB; на сторінці разом із мобільним датчиком NS-M1 (49 dB) — 66,00 dB;
* межі: 55 dB — `normal`, 56 — `warning`, 70 — `warning`, 71 — `critical`;
* `updateNoiseLevel(-5)` і вимірювання 250 dB кидають помилку, стан датчика не змінюється;
* `addMeasurement(new NoiseMeasurement(90))` для NS-01 змінює рівень на 90 dB і статус на `critical`.

Експеримент із двома екземплярами (п. 7.1), прогноз збігся з результатом:

| Вираз | Результат |
|---|---|
| `sensorA.getStatus === sensorB.getStatus` | `true` |
| `Object.hasOwn(sensorA, "noiseLevel")` | `true` |
| `Object.hasOwn(sensorA, "getStatus")` | `false` |

`noiseLevel` записується в `this` у `constructor`, тому належить кожному екземпляру окремо. `getStatus` оголошено в тілі класу, тому він лежить у `NoiseSensor.prototype`, і всі екземпляри знаходять його через ланцюжок прототипів.

Якщо зберегти `const fn = sensor.getStatus` і викликати `fn()`, метод втрачає `this`: `TypeError: Cannot read properties of undefined (reading 'noiseLevel')`.

Сторінку також перевірено у браузері на ширинах 375, 768, 1024 і 1200 пікселів. Горизонтального переповнення не виявлено.

### 5. Як запустити

Скрипти підключено як ES-модулі (`<script type="module" src="./js/app.js">`), тому сторінку не можна відкривати подвійним кліком як `file://`: браузер блокує модулі з політики CORS. Потрібно відкрити через **VS Code → Live Server → Open with Live Server** або через GitHub Pages.

### Відповіді на контрольні питання

1. Клас — опис структури й поведінки, екземпляр — конкретний об'єкт, створений через `new`.
2. `this.noiseLevel` записується в `constructor` і належить екземпляру; `getStatus()` оголошено в класі, тому лежить у прототипі.
3. У `NoiseSensor.prototype`.
4. Обидва екземпляри знаходять той самий метод через прототипний ланцюжок (`sensorA.getStatus === sensorB.getStatus`).
5. Коли операція не потребує `this` конкретного об'єкта, наприклад `NoiseSensor.isValidNoiseLevel(74)`.
6. Static-метод належить класу, у екземпляра його немає: `sensor.isValidNoiseLevel` дорівнює `undefined`.
7. Стан — дані об'єкта (`id`, `noiseLevel`, `measurements`), поведінка — його методи.
8. Композиція — відношення «має» (система містить датчики), наслідування — «є різновидом».
9. Речення «X є різновидом Y»: «мобільний датчик є різновидом датчика шуму».
10. `super()` викликає `constructor` батьківського класу й ініціалізує успадковану частину; до нього `this` недоступний.
11. Створення HTML — логіка інтерфейсу, а не поведінка фізичного датчика; так модель не змішується з DOM.
12. Межі довелося б змінювати в кількох місцях, і вони могли б розійтися.
13. `this` втрачається: у модулі (strict mode) він `undefined`, виклик дає `TypeError`.
14. Такий клас-«усе в одному» порушує принцип єдиної відповідальності, його важко перевіряти та змінювати.
15. Екземпляри мають методи й перевірки (`getStatus`, `updateNoiseLevel`), правила зберігаються в одному місці, а `instanceof` дозволяє контролювати тип.

---
---

## Результат

https://orest7702.github.io/web-programming/5_laba/index.html

![Результат лабораторної роботи №5](../images/laba_5.png)


## Висновок

> Під час виконання лабораторної роботи № 5 я перейшов від окремих функцій і об'єктів до системи класів: виділив сутності `NoiseSensor`, `NoiseMeasurement` і `MonitoringSystem`, використав композицію та наслідування (`MobileNoiseSensor`), винісши бізнес-правило класифікації в одне місце. Я з'ясував, чим власні властивості екземпляра відрізняються від методів у `prototype`, навчився застосовувати static-методи та інтегрував модель у сторінку «Акустична варта».
