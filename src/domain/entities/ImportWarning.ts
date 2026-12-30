/**
 * Un point à vérifier après la lecture d'un document. Le domaine dit ce qui
 * s'est passé ; l'interface le rédige dans la langue choisie.
 */
export type ImportWarning =
  | { code: "outOfList"; name: string; printed: string }
  | { code: "unreadableValue"; labKey: string; rawValue: string }
  | { code: "missingUnit"; labKey: string; unit: string }
  | { code: "unconvertibleUnit"; labKey: string; rawUnit: string; unit: string }
  | { code: "comparator"; labKey: string; rawValue: string; value: number }
  | { code: "conflict"; labKey: string; first: string; second: string }
  | { code: "unreadableDate"; rawDate: string }
  | { code: "missingDate" };
