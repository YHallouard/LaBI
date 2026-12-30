# Adopter Liquid Glass (iOS 26)

*30 décembre 2026.*

## État actuel

L'App Store exige Xcode 26, qui applique le style Liquid Glass par défaut. L'app le
désactive avec `UIDesignRequiresCompatibility: true` (`app.json`, `ios.infoPlist`).

Conséquence : `GlassSurface` (barre d'onglets, en-tête, accueil) n'utilise plus le
verre natif sur iOS 26, mais le flou `BlurView`, comme sur les iOS antérieurs.

## Pourquoi c'est temporaire

Apple annonce le retrait de la clé à la version majeure suivante : une app construite
avec **Xcode 27** l'ignorerait (non confirmé par une note officielle). Tant que la
clé est là, ne pas passer les workflows Xcode Cloud à Xcode 27.

## À faire

- [ ] Retirer la clé et parcourir tous les écrans sur iOS 26, en clair, avec et sans
      « Réduire la transparence ».
- [ ] Barre d'onglets et en-tête : lisibilité du contenu qui défile dessous.
- [ ] Contrôles système : `Switch`, `DateTimePicker`, alertes, modales
      (`AnalysisEditModal`, `CreateProfileModal`, `ProfileScreen`).
- [ ] `PinnedItemsModal` et les `BlurView` posés à côté de surfaces en verre.
- [ ] Icône au format iOS 26.
- [ ] Vérifier que les iOS antérieurs à 26 restent corrects.

## Fini quand

La clé est retirée, les écrans sont validés sur un appareil iOS 26, et le passage à
Xcode 27 est possible.
