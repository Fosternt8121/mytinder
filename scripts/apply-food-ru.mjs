// Сшивает переводы (food-ru-order.ts, по порядку) с точными ключами из missing-food.json
// и генерирует src/data/food-ru.ts. Проверяет длину и наличие латиницы в переводах.
import { readFileSync, writeFileSync } from 'node:fs';

const titles = JSON.parse(readFileSync(new URL('../missing-food.json', import.meta.url), 'utf8'));
const orderSrc = readFileSync(new URL('../src/data/food-ru-order.ts', import.meta.url), 'utf8');

// Извлекаем массив строк из order-файла
const m = orderSrc.match(/FOOD_RU_ORDER = \[([\s\S]*?)\];/);
const translations = eval('[' + m[1] + ']');

if (titles.length !== translations.length) {
  console.error(`РАСХОЖДЕНИЕ: блюд ${titles.length}, переводов ${translations.length}`);
  process.exit(1);
}

// Проверка: латиница в русских переводах (допустимы только бренды)
const allowLatin = ['Grape-Nuts', 'Krispy Kreme'];
const suspicious = [];
translations.forEach((t, i) => {
  if (/[A-Za-z]/.test(t) && !allowLatin.some((a) => t.includes(a))) {
    suspicious.push(`${i}: ${titles[i]} -> ${t}`);
  }
});
if (suspicious.length) {
  console.error('ПОДОЗРИТЕЛЬНЫЕ ПЕРЕВОДЫ (латиница):');
  suspicious.forEach((s) => console.error('  ' + s));
  process.exit(1);
}

const lines = titles.map((t, i) => `  ${JSON.stringify(t)}: ${JSON.stringify(translations[i])},`);
const out = `/** Русские названия блюд TheMealDB (генерится scripts/apply-food-ru.mjs). */
export const FOOD_RU: Record<string, string> = {
${lines.join('\n')}
};
`;
writeFileSync(new URL('../src/data/food-ru.ts', import.meta.url), out);
console.log(`OK: food-ru.ts записан (${titles.length} блюд)`);