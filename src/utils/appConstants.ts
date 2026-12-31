import packageJson from "../../package.json";

export const APP_VERSION = packageJson.version;
export const APP_NAME = packageJson.name;

const versionOf = (dependency: "expo" | "react-native") =>
  packageJson.dependencies[dependency].replace(/^[~^]/, "");

export const EXPO_SDK_LABEL = `Expo SDK ${versionOf("expo").split(".")[0]}`;
export const REACT_NATIVE_LABEL = `React Native ${versionOf("react-native")}`;
