// Початкові дані у вигляді звичайних об'єктів (plain objects).
// Екземплярами класів вони стають у app.js.

export const sensorsData = [
  { id: "NS-01", district: "Галицький", location: "просп. Свободи", noiseLevel: 58 },
  { id: "NS-02", district: "Франківський", location: "вул. Наукова", noiseLevel: 74 },
  { id: "NS-03", district: "Шевченківський", location: "просп. Чорновола", noiseLevel: 83 }
];

// Мобільний датчик має додаткове поле batteryLevel.
export const mobileSensorsData = [
  {
    id: "NS-M1",
    district: "Личаківський",
    location: "вул. Городоцька (мобільний пост)",
    noiseLevel: 49,
    batteryLevel: 15
  }
];
