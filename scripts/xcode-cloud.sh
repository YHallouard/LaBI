#!/bin/sh
# Xcode Cloud, après le clone : `ios/` n'est pas versionné, on le génère ici.
# Appelé par ios/ci_scripts/ci_post_clone.sh.
set -eu
cd "$(dirname "$0")/.."

# Node exactement à la version de .nvmrc (Xcode Cloud n'en a pas).
version="$(cat .nvmrc)"
arch="$(uname -m | sed 's/x86_64/x64/')"
archive="node-v$version-darwin-$arch.tar.gz"
cd "${TMPDIR:-/tmp}"
curl -fsSLO "https://nodejs.org/dist/v$version/$archive"
curl -fsSL "https://nodejs.org/dist/v$version/SHASUMS256.txt" | grep " $archive\$" | shasum -a 256 -c -
tar xzf "$archive"
node_bin="$PWD/node-v$version-darwin-$arch/bin"
export PATH="$node_bin:$PATH"
cd - >/dev/null

HOMEBREW_NO_AUTO_UPDATE=1 brew install cocoapods

npm ci
npm test -- --ci
node scripts/fetch-model.js
[ -f modules/reading-model/ios/model/model.onnx ] ||
  echo "warning: aucun modèle dans cette app, l'import par IA sera indisponible"
# --clean efface ios/ (ci_scripts compris, réécrit par le plugin).
npx expo prebuild --clean --no-install -p ios
# Les phases de build Xcode n'héritent pas de ce PATH.
echo "export NODE_BINARY=$node_bin/node" >ios/.xcode.env.local
pod install --project-directory=ios
