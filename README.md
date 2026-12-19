# Caudalie

Carnet de sommelier personnel pour iPhone : on photographie l’étiquette d’un vin ou d’un spiritueux, l’IA l’identifie, puis on le note dans un journal de dégustation.

- Web app installable (PWA), sans serveur : toutes les données restent dans le navigateur de l’appareil (IndexedDB).
- Lecture d’étiquette : Google Gemini, avec la clé personnelle saisie dans les réglages de l’app (jamais dans ce dépôt).
- Code-barres : lecture avec ZXing, recherche dans Open Food Facts.
- Aucune étape de compilation : les fichiers sont servis tels quels par GitHub Pages.

Installer sur iPhone : ouvrir le site dans Safari, puis « Partager › Sur l’écran d’accueil ».

Pour publier une nouvelle version, changer `VERSION` dans `sw.js`.
