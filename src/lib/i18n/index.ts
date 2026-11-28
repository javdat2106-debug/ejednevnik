import { ru, type Dict } from "./ru";

// Добавление языка: создайте файл uz.ts/en.ts/tr.ts с тем же типом Dict и зарегистрируйте здесь.
const dictionaries: Record<string, Dict> = { ru };

export function getDict(lang: string): Dict {
  return dictionaries[lang] ?? ru;
}
export { type Dict };
