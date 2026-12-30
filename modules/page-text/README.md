# Module local `page-text`

Rend les mots d'une page et leurs boîtes (origine en haut à gauche), au format du
port `src/ports/services/TextExtractor.ts`.

| Entrée | iOS | Android |
|---|---|---|
| PDF avec texte | PDFKit | PdfBox-Android |
| PDF scanné (moins de 5 mots) | Vision | PdfRenderer puis ML Kit |
| Image | Vision | ML Kit |

Autolinké par Expo depuis `modules/`. Reconstruire l'app après tout changement
(`npx expo run:ios` / `npx expo run:android`).

Le modèle a appris sur les mots de PyMuPDF : comparer les découpages de ces
lecteurs sur les mêmes documents reste à faire.
