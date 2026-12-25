# bloop.

Deutschsprachiges Browser-Partyspiel für einen gemeinsamen Bildschirm und bis zu zwölf Handys. Der Host zeigt die Aufgaben. Auf den Handys laufen die Controller. Alle Geräte verwenden denselben Server, ohne App-Installation oder Konto.

## Start im Heimnetz

Auf einem Computer mit Node.js 22 oder neuer im Projektordner ausführen

```sh
npm ci
npm start
```

1. Den Laptop per HDMI mit dem Fernseher verbinden und im Browser `http://localhost:3000` öffnen. Alternativ auf dem Fernseher die im Terminal ausgegebene LAN-Adresse mit Port 3000 aufrufen.
2. **Raum erstellen** anklicken. Die Handys müssen den Computer erreichen können, etwa über dasselbe WLAN. Im Gast-WLAN kann die Kommunikation zwischen Geräten gesperrt sein.
3. Mit der Handykamera den QR-Code scannen. Alternativ im Handy-Browser die Adresse unter dem QR-Code aufrufen, **Raum beitreten** wählen und den vierstelligen Buchstabencode eingeben.
4. In der Lobby bekommt jeder eine eigene Figur. Auf dem Handy ist dein Name hellgrün markiert. Zieh den Steuerknüppel zum Laufen und tippe auf **Hüpfen** zum Springen. Am Computer kannst du als Mitspieler die Pfeiltasten benutzen. Alle sehen die Bewegungen auf dem gemeinsamen Bildschirm und auf ihren Handys.
5. Ein Spiel oder den Party-Mix auswählen. Der Host und das erste verbundene Handy (mit Krone) können die Party starten und zwischen den Runden weiterschalten. Beim Verlassen des Hosts über die Tür-Schaltfläche wird der Raum geschlossen.

Ein Handy reicht zum Ausprobieren. Für Wer von uns?, Kritzelclub und Ausreden! braucht ihr mindestens zwei. Bei genau zwei Spielern entscheidet der Host über die Zeichnungen und Texte. Ab drei Spielern stimmen die Handys ab, ohne für sich selbst stimmen zu können. Alle anderen Spiele funktionieren auch allein.

## Sport mit dem Handy

Bei allen drei Sportspielen schaut ihr zum gemeinsamen Bildschirm. Dort seht ihr die Bahnen, eure Ziele und die Treffer. Auf jedem Handy gibt es eine Steuerfläche mit eurem Namen, der verbleibenden Zeit und dem aktuellen Versuch. Alle spielen gleichzeitig. Pro Spiel sind bis zu 1.000 Partypunkte möglich.

| Spiel | Mit Bewegungssensoren | Mit Touch |
| --- | --- | --- |
| Bowling | Seitlich neigen zum Zielen. Handy festhalten und kurz gerade nach vorn schieben. Die Stärke des Schubs bestimmt das Tempo. | Seitlich ziehen und zum Werfen nach oben wischen. |
| Slalom | Zum Lenken seitlich neigen, zum Geradeausfahren zurück zur Mitte. | Links oder rechts halten, zum Geradeausfahren loslassen. |
| Bogenschießen | Durch Neigen zielen. Steuerfläche berühren und zum Schießen loslassen. | Mit dem Finger über die Steuerfläche ziehen und loslassen. |

Tippt beim Countdown auf **Neigen aktivieren** und erlaubt den Sensorzugriff. Haltet das Handy ruhig mit dem Bildschirm leicht nach oben. **Zentrieren** setzt die aktuelle Haltung als neue Mitte. Ein kleiner Bereich um die Mitte fängt Zittern ab. Je weiter ihr neigt, desto stärker reagiert die Steuerung. Die Sensordaten werden direkt auf eurem Handy in Spielbefehle umgerechnet. Bei fehlender Freigabe oder fehlendem Signal könnt ihr per Touch spielen.

Beim **Bowling** hat jede Person zusammen 30 Sekunden Zielzeit für alle drei Frames. Die eigene Uhr steht auf der Bahn und auf dem Handy. Sie pausiert vom Abwurf bis zum nächsten spielbereiten Ball. Wer kurz vor Ablauf wirft, bekommt den Wurf noch gewertet. Ihr könnt die rollende Kugel durch seitliches Neigen oder Ziehen in eine Kurve lenken. Kippen allein löst keinen Wurf aus. Wenn euer Handy keine Beschleunigungsdaten liefert, könnt ihr auch bei aktiver Neigung zum Werfen hochwischen.

- Ein **Strike (X)** räumt alle zehn Pins im ersten Wurf ab. Die nächsten zwei Würfe zählen als Bonus.
- Für einen **Spare (/)** räumt ihr im zweiten Wurf die übrigen Pins ab. Der nächste Wurf zählt als Bonus.
- Im letzten Frame gibt es nach einem Strike zwei Zusatzwürfe, nach einem Spare einen. Fünf Strikes in Folge ergeben die Höchstwertung von 90 Bowlingpunkten.

Beim **Bogenschießen** hat jede Person pro Runde genau einen Pfeil und 30 Sekunden zum Zielen. Sobald alle geschossen haben, folgt die Auswertung. Für alle gelten dieselbe Distanz (15, 20, 25 oder 30 m) und ein konstanter Seitenwind (2,5 bis 6 m/s). Beide Werte stehen direkt über den Scheiben. Der große Pfeil zeigt, wohin der Wind den Schuss ablenkt. Weht er nach rechts, zielt etwas weiter links. Je länger der Flug, desto stärker die Abweichung. Die Mitte zählt zehn Ringe und bringt 1.000 Partypunkte.

Nur der Host lädt Three.js vom Spielserver. Browser mit WebGL 2 zeigen die 3D-Spielfelder. Ohne WebGL bleibt die 2D-Ansicht mit denselben Regeln und derselben Steuerung spielbar.

### HTTPS für die Neigungssteuerung

Die normale WLAN-Adresse über HTTP unterstützt Touch. Für die [Lagesensoren](https://developer.mozilla.org/en-US/docs/Web/API/Window/deviceorientation_event) braucht der Handy-Browser eine sichere Verbindung. Nutzt entweder die HTTPS-Adresse eines bestehenden Reverse Proxys als `PUBLIC_URL` oder startet den Server direkt mit einem Zertifikat und dem passenden Schlüssel. Beispiel mit eigenen Pfaden und eigenem Hostnamen

```sh
TLS_CERT=/pfad/zur/fullchain.pem TLS_KEY=/pfad/zum/key.pem \
  PUBLIC_URL=https://spiel.example.org:3000 npm start
```

Der Hostname muss vom Handy aus erreichbar sein und zum Zertifikat passen. Das Handy muss dem Zertifikat vertrauen. Bewahrt den Schlüssel außerhalb von `public/` auf. Öffnet die HTTPS-Adresse auch am Fernseher und scannt den neuen QR-Code. `PUBLIC_URL` allein ändert nur den Einladungslink.

## Betrieb

- Express und Socket.IO laufen in einem Node-Prozess. Der Standardport ist 3000, änderbar mit `PORT`. Für viele gleichzeitige Räume oder öffentlichen Betrieb sind zusätzliche Schutzmaßnahmen wie Ratenbegrenzung und Moderation sinnvoll.
- Wenn der QR-Code wegen VPN oder mehrerer Netzwerkkarten die falsche Adresse enthält, beim Start die erreichbare Basisadresse festlegen, z. B. `PUBLIC_URL=http://192.168.1.23:3000 npm start`. Bei einem externen Hosting eine eigene HTTPS-Adresse verwenden und WebSockets sowie HTTP-Polling am Reverse Proxy erlauben. Die Anwendung erwartet den Root-Pfad.
- Räume, Zeichnungen und Punkte liegen im Arbeitsspeicher. Ein Serverneustart löscht sie. Völlig leere Räume verfallen nach rund 30 Minuten. Im selben Tab kann man nach einem Verbindungsabbruch weiterspielen. Während der Lobby wird ein getrennter Spielerplatz 60 Sekunden reserviert. Neue Spieler treten zwischen Partien in der Lobby bei.
- Bei Reaktion und Zeitgefühl zählt der Eingang beim Server. Unterschiede in der Netzwerklatenz beeinflussen das Ergebnis. Für diese Spiele ist ein gemeinsames lokales Netz am besten.

## Entwicklung und Tests

- `npm run dev` startet den Server mit Node-Watch.
- `npm test` prüft die Lobby-Bewegung, die Regeln, die Sportphysik und die Punktevergabe.
- Bei laufendem Server führt `npm run smoke` einen Browsertest mit einem Host und zwei mobilen Browserkontexten aus. `npm run smoke -- --sports` ergänzt die drei Sportspiele. Über localhost simuliert der Test Sensordaten und eine verweigerte Freigabe. `npm run smoke -- --all` nimmt ein drittes Handy dazu und spielt alle 15 Spiele durch. Chromium wird unter `/usr/bin/chromium` erwartet. Bei Bedarf `CHROMIUM` und `BASE_URL` setzen.

Die Spielbeschreibungen stehen in `public/games.js`, die Aufgaben in `prompts.js`, die Regeln in `engine.js` und der Raumablauf in `server.js`. Die Schrift Archivo und die SVG-Symbole werden lokal ausgeliefert. Die Lizenz der Tabler Icons steht in `public/icons.svg`.
