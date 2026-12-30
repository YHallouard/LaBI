/**
 * Correspondance entre le modèle « une passe sur les mots » (dépôt `bio-ocr`,
 * catalogue `extended`) et les clés de `LAB_VALUE_KEYS`.
 *
 * Les analyses du modèle absentes de cette table sont hors périmètre de l'app :
 * elles sont signalées en avertissement, jamais stockées. La clé « Score de
 * fibrose hépatique » n'a pas d'équivalent modèle : c'est un score calculé
 * dans l'app.
 */

export const ONE_PASS_ANALYTE_TO_LAB_KEY: Record<string, string> = {
  // Hématologie
  hemoglobin: "Hémoglobine",
  hematocrit: "Hématocrite",
  rbc: "Hématies",
  wbc: "Leucocytes",
  platelets: "Plaquettes",
  mcv: "VGM",
  mch: "TCMH",
  mchc: "CCMH",
  neut: "Polynucléaires neutrophiles",
  eos: "Polynucléaires éosinophiles",
  baso: "Polynucléaires basophiles",
  lymph: "Lymphocytes",
  mono: "Monocytes",
  // Biochimie & enzymologie
  ast: "Transaminases TGO",
  alt: "Transaminases TGP",
  crp: "Protéine C Reactive",
  ferritin: "Ferritine",
  // Vitamines
  b9: "Vitamine B9",
  b12: "Vitamine B12",
  // Autres marqueurs
  glucose: "Glycémie",
  hba1c: "Hémoglobine Glyquée",
  hdl: "Cholestérol HDL",
  ldl: "Cholestérol LDL",
  triglycerides: "Triglycérides",
  ggt: "Gamma GT",
  tsh: "TSH",
};

/**
 * Facteurs de conversion depuis l'unité canonique du modèle (après
 * `canonicalizeUnit`) vers l'unité attendue par l'app (`LAB_VALUE_UNITS`).
 * Clé externe : clé de l'app ; clé interne : unité canonique du modèle.
 *
 * Les unités équivalentes après canonicalisation (G/L → giga/L, fL → fl,
 * UI/L → U/L, µg/L quelle que soit la variante unicode) n'ont pas besoin
 * d'entrée ici : le facteur vaut 1.
 *
 * Facteurs (mass molaires usuelles) :
 * - glucose 180,16 g/mol      : 1 mmol/L = 0,18 g/L
 * - cholestérol 386,65 g/mol  : 1 mmol/L = 0,3867 g/L
 * - triglycérides 885,4 g/mol : 1 mmol/L = 0,0886 g/L
 * - folates 441,4 g/mol       : 1 nmol/L = 0,4414 ng/mL
 * - vitamine B12 1355,4 g/mol : 1 pmol/L = 1,3554 pg/mL
 * - CCMH : le pourcentage et les g/dL sont numériquement identiques
 *   (MCHC % = Hb/Ht × 100 = MCHC g/dL).
 */
export const ONE_PASS_UNIT_CONVERSIONS: Record<
  string,
  Record<string, number>
> = {
  CCMH: { "%": 1 },
  "Protéine C Reactive": { "mg/dL": 10 },
  Hémoglobine: { "g/L": 0.1 },
  Glycémie: { "mmol/L": 0.18 },
  "Cholestérol HDL": { "mmol/L": 0.3867 },
  "Cholestérol LDL": { "mmol/L": 0.3867 },
  Triglycérides: { "mmol/L": 0.0886 },
  "Vitamine B9": { "nmol/L": 0.4414, "µg/L": 1 },
  "Vitamine B12": { "pmol/L": 1.3554, "ng/L": 1 },
};
