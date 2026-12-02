export type LayerId = 'A' | 'B' | 'C';

/**
 * Parses a decimal string accepting both Azerbaijani comma (",") and dot (".").
 */
export function parseDecimalInput(raw: string): number | null {
  const trimmed = raw.trim().replace(/\s+/g, '');
  if (!trimmed) return null;
  const normalized = trimmed.replace(',', '.');
  if (!/^-?\d+(\.\d+)?$/.test(normalized)) return null;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

/**
 * Formats a number using Azerbaijani decimal comma notation.
 */
export function formatAzNumber(value: number, fixedDecimals?: number): string {
  const str =
    typeof fixedDecimals === 'number'
      ? value.toFixed(fixedDecimals)
      : Number(value.toFixed(4)).toString();
  return str.replace('.', ',');
}

/**
 * ρ = m / V (q/sm³)
 */
export function calculateDensity(massGrams: number, volumeCm3: number): number {
  if (volumeCm3 <= 0) {
    throw new Error('Həcm sıfırdan böyük olmalıdır');
  }
  return Number((massGrams / volumeCm3).toFixed(4));
}

/**
 * m = ρ · V (q)
 */
export function calculateMass(densityGPerCm3: number, volumeCm3: number): number {
  return Number((densityGPerCm3 * volumeCm3).toFixed(4));
}

/**
 * V = m / ρ (sm³)
 */
export function calculateVolume(massGrams: number, densityGPerCm3: number): number {
  if (densityGPerCm3 <= 0) {
    throw new Error('Sıxlıq sıfırdan böyük olmalıdır');
  }
  return Number((massGrams / densityGPerCm3).toFixed(4));
}

/**
 * V = V₂ − V₁ (ml = sm³)
 */
export function calculateDisplacedVolume(v1Ml: number, v2Ml: number): number {
  return Number(Math.max(0, v2Ml - v1Ml).toFixed(4));
}

/**
 * V = a · b · c (sm³)
 */
export function calculateCuboidVolume(a: number, b: number, c: number): number {
  return Number((a * b * c).toFixed(4));
}

/**
 * Checks whether a student's raw text input matches the expected numerical value.
 */
export function isAnswerCorrect(
  rawInput: string,
  expected: number,
  tolerance = 0.02
): boolean {
  const parsed = parseDecimalInput(rawInput);
  if (parsed === null) return false;
  return Math.abs(parsed - expected) <= tolerance;
}

/**
 * Checks whether the liquid layers from top to bottom match ['C', 'A', 'B'].
 */
export function checkLayerOrder(layersTopToBottom: readonly LayerId[]): boolean {
  return (
    layersTopToBottom.length === 3 &&
    layersTopToBottom[0] === 'C' &&
    layersTopToBottom[1] === 'A' &&
    layersTopToBottom[2] === 'B'
  );
}

export const CORRECT_INEQUALITY_ID = 'B>A>C';

export function checkInequalityAnswer(selectedId: string | null): boolean {
  return selectedId === CORRECT_INEQUALITY_ID;
}

/**
 * Awards 10 base points + 5 bonus points if solved without viewing the hint.
 */
export function calculateProblemPoints(usedHint: boolean): {
  base: number;
  bonus: number;
  total: number;
} {
  const base = 10;
  const bonus = usedHint ? 0 : 5;
  return { base, bonus, total: base + bonus };
}

/**
 * Moves an item up or down inside a 3-layer liquid stack.
 */
export function moveLayer(
  layers: readonly LayerId[],
  index: number,
  direction: -1 | 1
): LayerId[] {
  const targetIndex = index + direction;
  if (targetIndex < 0 || targetIndex >= layers.length) return [...layers];
  const next = [...layers];
  const temp = next[index];
  next[index] = next[targetIndex];
  next[targetIndex] = temp;
  return next;
}
