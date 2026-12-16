import { readFile, stat } from "node:fs/promises";

const requiredTextFields = [
  "id", "brand", "name", "reference", "currency", "sizeLabel",
  "size", "winding", "caseMaterial", "strap", "illustration", "source",
];

const file = new URL("../data/watches.json", import.meta.url);
const errors = [];

function isHttpsAddress(value) {
  try {
    return typeof value === "string" && new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

function hasText(value) {
  return typeof value === "string" && value.trim().length > 0;
}

async function validatePhotos(watch, item) {
  if (!Array.isArray(watch.photoSources) || watch.photoSources.length === 0 ||
      watch.photoSources.some((source) => !hasText(source?.label) || !isHttpsAddress(source?.url))) {
    errors.push(`${item}: для фотографии нужна ссылка HTTPS на источник и подпись.`);
  }

  if (watch.photos === undefined) return;
  if (!Array.isArray(watch.photos) || watch.photos.length === 0) {
    errors.push(`${item}: поле photos должно содержать хотя бы одну фотографию.`);
    return;
  }

  for (const [index, photo] of watch.photos.entries()) {
    const caption = `${item}, фото ${index + 1}`;
    if (!photo || !["alt", "author", "license"].every((key) => hasText(photo[key])) ||
        !isHttpsAddress(photo.source) || !isHttpsAddress(photo.licenseUrl)) {
      errors.push(`${caption}: заполните описание, автора, источник и лицензию.`);
    }
    if (![photo?.width, photo?.height].every((value) => Number.isSafeInteger(value) && value > 0)) {
      errors.push(`${caption}: укажите положительные размеры.`);
    }
    if (typeof photo?.src !== "string" || !/^assets\/[a-z0-9][a-z0-9-]*\.(jpg|webp|avif|png)$/.test(photo.src)) {
      errors.push(`${caption}: путь должен указывать на изображение в assets/.`);
      continue;
    }
    const asset = await stat(new URL(`../${photo.src}`, import.meta.url)).catch(() => null);
    if (!asset?.isFile() || asset.size === 0) errors.push(`${caption}: файл ${photo.src} не найден или пуст.`);
  }
}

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
      if (!hasText(watch[field])) {
        errors.push(`${item}: заполните поле ${field}.`);
      }
    }

    if (typeof watch.id === "string") {
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(watch.id)) {
        errors.push(`${item}: ID должен состоять из строчных латинских букв, цифр и дефисов.`);
      }
      if (seenIds.has(watch.id)) {
        errors.push(`${item}: повторяющийся ID ${watch.id}.`);
      }
      seenIds.add(watch.id);
    }

    if (!Number.isSafeInteger(watch.price) || watch.price <= 0) {
      errors.push(`${item}: цена должна быть положительным целым числом.`);
    }
    if (!isHttpsAddress(watch.source)) {
      errors.push(`${item}: источник характеристик должен быть ссылкой HTTPS.`);
    }
    if (watch.currency !== "BYN") {
      errors.push(`${item}: валюта должна быть BYN.`);
    }
    await validatePhotos(watch, item);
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
