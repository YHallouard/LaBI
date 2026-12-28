# Plan : intégrer le modèle « une passe » dans Héméa

*27 décembre 2026. Mesures faites dans le dépôt `bio-ocr` (modèle) et sur un iPhone 13 ; rien de ce plan n'est encore implémenté dans cette app.*

## 1. Objectif et verdict

**Objectif.** Remplacer l'appel à Mistral (PDF envoyé dans le cloud, clé API de l'utilisateur) par une lecture **entièrement sur le téléphone** : le PDF ne quitte plus l'appareil.

**Verdict.** C'est faisable côté vitesse et mémoire sur iPhone, mais pas encore prêt : **la partie la plus lourde (porter le modèle complet sur iOS) n'existe pas**. Ce qui est acquis, ce sont des mesures et deux bancs d'essai (encodeur d'image, partie texte). Le port du modèle de bout en bout, les écarts de contrat avec l'app (date, unités, liste d'analyses) et Android restent à faire.

## 1 bis. Décisions prises (27 décembre)

| Sujet | Décision |
|---|---|
| iOS minimum | **18** (ce qui est testé). À appliquer en phase 2 : `ios.deploymentTarget` dans `ios/Podfile.properties.json` et `IPHONEOS_DEPLOYMENT_TARGET` dans `ios/Hma.xcodeproj/project.pbxproj` (15.1 aujourd'hui). **Pas encore modifié.** |
| Résolution | **115 dpi**, soit 1344 × 928 pixels (1 218 jetons d'image). Un entraînement dédié à cette résolution est prévu (phase 1 bis). |
| Date du document | C'est la **date du prélèvement**. Elle n'a **jamais été extraite** (voir §5) : il faut l'ajouter. |
| Android | **Oui**, dans le périmètre (phase A). |
| Mistral | **Supprimé** (phase 8). Il n'y aura donc plus de repli cloud : le seuil de qualité devient une condition de livraison. |

## 2. Ce qui est mesuré (iPhone 13, 4 Go de RAM, iOS 27.2)

| Élément | Résultat | Statut |
|---|---|---|
| Encodeur d'image Core ML fp16, page 1344 × 928 (≈ 115 dpi) | **3,3 s** (CPU), 3,6 s (moteur neuronal), 6,1 s (GPU) | mesuré |
| Partie texte, MLX Swift 4 bits, 1 352 jetons | **3,0 à 3,3 s**, ~810 Mo | mesuré (poids aléatoires, même coût) |
| Total par page, l'un après l'autre | **~6,4 à 6,6 s** | somme des deux mesures |
| Débit en chevauchant les pages d'un document | ~3,5 s par page | **estimation, non mesurée** |
| Limite mémoire par app | **~2,2 Go** (une app a été tuée à 2 208 Mo) | mesuré |
| Lecture : valeurs exactes sur pages synthétiques (Mac, encodeur Core ML fp16 GPU, texte PyTorch) | 299/325 (92,0 %), identique au 32 bits | mesuré, 20 pages, **pas sur iPhone** |
| Lecture : vraies pages, PyTorch 32 bits | 87,8 % à 150 dpi, 86,3 % à 120 dpi | mesuré (40 pages) |
| Lecture : vraies pages, ONNX 4 bits | 81,5 % à 115 dpi | mesuré |

**À retenir.** L'encodeur Core ML actuel est figé à 1344 × 928, soit ~115 dpi. Sur de vraies pages, on peut donc s'attendre à **environ 81 à 86 % de valeurs exactes, pas 92 %**. Une version 1728 × 1216 (150 dpi) est convertie mais jamais chronométrée sur l'iPhone.

## 3. Ce que l'app fait aujourd'hui (et qui contraint l'intégration)

- Architecture hexagonale (`domain`, `ports`, `adapters`, `application`, `presentation`). Le point d'entrée est le port `OcrService` (`src/ports/services/OcrService.ts`) : `extractDataFromPdf(pdfPath, progress) → OcrResult`. L'implémentation actuelle est `MistralOcrService`, qui passe par `LabExtractionAgent`.
- **Import PDF seulement** (`DocumentPicker`, `application/pdf`). Pas d'import de captures d'écran.
- **30 analyses fixes** (`LAB_VALUE_KEYS`, noms français) ; chaque valeur est `{ value: number | null, unit: string }`, plus **une date du document obligatoire** (`extractedDate`).
- Build **iOS 15.1** (Podfile) et **Android** (dossier `android/`) ; Expo 54, React Native 0.81, nouvelle architecture activée, build natif (`ios/`, `android/` présents, donc pas Expo Go).
- Tests Jest + mutation (Stryker), hooks Husky. Les adapters ont un double `InMemory…`.
- La politique de confidentialité (`docs/privacy-policy.html`) dit que les PDF sont envoyés à Mistral ; l'écran « clé API » existe.

## 4. Architecture cible

```
AIImportScreen ─► AnalyzePdfUseCase ─► OcrService (port, inchangé)
                                          │
                  MistralOcrService   OnDeviceOcrService   InMemoryOcrService
                    (existant,         (nouveau)             (tests)
                     repli éventuel)       │
                                           ▼
                              port OnePassEngine (TS)
                                           │
                       module natif Expo « OnePassEngine » (Swift)
              PDF → images (PDFKit) → encodeur Core ML → texte MLX Swift
                       → têtes → décodage → liste de résultats
                                           │
                          normalisation (TS) → OcrResult → BiologicalAnalysis
```

Principes : **on ne modifie ni `AnalyzePdfUseCase` ni les écrans de données** ; l'ajout est un nouvel adapter derrière le port existant. Le moteur natif est lui-même derrière un port, pour être remplaçable (autre runtime, autre modèle) et doublé en test.

## 5. Les écarts à combler

| Écart | Détail | Piste |
|---|---|---|
| **Date du document** | Vérifié dans `bio-ocr` : le modèle sort seulement les **dates d'antériorités** (`previous_date`). La date du prélèvement n'est ni générée comme cible, ni étiquetée, ni mesurée : sur les pages synthétiques, les dates du document sont des **leurres** (`backlog/plan.md` §5.4). Elle figurait dans le contrat de sortie prévu (§3 du plan du modèle) mais n'a jamais été implémentée. L'app l'exige. | **À ajouter** : générateur (la date devient une cible), une case de plus côté modèle, étiquettes des vrais comptes rendus, métrique. En attendant : date proposée par une recherche dans la couche texte du PDF (PDFKit, autour de « prélèvement »), toujours **confirmée par l'utilisateur** à l'écran de vérification. |
| **Liste d'analyses** | Le modèle connaît **50 analyses** (catalogue `lab-synth`, identifiants `hemoglobin`, …) plus des cases hors liste ; l'app en stocke **30** sous des noms français. | Table de correspondance identifiant → clé de l'app, testée. Les analyses inconnues de l'app sont gardées pour affichage, pas stockées. |
| **Unités** | L'app attend une unité par clé (`LAB_VALUE_UNITS`, ex. glycémie en g/l). Le modèle rend l'unité imprimée. | Conversion explicite, ou refus avec avertissement si non convertible. |
| **Valeurs** | Le modèle rend du **texte** (« 4,91 », « < 5 »). L'app attend un nombre. | Analyse décimale, comparateurs (« < », « > ») gardés à part. |
| **Multi-pages** | Une page à la fois. | Lire page par page, fusionner, supprimer les doublons. |
| **Format d'entrée** | Le modèle lit des **images**. | Rasteriser les PDF avec PDFKit (iOS). Les PDF à texte natif ne profitent pas de leur texte exact. |
| **Version d'iOS** | Banc d'essai en **iOS 18**. | Décidé : minimum 18 (§1 bis). |
| **Android** | MLX et Core ML sont Apple seulement. Le modèle n'est **pas un LLM standard** (entrée image, positions 3D, masque spécial, têtes), donc les moteurs « prêts à l'emploi » ne le chargent pas tels quels. | Phase A : il faut **exporter notre propre graphe**. Voir §6, phase A. |
| **Suppression de Mistral** | Touche `MistralOcrService`, `MistralLlmService`, `MistralFileUploader`, `LabExtractionAgent` et ses étapes, les cas d'usage et écrans de clé API (`Save/Load/DeleteApiKeyUseCase`, `ApiKeySettingsScreen`, `MistralApiKeyTutorialScreen`), les dépendances `@ai-sdk/mistral`, `@mistralai/mistralai`, `ai`, et `docs/create-mistral-api-key.html`. | **L'interface de progression doit survivre** : `useAnalysisProgress` s'appuie sur `AgentEventBus` ; le nouvel adapter devra émettre ses propres étapes (« page 1/3 », « lecture », « enregistrement »). |
| **Poids du modèle** | ~197 Mo (encodeur fp16) + ~566 Mo (texte 4 bits). **Ce 566 Mo vient d'un Qwen3.5-0.8B d'origine avec sa table de 248 000 mots ; le vrai modèle n'a pas cette table** (`one_pass.py` la supprime : seuls 2 jetons de texte servent). Le texte du vrai modèle pèse donc nettement moins (**non mesuré**). | Mesurer le vrai modèle exporté ; encodeur en int8 (107 Mo) si la précision suit ; **téléchargement au premier lancement** plutôt que dans le binaire. |
| **Vie privée** | La politique et les réglages parlent de Mistral. | Réécrire la politique, rendre la clé API facultative ou la retirer. |

## 6. Phases

Chaque phase a un critère de sortie mesurable. Aucune ne commence avant que la précédente soit validée.

**Phase 0 : décisions** (§8). Résolution, date, Android, Mistral en repli ou non. *Sortie :* réponses écrites.

**Phase 1 : port fidèle du modèle en MLX Swift** (le plus gros risque).
- Fusionner les LoRA dans les poids, exporter en 4 bits (le modèle n'a déjà plus la table de mots de Qwen).
- Réécrire ce qui n'existe pas dans MLX Swift : positions M-RoPE à 3 dimensions de la grille d'image, masque spécial entre les jetons de décision, têtes de sortie, décodage en résultats (la partie « noms hors liste » comprise).
- *Sortie :* sur les **20 pages synthétiques** du banc d'essai, le port rend les mêmes résultats que PyTorch (299/325, à ±2 près) ; les logits sont comparés couche par couche.

**Phase 1 bis : entraînement dédié à 115 dpi, avec la date du document** (côté `bio-ocr`, en parallèle de la phase 1).
- **Oui, c'est possible**, et c'est le levier le plus plausible pour récupérer de la précision. Le modèle actuel a été entraîné à ~150 dpi (`page_width: 1240`, soit A4 à 150 dpi ; `max_pixels: 1 500 000`) puis lu à plus petite taille. Mesures en PyTorch 32 bits sur 40 vraies pages : **87,8 % à 150 dpi, 86,3 % à 120, 80,2 % à 105, 72,6 % à 90**. Une partie de la chute est un décalage de distribution (que l'entraînement dédié corrige), une autre est de l'information perdue (qu'il ne rend pas). **Je ne sais pas quelle part : c'est l'expérience à faire.**
- Réglages (**faits**, `bio-ocr/config/one-pass-115.yaml`) : `page_width` 950 (A4 à 115 dpi) et `max_pixels` 1 300 000. Une page A4 de 950 × 1344 px passe en 928 × 1344, soit 29 × 42 jetons (1 218), la grille des encodeurs Core ML. **Limite :** les pages d'entraînement ont des tailles variables, alors que le téléphone redimensionne toute page en 928 × 1344 ; cet écart de forme est à mesurer. `max_pixels` plus bas réduit aussi les captures d'écran (2,5 M avant).
- **Référence à battre, à mesurer d'abord** : le modèle actuel en PyTorch 32 bits **à 115 dpi** (je n'ai que 120 et 105, et 81,5 % pour le 4 bits ONNX). Sans cette valeur, on ne saura pas si l'entraînement dédié apporte quoi que ce soit.
- **Date du prélèvement** : **code fait, non entraîné** (`slots.document_date` dans `bio-ocr`). Le générateur imprimait déjà cette date avec un rôle `date` ; la cible s'en déduit (`document_date_of`), un jeton de décision de plus l'écrit (10 caractères, vide si la page n'en porte pas), notée à part (`date_exact`, `date_wrong`, `date_missed`, `date_invented`). `init_from` reprend les poids de `one-pass-complete` : seuls le nouveau jeton et sa tête partent de zéro. L'export ONNX sort une sortie `document_date`. **Reste à faire :** étiqueter la date des 16 vrais comptes rendus (locales, jamais committées) et la mesurer dessus ; les tests ne couvrent que les pages synthétiques.
- *Sortie :* sur les mêmes 40 vraies pages, le modèle dédié à 115 dpi fait mieux que la référence ci-dessus, et lit la date exactement sur au moins [seuil à fixer, §8] des documents.

**Phase 2 : module natif Expo** (`OnePassEngine`, Swift). Rastérisation PDF, encodeur Core ML, enchaînement texte, une API `readPage(image) → résultats`. Gestion de la mémoire (rester sous ~1,5 Go, la limite mesurée étant 2,2 Go) et de l'annulation. *Sortie :* une page lue de bout en bout **sur iPhone**, résultats identiques au Mac.

**Phase 3 : adapter `OnDeviceOcrService` et normalisation** (TypeScript).
- Table de correspondance, conversion d'unités, analyse des valeurs, fusion multi-pages, date selon la décision.
- Tests Jest (double `InMemory` du moteur) et tests de mutation sur la normalisation.
- *Sortie :* `AnalyzePdfUseCase` produit une `BiologicalAnalysis` valide à partir d'un PDF, sans réseau.

**Phase 4 : écran de vérification.** L'app a déjà `AnalysisEditModal`. Avec 81 à 92 % de valeurs exactes selon les cas, **chaque import doit passer par une vérification** avant d'être enregistré, avec les cases douteuses signalées. *Sortie :* parcours d'import complet.

**Phase 5 : performance et poids.** Chevaucher les pages d'un document (encodeur d'une page pendant le texte de la précédente), comparer fp16 et int8, téléchargement des poids avec reprise. *Sortie :* **≤ 5 s par page** sur l'appareil visé (aujourd'hui ~6,5 s sur iPhone 13), pic mémoire ≤ 1,5 Go.

**Phase 6 : mesure sur de vrais comptes rendus.** Sur l'iPhone, avec le jeu d'évaluation de `bio-ocr` (jamais pour l'entraînement, jamais committé, seulement des comptes et scores en sortie). *Sortie :* taux de valeurs exactes et d'analyses manquées, comparés à 87,8 % (32 bits, 150 dpi) et au comportement actuel avec Mistral. **Seuil d'acceptation à fixer par toi (§8).**

**Phase A : Android** (après la phase 5, car elle réutilise le modèle validé). Un seul chemin n'est pas prouvé : c'est une **étude à mener avant de s'engager**.
- Candidats pour exécuter *notre* graphe (entrée image, positions 3D, masque spécial, têtes) : **ONNX Runtime Mobile** (l'export ONNX existe, 415 Mo en 4 bits ; il utilise l'opérateur `com.microsoft::LinearAttention`, que je n'ai trouvé que dans une modification **récente** du dépôt ONNX Runtime, sans trace d'une version publiée ni d'un paquet Android), **ExecuTorch**, ou **LiteRT** via conversion du modèle.
- Les moteurs « LLM » (**llama.cpp**, **LiteRT-LM**) ne conviennent pas tels quels : ils chargent un modèle de langage standard, pas notre assemblage. D'après les pages que j'ai trouvées, Qwen3.5-0.8B tourne dans LiteRT-LM (la ligne Android de leur tableau est « en attente ») et demande la version la plus récente de llama.cpp. **Je n'ai pas testé l'un ni l'autre.**
- Mesure de référence côté PC : 10 à 11 s par page pour l'ONNX en 4 bits, sur 6 cœurs d'un Ryzen 7 9700X. **Un téléphone Android milieu de gamme sera plus lent**, et le GPU/NNAPI n'est pas assuré de prendre en charge les opérateurs.
- *Sortie de l'étude :* une page lue sur un vrai téléphone Android avec résultats identiques à iOS, temps et mémoire mesurés, ou la décision écrite de ne pas livrer Android avec ce modèle. **Il me faut le modèle du téléphone Android visé** (§8).

**Phase 7 : publication iOS.** Politique de confidentialité (plus aucun envoi à un tiers), notes de version, TestFlight (`ios-scripts/prepare-testflight.js` existe).

**Phase 8 : suppression de Mistral.** Seulement **après** la phase 6 (seuil de qualité atteint) : supprimer les fichiers et dépendances du §5, l'écran de clé API et le didacticiel, mettre à jour la politique et la documentation. La **saisie manuelle** (`ManualImportModal`) reste la seule voie de secours quand une lecture échoue.

## 7. Risques, du plus grave au moins grave

1. **Le port MLX n'est pas équivalent** à PyTorch (M-RoPE, masque, têtes). *Parade :* tests de parité de la phase 1 avant tout le reste.
2. **Précision réelle plus basse que 92 %** : ces 92 % viennent de pages synthétiques ; les vraies pages donnent 81 à 88 % selon la résolution. *Parade :* vérification systématique, résolution 150 dpi à chronométrer.
3. **Mémoire** sur iPhones à 4 Go : tué à 2,2 Go. *Parade :* découper en tranches (fait pour le texte : 128 à 256 jetons à la fois), mesurer le pic sur l'appareil avec le vrai modèle.
4. **Lenteur** : 6,5 s par page sur iPhone 13, donc ~20 s pour un document de 3 pages sans chevauchement. *Parade :* chevauchement, iPhone plus récent à mesurer.
5. **Taille du téléchargement** (~0,6 à 0,8 Go). *Parade :* téléchargement au premier lancement, après accord de l'utilisateur.
6. **Android sans voie prouvée** (opérateur `LinearAttention` d'ONNX Runtime pas vu dans une version publiée, moteurs LLM inadaptés) : peut retarder ou exclure Android. *Parade :* l'étude de la phase A avant tout engagement.
6 bis. **Plus de repli cloud** une fois Mistral supprimé : une lecture ratée n'a plus que la saisie manuelle. *Parade :* ne supprimer qu'après le seuil de la phase 6.
6 ter. **Entraînement dédié à 115 dpi sans gain** : possible si la chute vient surtout de l'information perdue. *Parade :* mesurer la référence PyTorch à 115 dpi avant de lancer l'entraînement.
7. **Licence** : la fiche Hugging Face du modèle de base indique Apache 2.0 ; à confirmer avant publication.

## 8. Décisions restantes

Résolution, iOS 18, Android et Mistral sont tranchés (§1 bis).

1. **Seuil d'acceptation** : quel taux de valeurs exactes sur vraies pages, et quel taux de date exacte, pour livrer ? Sans repli Mistral, ce seuil est la condition de la phase 8.
2. **Téléphone Android visé** (modèle, RAM) pour l'étude de la phase A.
3. **Captures d'écran** : les ajouter à l'import maintenant ou plus tard ? (L'app n'importe que des PDF ; le modèle est entraîné aussi sur des captures.)
4. **Date : en attendant le modèle**, la proposition par recherche dans le texte du PDF suffit-elle pour une première version, toujours confirmée par l'utilisateur ?

## 9. Ce qui existe déjà (dans `bio-ocr`, non committé)

- `packages/ocr-models/ocr_models/onnx_export.py` (attention par tranches), `.local/coreml/` (encodeurs Core ML fp16, int8, 150 dpi, scripts de conversion et de test de bout en bout).
- Bancs d'essai iOS : `.local/coreml/ios_bench` (encodeur) et `.local/coreml/text_ios` (partie texte, MLX Swift) sur le Mac, `~/PycharmProjects/personal/bio-ocr`.
- Deck `docs/` (slides 11d et 11e : blocs de quantification, taille et vitesse).

## 10. Ce que je n'ai pas vérifié

- Aucune mesure sur un iPhone plus récent, ni sur Android.
- Le débit en chevauchant les pages est une estimation. **Le chronométrage de la partie texte sur iPhone a utilisé l'architecture de Qwen3.5-0.8B avec des poids aléatoires et sa table de mots, pas le vrai modèle** : le temps de calcul est comparable, la mémoire est surestimée.
- La version minimale d'iOS de MLX Swift, la prise en charge de `LinearAttention` par ONNX Runtime Mobile, et la reproductibilité du chronométrage (un seul téléphone, 5 passages).
- Aucune ligne de code n'a été ajoutée à cette application.
