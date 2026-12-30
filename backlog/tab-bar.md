# Refaire la barre d'onglets avec les boutons d'action intégrés

*30 décembre 2026. Plan, rien n'est commencé.*

**But** : un esprit Apple (iOS 26, Liquid Glass) et le même comportement sur Android.

## Aujourd'hui

| Élément | Rôle |
|---|---|
| `TabBar.tsx`, `TabBarButton.tsx` | barre maison : Home, Upload, Charts, avec une pastille qui glisse |
| `TabBarContext.tsx` | chaque écran pousse des éléments React à gauche et à droite ; masque la barre |
| `TabBarActionButton.tsx` | les boutons ronds, utilisés seulement par `AnalysisDetailsScreen` (supprimer, modifier) |
| `TimeRangeSegmentedPill.tsx` | choix de période, dans la page des graphiques |
| `TimeRangeFAB.tsx` | plus affiché nulle part ; seul son type `TimeRangeOption` sert encore |
| `glass/GlassSurface*.tsx` | verre natif ou flou |

Faiblesses : les côtés ont une largeur fixe de 60 pt (un seul bouton par côté), et les écrans
fournissent des composants tout faits, donc chacun peut avoir sa propre apparence.

## Cible

Une **barre maison**, pas les onglets du système : ceux-ci accueillent mal des boutons d'action
libres et diffèrent trop d'Android (essai précédent : branche `feat/expo-router-liquid-glass`).

- Une capsule pour les onglets.
- Des boutons ronds **détachés**, au plus un à gauche et un à droite, selon l'écran.
- Les boutons apparaissent et disparaissent en se séparant de la capsule (`GlassContainer` sur iOS 26,
  animation Reanimated ailleurs).
- La barre se réduit quand on fait défiler vers le bas, et revient quand on remonte.

| | iOS 26 | iOS antérieur | Android |
|---|---|---|---|
| Matière | verre natif | flou (`BlurView`) | surface opaque avec élévation |
| Appui | verre interactif, retour haptique | opacité, retour haptique | ondulation, retour haptique |
| Position, tailles, gestes, animations | identiques | identiques | identiques |

Les écrans **déclarent des actions** au lieu de fournir des composants :

```ts
useTabBarActions({
  left: { icon: "trash", label: "Supprimer", role: "destructive", onPress, loading },
  right: { icon: "edit", label: "Modifier", role: "primary", onPress },
});
```

La barre reste seule responsable de l'apparence.

## Étapes

Après la fusion des PR #3 (CI) et #4 (modèle), dans des PR séparées.

1. **Maquette** des états, à valider avant tout code : chaque onglet, détail d'analyse, barre réduite,
   clair sur iOS 26 et sur Android.
2. **API d'actions** : `useTabBarActions`, et `AnalysisDetailsScreen` migré, sans changer le visuel.
3. **Nouvelle barre** : capsule, boutons détachés, animations ; les trois matières.
4. **Comportements** : réduction au défilement, masquage (`PrivacyPolicyWebViewScreen`), clavier,
   tablette et rotation.
5. **Liquid Glass** : retirer `UIDesignRequiresCompatibility` et traiter `liquid-glass.md` (ce fichier
   est pour l'instant sur la branche de la PR #3).
6. **Ménage** : supprimer `TimeRangeFAB` (déplacer son type) et l'ancienne API de `TabBarContext`.

## Accessibilité

- Cibles d'au moins 44 pt, libellé sur chaque bouton, état « sélectionné » annoncé.
- « Réduire la transparence » : surface opaque. « Réduire les animations » : fondu seul.
- Lisible avec les grandes tailles de texte.

## À décider pendant la maquette

- **Upload** reste-t-il un onglet, ou devient-il le bouton « + » détaché ? (conseil : le bouton « + »,
  car c'est une action et non un lieu)
- Le choix de période des graphiques reste-t-il dans la page ? (conseil : oui)
- Les libellés des onglets restent-ils visibles quand la barre est réduite ?

## Fini quand

Les mêmes parcours se font de la même façon sur iOS et Android, vérifiés sur un appareil de chaque,
et la clé de compatibilité est retirée.
