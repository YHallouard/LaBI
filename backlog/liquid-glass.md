# Adopter Liquid Glass (iOS 26)

*30 décembre 2026.*

## État actuel

`UIDesignRequiresCompatibility` est retirée : sur iOS 26, `GlassSurface` (barre d'onglets, bandeau,
en-tête, accueil) et les contrôles système prennent le style Liquid Glass. Avant iOS 26, le flou
`BlurView` reste. Le bandeau s'ouvre en zoom et non en fondu, car le verre ne s'affiche pas sous un
parent d'opacité 0. **Rien n'a encore été vu sur un appareil.**

## À faire

- [x] Retirer la clé.
- [ ] Parcourir tous les écrans sur iOS 26, en clair, avec et sans
      « Réduire la transparence ».
- [ ] Barre d'onglets et en-tête : lisibilité du contenu qui défile dessous.
- [ ] Bandeau : ouverture, fermeture et passage d'un écran à l'autre.
- [ ] Contrôles système : `Switch`, `DateTimePicker`, alertes, modales
      (`AnalysisEditModal`, `CreateProfileModal`, `ProfileScreen`).
- [ ] `PinnedItemsModal` et les `BlurView` posés à côté de surfaces en verre.
- [ ] Icône au format iOS 26.
- [ ] Vérifier que les iOS antérieurs à 26 restent corrects.

## Fini quand

Les écrans sont validés sur un appareil iOS 26, et le passage à
Xcode 27 est possible.
