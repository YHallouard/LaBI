import type {
  PageWords,
  TextExtractor,
} from "../../ports/services/TextExtractor";

type PageTextNativeModule = TextExtractor;

function resolveNativeModule(): PageTextNativeModule {
  // Require paresseux : l'import direct d'expo-modules-core casse Jest.
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const core = require("expo-modules-core") as {
    requireOptionalNativeModule: (name: string) => unknown;
  };
  const module = core.requireOptionalNativeModule("PageText");
  if (!module) {
    throw new Error(
      "Native module PageText is not available: build the app with " +
        "`expo run:ios` or `expo run:android`."
    );
  }
  return module as PageTextNativeModule;
}

/** Pont vers le module local `modules/page-text`. */
export class NativeTextExtractor implements TextExtractor {
  constructor(
    private readonly native: () => PageTextNativeModule = resolveNativeModule
  ) {}

  getPageCount(uri: string): Promise<number> {
    return this.native().getPageCount(uri);
  }

  extractPage(uri: string, pageIndex: number): Promise<PageWords> {
    return this.native().extractPage(uri, pageIndex);
  }
}
