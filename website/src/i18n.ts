export type Lang = 'en' | 'de';

export const APP = 'https://app.ovavis.com';
export const GH = 'https://github.com/philipphofmann/ovavis';
export const SITE = 'https://ovavis.com';

type Item = { t: string; d: string };
type Phone = Item & { file: string; alt: string };
type SwitchApp = { name: string; file: string; steps: string[]; note: string; src: { label: string; href: string } };

export interface Dict {
  htmlLang: string;
  path: string;
  title: string;
  description: string;
  ogLocale: string;
  skip: string;
  menu: string;
  close: string;
  mainNav: string;
  footerNav: string;
  nav: { privacy: string; features: string; switch: string; install: string; openSource: string; faq: string };
  openApp: string;
  switchTo: { label: string; path: string; hreflang: Lang };
  hero: { icon: string; pre: string; grad: string; lede: string; install: string; note: string };
  privacy: { pre: string; grad: string; lede: string; items: Item[] };
  features: { h: string; lede: string; phones: Phone[]; items: Item[]; noticeStrong: string; notice: string };
  switchSec: { pre: string; grad: string; lede: string; apps: SwitchApp[]; note: string };
  install: { h: string; lede: string; ios: { h: string; steps: string[] }; android: { h: string; steps: string[] }; note: string };
  openSource: { h: string; lede: string; view: string; issue: string };
  faq: { h: string; items: { q: string; a: string; href?: string; link?: string }[] };
  footer: { tagline: string; github: string; imprint: { label: string; href: string }; privacy: { label: string; href: string } };
}

const en: Dict = {
  htmlLang: 'en',
  path: '/',
  title: 'Ovavis, a private period tracker',
  description: 'Ovavis is a private period tracker for iPhone and Android. All data stays on your phone. No account, no server, open source.',
  ogLocale: 'en_US',
  skip: 'Skip to content',
  menu: 'Menu',
  close: 'Close',
  mainNav: 'Main',
  footerNav: 'Footer',
  nav: { privacy: 'Privacy', features: 'Features', switch: 'Import', install: 'Install', openSource: 'Open source', faq: 'FAQ' },
  openApp: 'Open the app',
  switchTo: { label: 'Deutsch', path: '/de/', hreflang: 'de' },
  hero: {
    icon: 'The Ovavis icon, a satin ring with a pink V',
    pre: 'A period tracker that keeps your data ',
    grad: 'on your phone',
    lede: 'Ovavis tracks your cycle, predicts your next period and shows patterns in your history. It has no account and no server. Your data never leaves the device.',
    install: 'Install on your phone',
    note: 'Free and open source. Works on iPhone and Android. Predictions are estimates and are not birth control.',
  },
  privacy: {
    pre: 'Your data stays ',
    grad: 'with you',
    lede: 'Cycle data is some of the most personal data there is. Ovavis keeps it in one place, on your phone.',
    items: [
      { t: 'No account', d: 'Open the app and start. It asks for no sign-up and no email.' },
      { t: 'No server', d: 'The app makes no network requests after it loads. A Content Security Policy allows connections only to its own address.' },
      { t: 'Encrypted on the device', d: 'Your data sits in IndexedDB, encrypted with WebCrypto. A passphrase or a passkey locks it.' },
      { t: 'Backups you hold', d: 'You export a backup file and keep it where you want. Backups can be encrypted.' },
    ],
  },
  features: {
    h: 'Everything you need to follow your cycle',
    lede: 'These are real screens from the app, with demo data.',
    phones: [
      { file: 'today.png', t: 'Today', d: 'Drag along the cycle ring to see any day of your cycle, past or ahead. Tap the phase to learn what happens in your body.', alt: 'The Today screen with the cycle ring on day 12 in the fertile window and a day card below' },
      { file: 'calendar.png', t: 'Calendar', d: 'Look 12 months ahead. Swipe between months, hold a day for a preview and drag across days to mark a period.', alt: 'The Calendar screen with colored days for period, fertile window and ovulation' },
      { file: 'insights.png', t: 'Insights', d: 'See cycle history, flow and pain by day, symptom patterns and everything you track by phase.', alt: 'The Insights screen with average cycle length and a cycle history chart' },
      { file: 'today-light.png', t: 'Light and dark', d: 'Follow your phone setting or choose a mode. Pick one of six backgrounds, from Aurora to Night.', alt: 'The Today screen in light mode on the pink Rosé background' },
    ],
    items: [
      { t: 'Log your day', d: 'Record flow, symptoms and mood with icons and intensity. Choose which categories you track.' },
      { t: 'Understand your cycle', d: 'Insights show cycle length, symptom patterns and cycle health notes.' },
      { t: 'Fit your stage of life', d: 'Switch to conceive, pregnancy or perimenopause mode.' },
      { t: 'Track birth control', d: 'Follow the pill, ring, patch, injection, implant or IUD with reminders for each change.' },
      { t: 'Set your own reminders', d: 'Add reminders with your own title and time, and send them to your calendar.' },
      { t: 'Make it yours', d: 'Choose light or dark mode and one of six backgrounds. Use it in English or German.' },
      { t: 'Share with your doctor', d: 'Create a doctor report as a PDF on your phone.' },
      { t: 'Move in from another app', d: 'Import your history from Clue, Flo, drip and Mensinator.' },
      { t: 'Lock it', d: 'Use a passphrase or a passkey. Export encrypted backups.' },
      { t: 'Use it offline', d: 'The app loads once and then works without a connection.' },
    ],
    noticeStrong: 'Predictions are estimates.',
    notice: 'Ovavis is not birth control. Do not use it to avoid pregnancy.',
  },
  switchSec: {
    pre: 'Bring your ',
    grad: 'history',
    lede: 'Switching from another app does not mean starting over. Export your data there and import the file in Ovavis. The file is read on your phone and goes nowhere else.',
    apps: [
      {
        name: 'Clue', file: 'ZIP with JSON',
        steps: [
          'In Clue, tap More, then Settings, then Download my data, then Request data.',
          'Copy the password that the app shows. The email does not include it.',
          'Open the email from Clue and download the file. The link expires after 72 hours.',
          'In Ovavis, choose the ZIP file and type the password. Ovavis opens it on your phone.',
        ],
        note: 'You do not need to unzip anything. The file never leaves your phone.',
        src: { label: 'Clue help', href: 'https://support.helloclue.com/hc/en-us/articles/17320910724125-How-do-I-get-a-copy-of-my-Clue-data' },
      },
      {
        name: 'Flo', file: 'JSON',
        steps: [
          'In Flo, tap your avatar, then Help, then Contact us.',
          'Send a message that asks for a data export as JSON.',
          'Flo sends the file by email. It may send a password in a second email.',
          'Flo does not publish how long this takes.',
        ],
        note: 'If you get a ZIP file, you can choose it in Ovavis. Menus can differ between app versions.',
        src: { label: 'Flo help', href: 'https://help.flo.health/hc/en-us/articles/360054973811-How-do-I-get-a-copy-of-my-data' },
      },
      {
        name: 'drip', file: 'CSV',
        steps: [
          'In drip, open Settings and find the Data section.',
          'Export your data. drip gives you a CSV file.',
          'Choose Signal as the destination and send the file to your Note to Self chat.',
          'Open that chat and save the file on your phone.',
        ],
        note: 'The export menu name can differ between versions. The drip FAQ describes the Signal route.',
        src: { label: 'drip FAQ', href: 'https://dripapp.org/faq.html' },
      },
      {
        name: 'Mensinator', file: 'JSON',
        steps: [
          'In Mensinator, open Settings and find the export option.',
          'Export your data. Mensinator gives you a JSON file.',
          'Save the file where you can find it on your phone.',
        ],
        note: 'The exact menu name can differ between versions.',
        src: { label: 'Mensinator on F-Droid', href: 'https://fdroid.gitlab.io/jekyll-fdroid/en/packages/com.mensinator.app/' },
      },
    ],
    note: 'Then open Ovavis and tap Import from another app on the first screen. If you already use Ovavis, go to You and open Restore or import. Ovavis also reads a CSV from any other app when it has a date column and a flow or period column.',
  },
  install: {
    h: 'Install Ovavis in a minute',
    lede: 'Ovavis runs in the browser and installs to your Home Screen. It needs no app store.',
    ios: { h: 'iPhone', steps: ['Open app.ovavis.com in Safari.', 'Tap the Share button.', 'Tap Add to Home Screen.', 'Open Ovavis from the Home Screen.'] },
    android: { h: 'Android', steps: ['Open app.ovavis.com in Chrome.', 'Tap the menu button with three dots.', 'Tap Install app or Add to Home screen.', 'Open Ovavis from the Home Screen.'] },
    note: 'Data in the browser tab and in the Home Screen app are separate. Use the Home Screen app from the start. Save a backup file in You now and then, because your phone holds the only copy.',
  },
  openSource: {
    h: 'Open source, so you can check',
    lede: 'You do not have to trust our word on privacy. The full code is public on GitHub. Read it, search it for network calls and build it yourself.',
    view: 'View the source',
    issue: 'Report an issue',
  },
  faq: {
    h: 'Questions',
    items: [
      { q: 'Does Ovavis send my data anywhere?', a: 'No. All data stays on your phone. The app has no account and no server. It makes no network requests after it loads.' },
      { q: 'What happens if I lose my phone?', a: 'Your phone holds the only copy. Export a backup in You now and then and store the file somewhere safe. You can import it on a new phone.' },
      { q: 'Can I use Ovavis as birth control?', a: 'No. Predictions are estimates. Ovavis cannot prevent pregnancy.' },
      { q: 'Can I bring my data from another app?', a: 'Yes. Ovavis imports files from Clue, Flo, drip and Mensinator.', href: '#switch', link: 'See how to export from each app.' },
      { q: 'Why is it a web app?', a: 'It installs from the browser, so it needs no app store account. It runs on iPhone and Android.' },
      { q: 'Why do I need to use the Home Screen app?', a: 'Data in the browser tab and in the Home Screen app are separate. Add Ovavis to the Home Screen first and use only that copy.' },
    ],
  },
  footer: {
    tagline: 'A private period tracker. Predictions are estimates and are not birth control.',
    github: 'GitHub',
    imprint: { label: 'Imprint', href: '/imprint' },
    privacy: { label: 'Privacy', href: '/privacy' },
  },
};

const de: Dict = {
  htmlLang: 'de',
  path: '/de/',
  title: 'Ovavis, ein privater Periodentracker',
  description: 'Ovavis ist ein privater Periodentracker für iPhone und Android. Alle Daten bleiben auf deinem Handy. Kein Konto, kein Server, Open Source.',
  ogLocale: 'de_DE',
  skip: 'Zum Inhalt springen',
  menu: 'Menü',
  close: 'Schließen',
  mainNav: 'Hauptnavigation',
  footerNav: 'Fußbereich',
  nav: { privacy: 'Datenschutz', features: 'Funktionen', switch: 'Import', install: 'Installieren', openSource: 'Open Source', faq: 'Fragen' },
  openApp: 'App öffnen',
  switchTo: { label: 'English', path: '/', hreflang: 'en' },
  hero: {
    icon: 'Das Ovavis-Symbol, ein Ring aus Satin mit einem rosa V',
    pre: 'Ein Periodentracker, bei dem deine Daten ',
    grad: 'auf dem Handy bleiben',
    lede: 'Ovavis zeichnet deinen Zyklus auf, sagt deine nächste Periode voraus und zeigt Muster in deinem Verlauf. Es gibt kein Konto und keinen Server. Deine Daten verlassen das Gerät nie.',
    install: 'Auf dem Handy installieren',
    note: 'Kostenlos und Open Source. Läuft auf iPhone und Android. Die Vorhersagen sind Schätzungen und kein Verhütungsmittel.',
  },
  privacy: {
    pre: 'Deine Daten bleiben ',
    grad: 'bei dir',
    lede: 'Zyklusdaten gehören zu den persönlichsten Daten überhaupt. Ovavis bewahrt sie an einem einzigen Ort auf, auf deinem Handy.',
    items: [
      { t: 'Kein Konto', d: 'Öffne die App und leg los. Sie verlangt weder eine Anmeldung noch eine E-Mail-Adresse.' },
      { t: 'Kein Server', d: 'Nach dem Laden stellt die App keine Netzwerkanfragen. Eine Content Security Policy erlaubt Verbindungen nur zur eigenen Adresse.' },
      { t: 'Verschlüsselt auf dem Gerät', d: 'Deine Daten liegen in IndexedDB und sind mit WebCrypto verschlüsselt. Eine Passphrase oder ein Passkey sperrt sie.' },
      { t: 'Backups in deiner Hand', d: 'Du exportierst eine Backup-Datei und legst sie ab, wo du möchtest. Backups lassen sich verschlüsseln.' },
    ],
  },
  features: {
    h: 'Alles, was du für deinen Zyklus brauchst',
    lede: 'Das sind echte Bildschirme der App, mit Demodaten.',
    phones: [
      { file: 'today.png', t: 'Heute', d: 'Ziehe am Zyklusring und sieh jeden Tag deines Zyklus, vergangene wie kommende. Tippe auf die Phase und erfahre, was in deinem Körper passiert.', alt: 'Der Bildschirm Heute mit dem Zyklusring an Zyklustag 12 im fruchtbaren Fenster und einer Tageskarte darunter' },
      { file: 'calendar.png', t: 'Kalender', d: 'Schau 12 Monate voraus. Wische zwischen den Monaten, halte einen Tag für eine Vorschau und ziehe über mehrere Tage, um eine Periode zu markieren.', alt: 'Der Bildschirm Kalender mit farbigen Tagen für Periode, fruchtbares Fenster und Eisprung' },
      { file: 'insights.png', t: 'Auswertung', d: 'Sieh Zyklusverlauf, Blutung und Schmerzen pro Tag, Symptommuster und alles, was du einträgst, nach Phase sortiert.', alt: 'Der Bildschirm Auswertung mit der durchschnittlichen Zykluslänge und einer Grafik zum Zyklusverlauf' },
      { file: 'today-light.png', t: 'Hell und dunkel', d: 'Folge der Einstellung deines Handys oder wähle einen Modus. Such dir einen von sechs Hintergründen aus, von Aurora bis Nacht.', alt: 'Der Bildschirm Heute im hellen Modus auf dem rosa Hintergrund Rosé' },
    ],
    items: [
      { t: 'Trag deinen Tag ein', d: 'Halte Blutung, Symptome und Stimmung mit Symbolen und Stärke fest. Du wählst selbst, welche Kategorien du erfasst.' },
      { t: 'Versteh deinen Zyklus', d: 'Die Auswertung zeigt Zykluslänge, Symptommuster und Hinweise zur Zyklusgesundheit.' },
      { t: 'Passend zu deiner Lebensphase', d: 'Wechsle in den Modus für Kinderwunsch, Schwangerschaft oder Perimenopause.' },
      { t: 'Verhütung im Blick', d: 'Verfolge Pille, Ring, Pflaster, Spritze, Implantat oder Spirale mit Erinnerungen für jeden Wechsel.' },
      { t: 'Eigene Erinnerungen', d: 'Lege Erinnerungen mit eigenem Titel und eigener Uhrzeit an und schick sie in deinen Kalender.' },
      { t: 'Ganz nach deinem Geschmack', d: 'Wähle den hellen oder dunklen Modus und einen von sechs Hintergründen. Die App gibt es auf Deutsch und auf Englisch.' },
      { t: 'Für deine Ärztin oder deinen Arzt', d: 'Erstelle auf dem Handy einen Bericht als PDF.' },
      { t: 'Von einer anderen App umziehen', d: 'Importiere deinen Verlauf aus Clue, Flo, drip und Mensinator.' },
      { t: 'Mit Sperre', d: 'Nutze eine Passphrase oder einen Passkey. Exportiere verschlüsselte Backups.' },
      { t: 'Auch offline', d: 'Die App lädt einmal und läuft dann ohne Verbindung.' },
    ],
    noticeStrong: 'Die Vorhersagen sind Schätzungen.',
    notice: 'Ovavis ist kein Verhütungsmittel. Nutze es nicht, um eine Schwangerschaft zu vermeiden.',
  },
  switchSec: {
    pre: 'Nimm deinen ',
    grad: 'Verlauf mit',
    lede: 'Der Wechsel von einer anderen App heißt nicht, bei null anzufangen. Exportiere dort deine Daten und importiere die Datei in Ovavis. Die Datei wird auf deinem Handy gelesen und geht nirgendwohin sonst.',
    apps: [
      {
        name: 'Clue', file: 'ZIP mit JSON',
        steps: [
          'Tippe in Clue auf More, dann auf Settings, dann auf Download my data und auf Request data.',
          'Kopiere das Passwort, das die App anzeigt. Die E-Mail enthält es nicht.',
          'Öffne die E-Mail von Clue und lade die Datei herunter. Der Link läuft nach 72 Stunden ab.',
          'Wähle in Ovavis die ZIP-Datei und gib das Passwort ein. Ovavis öffnet sie auf deinem Handy.',
        ],
        note: 'Du musst nichts entpacken. Die Datei verlässt dein Handy nie. Die Menünamen in der deutschen Clue-App können anders lauten.',
        src: { label: 'Clue-Hilfe auf Englisch', href: 'https://support.helloclue.com/hc/en-us/articles/17320910724125-How-do-I-get-a-copy-of-my-Clue-data' },
      },
      {
        name: 'Flo', file: 'JSON',
        steps: [
          'Tippe in Flo auf dein Profilbild, dann auf Hilfe und auf Kontakt.',
          'Schick eine Nachricht, in der du einen Datenexport als JSON anfragst.',
          'Flo schickt die Datei per E-Mail. Das Passwort kommt möglicherweise in einer zweiten E-Mail.',
          'Flo gibt nicht an, wie lange das dauert.',
        ],
        note: 'Bekommst du eine ZIP-Datei, kannst du sie in Ovavis auswählen. Die Menüs können sich je nach App-Version unterscheiden.',
        src: { label: 'Flo-Hilfe auf Englisch', href: 'https://help.flo.health/hc/en-us/articles/360054973811-How-do-I-get-a-copy-of-my-data' },
      },
      {
        name: 'drip', file: 'CSV',
        steps: [
          'Öffne in drip die Einstellungen und such den Bereich Daten.',
          'Exportiere deine Daten. drip liefert eine CSV-Datei.',
          'Wähle Signal als Ziel und schick die Datei an deinen Chat Notiz an mich.',
          'Öffne diesen Chat und speichere die Datei auf deinem Handy.',
        ],
        note: 'Der Name des Exportmenüs kann sich je nach Version unterscheiden. Die drip-FAQ beschreibt den Weg über Signal.',
        src: { label: 'drip-FAQ auf Englisch', href: 'https://dripapp.org/faq.html' },
      },
      {
        name: 'Mensinator', file: 'JSON',
        steps: [
          'Öffne in Mensinator die Einstellungen und such die Exportfunktion.',
          'Exportiere deine Daten. Mensinator liefert eine JSON-Datei.',
          'Speichere die Datei an einem Ort, an dem du sie auf dem Handy wiederfindest.',
        ],
        note: 'Der genaue Name des Menüs kann sich je nach Version unterscheiden.',
        src: { label: 'Mensinator auf F-Droid', href: 'https://fdroid.gitlab.io/jekyll-fdroid/en/packages/com.mensinator.app/' },
      },
    ],
    note: 'Öffne danach Ovavis und tippe auf dem ersten Bildschirm auf den Import aus einer anderen App. Nutzt du Ovavis schon, geh in den Tab Du und öffne die Wiederherstellung oder den Import. Ovavis liest auch eine CSV-Datei aus jeder anderen App, wenn sie eine Datumsspalte und eine Spalte für Blutung oder Periode hat.',
  },
  install: {
    h: 'Ovavis in einer Minute installieren',
    lede: 'Ovavis läuft im Browser und lässt sich auf dem Home-Bildschirm installieren. Du brauchst keinen App-Store.',
    ios: { h: 'iPhone', steps: ['Öffne app.ovavis.com in Safari.', 'Tippe auf Teilen.', 'Tippe auf „Zum Home-Bildschirm“.', 'Öffne Ovavis vom Home-Bildschirm.'] },
    android: { h: 'Android', steps: ['Öffne app.ovavis.com in Chrome.', 'Tippe auf die Menütaste mit den drei Punkten.', 'Tippe auf „App installieren“ oder „Zum Startbildschirm hinzufügen“.', 'Öffne Ovavis vom Startbildschirm.'] },
    note: 'Die Daten im Browser-Tab und in der App auf dem Home-Bildschirm sind getrennt. Nutze von Anfang an die App auf dem Home-Bildschirm. Speichere ab und zu im Tab Du eine Backup-Datei, denn dein Handy hält die einzige Kopie.',
  },
  openSource: {
    h: 'Open Source, damit du nachprüfen kannst',
    lede: 'Du musst uns beim Datenschutz nicht aufs Wort glauben. Der gesamte Code liegt öffentlich auf GitHub. Lies ihn, such ihn nach Netzwerkaufrufen durch und bau die App selbst.',
    view: 'Quellcode ansehen',
    issue: 'Problem melden',
  },
  faq: {
    h: 'Fragen',
    items: [
      { q: 'Schickt Ovavis meine Daten irgendwohin?', a: 'Nein. Alle Daten bleiben auf deinem Handy. Die App hat kein Konto und keinen Server. Nach dem Laden stellt sie keine Netzwerkanfragen.' },
      { q: 'Was passiert, wenn ich mein Handy verliere?', a: 'Dein Handy hält die einzige Kopie. Exportiere ab und zu im Tab Du ein Backup und bewahre die Datei sicher auf. Auf einem neuen Handy kannst du sie importieren.' },
      { q: 'Kann ich mit Ovavis verhüten?', a: 'Nein. Die Vorhersagen sind Schätzungen. Ovavis kann eine Schwangerschaft nicht verhindern.' },
      { q: 'Kann ich meine Daten aus einer anderen App mitnehmen?', a: 'Ja. Ovavis importiert Dateien aus Clue, Flo, drip und Mensinator.', href: '#switch', link: 'So exportierst du aus jeder App.' },
      { q: 'Warum ist es eine Web-App?', a: 'Sie lässt sich aus dem Browser installieren und braucht daher kein Konto in einem App-Store. Sie läuft auf iPhone und Android.' },
      { q: 'Warum soll ich die App vom Home-Bildschirm nutzen?', a: 'Die Daten im Browser-Tab und in der App auf dem Home-Bildschirm sind getrennt. Füge Ovavis zuerst dem Home-Bildschirm hinzu und nutze nur diese Kopie.' },
    ],
  },
  footer: {
    tagline: 'Ein privater Periodentracker. Die Vorhersagen sind Schätzungen und kein Verhütungsmittel.',
    github: 'GitHub',
    imprint: { label: 'Impressum', href: '/impressum' },
    privacy: { label: 'Datenschutz', href: '/datenschutz' },
  },
};

export const dicts: Record<Lang, Dict> = { en, de };
