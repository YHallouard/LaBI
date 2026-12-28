# Lecture sur le téléphone : ce qui reste à faire (côté app)

*27 décembre 2026. Plan complet : [`PLAN_ONE_PASS.md`](../PLAN_ONE_PASS.md). La partie modèle et mesures est dans le dépôt
`bio-ocr`, `backlog/mobile-une-passe.md`. Rien de ce qui suit n'est commencé dans cette app.*

**Décidé** : iOS 18 minimum, 115 dpi (1344 × 928), Android dans le périmètre, Mistral supprimé **après** le seuil de qualité.

## Décisions encore ouvertes

1. **Seuil d'acceptation** : taux de valeurs exactes et de dates exactes sur de vraies pages pour livrer. Sans repli Mistral, c'est la
   condition de la suppression (phase 8). Repères mesurés côté modèle : 87,8 % à 150 dpi, 86,3 % à 120, 81,5 % pour l'ONNX 4 bits à 115.
2. **Téléphone Android visé** (modèle, RAM) pour l'étude.
3. **Captures d'écran** : les ajouter à l'import maintenant, ou plus tard (l'app n'importe que des PDF).
4. **Date en attendant le modèle** : **décidée (27 déc. 2026)** — date du jour préremplie avec avertissement
   « à vérifier » quand le modèle ne rend pas de date (implémenté dans `OnDeviceOcrService`, décision 4 ci-dessous).

## Tâches, dans l'ordre

Chaque ligne a un critère de sortie. On ne commence pas une phase avant la validation de la précédente.

- [ ] **Phase 1 : port fidèle en MLX Swift** *(le plus gros risque)*. Fusionner les LoRA, quantifier en 4 bits, réécrire M-RoPE 3D, le
  masque entre jetons de décision, les têtes et le décodage (noms hors liste et date comprise).
  *Sortie :* mêmes résultats que PyTorch sur les 20 pages synthétiques (299/325, ±2), logits comparés couche par couche, avec les
  fichiers de parité fournis par `bio-ocr`.
- [ ] **Phase 2 : module natif Expo `OnePassEngine`** (Swift). Rastérisation PDF (PDFKit), encodeur Core ML, texte MLX, API
  `readPage(image) → résultats`. Pic mémoire sous ~1,5 Go (limite mesurée : ~2,2 Go), annulation.
  Monter `ios.deploymentTarget` à 18 dans `ios/Podfile.properties.json` et `IPHONEOS_DEPLOYMENT_TARGET` dans
  `ios/Hma.xcodeproj/project.pbxproj` (15.1 aujourd'hui).
  *Sortie :* une page lue de bout en bout sur iPhone, résultats identiques à ceux du Mac.
  *Avancement (27 déc. 2026) :* **deployment target iOS 18 appliqué** (`app.json` expo-build-properties + `ios/` local :
  Podfile.properties.json, Podfile, pbxproj) ; le port TS `OnePassEngine` et son pont `NativeOnePassEngine`
  (`NativeModules.OnePassEngine`) sont écrits et testés — **reste le module Swift lui-même**.
- [ ] **Phase 3 : adapter `OnDeviceOcrService` et normalisation**, derrière le port `OcrService`. Table de correspondance entre les
  50 identifiants du modèle et les 30 clés de `LAB_VALUE_KEYS`, conversion d'unités, lecture des valeurs (« 4,91 », « < 5 »),
  fusion multi-pages, date. Émettre des étapes de progression (`AgentEventBus`) pour que `useAnalysisProgress` continue de marcher.
  Tests Jest avec un double `InMemory` du moteur, mutation sur la normalisation.
  *Sortie :* `AnalyzePdfUseCase` produit une `BiologicalAnalysis` valide depuis un PDF, sans réseau.
  *Avancement (27 déc. 2026) :* **côté TS fait et testé** — port `OnePassEngine` (`src/ports/services/OnePassEngine.ts`), table de
  correspondance (26 des 50 identifiants mappés vers les clés de l'app, `src/config/OnePassConfig.ts`), normalisation
  (`src/domain/services/OnePassNormalization.ts` : valeurs, comparateurs, dates, unités µ/μ, conversions mmol/L→g/l etc.,
  fusion multi-pages avec doublons contradictoire signalés), `OnDeviceOcrService` (étapes « Reading document pages » /
  « Normalizing results » sur `AgentEventBus`, date du jour préremplie + avertissement si absente), doubles
  `InMemoryOnePassEngine` / `NativeOnePassEngine`. Tests Jest (chaîne `AnalyzePdfUseCase` vérifiée sans réseau avec le double) ;
  **mutation Stryker : 88,9 % sur la normalisation, 78,7 % sur l'adaptateur**. Le critère de sortie sur un *vrai* PDF attend
  le moteur natif (phase 2) : `App.tsx` câble encore `MistralOcrService`.
- [ ] **Phase 4 : écran de vérification** avant l'enregistrement (`AnalysisEditModal`), cases douteuses signalées, date préremplie.
  *Sortie :* parcours d'import complet.
  *Avancement (27 déc. 2026) :* **fait côté app, testé en Jest** — `AnalyzePdfUseCase` expose `extract()` / `save()`
  (`execute()` = les deux, inchangé pour les appelants) ; `AIImportScreen` enchaîne extraction → `AnalysisEditModal`
  (« Verify import », badge « To verify » sur les `doubtfulKeys`, bandeau d'`warnings`, date préremplie) → enregistrement ;
  les labels d'étapes viennent du service (`getExtractionStepLabels`, port `OcrService` étendu sans casser l'existant).
  *Reste :* valider le parcours sur appareil une fois le moteur natif branché.
- [ ] **Phase 5 : performance et poids.** Chevaucher les pages d'un document, comparer encodeur fp16 et int8, téléchargement des poids
  au premier lancement avec reprise et accord de l'utilisateur.
  *Sortie :* ≤ 5 s par page sur l'appareil visé (iPhone 13 : ~6,5 s mesurés, encodeur 3,3 s + texte 3,2 s), pic ≤ 1,5 Go.
- [ ] **Phase A : étude Android** (après la phase 5). Candidats : ONNX Runtime Mobile, ExecuTorch, LiteRT. Les moteurs « LLM »
  (llama.cpp, LiteRT-LM) ne chargent pas notre assemblage. *Sortie :* une page lue sur un vrai téléphone, temps et mémoire mesurés,
  ou la décision écrite de ne pas livrer Android avec ce modèle.

  **Fiche de préparation (27 déc. 2026)** — détails dans `modules/one-pass-engine/README.md` :

  - **Cible téléphone (décision 2)** : pas de modèle fixé ; **équivalent RAM iPhone 13, soit 4 Go**. Contrainte mémoire :
    limite app ~2,2 Go mesurée sur iPhone 13 → viser pic ≤ 1,5 Go comme sur iOS. Objectif « ≤ 5 s/page » probablement
    intenable sur Android milieu de gamme (PC : ~11 s/page) → à réévaluer avec l'export 115 dpi et le téléphone choisi.
  - **Spike PC fait** : l'export `.local/one-pass-onnx/int4/model.onnx` (150 dpi) **charge dans ORT Python 1.32.0 en 0,6 s**
    et exécute ses **18 nœuds `com.microsoft::LinearAttention`** + 250 `MatMulNBits` ; une page blanche 1728×1216 :
    **10,96 s** (6 threads), pic RSS 4,6 Go. Le graphe est donc valide dans une ORT récente.
  - **Le risque Android se résume à deux ops contrib** présents dans l'**AAR complet** `onnxruntime-android:1.32.0`
    (Maven Central) — pas dans l'AAR minimal `onnxruntime-mobile` : `LinearAttention` et `MatMulNBits`. Doc ORT : op
    documenté depuis ~v1.25 (à revérifier sur ContribOperators.md). **Spike appareil = LE point de bascule.**
  - **Squelette LaBI prêt** : module Expo local `modules/one-pass-engine/` (autolinké au prebuild, versionné car `android/`
    racine est gitignoré) — `getPageCount` et rastérisation PDF → tenseur CHW uint8 câblés (PdfRenderer), inférence ORT
    en TODO explicite ; `NativeOnePassEngine` (TS) résout le module Expo local puis `NativeModules` en repli.
  - **Reste côté bio-ocr avant le spike appareil** : produire l'export **115 dpi** (928×1344, `--block`/`--dpi`,
    compactage `to_int4` → ~415 Mo) avec la date, et fournir prétraitement/décodage + fichiers de parité.
  - **Replis si les ops manquent dans l'AAR** : (a) builder l'AAR ORT from source avec les contrib ops activés ;
    (b) ré-exporter en décomposant la récurrence gated-delta en ops standard (forme chunkée, comme `attention_chunk`
    pour l'encodeur) — graphe plus gros, plus lent ; (c) ExecuTorch (export PyTorch natif) en plan B de runtime.
- [ ] **Phase 6 : mesure sur de vrais comptes rendus**, sur l'iPhone, avec le jeu d'évaluation de `bio-ocr` (jamais committé,
  seulement des comptes et scores en sortie). *Sortie :* taux atteints, comparés au seuil de la décision 1.
- [ ] **Phase 7 : publication iOS.** Politique de confidentialité (`docs/privacy-policy.html` dit encore que les PDF partent chez
  Mistral), notes de version, TestFlight (`ios-scripts/prepare-testflight.js`).
- [ ] **Phase 8 : suppression de Mistral**, seulement après la phase 6. À retirer : `MistralOcrService`, `MistralLlmService`,
  `MistralFileUploader`, `LabExtractionAgent` et ses étapes, `Save/Load/DeleteApiKeyUseCase`, `ApiKeySettingsScreen`,
  `MistralApiKeyTutorialScreen`, les dépendances `@ai-sdk/mistral`, `@mistralai/mistralai`, `ai`, et
  `docs/create-mistral-api-key.html`. La saisie manuelle (`ManualImportModal`) reste le seul repli.

## Risques à garder en tête

- Le port MLX n'est pas équivalent à PyTorch : les tests de parité de la phase 1 passent avant tout le reste.
- La précision réelle sera plus basse que les 92 % des pages synthétiques : vérification obligatoire à chaque import.
- Android sans voie prouvée ; l'opérateur `LinearAttention` d'ONNX Runtime n'a pas été vu dans une version publiée.
- Plus de repli cloud une fois Mistral supprimé.

## 28 décembre 2026 : modèle « sur les mots », embarqué au build

Remplace le modèle sur l'image : les phases 1, 2, 5 et A ci-dessus (MLX, Core ML, encodeur) ne s'appliquent plus.

- App : texte et positions (`modules/page-text`), puis `word-pass-small` avec ONNX Runtime, même code sur iOS et Android.
- Modèle embarqué au build (`model.lock.json`), pas de téléchargement à l'exécution. Publication : `bio-ocr/backlog/publication-hugging-face.md`.
- Mistral : plus câblé, écran de clé API et tutoriel retirés. `MistralOcrService` et son agent restent dans le code (phase 8).
- Build : `scripts/build.js`, natif régénéré à chaque fois.

Reste, avant de livrer :

- [ ] Premier build iOS et Android (les modules Swift et Kotlin n'ont **jamais été compilés**) et un import de bout en bout sur appareil.
- [ ] Publier le modèle et remplir `model.lock.json`.
- [ ] Commiter `Gemfile.lock` après le premier `bundle install` sur le Mac.
- [ ] Signature de release Android (le gabarit Expo signe avec la clé de debug).
- [ ] Politique de confidentialité (`docs/privacy-policy.html` parle encore de Mistral) : à publier avec la nouvelle version.
