#!/usr/bin/env node
/**
 * Le seul chemin de build, le même en local et en CI :
 *
 *   node scripts/build.js <ios|android> [--release] [--skip-tests]
 *
 * Outils vérifiés → dépendances du lockfile → tests → modèle épinglé →
 * dossier natif régénéré de zéro → compilation.
 * `--release` : Android produit un .aab et un .apk, signés avec ta clé si
 * ANDROID_KEYSTORE_PATH, ANDROID_KEYSTORE_PASSWORD, ANDROID_KEY_ALIAS et
 * ANDROID_KEY_PASSWORD sont définies (sinon clé de debug) ; iOS une archive
 * (variable APPLE_TEAM_ID). Une release sans modèle est refusée.
 */
const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const [platform, ...flags] = process.argv.slice(2);
const release = flags.includes("--release");

function fail(message) {
  console.error(`✗ ${message}`);
  process.exit(1);
}

function run(command, args, options = {}) {
  const shown = args.join(" ").replace(/(password)=\S+/g, "$1=***");
  console.log(`\n$ ${command} ${shown}`);
  execFileSync(command, args, { cwd: root, stdio: "inherit", ...options });
}

function output(command, args) {
  try {
    // `java -version` écrit sur stderr.
    return execFileSync("sh", ["-c", `${command} ${args} 2>&1`]).toString();
  } catch {
    return "";
  }
}

const read = (file) => fs.readFileSync(path.join(root, file), "utf8");

function checkToolchain() {
  const node = read(".nvmrc").trim();
  if (process.versions.node !== node) {
    fail(`Node ${node} required, found ${process.versions.node} (nvm use)`);
  }
  const { version } = JSON.parse(read("package.json"));
  if (JSON.parse(read("app.json")).expo.version !== version) {
    fail("app.json and package.json versions differ (npm run sync-version)");
  }
  if (platform === "android") {
    if (!/version "17\./.test(output("java", "-version"))) {
      fail("JDK 17 required (set JAVA_HOME)");
    }
    if (!process.env.ANDROID_HOME) fail("ANDROID_HOME is not set");
  } else {
    if (process.platform !== "darwin") fail("iOS builds need macOS");
    if (release && !process.env.APPLE_TEAM_ID) fail("APPLE_TEAM_ID is not set");
  }
}

/** Propriétés Gradle de signature ; vide sans clé. */
function signing() {
  const { env } = process;
  if (!env.ANDROID_KEYSTORE_PATH) {
    console.warn("No ANDROID_KEYSTORE_PATH: signing with the debug key");
    return [];
  }
  return Object.entries({
    "store.file": env.ANDROID_KEYSTORE_PATH,
    "store.password": env.ANDROID_KEYSTORE_PASSWORD,
    "key.alias": env.ANDROID_KEY_ALIAS,
    "key.password": env.ANDROID_KEY_PASSWORD,
  }).map(([key, value]) => `-Pandroid.injected.signing.${key}=${value}`);
}

if (platform !== "ios" && platform !== "android") {
  fail("usage: node scripts/build.js <ios|android> [--release] [--skip-tests]");
}
checkToolchain();

if (release && !require("./fetch-model").isPinned()) {
  fail("No model pinned in model.lock.json: refusing to build a release");
}

run("npm", ["ci"]);
if (!flags.includes("--skip-tests")) run("npm", ["test", "--", "--ci"]);
run("node", ["scripts/fetch-model.js"]);
run("npx", ["expo", "prebuild", "--clean", "--no-install", "-p", platform]);

if (platform === "android") {
  const tasks = release
    ? ["bundleRelease", "assembleRelease", ...signing()]
    : ["assembleDebug"];
  run("./gradlew", tasks, { cwd: path.join(root, "android") });
} else {
  const ios = path.join(root, "ios");
  run("bundle", ["install"]);
  run("bundle", ["exec", "pod", "install", "--project-directory=ios"]);
  const common = ["-workspace", "Hemea.xcworkspace", "-scheme", "Hemea"];
  run(
    "xcodebuild",
    release
      ? [
          ...common,
          "-configuration",
          "Release",
          "-destination",
          "generic/platform=iOS",
          "-archivePath",
          "build/Hemea.xcarchive",
          "-allowProvisioningUpdates",
          `DEVELOPMENT_TEAM=${process.env.APPLE_TEAM_ID}`,
          "archive",
        ]
      : [
          ...common,
          "-configuration",
          "Debug",
          "-sdk",
          "iphonesimulator",
          "-destination",
          "generic/platform=iOS Simulator",
          "build",
        ],
    { cwd: ios }
  );
}
console.log("\n✓ build done");
