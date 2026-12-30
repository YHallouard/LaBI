# Une barre d'onglets native, avec un bandeau d'actions propre à chaque écran

*Plan revu le 30 décembre 2026. Étape 1 codée sur `feat/tab-bar-native`, pas encore vue sur un appareil.*

**But** : tirer parti de la barre d'onglets d'iOS 26 pour remplacer les boutons flottants, avec la même
expérience sur Android.

## Ce que la revue change

| Premier plan | Maintenant | Raison |
|---|---|---|
| barre maison partout, onglets du système écartés | barre du système sur iOS 26, barre maison ailleurs | iOS 26 a une place pour ces contrôles : le bandeau (`bottomAccessory`) |
| boutons ronds détachés à gauche et à droite | un bandeau au-dessus des onglets | c'est la forme native ; il a la place pour des libellés |
| Upload devient un bouton « + » | Upload reste un onglet | il ouvre un écran de choix ; un onglet sert à naviguer, pas à agir |
| choix de période dans la page | dans le bandeau des graphiques | reste accessible pendant le défilement |
| réduction au défilement à coder partout | fournie par le système sur iOS 26 | à coder seulement pour la barre maison |

Apple réserve la barre d'onglets à la navigation
([HIG](https://developer.apple.com/design/human-interface-guidelines/tab-bars)). Les onglets ne changent
donc **jamais** : c'est le bandeau qui change. Apple ne dit pas si un bandeau peut porter des actions
propres à un écran ; son exemple est le mini-lecteur de Musique. C'est notre choix, pas une consigne.

## Le bandeau selon l'écran

| Écran | Bandeau |
|---|---|
| Accueil, liste des analyses, réglages | aucun |
| Détail d'une analyse | Supprimer · Modifier |
| Upload | aucun |
| Graphiques | 1y · 3y · 5y · Max |

Un écran déclare des données, jamais des composants :

```ts
useTabBarAccessory(content); // { kind: "actions" | "segments", ... } mémoïsé, ou null
```

| | iOS 26 | iOS 18 | Android |
|---|---|---|---|
| Barre | système (étape 3) | maison | maison |
| Matière | Liquid Glass | flou | surface opaque avec ombre |
| Appui | verre interactif | opacité | ondulation |
| Contenu, ordre, libellés | identiques | identiques | identiques |

## Étapes

1. **Bandeau déclaratif, barre maison** (codé). Détail et graphiques migrés ; `TabBarActionButton`,
   `TimeRangeFAB` et `TimeRangeSegmentedPill` supprimés. À valider sur un téléphone Android et un iPhone.
2. **Montée d'Expo**, dans sa propre PR. La barre native de React Navigation demande
   `react-native-screens` ≥ 4.30 selon sa documentation, et les versions ≥ 4.25 demandent React Native
   ≥ 0.82. Le projet est en 4.16 et 0.81 (Expo 54). Les versions 4.19 à 4.24 ont déjà le bandeau, mais
   hors de ce qu'Expo 54 prévoit, avec une ancienne version de l'API : à éviter.
3. **Barre du système sur iOS 26** : `createNativeBottomTabNavigator` (`@react-navigation/bottom-tabs`
   7.24 ou plus, sous-module `unstable` ; absent de la 7.3.10 installée), avec `bottomAccessory` lu depuis
   le même contenu, et `tabBarMinimizeBehavior: "onScrollDown"`. Retirer
   `UIDesignRequiresCompatibility` et traiter `liquid-glass.md`, sinon rien de tout cela n'apparaît.
4. **Barre maison au même niveau** : réduction au défilement, clavier, retour haptique (`expo-haptics`).

## À surveiller à l'étape 3

- L'API de React Navigation est dite instable : ne l'utiliser que dans un seul fichier.
- Le système affiche le bandeau en deux exemplaires (normal et réduit) : aucun état dedans.
- La réduction doit être vérifiée avec les piles JS actuelles (`@react-navigation/stack`).
- Un fondu sur une surface en verre peut l'empêcher de s'afficher : revoir l'animation d'entrée.
- `PrivacyPolicyWebViewScreen` masque la barre : utiliser `tabBarStyle: { display: "none" }`, ou ouvrir la page en
  modale, ce qu'Apple préfère au masquage.
- iOS 27 permet de mettre un onglet en avant (`tabBarRole: "prominent"`) : possible pour Upload.

## Accessibilité

- Cibles d'au moins 44 pt, libellé sur chaque bouton, état « sélectionné » annoncé.
- « Réduire la transparence » : surface opaque. « Réduire les animations » : pas de glissement.
- Lisible avec les grandes tailles de texte.

## À décider

- L'accueil doit-il avoir un bandeau, par exemple « Toutes les analyses » ? (conseil : non)
- Les périodes doivent-elles s'afficher en français (« 1 an ») ?

## Fini quand

Les mêmes parcours se font de la même façon sur iOS et Android, vérifiés sur un appareil de chaque,
et la clé de compatibilité est retirée.
