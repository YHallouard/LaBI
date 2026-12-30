module.exports = {
  dependencies: {
    // Son `unimodule.json` le fait passer pour un module Expo, qui l'écarte
    // alors de l'autolinking Android.
    "onnxruntime-react-native": { platforms: { android: {} } },
  },
};
