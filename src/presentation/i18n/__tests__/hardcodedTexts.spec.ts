import fs from "fs";
import path from "path";
import ts from "typescript";

/**
 * Aucun texte visible ne doit être écrit en dur dans l'interface : il passe
 * par `t`, défini dans `fr.ts` et `en.ts`.
 */
const ROOT = path.resolve(__dirname, "../../../..");

// Anciens écrans que l'app n'affiche plus.
const UNUSED_FILES = ["ManualImportModal.tsx", "AiImportScreen.tsx"];

// Identiques dans toutes les langues.
const ALLOWED = ["Héméa", "contact.hemea@gmail.com"];

/** Propriétés, JSX ou objet, dont la valeur s'affiche ou se fait lire. */
const TEXT_PROPS =
  /^(title|subtitle|label|hint|badge|message|subMessage|text|placeholder|headerTitle|tabBarLabel|errorMessage|accessibility(Label|Hint))$/;

/** Appels dont les arguments s'affichent. */
const TEXT_CALLS = /^(Alert\.alert|set\w*(Error|Message)|renderStatCard)$/;

const DISPLAYING_OPERATORS = [
  ts.SyntaxKind.BarBarToken,
  ts.SyntaxKind.QuestionQuestionToken,
  ts.SyntaxKind.AmpersandAmpersandToken,
  ts.SyntaxKind.PlusToken,
];

const isText = (value: string): boolean =>
  /\p{L}{2}/u.test(value.replace(/&\w+;/g, "")) &&
  !ALLOWED.includes(value.trim());

/** Textes en dur qu'une expression peut produire, sans entrer dans ses appels. */
const literalsOf = (node: ts.Node): string[] => {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    return [node.text];
  }
  if (ts.isTemplateExpression(node)) {
    return [
      [node.head.text, ...node.templateSpans.map((s) => s.literal.text)].join(
        " "
      ),
    ];
  }
  if (ts.isConditionalExpression(node)) {
    return [...literalsOf(node.whenTrue), ...literalsOf(node.whenFalse)];
  }
  if (ts.isBinaryExpression(node)) {
    // `a === "ios"` compare, `a || "Texte"` affiche.
    return DISPLAYING_OPERATORS.includes(node.operatorToken.kind)
      ? [...literalsOf(node.left), ...literalsOf(node.right)]
      : [];
  }
  if (ts.isParenthesizedExpression(node)) return literalsOf(node.expression);
  if (ts.isJsxExpression(node) && node.expression) {
    return literalsOf(node.expression);
  }
  return [];
};

const findHardcodedTexts = (fileName: string, source: string): string[] => {
  const file = ts.createSourceFile(
    fileName,
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX
  );
  const found: string[] = [];
  const check = (node: ts.Node, texts: string[]) => {
    const { line } = file.getLineAndCharacterOfPosition(node.getStart());
    texts
      .filter(isText)
      .forEach((text) =>
        found.push(
          `${fileName}:${line + 1} ${text.replace(/\s+/g, " ").trim()}`
        )
      );
  };

  const visit = (node: ts.Node): void => {
    if (ts.isJsxText(node)) {
      check(node, [node.text]);
    } else if (ts.isJsxExpression(node) && !ts.isJsxAttribute(node.parent)) {
      check(node, literalsOf(node));
    } else if (
      (ts.isJsxAttribute(node) || ts.isPropertyAssignment(node)) &&
      node.initializer &&
      TEXT_PROPS.test(node.name.getText())
    ) {
      check(node, literalsOf(node.initializer));
    } else if (
      ts.isCallExpression(node) &&
      TEXT_CALLS.test(node.expression.getText())
    ) {
      check(node, node.arguments.flatMap(literalsOf));
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return found;
};

const listScreens = (directory: string): string[] =>
  fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      return entry.name === "__tests__" ? [] : listScreens(full);
    }
    return entry.name.endsWith(".tsx") && !UNUSED_FILES.includes(entry.name)
      ? [full]
      : [];
  });

describe("hard-coded texts", () => {
  test.each([
    ["<Text>Save</Text>"],
    ['<Text>{saving ? "Saving" : t.common.save}</Text>'],
    ['<SearchBar placeholder="Search" />'],
    ["<Text>{`Hello ${name}`}</Text>"],
    ['Alert.alert(t.common.error, "It failed")'],
    ['const options = { headerTitle: "Settings" }'],
    ['setError("It failed")'],
  ])("are detected in %s", (source) => {
    expect(findHardcodedTexts("Sample.tsx", source)).toHaveLength(1);
  });

  test.each([
    ["<Text>{t.common.save}</Text>"],
    ['<Ionicons name="close" />'],
    ['<Text>{value.toFixed(1)} -{" "}{unit}</Text>'],
    ['navigation.navigate("HomeScreen")'],
    ['<View>{Platform.OS === "ios" && <Picker />}</View>'],
  ])("are not reported in %s", (source) => {
    expect(findHardcodedTexts("Sample.tsx", source)).toEqual([]);
  });

  test("are absent from the app", () => {
    const files = [
      path.join(ROOT, "App.tsx"),
      ...listScreens(path.join(ROOT, "src/presentation")),
    ];
    expect(files.length).toBeGreaterThan(30);

    expect(
      files.flatMap((file) =>
        findHardcodedTexts(
          path.relative(ROOT, file),
          fs.readFileSync(file, "utf8")
        )
      )
    ).toEqual([]);
  });
});
