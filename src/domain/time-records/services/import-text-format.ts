import type { TimeRecord } from '../models/time-record.model';

/** Separa campos/líneas sin cortar las descripciones entre comillas JSON. */
function splitOutsideQuotes(text: string, separators: string): string[] {
  const result: string[] = [];
  let start = 0;
  let quoted = false;
  let escaped = false;
  let fieldStart = true;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quoted) {
      if (escaped) escaped = false;
      else if (char === '\\') escaped = true;
      else if (char === '"') quoted = false;
      continue;
    }
    if (char === '"' && fieldStart) {
      quoted = true;
      fieldStart = false;
    } else if (separators.includes(char)) {
      result.push(text.slice(start, index));
      start = index + 1;
      fieldStart = true;
    } else if ('|;\n'.includes(char)) {
      fieldStart = true;
    } else if (char.trim()) {
      fieldStart = false;
    }
  }
  if (quoted) throw new Error('Cierra las comillas de la descripción.');
  result.push(text.slice(start));
  return result;
}

export const importTextLines = (text: string): string[] =>
  splitOutsideQuotes(text.trim(), ';\n').filter((line) => line.trim());

export function importTextFields(text: string): string[] {
  return splitOutsideQuotes(text, '|').map((field) => {
    const value = field.trim();
    if (!value.startsWith('"')) return value;
    const decoded: unknown = JSON.parse(value);
    if (typeof decoded !== 'string') throw new Error('Usa texto entre comillas para la descripción.');
    return decoded;
  });
}

/** Solo fechas, horarios y descripciones: las asignaciones se eligen de nuevo al procesar. */
export function recordsToImportText(records: readonly TimeRecord[]): string {
  const lines: string[] = [];
  let previousDate = '';
  const clock = (value: string) => {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) throw new Error('Corrige los horarios antes de volver al texto.');
    const [hour, minute] = value.split(':');
    return `${Number(hour) % 12 || 12}:${minute}${Number(hour) < 12 ? 'AM' : 'PM'}`;
  };
  for (const record of records) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(record.fecha)) throw new Error('Corrige las fechas antes de volver al texto.');
    if (record.fecha !== previousDate) {
      if (lines.length) lines.push('');
      lines.push(record.fecha.split('-').reverse().join('/'));
      previousDate = record.fecha;
    }
    const description = /[|;\r\n]/.test(record.desc) || record.desc.startsWith('"') || record.desc !== record.desc.trim()
      ? JSON.stringify(record.desc)
      : record.desc;
    lines.push(`${clock(record.horaIni)}-${clock(record.horaFin)} | ${description}`);
  }
  return lines.join('\n');
}
