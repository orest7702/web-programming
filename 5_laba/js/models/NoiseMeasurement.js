// Одне вимірювання рівня шуму в певний момент часу.
// Клас відповідає лише за власні дані: значення, час, перевірку структури й текстовий вигляд.
// Чи входить значення в допустимий діапазон, вирішує NoiseSensor.isValidNoiseLevel().

export class NoiseMeasurement {
  constructor(value, measuredAt = new Date()) {
    this.value = value;
    this.measuredAt = measuredAt;
  }

  // Структурна перевірка: значення — скінченне число, час — коректна дата.
  isValid() {
    return (
      Number.isFinite(this.value) &&
      this.measuredAt instanceof Date &&
      !Number.isNaN(this.measuredAt.getTime())
    );
  }

  toString() {
    const time = this.measuredAt.toLocaleTimeString("uk-UA");
    return `${this.value} dB (${time})`;
  }
}
