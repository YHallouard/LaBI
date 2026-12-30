/**
 * Entrée et sortie du modèle « une passe sur les mots ». Portage de
 * `bio-ocr` : `ocr_eval/pointing.py`, `lab_schema/words.py`,
 * `ocr_eval/slots.py` (`read_result`) et `ocr_eval/structure.py`
 * (`canonical_unit`, `fold`, `split_reference`). Toute différence avec le
 * Python fait lire au modèle autre chose que ce qu'il a appris.
 */
import type { PageWord, PageWords } from "../../ports/services/TextExtractor";
import type { OnePassSlotResult } from "../../ports/services/OnePassEngine";

export const MAX_CHARS = 24;
const CHAR_VOCAB = 1024;
export const WORD_PASS_FIELDS = [
  "name",
  "value",
  "unit",
  "reference",
  "previous",
  "previous_date",
] as const;
const VALUE_FIELD = 1;
const UNIT_FIELD = 2;
const NAME_LENGTH = 32;

/** `meta.json` livré avec le modèle. */
export interface WordPassMeta {
  kind: "word_pass";
  fields: string[];
  max_words: number;
  threshold: number;
  schema: { analytes: string[]; extra: number; document_date: boolean };
  units: {
    known: Record<string, string>;
    folded: Record<string, string>;
  };
}

export function parseWordPassMeta(json: string): WordPassMeta {
  const meta = JSON.parse(json) as WordPassMeta;
  if (
    meta.kind !== "word_pass" ||
    meta.fields.join() !== WORD_PASS_FIELDS.join()
  ) {
    throw new Error("This reading model is not supported by this app version");
  }
  return meta;
}

const NUMBER_PREFIX = /^[<>≤≥]?\d+(?:[.,]\d+)?/;
const UNIT =
  /^(?:%|fl|pg|(?:x?\s*10[*^]\d+|[\p{L}\p{No}\p{Nl}]+)(?:\/[\p{L}\p{N}_,]+)+)$/iu;

/** Le mot coupé en morceaux, boîtes au prorata des caractères. */
function cut(word: PageWord, parts: string[]): PageWord[] {
  const step = (word.x1 - word.x0) / Math.max([...word.text].length, 1);
  let at = 0;
  return parts.map((text) => {
    const length = [...text].length;
    const piece = {
      ...word,
      text,
      x0: word.x0 + at * step,
      x1: word.x0 + (at + length) * step,
    };
    at += length;
    return piece;
  });
}

/** « 1,02g/L » → « 1,02 » et « g/L ». */
function unglued(word: PageWord): PageWord[] {
  const start = NUMBER_PREFIX.exec(word.text)?.[0];
  if (start === undefined) return [word];
  const rest = word.text.slice(start.length);
  return UNIT.test(rest) ? cut(word, [start, rest]) : [word];
}

/** Plus de la moitié de la largeur et de la hauteur du plus petit des deux. */
function overlaps(a: PageWord, b: PageWord): boolean {
  const width = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
  const height = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
  return (
    width > Math.min(a.x1 - a.x0, b.x1 - b.x0) / 2 &&
    height > Math.min(a.y1 - a.y0, b.y1 - b.y0) / 2
  );
}

/** Certains PDF dessinent deux fois le même mot : on n'en lit qu'un. */
function once(words: PageWord[]): PageWord[] {
  const kept = new Map<string, PageWord[]>();
  return words.filter((word) => {
    const same = kept.get(word.text) ?? [];
    if (same.some((other) => overlaps(word, other))) return false;
    kept.set(word.text, [...same, word]);
    return true;
  });
}

function linesOf(words: PageWord[]): PageWord[][] {
  const lines: PageWord[][] = [];
  const sorted = [...words].sort((a, b) => a.y0 + a.y1 - (b.y0 + b.y1));
  for (const word of sorted) {
    const line = lines
      .slice(-4)
      .reverse()
      .find(([first]) => {
        const middle = (word.y0 + word.y1) / 2;
        const firstMiddle = (first.y0 + first.y1) / 2;
        return (
          (first.y0 <= middle && middle <= first.y1) ||
          (word.y0 <= firstMiddle && firstMiddle <= word.y1)
        );
      });
    if (line) line.push(word);
    else lines.push([word]);
  }
  return lines;
}

/** Les mots d'un lecteur, dans l'ordre de lecture attendu par le modèle. */
export function orderWords(words: PageWord[]): PageWord[] {
  const pieces = once(words.filter((w) => w.text.trim() !== "")).flatMap(
    unglued
  );
  return linesOf(pieces).flatMap((line) => line.sort((a, b) => a.x0 - b.x0));
}

export interface ModelInput {
  /** (mots × MAX_CHARS) */
  chars: Int32Array;
  /** (mots × 5) */
  geometry: Float32Array;
}

export function encodeWords(
  words: PageWord[],
  page: Pick<PageWords, "width" | "height">
): ModelInput {
  const chars = new Int32Array(words.length * MAX_CHARS);
  const geometry = new Float32Array(words.length * 5);
  words.forEach((word, i) => {
    [...word.text].slice(0, MAX_CHARS).forEach((char, j) => {
      const id = (char.codePointAt(0) as number) + 2;
      chars[i * MAX_CHARS + j] = id < CHAR_VOCAB ? id : 1;
    });
    geometry.set(
      [
        word.x0 / page.width,
        word.y0 / page.width,
        word.x1 / page.width,
        word.y1 / page.width,
        word.y0 / page.height,
      ],
      i * 5
    );
  });
  return { chars, geometry };
}

export function unitKey(text: string): string {
  return text
    .normalize("NFKC")
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .replace(/μ/g, "µ")
    .replace(/ /g, "")
    .replace(/,/g, ".")
    .replace(/\*/g, "");
}

export function canonicalUnit(text: string, units: WordPassMeta["units"]) {
  const key = unitKey(text);
  return units.known[key] ?? units.folded[key.toLowerCase()] ?? text.trim();
}

export function fold(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function compact(text: string): string {
  return text
    .replace(/\s+/g, "")
    .replace(/\*/g, "")
    .replace(/≤/g, "<")
    .replace(/≥/g, ">")
    .replace(/[−–]/g, "-");
}

const NUM = "[+-]?\\d+(?:[.,]\\d+)?";
const RANGE = new RegExp(`^\\(?(${NUM})(?:-|–|—|−|‐|‑|à|a|to)(${NUM})\\)?$`);
const BELOW = new RegExp(
  `^\\(?(?:<|≤|inf\\.?(?:érieur(?:e)?)?(?:à)?|max\\.?)(${NUM})\\)?$`
);
const ABOVE = new RegExp(
  `^\\(?(?:>|≥|sup\\.?(?:érieur(?:e)?)?(?:à)?|min\\.?)(${NUM})\\)?$`
);

function splitReference(text: string): [string, string] {
  const t = text.replace(/[\s*]+/g, "").toLowerCase();
  const range = RANGE.exec(t);
  if (range) return [range[1], range[2]];
  const below = BELOW.exec(t);
  if (below) return ["", below[1]];
  const above = ABOVE.exec(t);
  return above ? [above[1], ""] : ["", ""];
}

export function printedDate(text: string): string {
  const found = /(?<!\d)(\d{2}[/-]\d{2}[/-]\d{4}|\d{4}-\d{2}-\d{2})(?!\d)/.exec(
    compact(text)
  );
  return found ? found[1] : "";
}

/** Sorties du modèle pour une page : (jetons) et (jetons × champs × mots). */
export interface ModelOutput {
  present: ArrayLike<number>;
  points: ArrayLike<number>;
}

/**
 * Les mots montrés par un jeton pour un champ. À défaut d'un mot sûr, le plus
 * probable, sauf si « aucun mot » l'est davantage que tous les mots réunis ;
 * un résultat rendu a toujours une valeur.
 */
function shownWords(
  points: ArrayLike<number>,
  from: number,
  count: number,
  isValue: boolean
): number[] {
  const shown: number[] = [];
  let best = 0;
  let odds = 0;
  for (let w = 0; w < count; w++) {
    const score = points[from + w];
    if (score > 0) shown.push(w);
    if (score > points[from + best]) best = w;
    odds += Math.exp(score);
  }
  if (shown.length > 0) return shown;
  return !isValue && odds < 1 ? [] : [best];
}

const sigmoid = (logit: number): number => 1 / (1 + Math.exp(-logit));

/** Le choix le moins sûr d'un champ : un mot montré, ou un mot laissé de côté. */
function weakestChoice(
  points: ArrayLike<number>,
  from: number,
  count: number,
  shown: number[]
): number {
  let weakest = 1;
  for (let w = 0; w < count; w++) {
    const score = points[from + w];
    weakest = Math.min(weakest, sigmoid(shown.includes(w) ? score : -score));
  }
  return weakest;
}

export function decodePage(
  words: PageWord[],
  output: ModelOutput,
  meta: WordPassMeta
): { results: OnePassSlotResult[]; documentDate: string | null } {
  const { analytes, extra, document_date } = meta.schema;
  const fieldCount = WORD_PASS_FIELDS.length;
  const isPresent = (token: number) =>
    sigmoid(output.present[token]) > meta.threshold;
  const start = (token: number, field: number) =>
    (token * fieldCount + field) * words.length;
  const shown = (token: number, field: number) =>
    shownWords(
      output.points,
      start(token, field),
      words.length,
      field === VALUE_FIELD
    );
  const text = (token: number, field: number) =>
    shown(token, field)
      .map((w) => words[w].text)
      .join(" ");
  const choiceScore = (token: number, field: number) =>
    weakestChoice(
      output.points,
      start(token, field),
      words.length,
      shown(token, field)
    );

  const results: OnePassSlotResult[] = [];
  const size = analytes.length + extra;
  for (let slot = 0; slot < size; slot++) {
    if (!isPresent(slot)) continue;
    const [name, value, unit, reference, previous, previousDate] =
      WORD_PASS_FIELDS.map((_, field) => text(slot, field));
    const analyteId = slot < analytes.length ? analytes[slot] : null;
    const [low, high] = splitReference(reference);
    results.push({
      analyteId,
      name: analyteId ? "" : fold(name).slice(0, NAME_LENGTH).trim(),
      value: compact(value),
      unit: unit.trim() ? canonicalUnit(unit, meta.units) : "",
      low,
      high,
      previous: compact(previous),
      previousDate: compact(previous) ? compact(previousDate) : "",
      score: Math.min(
        sigmoid(output.present[slot]),
        choiceScore(slot, VALUE_FIELD),
        choiceScore(slot, UNIT_FIELD)
      ),
    });
  }

  const documentDate =
    document_date && isPresent(size)
      ? printedDate(text(size, VALUE_FIELD)) || null
      : null;
  return { results, documentDate };
}
