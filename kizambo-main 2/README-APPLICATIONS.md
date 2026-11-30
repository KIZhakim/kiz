# Construire l'APK (Android) et l'EXE (Windows)

Rien à installer sur votre ordinateur : GitHub construit les deux applications.

1. Envoyez ce dossier (`kizambo-main`) dans un dépôt GitHub **privé**.
2. Sur GitHub : onglet **Actions** → **Construire APK et EXE** → **Run workflow**.
3. Attendez 10 à 15 minutes. Ouvrez l'exécution terminée, puis téléchargez en bas de page :
   - `KIZAMBO-android-apk` : l'APK à installer sur le téléphone (autorisez « sources inconnues »).
   - `KIZAMBO-windows-exe` : un installateur `.exe` et une version portable.

Notes :
- L'APK est de type « debug » (installable directement). Le Play Store demande une version signée, à faire plus tard.
- Windows peut afficher « éditeur inconnu » : c'est normal sans certificat payant.
- Les données restent dans l'application, sur l'appareil. Faites des sauvegardes JSON régulières.
