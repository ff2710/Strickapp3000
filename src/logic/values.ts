import type { Scalar, Value } from "../schema";

/** Zerlegt eine Zahlenreihe wie "84 (88) 88 (96)". Klammern sind nur Optik. */
export function splitSeries(series: string): string[] {
  return series.replace(/[()]/g, " ").split(/\s+/).filter(Boolean);
}

/** Gibt an, was an einem Wert nicht zu den Größen passt, oder null, wenn alles passt. */
export function valueProblem(value: Value, sizes: string[]): string | null {
  if (typeof value === "string") {
    const parts = splitSeries(value);
    const count = parts.length;
    // "56/60/64" oder "56, 60" ist keine Reihe mit Leerzeichen. "22-25" und "3,5" bleiben erlaubt.
    const wrongSeparator =
      sizes.length > 1 &&
      parts.some((part) => /[,;]$/.test(part) || /^\d+([/;-]\d+){2,}$|^\d+(,\d+){2,}$/.test(part));
    if (wrongSeparator) return "Werte bitte nur mit Leerzeichen trennen";
    if (count === 1 || count === sizes.length) return null;
    return `${count} Werte gefunden, ${sizes.length} erwartet`;
  }
  if (value !== null && typeof value === "object") {
    const missing = sizes.filter((size) => !(size in value));
    if (missing.length > 0) return `Größe ${missing.join(", ")} fehlt`;
    const unknown = Object.keys(value).filter((key) => !sizes.includes(key));
    if (unknown.length > 0) return `unbekannte Größe ${unknown.join(", ")}`;
  }
  return null;
}

/** Der Wert für eine Größe. Setzt voraus, dass valueProblem() nichts meldet. */
export function valueForSize(value: Value, sizes: string[], size: string): Scalar {
  if (typeof value === "string") {
    const parts = splitSeries(value);
    return parts.length === 1 ? parts[0] : (parts[sizes.indexOf(size)] ?? null);
  }
  if (value !== null && typeof value === "object") return value[size] ?? null;
  return value;
}

/** Zahl aus einem Wert, auch mit Komma ("3,5"). NaN, wenn es keine Zahl ist. null zählt als 0. */
export function toNumber(scalar: Scalar): number {
  if (scalar === null) return 0;
  if (typeof scalar === "number") return scalar;
  return scalar.trim() === "" ? NaN : Number(scalar.replace(",", "."));
}

export function isWholeNumber(scalar: Scalar): boolean {
  const n = toNumber(scalar);
  return Number.isInteger(n) && n >= 0;
}
