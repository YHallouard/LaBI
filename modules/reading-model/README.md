# Module local `reading-model`

Embarque `ios/model/model.onnx` et `ios/model/meta.json` dans l'app et en rend le chemin
(port `src/ports/services/ModelSource.ts`).

`ios/model/` (lu aussi par Android ; CocoaPods ne sort pas de `ios/`) n'est pas versionné : `npm run model` le remplit d'après
`model.lock.json`. Sans ces fichiers l'app se construit, mais l'import
automatique est désactivé. Le remplir **avant** `pod install`, qui fige la liste
des ressources.
