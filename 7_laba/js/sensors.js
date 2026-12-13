// Лабораторна робота 7. «Акустична варта»: завантаження сенсорів з MockAPI через fetch().
// Ланцюжок: MockAPI -> fetch() -> response.json() -> масив sensors -> renderSensors(sensors).
// Скрипт підключено з defer, тому HTML до його запуску вже розібрано.

// Endpoint ресурсу sensors у вашому проєкті MockAPI (prefix /api/v1).
const API_URL = "https://6b1e90c87933f61bef1c1511.mockapi.io/api/v1/sensors";

const sensorsList = document.querySelector("#sensors-list");

// ---------------------------------------------------------------------------
// Допоміжне: повідомлення в контейнері (завантаження, помилка, порожній список)
// ---------------------------------------------------------------------------

function showMessage(text, isError = false) {
  const message = document.createElement("p");
  message.classList.add("sensors__message");
  if (isError) {
    message.classList.add("sensors__message--error");
  }
  message.textContent = text;

  sensorsList.replaceChildren(message);
}

// Три різні ситуації: HTTP-помилка, помилка мережі, некоректна відповідь.
function describeError(error) {
  if (error.status) {
    return `Сервер відповів помилкою (HTTP ${error.status}). Перевірте адресу API_URL.`;
  }
  if (error instanceof SyntaxError) {
    return "Сервер повернув дані не у форматі JSON.";
  }
  return "Не вдалося завантажити дані: немає з'єднання з сервером.";
}

// ---------------------------------------------------------------------------
// Відображення: приймає готовий масив і нічого не знає про API
// ---------------------------------------------------------------------------

// Картку будуємо через createElement і textContent, а не innerHTML:
// дані прийшли ззовні, тому їх не можна вставляти в сторінку як HTML.
function renderSensors(sensors) {
  sensorsList.replaceChildren();

  if (sensors.length === 0) {
    showMessage("Сенсорів поки немає.");
    return;
  }

  sensors.forEach((sensor) => {
    const card = document.createElement("article");
    card.classList.add("sensor-card");
    card.classList.add(`sensor-card--${sensor.status}`);

    const title = document.createElement("h3");
    title.textContent = sensor.name;

    const district = document.createElement("p");
    district.textContent = `Район: ${sensor.district}`;

    const level = document.createElement("p");
    level.textContent = `Рівень шуму: ${sensor.noiseLevel} дБ`;

    const status = document.createElement("p");
    status.textContent = `Статус: ${sensor.status}`;

    card.append(title, district, level, status);
    sensorsList.append(card);
  });
}

// ---------------------------------------------------------------------------
// Завантаження даних
// ---------------------------------------------------------------------------

async function loadSensors() {
  if (API_URL.includes("YOUR_PROJECT")) { // захист від забутої заміни адреси
    showMessage("Вкажіть адресу свого MockAPI у константі API_URL (js/sensors.js).", true);
    return;
  }

  showMessage("Завантаження сенсорів…");

  let sensors;

  try {
    // Перший await: чекаємо HTTP-відповідь (об'єкт Response, ще не масив).
    const response = await fetch(API_URL);

    if (!response.ok) {
      const error = new Error(`HTTP error: ${response.status}`);
      error.status = response.status;
      throw error;
    }

    // Другий await: читаємо тіло відповіді й перетворюємо JSON на масив.
    sensors = await response.json();

    if (!Array.isArray(sensors)) {
      throw new SyntaxError("API повернув не масив");
    }
  } catch (error) {
    console.error("Не вдалося завантажити сенсори:", error);
    showMessage(describeError(error), true);
    return;
  }

  renderSensors(sensors);
}

loadSensors();
