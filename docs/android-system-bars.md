# Android-Systemleisten (Terrakotta)

Die installierte Android-PWA setzt die dynamische `theme-color` passend zur oberen Kante und färbt die vom Browser bereitgestellten Safe-Area-Flächen oben und unten separat. Bei sichtbarer Player-Steuerung gilt `#271E19`, bei ausgeblendeter Vollbildsteuerung `#000000`. Die normale Figurenansicht verwendet `#F1E7DD` am Header und `#F8F2EA` am Fussbereich.

Android/Chrome behalten die letztendliche Kontrolle über die OS-Leisten, deren Icon-Kontrast und gegebenenfalls einen Kontrast-Scrim. Es gibt keine getrennte Web-API für beide OS-Leisten. Das Dark-Theme und bestehende Vollbildmechanik bleiben unverändert; die statische Manifestfarbe bleibt die Dark-Standardfarbe. Bei der Abnahme bitte auf einem Gerät die installierte PWA mit beiden Android-Navigationsarten prüfen.
