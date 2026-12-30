# Configurer la CI et protéger les secrets

Tout se fait dans un navigateur et un terminal Linux. Le dépôt est **public** : le code,
les workflows et les journaux sont visibles de tous ; les artefacts, de tout compte GitHub.

## Qui a besoin de quoi

| Plateforme | Où vivent les secrets |
|---|---|
| iOS (Xcode Cloud) | chez Apple. **Rien à mettre dans GitHub** |
| Android, APK de PR | aucun secret |
| Android, release | environnement GitHub `release` |

## 1. Verrouiller `main` (avant d'ajouter le moindre secret)

Qui écrit dans `main` peut modifier un workflow, donc atteindre les secrets.

*Settings → Rules → Rulesets → New branch ruleset* :
- Target : *Default branch* ; Enforcement : *Active* ; liste de contournement vide.
- Cocher *Restrict deletions*, *Block force pushes*, *Require a pull request before merging*.

Ne coche pas *Require status checks* sans savoir ceci : la PR de version de release-please,
créée avec `GITHUB_TOKEN`, ne déclenche pas la CI (la fermer puis la rouvrir la lance).

## 2. Réglages d'Actions

*Settings → Actions → General* :
- *Actions permissions* : « Allow YHallouard, and select non-YHallouard, actions » ; cocher
  *Allow actions created by GitHub*, puis autoriser
  `googleapis/release-please-action@*, r0adkll/upload-google-play@*,
  JamesIves/github-pages-deploy-action@*`.
- Cocher *Require actions to be pinned to a full-length commit SHA*, **une fois la PR #3
  fusionnée** (avant, la publication de la politique de confidentialité échouerait).
- *Approval for running fork pull request workflows* : **all external contributors**.
- *Workflow permissions* : *Read repository contents* ; cocher *Allow GitHub Actions to
  create and approve pull requests* (nécessaire à release-please).

## 3. L'environnement `release`

*Settings → Environments → release* (déjà créé, limité à `main`) :
- *Required reviewers* : toi. Chaque signature attendra alors ton clic.
- *Deployment branches and tags* : `main` seulement.
- Décocher *Allow administrators to bypass configured protection rules*.

Les secrets vont **dans cet environnement**, jamais dans *Repository secrets*.

## 4. La clé de signature Android

Hors du dépôt :

```bash
mkdir -m 700 ~/hemea-keys && cd ~/hemea-keys
keytool -genkeypair -v -keystore release.jks -alias hemea \
  -keyalg RSA -keysize 4096 -validity 10000
```

Garde `release.jks` et son mot de passe dans un gestionnaire de mots de passe.

```bash
R=YHallouard/LaBI
base64 -w0 release.jks | gh secret set ANDROID_KEYSTORE_BASE64 --env release -R $R
gh secret set ANDROID_KEYSTORE_PASSWORD --env release -R $R   # saisie masquée
gh secret set ANDROID_KEY_PASSWORD --env release -R $R        # le même avec keytool récent
gh secret set ANDROID_KEY_ALIAS --env release -R $R --body hemea
```

Ne passe jamais un mot de passe avec `--body` : il resterait dans l'historique du shell.

## 5. Le Play Store (plus tard)

1. Console Google Cloud : créer un compte de service **sans aucun rôle** sur le projet,
   activer l'API *Google Play Android Developer*, télécharger sa clé JSON.
2. Play Console → *Utilisateurs et autorisations* : l'inviter sur **cette application seule**,
   avec le seul droit de publier sur les pistes de test.
3. Envoyer le secret, puis supprimer le fichier :

```bash
gh secret set PLAY_SERVICE_ACCOUNT_JSON --env release -R YHallouard/LaBI < cle.json
shred -u cle.json
```

Une fois l'app publiée : `gh variable set PLAY_RELEASE_STATUS --env release --body completed`.

## 6. Xcode Cloud

- App Store Connect → l'app → *Xcode Cloud* : ajouter le workflow de PR (*Build* iOS, schéma
  `Hemea`, Xcode 26.4 ou plus récent) et, sur `Default`, *Archive* avec distribution TestFlight.
- **Aucun secret** dans les variables d'environnement du workflow de PR.
- GitHub → *Settings → Applications → Installed GitHub Apps* (compte) : l'app Xcode Cloud
  limitée au dépôt `LaBI`.
- Compte Apple : double authentification, pas de clé API tant qu'aucun script n'en a besoin.

## 7. Filets de sécurité

- *Settings → Advanced Security* : *Secret scanning* et *Push protection* (déjà actifs),
  activer *Dependabot alerts* et *security updates*.
- Ton compte GitHub : double authentification avec clé ou application.
- Ne jamais écrire `pull_request_target` dans un workflow, ni `echo` un secret.
- Relire toute PR qui touche `.github/`, `package-lock.json` ou `plugins/`.

## Ce que ça ne couvre pas

Une dépendance malveillante ne voit pas tes clés, mais peut piéger l'application qu'elle
compile, qui sera ensuite signée. Relis les montées de version avant de les fusionner.

## En cas de fuite

- Clé Play : supprimer la clé dans Google Cloud, en créer une autre.
- Clé de signature : avec *Play App Signing*, demander dans la Play Console la
  réinitialisation de la clé d'importation.
- Retirer le secret de GitHub (`gh secret delete NOM --env release`) et vérifier les
  dernières exécutions dans *Actions*.
