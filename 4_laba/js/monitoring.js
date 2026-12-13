// Лабораторна робота 4. «Акустична варта»: аналіз вимірювань шуму.
// Скрипт підключено з атрибутом defer. Сторінку (DOM) він не змінює:
// увесь результат друкується в консолі браузера (DevTools -> Console).

"use strict";

// ---------------------------------------------------------------------------
// 1. Вихідні дані та пороги (навчальні умови задачі, а не нормативи шуму)
// ---------------------------------------------------------------------------

const noiseLevels = [
  42, 55, 61, 78, 83, 67, 49, 72, 91, 58, 64, 76,
  53, 47, 88, 69, 74, 82, 95, 51, 71, -1, 85, 63,
  79, 39, 141, 86
];

const warningLevel = 70;
const criticalLevel = 85;
const minValidLevel = 30;
const maxValidLevel = 130;

// ---------------------------------------------------------------------------
// 2. Function Declaration — можна викликати ще до рядка з оголошенням (hoisting)
// ---------------------------------------------------------------------------

// Лише відповідає true/false; нічого не друкує.
function isValidLevel(level, min, max) {
  return Number.isFinite(level) && level >= min && level <= max;
}

// Середнє за коректними значеннями. Якщо коректних немає — null.
function calculateAverage(data, min, max) {
  let sum = 0;
  let count = 0;

  for (const level of data) {
    if (!isValidLevel(level, min, max)) {
      continue; // некоректний запис пропускаємо
    }
    sum += level;
    count++;
  }

  if (count === 0) {
    return null;
  }
  return sum / count;
}

// Мінімум: початкове значення — перший коректний показник, далі порівняння.
function findMinimum(data, min, max) {
  let minimum = null;

  for (const level of data) {
    if (!isValidLevel(level, min, max)) {
      continue;
    }
    if (minimum === null || level < minimum) {
      minimum = level;
    }
  }
  return minimum;
}

// Максимум: аналогічно мінімуму.
function findMaximum(data, min, max) {
  let maximum = null;

  for (const level of data) {
    if (!isValidLevel(level, min, max)) {
      continue;
    }
    if (maximum === null || level > maximum) {
      maximum = level;
    }
  }
  return maximum;
}

// Перше коректне вимірювання вище criticalLimit. Потрібна позиція,
// тому використано for з індексом; після знахідки цикл зупиняє break.
function findFirstCritical(data, criticalLimit, min, max) {
  let found = null;

  for (let index = 0; index < data.length; index++) {
    const level = data[index];
    if (isValidLevel(level, min, max) && isAbove(level, criticalLimit)) {
      found = { level: level, position: index + 1 };
      break;
    }
  }
  return found;
}

// Момент відновлення: після першого критичного шукаємо seriesLength
// коректних вимірювань не вище warningLimit поспіль. Повертає позицію
// останнього вимірювання серії або null.
function findRecovery(data, warningLimit, criticalLimit, min, max, seriesLength = 3) {
  const firstCritical = findFirstCritical(data, criticalLimit, min, max);
  if (firstCritical === null) {
    return null;
  }

  // position = index + 1, тому position — це індекс елемента ПІСЛЯ критичного
  let index = firstCritical.position;
  let safeInRow = 0;

  while (index < data.length) {
    const level = data[index];

    if (isValidLevel(level, min, max) && level <= warningLimit) {
      safeInRow++;
      if (safeInRow === seriesLength) {
        return index + 1;
      }
    } else {
      safeInRow = 0; // серію перервано — відлік починається знову
    }
    index++; // крок на кожній ітерації: цикл не стане нескінченним
  }
  return null;
}

// Перше коректне вимірювання. Спочатку окремо перевіряємо порожній масив;
// якщо дані є, перший елемент потрібно перевірити щонайменше один раз,
// тому доречний do...while (умова повторення стоїть після тіла циклу).
function findFirstValid(data, min, max) {
  if (data.length === 0) {
    return null;
  }

  let index = 0;
  do {
    if (isValidLevel(data[index], min, max)) {
      return { level: data[index], position: index + 1 };
    }
    index++;
  } while (index < data.length);

  return null;
}

// Некоректні записи з позиціями (індекс + 1) — для діагностики вхідних даних.
function collectInvalid(data, min, max) {
  const invalid = [];

  for (let index = 0; index < data.length; index++) {
    if (!isValidLevel(data[index], min, max)) {
      invalid.push({ level: data[index], position: index + 1 });
    }
  }
  return invalid;
}

// ---------------------------------------------------------------------------
// 3. Function Expression — функція у const; доступна лише після цього рядка
// ---------------------------------------------------------------------------

// Підрахунок коректних вимірювань за трьома взаємовиключними класами.
const countByCategory = function (data, warningLimit, criticalLimit, min, max) {
  const counts = { valid: 0, normal: 0, warning: 0, critical: 0 };

  for (const level of data) {
    if (!isValidLevel(level, min, max)) {
      continue;
    }
    counts.valid++;

    if (level <= warningLimit) {
      counts.normal++; // level <= warningLevel
    } else if (level <= criticalLimit) {
      counts.warning++; // warningLevel < level <= criticalLevel
    } else {
      counts.critical++; // level > criticalLevel
    }
  }
  return counts;
};

// ---------------------------------------------------------------------------
// 4. Arrow Function — короткі допоміжні операції
// ---------------------------------------------------------------------------

// Один параметр: дужки навколо нього можна опустити.
const formatLevel = value => `${value} dB`;

// Кілька параметрів: записуються в дужках.
const isAbove = (value, threshold) => value > threshold;

// Округлення лише для показу; саме значення в обчисленнях не змінюється.
const formatAverage = value =>
  value === null
    ? "немає коректних даних"
    : `${value.toLocaleString("uk-UA", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} dB`;

// Форма слова за числом: 1 / 2–4 / 0, 5–20 і далі.
const pluralize = (count, one, few, many) => {
  const lastTwo = count % 100;
  const last = count % 10;

  if (lastTwo >= 11 && lastTwo <= 14) {
    return many;
  }
  if (last === 1) {
    return one;
  }
  if (last >= 2 && last <= 4) {
    return few;
  }
  return many;
};

// ---------------------------------------------------------------------------
// 5. Збирання результатів: callback передається як аргумент без дужок
// ---------------------------------------------------------------------------

// categoryCounter — функція, яку buildSummary викликає синхронно.
function buildSummary(data, warningLimit, criticalLimit, min, max, categoryCounter) {
  const counts = categoryCounter(data, warningLimit, criticalLimit, min, max);

  return {
    total: data.length,
    counts: counts,
    invalid: collectInvalid(data, min, max),
    average: calculateAverage(data, min, max),
    minimum: findMinimum(data, min, max),
    maximum: findMaximum(data, min, max),
    firstCritical: findFirstCritical(data, criticalLimit, min, max),
    recovery: findRecovery(data, warningLimit, criticalLimit, min, max),
    firstValid: findFirstValid(data, min, max)
  };
}

// Текстовий висновок за підсумками (повертає рядок, нічого не друкує).
function buildConclusion(summary) {
  const { counts, recovery } = summary;

  if (counts.valid === 0) {
    return "Висновок: коректних вимірювань немає, оцінити рівень шуму неможливо.";
  }

  if (counts.critical > 0) {
    const noun = pluralize(counts.critical, "критичне вимірювання", "критичні вимірювання", "критичних вимірювань");
    const ending = recovery === null
      ? "після першого з них стійкого відновлення не виявлено."
      : `відновлення зафіксовано на позиції ${recovery}.`;
    return `Висновок: зафіксовано ${counts.critical} ${noun}; ${ending}`;
  }

  if (counts.warning > 0) {
    return `Висновок: критичних вимірювань немає, рівень попередження зафіксовано ${counts.warning} раз(и).`;
  }

  return "Висновок: перевищень порога немає.";
}

// ---------------------------------------------------------------------------
// 6. Підсумковий консольний звіт
// ---------------------------------------------------------------------------

function printReport(summary, warningLimit, criticalLimit) {
  const { counts, invalid, firstCritical, recovery } = summary;
  const exceeded = counts.warning + counts.critical;

  console.group("Акустична варта — звіт моніторингу");

  console.log(`Пороги: попередження > ${warningLimit} dB; критичний рівень > ${criticalLimit} dB`);
  console.log(`Усього вимірювань: ${summary.total}`);
  console.log(`Коректних: ${counts.valid}`);
  console.log(`Некоректних: ${invalid.length}`);

  console.table({
    "Без перевищення": { "Кількість": counts.normal },
    "Попередження": { "Кількість": counts.warning },
    "Критичні": { "Кількість": counts.critical }
  });

  console.log(`Середній рівень: ${formatAverage(summary.average)}`);
  console.log(`Мінімальний рівень: ${summary.minimum === null ? "немає коректних даних" : formatLevel(summary.minimum)}`);
  console.log(`Максимальний рівень: ${summary.maximum === null ? "немає коректних даних" : formatLevel(summary.maximum)}`);

  if (firstCritical === null) {
    console.log("Перше критичне вимірювання: не знайдено");
  } else {
    console.log(`Перше критичне вимірювання: ${formatLevel(firstCritical.level)}, позиція ${firstCritical.position}`);
  }

  if (firstCritical === null) {
    console.log("Відновлення: не застосовується, критичних вимірювань не було");
  } else if (recovery === null) {
    console.log("Відновлення — три безпечні вимірювання поспіль: не знайдено");
  } else {
    console.log(`Відновлення — три безпечні вимірювання поспіль: позиція ${recovery}`);
  }

  if (exceeded > 0) {
    const noun = pluralize(exceeded, "вимірюванні", "вимірюваннях", "вимірюваннях");
    console.warn(`Поріг ${warningLimit} dB перевищено у ${exceeded} ${noun}.`);
  } else {
    console.log(`Поріг ${warningLimit} dB не перевищено.`);
  }

  if (invalid.length > 0) {
    // Діагностика вхідних даних, а не збій програми: виконання триває штатно.
    const list = invalid
      .map(item => `позиція ${item.position} (${formatLevel(item.level)})`)
      .join(", ");
    console.error(`Некоректні дані: ${list}.`);
  }

  console.log(buildConclusion(summary));
  console.groupEnd();
}

// ---------------------------------------------------------------------------
// 7. Перевірка на окремих наборах: масиви передаються як аргументи,
//    основний масив noiseLevels не змінюється
// ---------------------------------------------------------------------------

const testCases = [
  { name: "Основний набір", data: noiseLevels,
    expected: { valid: 26, normal: 13, warning: 9, critical: 4, criticalPosition: 9, recovery: null } },
  { name: "[]", data: [],
    expected: { valid: 0, normal: 0, warning: 0, critical: 0, criticalPosition: null, recovery: null } },
  { name: "[-1, 141]", data: [-1, 141],
    expected: { valid: 0, normal: 0, warning: 0, critical: 0, criticalPosition: null, recovery: null } },
  { name: "[70, 85, 86]", data: [70, 85, 86],
    expected: { valid: 3, normal: 1, warning: 1, critical: 1, criticalPosition: 3, recovery: null } },
  { name: "Серію перервано", data: [91, 60, 65, 80, 55, 60, 50],
    expected: { valid: 7, normal: 5, warning: 1, critical: 1, criticalPosition: 1, recovery: 7 } },
  { name: "Межа 70 dB — безпечна", data: [91, 70, 70, 70],
    expected: { valid: 4, normal: 3, warning: 0, critical: 1, criticalPosition: 1, recovery: 4 } }
];

function runChecks(cases, warningLimit, criticalLimit, min, max) {
  const rows = {};

  for (const testCase of cases) {
    const summary = buildSummary(testCase.data, warningLimit, criticalLimit, min, max, countByCategory);
    const actual = {
      valid: summary.counts.valid,
      normal: summary.counts.normal,
      warning: summary.counts.warning,
      critical: summary.counts.critical,
      criticalPosition: summary.firstCritical === null ? null : summary.firstCritical.position,
      recovery: summary.recovery
    };

    for (const key of Object.keys(testCase.expected)) {
      // console.assert мовчить, якщо умова виконується
      console.assert(
        actual[key] === testCase.expected[key],
        `${testCase.name}: ${key} = ${actual[key]}, очікувалося ${testCase.expected[key]}`
      );
    }

    rows[testCase.name] = {
      "Коректних": actual.valid,
      "Середнє": formatAverage(summary.average),
      "Min": summary.minimum,
      "Max": summary.maximum,
      "Перше критичне (поз.)": actual.criticalPosition,
      "Відновлення (поз.)": actual.recovery,
      "Перше коректне (поз.)": summary.firstValid === null ? null : summary.firstValid.position
    };
  }

  console.groupCollapsed("Перевірка на тестових наборах");
  console.table(rows);
  console.groupEnd();
}

// ---------------------------------------------------------------------------
// 8. Запуск
// ---------------------------------------------------------------------------

const summary = buildSummary(
  noiseLevels, warningLevel, criticalLevel, minValidLevel, maxValidLevel, countByCategory
);

printReport(summary, warningLevel, criticalLevel);
runChecks(testCases, warningLevel, criticalLevel, minValidLevel, maxValidLevel);
