# Héméa

Héméa is a React Native (Expo) application for tracking biological analyses results from PDF medical reports.

## Features

- Import PDF or photo lab reports
- On-device extraction of values from reports
- Track and visualize values over time
- Local database storage on the device

## Project Structure

The project follows a hexagonal architecture:

- **Domain**: Contains the core business entities and logic
- **Ports**: Interfaces that define the interactions with external systems
- **Adapters**: Implementations of the ports interfaces
- **Application**: Contains the use cases of the application
- **Infrastructure**: Database and external service configurations
- **Presentation**: UI components, screens, and navigation

## Setup and Installation

1. Install dependencies:

```bash
npm install
```

2. Start the application:

```bash
npm start
```

Then follow Expo instructions to run on iOS simulator or physical device.

## Testing

Tests are located in `__tests__` folders next to the files they test. Run tests with:

```bash
npm test
```

## Mutation Testing

Mutation testing helps measure the effectiveness of test cases by introducing small changes (mutations) to the code and checking if tests can detect them.

Run mutation tests on core domain and application code:

```bash
npm run mutation
```

Run mutation tests on a specific file or pattern:

```bash
npm run mutation:file "src/domain/entities/BiologicalAnalysis.ts"
```

Mutation test results will be available in the `reports/mutation/html` directory. Open `index.html` to view a detailed report.

The mutation score indicates the percentage of mutations that were caught by tests:

- 💚 High (>80%): Excellent test coverage
- 🟡 Medium (60-80%): Good test coverage
- 🔴 Low (<60%): Tests need improvement

## Technologies Used

- React Native with Expo
- TypeScript
- Expo SQLite for local storage
- React Navigation for navigation
- ONNX Runtime with an on-device model for document reading
- React Native Chart Kit for visualizations

## Development

This application demonstrates a clean architecture approach to mobile development:

- Separation of concerns with hexagonal architecture
- Dependency injection for services and repositories
- Clean interfaces between different layers

## Build

Un seul chemin, le même en local et en CI (`.github/workflows/build.yml`) :

```bash
npm run build:android              # APK debug
npm run build:ios                  # simulateur (sur Mac)
npm run build:android -- --release # .aab et .apk
APPLE_TEAM_ID=XXXX npm run build:ios -- --release   # archive pour TestFlight
```

Le script vérifie les outils (Node de `.nvmrc`, JDK 17), fait `npm ci`, lance les
tests, récupère le modèle, **régénère `ios/` et `android/` de zéro** puis compile.
Ne rien modifier à la main dans ces deux dossiers : les retouches natives vont
dans `plugins/with-hemea-native.js`.

Sur un iPhone branché, après un `npm run build:ios` :

```bash
xcrun xctrace list devices
npx expo run:ios --device "<identifiant>" --configuration Release
```

iOS se compile sur Xcode Cloud (GitHub Actions ne construit qu'Android). Là, `ios/ci_scripts/ci_post_clone.sh` (seul fichier versionné de
`ios/`) lance `scripts/xcode-cloud.sh`, qui génère le workspace `Hemea`.

## Versions

[release-please](https://github.com/googleapis/release-please) tient une PR de
version à jour à partir des messages de commit (`fix:`, `feat:`, `feat!:`). La
fusionner crée le tag et la release, met à jour `package.json` et `app.json`, et
construit Android. Les PR se fusionnent en *squash*, avec un titre de cette forme.

Configuration pas à pas et protections : [`.github/CI_SETUP.md`](.github/CI_SETUP.md).

Secrets Android, à ajouter dans l'environnement GitHub `release`
(*Settings → Environments*), limité à `main` :

| Secret | Rôle |
|---|---|
| `ANDROID_KEYSTORE_BASE64` | clé de signature (`base64 -w0 release.jks`) |
| `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD` | ses accès |
| `PLAY_SERVICE_ACCOUNT_JSON` | compte de service autorisé dans la Play Console |

Avec la clé Play, chaque release part en brouillon sur la piste de test interne.
Le tout premier envoi d'une app se fait à la main dans la console.

## Modèle de lecture

Embarqué dans l'app au build, d'après `model.lock.json` (dépôt Hugging Face,
commit, sha256). Pour publier un nouveau modèle : renseigner `repo`, puis

```bash
npm run model -- --update <commit sur 40 caractères>
```

Essayer un export local sans le publier :

```bash
MODEL_DIR=/chemin/vers/export npm run model && npx expo run:ios
```

Sans modèle, l'app se construit (hors release) et propose la saisie manuelle.

## License

MIT
