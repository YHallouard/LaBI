/**
 * Normalisation des résultats bruts du modèle « une passe » vers les clés
 * et unités de l'app.
 *
 * Le modèle rend des textes tels qu'imprimés (« 4,91 », « < 5 », unité
 * canonique du catalogue) ; l'app attend des nombres avec l'unité de
 * `LAB_VALUE_UNITS`. Ici : lecture des valeurs et des dates, conversion
 * d'unités, correspondance des identifiants, fusion multi-pages.
 *
 * Tout ce qui est incertain est signalé (`confidence`, `warnings`) pour
 * l'écran de vérification : comparateurs (« < 5 »), unité non imprimée,
 * unité non convertible, valeur illisible, doublons contradictoires.
 */

import {
  OnePassPageResult,
  OnePassSlotResult,
} from "../../ports/services/OnePassEngine";
import type { ImportWarning } from "../entities/ImportWarning";
import {
  confidenceOf,
  lowered,
  ReadingConfidence,
} from "../entities/ReadingConfidence";
import { LAB_VALUE_UNITS } from "../../config/LabConfig";
import {
  ONE_PASS_ANALYTE_TO_LAB_KEY,
  ONE_PASS_UNIT_CONVERSIONS,
} from "../../config/OnePassConfig";

export type ValueComparator = "<" | ">" | null;

export interface ParsedModelValue {
  value: number | null;
  comparator: ValueComparator;
}

/** Une valeur normalisée, prête pour `OcrResult` / `BiologicalAnalysis`. */
export interface NormalizedEntry {
  labKey: string;
  value: number;
  /** Unité de l'app (`LAB_VALUE_UNITS[labKey]`). */
  unit: string;
  comparator: ValueComparator;
  /** Textes bruts du modèle, pour l'affichage et la détection de doublons. */
  rawValue: string;
  rawUnit: string;
}

export interface FusedOnePassResult {
  entries: NormalizedEntry[];
  /** Date du prélèvement brute (première page qui en porte une), non parsée. */
  documentDate: string | null;
  /** Confiance de lecture, par clé d'app. */
  confidence: Record<string, ReadingConfidence>;
  warnings: ImportWarning[];
}

const MICRO_SIGN = "µ"; // µ
const GREEK_MU = "μ"; // μ
const CANONICAL_MICRO_UNIT = `${MICRO_SIGN}g/L`;

const UNIT_ALIASES: Record<string, string> = {
  "G/L": "giga/L",
  "10^9/L": "giga/L",
  "10*9/L": "giga/L",
  fL: "fl",
  "UI/L": "U/L",
  "UI/l": "U/L",
  [`${MICRO_SIGN}g/L`]: CANONICAL_MICRO_UNIT,
  [`${GREEK_MU}g/L`]: CANONICAL_MICRO_UNIT,
  [`${MICRO_SIGN}g/l`]: CANONICAL_MICRO_UNIT,
  [`${GREEK_MU}g/l`]: CANONICAL_MICRO_UNIT,
  "ug/L": CANONICAL_MICRO_UNIT,
  "ug/l": CANONICAL_MICRO_UNIT,
};

/**
 * Forme canonique d'une unité, pour comparer l'unité du modèle à celle de
 * l'app : variantes unicode du micro, « G/L » (giga) vs « g/L » (gramme),
 * « fL »/« fl », « UI/L »/« U/L », « l » minuscule final = litre.
 * La casse est sinon préservée : « G/L » ne doit jamais rejoindre « g/L ».
 */
export function canonicalizeUnit(unit: string): string {
  const trimmed = unit.trim();
  if (trimmed === "") return "";
  const aliased = UNIT_ALIASES[trimmed] ?? trimmed;
  return aliased.replace(/\/l$/, "/L");
}

/**
 * Facteur de conversion de l'unité du modèle vers l'unité de l'app pour une
 * clé donnée. `null` si non convertible (refus avec avertissement).
 */
export function convertToAppUnit(
  labKey: string,
  modelUnit: string
): { factor: number; unit: string } | null {
  const appUnit = LAB_VALUE_UNITS[labKey] ?? "";
  const canonicalModel = canonicalizeUnit(modelUnit);
  if (canonicalModel === canonicalizeUnit(appUnit)) {
    return { factor: 1, unit: appUnit };
  }
  const factor = ONE_PASS_UNIT_CONVERSIONS[labKey]?.[canonicalModel];
  if (factor === undefined) return null;
  return { factor, unit: appUnit };
}

/**
 * Lit la valeur imprimée par le modèle : « 4,91 » → 4.91, « < 5 » → 5 avec
 * comparateur "<" (gardé à part, signalé comme douteux), « ≤ 3 » → 3 "<".
 * Vide ou illisible → `value: null`.
 */
export function parseModelValue(raw: string): ParsedModelValue {
  const compact = raw
    .replace(/\s+/g, "")
    .replace(/\*/g, "")
    .replace(/≤/g, "<")
    .replace(/≥/g, ">")
    .replace(/[−–]/g, "-");
  if (compact === "") return { value: null, comparator: null };

  let comparator: ValueComparator = null;
  let rest = compact;
  if (rest.startsWith("<")) {
    comparator = "<";
    rest = rest.slice(1);
  } else if (rest.startsWith(">")) {
    comparator = ">";
    rest = rest.slice(1);
  }

  const normalized = rest.replace(",", ".");
  if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(normalized)) {
    return { value: null, comparator };
  }
  const value = parseFloat(normalized);
  return { value: Number.isNaN(value) ? null : value, comparator };
}

/**
 * Lit la date du prélèvement telle que le modèle l'écrit : « 12/03/2024 »,
 * « 12-03-2024 » (jour/mois/année) ou « 2024-03-12 ». Date invalide
 * (31/02, mois 13, texte quelconque) → `null`.
 */
export function parseModelDate(raw: string | null): Date | null {
  if (raw === null) return null;
  const text = raw.trim();
  if (text === "") return null;

  let day: number;
  let month: number;
  let year: number;
  const fr = text.match(/^(\d{2})[/-](\d{2})[/-](\d{4})$/);
  const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (fr) {
    day = Number(fr[1]);
    month = Number(fr[2]);
    year = Number(fr[3]);
  } else if (iso) {
    year = Number(iso[1]);
    month = Number(iso[2]);
    day = Number(iso[3]);
  } else {
    return null;
  }

  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }
  return date;
}

const round6 = (value: number): number => Math.round(value * 1e6) / 1e6;

type SlotOutcome =
  | { kind: "empty" }
  | { kind: "unmapped"; warning: ImportWarning }
  | { kind: "skipped"; warning: ImportWarning }
  | {
      kind: "entry";
      entry: NormalizedEntry;
      confidence: ReadingConfidence;
      warnings: ImportWarning[];
    };

function normalizeSlot(slot: OnePassSlotResult): SlotOutcome {
  const labKey = slot.analyteId
    ? ONE_PASS_ANALYTE_TO_LAB_KEY[slot.analyteId]
    : undefined;

  if (slot.value.trim() === "") {
    return { kind: "empty" };
  }

  if (!labKey) {
    const name = slot.name || slot.analyteId || "?";
    const printed = `${slot.value} ${slot.unit}`.trim();
    return {
      kind: "unmapped",
      warning: { code: "outOfList", name, printed },
    };
  }

  const parsed = parseModelValue(slot.value);
  if (parsed.value === null) {
    return {
      kind: "skipped",
      warning: { code: "unreadableValue", labKey, rawValue: slot.value },
    };
  }

  const appUnit = LAB_VALUE_UNITS[labKey] ?? "";
  let factor = 1;
  let unit = appUnit;
  let confidence = confidenceOf(slot.score);
  const warnings: ImportWarning[] = [];

  const rawUnit = slot.unit.trim();
  if (rawUnit === "") {
    confidence = lowered(confidence);
    warnings.push({ code: "missingUnit", labKey, unit: appUnit });
  } else {
    const conversion = convertToAppUnit(labKey, rawUnit);
    if (!conversion) {
      return {
        kind: "skipped",
        warning: {
          code: "unconvertibleUnit",
          labKey,
          rawUnit,
          unit: appUnit,
        },
      };
    }
    factor = conversion.factor;
    unit = conversion.unit;
  }

  const value = round6(parsed.value * factor);
  if (parsed.comparator) {
    confidence = lowered(confidence);
    warnings.push({
      code: "comparator",
      labKey,
      rawValue: slot.value,
      value,
    });
  }

  return {
    kind: "entry",
    entry: {
      labKey,
      value,
      unit,
      comparator: parsed.comparator,
      rawValue: slot.value,
      rawUnit: slot.unit,
    },
    confidence,
    warnings,
  };
}

/**
 * Fusionne les pages d'un document : une entrée par clé d'app (première
 * occurrence gagnante, doublon contradictoire signalé), première date de
 * prélèvement non vide, analyses hors liste conservées en avertissement
 * pour affichage (jamais stockées).
 */
export function fuseOnePassPages(
  pages: OnePassPageResult[]
): FusedOnePassResult {
  const entries: NormalizedEntry[] = [];
  const seen = new Map<string, NormalizedEntry>();
  const confidence: Record<string, ReadingConfidence> = {};
  const warnings: ImportWarning[] = [];
  let documentDate: string | null = null;

  for (const page of pages) {
    if (documentDate === null && page.documentDate) {
      documentDate = page.documentDate;
    }
    for (const slot of page.results) {
      const outcome = normalizeSlot(slot);
      if (outcome.kind === "empty") continue;
      if (outcome.kind === "unmapped" || outcome.kind === "skipped") {
        warnings.push(outcome.warning);
        continue;
      }

      const { entry } = outcome;
      const existing = seen.get(entry.labKey);
      if (existing) {
        if (
          existing.value !== entry.value ||
          existing.comparator !== entry.comparator ||
          canonicalizeUnit(existing.rawUnit) !== canonicalizeUnit(entry.rawUnit)
        ) {
          warnings.push({
            code: "conflict",
            labKey: entry.labKey,
            first: `${existing.rawValue} ${existing.rawUnit}`,
            second: `${entry.rawValue} ${entry.rawUnit}`,
          });
          confidence[entry.labKey] = lowered(confidence[entry.labKey]);
        }
        continue;
      }

      seen.set(entry.labKey, entry);
      entries.push(entry);
      confidence[entry.labKey] = outcome.confidence;
      warnings.push(...outcome.warnings);
    }
  }

  return {
    entries,
    documentDate,
    confidence,
    warnings,
  };
}
