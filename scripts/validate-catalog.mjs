import { readFile } from "node:fs/promises";

const requiredTextFields = [
  "id", "brand", "name", "reference", "currency", "sizeLabel",
  "size", "winding", "caseMaterial", "strap", "illustration", "source",
];

const file = new URL("../data/watches.json", import.meta.url);
const errors = [];

try {
  const watches = JSON.parse(await readFile(file, "utf8"));
  if (!Array.isArray(watches) || watches.length === 0) {
    throw new Error("Каталог должен содержать непустой массив моделей.");
  }

  const seenIds = new Set();
  for (const [index, watch] of watches.entries()) {
    const item = `Запись ${index + 1}`;
    if (!watch || typeof watch !== "object" || Array.isArray(watch)) {
      errors.push(`${item} должна быть объектом.`);
      continue;
    }

    for (const field of requiredTextFields) {
      if (typeof watch[field] !== "string" || watch[field].trim() === "") {
        errors.push(`${item}: заполните поле ${field}.`);
      }
    }

    if (typeof watch.id === "string") {
      if (seenIds.has(watch.id)) {
        errors.push(`${item}: повторяющийся ID ${watch.id}.`);
      }
      seenIds.add(watch.id);
    }

    if (!Number.isSafeInteger(watch.price) || watch.price <= 0) {
      errors.push(`${item}: цена должна быть положительным целым числом.`);
    }
    if (watch.currency !== "BYN") {
      errors.push(`${item}: валюта должна быть BYN.`);
    }
  }

  if (errors.length > 0) {
    console.error(errors.join("\n"));
    process.exitCode = 1;
  } else {
    console.log(`Каталог прошёл проверку. Моделей: ${watches.length}.`);
  }
} catch (error) {
  console.error(`Ошибка чтения каталога: ${error.message}`);
  process.exitCode = 1;
}
