const ROOM_ID = "Q1/1003";
const CO2_LIMIT = 900;
const CSV_URL = "./dades_simulades.csv";

const requiredColumns = [
  "hora",
  "nom",
  "temperatura",
  "co2",
  "purificador_co2",
];

const numberFormat = new Intl.NumberFormat("es-ES");
const temperatureFormat = new Intl.NumberFormat("es-ES", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const elements = {
  overallStatus: document.querySelector("#overall-status"),
  statusPanel: document.querySelector(".status-panel"),
  readingTime: document.querySelector("#reading-time"),
  temperature: document.querySelector("#temperature-value"),
  co2: document.querySelector("#co2-value"),
  co2Card: document.querySelector("#co2-card"),
  co2Meter: document.querySelector("#co2-meter-fill"),
  co2MeterTrack: document.querySelector("#co2-meter-track"),
  co2Distance: document.querySelector("#co2-distance"),
  co2Status: document.querySelector("#co2-status"),
  purifier: document.querySelector("#purifier-value"),
  error: document.querySelector("#error-message"),
  refreshButton: document.querySelector("#refresh-button"),
};

function parseNumber(value, column, lineNumber) {
  const parsed = Number(value);
  if (value === "" || !Number.isFinite(parsed)) {
    throw new Error(`El valor de "${column}" no es válido en la línea ${lineNumber}.`);
  }
  return parsed;
}

function parseCsv(text) {
  const lines = text.split(/\r?\n/).filter((line) => line.trim() !== "");
  if (lines.length < 2) {
    throw new Error("El archivo CSV no contiene mediciones.");
  }

  const headers = lines[0].replace(/^\uFEFF/, "").split(",").map((header) => header.trim());
  const missingColumns = requiredColumns.filter((column) => !headers.includes(column));
  if (missingColumns.length > 0) {
    throw new Error(`Faltan columnas en el CSV: ${missingColumns.join(", ")}.`);
  }

  return lines.slice(1).map((line, index) => {
    const values = line.split(",").map((value) => value.trim());
    const lineNumber = index + 2;
    if (values.length !== headers.length) {
      throw new Error(`La línea ${lineNumber} tiene un número de campos inesperado.`);
    }

    const record = Object.fromEntries(headers.map((header, i) => [header, values[i]]));
    return {
      hora: record.hora,
      nom: record.nom,
      temperatura: parseNumber(record.temperatura, "temperatura", lineNumber),
      co2: parseNumber(record.co2, "co2", lineNumber),
      purificador_co2: parseNumber(record.purificador_co2, "purificador_co2", lineNumber),
    };
  });
}

function timeInMinutes(time) {
  const match = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
  if (!match) {
    throw new Error(`La hora "${time}" no tiene el formato HH:MM.`);
  }
  return Number(match[1]) * 60 + Number(match[2]);
}

function latestRoomReading(records) {
  return records
    .filter((record) => record.nom === ROOM_ID)
    .reduce((latest, record) => {
      if (!latest || timeInMinutes(record.hora) > timeInMinutes(latest.hora)) {
        return record;
      }
      return latest;
    }, null);
}

function renderReading(reading) {
  if (!reading) {
    throw new Error(`No se encontraron mediciones para el aula ${ROOM_ID}.`);
  }
  if (![0, 1].includes(reading.purificador_co2)) {
    throw new Error("El estado del purificador debe ser 0 o 1.");
  }

  const isCo2Alert = reading.co2 > CO2_LIMIT;
  elements.temperature.textContent = temperatureFormat.format(reading.temperatura);
  elements.co2.textContent = numberFormat.format(reading.co2);
  elements.purifier.textContent = reading.purificador_co2 === 1 ? "Encendido" : "Apagado";
  elements.co2Meter.style.width = `${Math.min((reading.co2 / CO2_LIMIT) * 100, 100)}%`;
  elements.co2MeterTrack.setAttribute(
    "aria-label",
    `CO₂: ${numberFormat.format(reading.co2)} ppm. Umbral: ${numberFormat.format(CO2_LIMIT)} ppm.`,
  );
  elements.co2Distance.textContent = isCo2Alert
    ? `Supera el umbral por ${numberFormat.format(reading.co2 - CO2_LIMIT)} ppm`
    : reading.co2 === CO2_LIMIT
      ? "En el umbral configurado"
      : `${numberFormat.format(CO2_LIMIT - reading.co2)} ppm por debajo del umbral`;
  elements.readingTime.textContent = `Última lectura · ${reading.hora}`;
  elements.overallStatus.textContent = isCo2Alert
    ? `CO₂ por encima del límite de ${numberFormat.format(CO2_LIMIT)} ppm`
    : "CO₂ dentro del límite configurado";
  elements.co2Status.textContent = isCo2Alert ? "Supera el límite" : "Dentro del límite";
  elements.statusPanel.classList.toggle("is-alert", isCo2Alert);
  elements.co2Card.classList.toggle("is-alert", isCo2Alert);
  elements.error.hidden = true;
  elements.error.textContent = "";
}

async function loadReadings() {
  elements.refreshButton.disabled = true;
  elements.refreshButton.setAttribute("aria-busy", "true");
  elements.error.hidden = true;

  try {
    const response = await fetch(CSV_URL, { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`No se pudo cargar el CSV (HTTP ${response.status}).`);
    }
    const records = parseCsv(await response.text());
    renderReading(latestRoomReading(records));
  } catch (error) {
    elements.error.textContent = `No se pudieron cargar las lecturas: ${error.message}`;
    elements.error.hidden = false;
    elements.overallStatus.textContent = "No se pudieron cargar los datos";
  } finally {
    elements.refreshButton.disabled = false;
    elements.refreshButton.removeAttribute("aria-busy");
  }
}

elements.refreshButton.addEventListener("click", loadReadings);
loadReadings();
