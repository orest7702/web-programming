// Єдине місце для бізнес-правил шуму. Числа 55 і 70 більше ніде не повторюються.

// Межі класифікації (dB, включно): до 55 — normal, до 70 — warning, вище — critical.
export const NOISE_LIMITS = Object.freeze({
  normalMax: 55,
  warningMax: 70
});

// Фізично можливий діапазон показання датчика (dB, включно).
export const NOISE_RANGE = Object.freeze({
  min: 0,
  max: 200
});

// Назви статусів: використовуються і в моделі, і в представленні, без «магічних» рядків.
export const SENSOR_STATUS = Object.freeze({
  NORMAL: "normal",
  WARNING: "warning",
  CRITICAL: "critical"
});
