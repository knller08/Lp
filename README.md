# AniWorld Skip (Android)

WebView-App fuer aniworld.to mit:
- Popup-/Weiterleitungs-Schutz (neue Fenster und fremde Hauptseiten werden verworfen)
- Werbeblocker (Domain-Liste, wird woechentlich aktualisiert)
- Intro-Markierung pro Staffel mit automatischem Ueberspringen
- Vollbild-Video im Querformat

## APK bauen (ohne Android Studio)
1. Auf github.com ein neues (privates) Repository anlegen.
2. Den ENTPACKTEN Inhalt dieses Ordners hochladen (inkl. Ordner .github).
3. Reiter "Actions" -> "Build APK" -> "Run workflow".
4. Nach ca. 3-5 Minuten: Lauf oeffnen, unter "Artifacts" AniWorldSkip-APK laden, entpacken, installieren.

## Alternativ: Android Studio
Ordner oeffnen, Gradle-Sync abwarten, Run druecken (oder Build > Build APK).
