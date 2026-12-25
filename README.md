# Don't Tell Mom!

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
4. In der Lobby bekommt jeder eine eigene Figur. Auf dem Handy ist dein Name gelb markiert. Zieh den Steuerknüppel zum Laufen und tippe auf **Hüpfen** zum Springen. Am Computer kannst du als Mitspieler die Pfeiltasten benutzen. Alle sehen die Bewegungen auf dem gemeinsamen Bildschirm und auf ihren Handys.
5. Ein Spiel oder den Party-Mix auswählen. Der Host und das erste verbundene Handy (★) können die Party starten und zwischen den Runden weiterschalten. Beim Verlassen des Hosts über die Tür-Schaltfläche wird der Raum geschlossen.

Ein Handy reicht zum Ausprobieren. Für Wer von uns?, Kritzelclub und Ausreden! braucht ihr mindestens zwei. Bei genau zwei Spielern entscheidet der Host über die Zeichnungen und Texte. Ab drei Spielern stimmen die Handys ab, ohne für sich selbst stimmen zu können. Alle anderen Spiele funktionieren auch allein.

## Betrieb

- Express und Socket.IO laufen in einem Node-Prozess. Der Standardport ist 3000, änderbar mit `PORT`. Für viele gleichzeitige Räume oder öffentlichen Betrieb sind zusätzliche Schutzmaßnahmen wie Ratenbegrenzung und Moderation sinnvoll.
- Wenn der QR-Code wegen VPN oder mehrerer Netzwerkkarten die falsche Adresse enthält, beim Start die erreichbare Basisadresse festlegen, z. B. `PUBLIC_URL=http://192.168.1.23:3000 npm start`. Bei einem externen Hosting eine eigene HTTPS-Adresse verwenden und WebSockets sowie HTTP-Polling am Reverse Proxy erlauben. Die Anwendung erwartet den Root-Pfad.
- Räume, Zeichnungen und Punkte liegen im Arbeitsspeicher. Ein Serverneustart löscht sie. Völlig leere Räume verfallen nach rund 30 Minuten. Im selben Tab kann man nach einem Verbindungsabbruch weiterspielen. Während der Lobby wird ein getrennter Spielerplatz 60 Sekunden reserviert. Neue Spieler treten zwischen Partien in der Lobby bei.
- Bei Reaktion und Zeitgefühl zählt der Eingang beim Server. Unterschiede in der Netzwerklatenz beeinflussen das Ergebnis. Für diese Spiele ist ein gemeinsames lokales Netz am besten.

## Entwicklung und Tests

- `npm run dev` startet den Server mit Node-Watch.
- `npm test` testet die Lobby-Bewegung, die Regeln und die Punktevergabe.
- Bei laufendem Server führt `npm run smoke` einen Browsertest mit einem Host und zwei mobilen Browserkontexten aus. Er prüft auch die Touch-Steuerung und die Position nach einer Wiederverbindung. `npm run smoke -- --all` nimmt ein drittes Handy dazu und spielt alle zwölf Spiele durch. Chromium wird unter `/usr/bin/chromium` erwartet. Bei Bedarf `CHROMIUM` und `BASE_URL` setzen.

Die Spielbeschreibungen stehen in `public/games.js`, die Aufgaben in `prompts.js`, die Regeln in `engine.js` und der Raumablauf in `server.js`. Schriften werden lokal über die Fontsource-Pakete ausgeliefert.
