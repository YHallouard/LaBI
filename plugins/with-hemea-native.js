/**
 * Toutes les retouches natives de l'app. `expo prebuild --clean` régénère
 * `ios/` et `android/` : rien ne doit être modifié à la main dans ces dossiers.
 */
const fs = require("fs");
const path = require("path");
const {
  withAndroidManifest,
  withDangerousMod,
  withAppBuildGradle,
  withPodfile,
  withXcodeProject,
  AndroidConfig,
} = require("expo/config-plugins");

// Même version que `onnxruntime-react-native` dans package.json.
const ORT_VERSION = require("onnxruntime-react-native/package.json").version;

const IOS_ORT_PODSPEC = fs.readFileSync(
  path.join(__dirname, "onnxruntime-c.podspec"),
  "utf8"
);
if (!IOS_ORT_PODSPEC.includes(`spec.version = "${ORT_VERSION}"`)) {
  throw new Error(
    `plugins/onnxruntime-c.podspec doit passer à ONNX Runtime ${ORT_VERSION}`
  );
}

const OPTIONAL_FEATURES = [
  "android.hardware.microphone",
  "android.hardware.camera",
  "android.hardware.faketouch",
  "android.hardware.screen.portrait",
];

/** onnxruntime-react-native demande `latest.integration` : on fige la version. */
const pinAndroidOrt = (config) =>
  withAppBuildGradle(config, (config) => {
    config.modResults.contents += `
rootProject.allprojects {
    configurations.all {
        resolutionStrategy.force "com.microsoft.onnxruntime:onnxruntime-android:${ORT_VERSION}"
    }
}
`;
    return config;
  });

/**
 * Idem côté iOS, où le podspec ne donne aucune version. Le pod vient de
 * `plugins/onnxruntime-c.podspec` : la version et l'empreinte y sont figées.
 */
const pinIosOrt = (config) =>
  withPodfile(config, (config) => {
    config.modResults.contents = config.modResults.contents.replace(
      /^target .+ do$/m,
      (target) =>
        `${target}\n  pod 'onnxruntime-c', :podspec => '../plugins/onnxruntime-c.podspec'`
    );
    return config;
  });

const withXcodeSettings = (config) =>
  withXcodeProject(config, (config) => {
    const configurations = config.modResults.pbxXCBuildConfigurationSection();
    for (const entry of Object.values(configurations)) {
      if (!entry.buildSettings) continue;
      entry.buildSettings.ENABLE_USER_SCRIPT_SANDBOXING = "NO";
      if (entry.name === "Release") {
        // TestFlight demande les dSYM.
        entry.buildSettings.DEBUG_INFORMATION_FORMAT = '"dwarf-with-dsym"';
      }
    }
    return config;
  });

const withOptionalFeatures = (config) =>
  withAndroidManifest(config, (config) => {
    const { manifest } = config.modResults;
    manifest["uses-feature"] = [
      ...(manifest["uses-feature"] ?? []).filter(
        (feature) => !OPTIONAL_FEATURES.includes(feature.$["android:name"])
      ),
      ...OPTIONAL_FEATURES.map((name) => ({
        $: { "android:name": name, "android:required": "false" },
      })),
    ];
    const activity = AndroidConfig.Manifest.getMainActivityOrThrow(
      config.modResults
    );
    activity.$["android:screenOrientation"] = "fullSensor";
    return config;
  });

// Xcode Cloud exige ce fichier dans le dépôt, à cet endroit : il est versionné,
// et réécrit ici parce que `prebuild --clean` efface `ios/`.
const XCODE_CLOUD_HOOK = `#!/bin/sh
exec sh "$(dirname "$0")/../../scripts/xcode-cloud.sh"
`;

const withXcodeCloudHook = (config) =>
  withDangerousMod(config, [
    "ios",
    (config) => {
      const directory = path.join(
        config.modRequest.platformProjectRoot,
        "ci_scripts"
      );
      fs.mkdirSync(directory, { recursive: true });
      const hook = path.join(directory, "ci_post_clone.sh");
      fs.writeFileSync(hook, XCODE_CLOUD_HOOK);
      fs.chmodSync(hook, 0o755);
      return config;
    },
  ]);

// Même version et même numéro de build des deux côtés, tirés de la version que
// release-please écrit dans app.json. Play Store exige un numéro croissant :
// 1.5.0 devient 10500. Xcode Cloud remplace le numéro de build iOS par le sien.
const withVersionCode = (config) => {
  const [major, minor, patch] = config.version.split(".").map(Number);
  const code = major * 10000 + minor * 100 + patch;
  config.android = { ...config.android, versionCode: code };
  config.ios = { ...config.ios, buildNumber: String(code) };
  return config;
};

module.exports = (config) =>
  [
    withVersionCode,
    pinAndroidOrt,
    pinIosOrt,
    withXcodeSettings,
    withOptionalFeatures,
    withXcodeCloudHook,
  ].reduce((result, plugin) => plugin(result), config);
