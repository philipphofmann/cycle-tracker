/** German strings for the insights area. Keys are the exact English text. */

const times: [string, string][] = [
  ["much more common", "viel häufiger"],
  ["about three times as common", "etwa dreimal so häufig"],
  ["about twice as common", "etwa doppelt so häufig"],
  ["more common", "häufiger"],
];
const places: [string, string][] = [
  ["your period", "während deiner Periode"],
  ["the follicular phase", "in der Follikelphase"],
  ["the fertile window", "im fruchtbaren Fenster"],
  ["the days around ovulation", "in den Tagen um den Eisprung"],
  ["the luteal phase", "in der Lutealphase"],
];

/** One whole sentence per combination, so German can order the parts its own way. */
const differences: Record<string, string> = {};
for (const [te, td] of times) for (const [pe, pd] of places) differences["{label} is " + te + " in " + pe + "."] = "{label} kommt " + pd + " " + td + " vor.";

export const insights: Record<string, string> = {
  ...differences,

  // Calendar
  "Calendar": "Kalender",
  "Today": "Heute",
  "Done": "Fertig",
  "Edit period": "Periode bearbeiten",
  "Legend": "Legende",
  "Period": "Periode",
  "Predicted": "Vorhergesagt",
  "Fertile": "Fruchtbar",
  "Ovulation": "Eisprung",
  "Notes": "Notizen",
  "Tap days to mark your period.": "Tippe auf Tage, um deine Periode zu markieren.",
  "Rough estimates. Dates may shift by several days.": "Grobe Schätzungen. Die Termine können sich um einige Tage verschieben.",
  "period": "Periode",
  "predicted period": "vorhergesagte Periode",
  "fertile window": "fruchtbares Fenster",
  "predicted ovulation": "vorhergesagter Eisprung",
  "has notes": "hat Notizen",
  "today": "heute",

  // Insights
  "Insights": "Auswertung",
  "What your history says, from data on this phone only.": "Das sagt dein Verlauf. Die Daten liegen nur auf diesem Gerät.",
  "Log one more period": "Noch eine Periode eintragen",
  "Log {n} periods": "{n} Perioden eintragen",
  "Insights need two logged periods to measure one full cycle. Start with your latest one, then add the one before it.":
    "Für die Auswertung brauchst du zwei eingetragene Perioden, damit ein ganzer Zyklus messbar ist. Beginne mit deiner letzten Periode und trage dann die davor ein.",
  "You have logged 1 period. One more gives you your first full cycle, and with it your averages and a chart.":
    "Du hast 1 Periode eingetragen. Mit einer weiteren hast du deinen ersten ganzen Zyklus und damit Durchschnittswerte und eine Grafik.",
  "Log a period day": "Periodentag eintragen",
  "Summary": "Übersicht",
  "Average cycle": "Zyklus im Schnitt",
  "Average period": "Periode im Schnitt",
  "days": "Tage",
  "Variation": "Schwankung",
  "Cycles counted": "Gezählte Zyklen",
  "Cycle history": "Zyklusverlauf",
  "Bar chart of your last {n} cycles. Each bar shows cycle length with the period part in pink.":
    "Balkendiagramm deiner letzten {n} Zyklen. Jeder Balken zeigt die Zykluslänge, der Teil mit den Periodentagen ist rosa.",
  "Cycle from {date}, {len} days, period {pl} days, left out of predictions":
    "Zyklus ab {date}, {len} Tage, Periode {pl} Tage, aus den Vorhersagen ausgeschlossen",
  "Cycle from {date}, {len} days, period {pl} days": "Zyklus ab {date}, {len} Tage, Periode {pl} Tage",
  "Left out": "Ausgeschlossen",
  "Period days": "Periodentage",
  "Cycle days": "Zyklustage",
  "Shaded band is {min} to {max} days. Tap a cycle for options.": "Das Band zeigt {min} bis {max} Tage. Tippe auf einen Zyklus für Optionen.",
  "Leave out of predictions": "Aus Vorhersagen ausschließen",
  "Shaded band is {min} to {max} days. Tap or drag across a cycle for options.": "Das Band zeigt {min} bis {max} Tage. Tippe oder wische über einen Zyklus für Optionen.",
  "Started {date}": "Start am {date}",
  "{len} days, {pl} period days": "{len} Tage, {pl} Periodentage",
  "Cycle from {date}, {len} days with {pl} period days. Use this after illness or travel.":
    "Zyklus ab {date}, {len} Tage mit {pl} Periodentagen. Nutze das nach einer Krankheit oder einer Reise.",
  "Temperature": "Temperatur",
  "Basal body temperature from {from} to {to}. Period days are shaded pink.": "Basaltemperatur vom {from} bis {to}. Periodentage sind rosa hinterlegt.",
  "Coverline": "Hilfslinie",
  "Temperature in °C": "Temperatur in °C",
  "Your temperature rise points to ovulation on {date}.": "Dein Temperaturanstieg deutet auf einen Eisprung am {date} hin.",
  "Your positive test points to ovulation on {date}.": "Dein positiver Test deutet auf einen Eisprung am {date} hin.",
  "No temperature rise found yet. It takes three high readings after six lower ones.":
    "Noch kein Temperaturanstieg gefunden. Dafür braucht es drei höhere Werte nach sechs niedrigeren.",
  "Next periods": "Nächste Perioden",
  "{from} to {to}": "{from} bis {to}",
  "around {date}": "um den {date}",
  "Show fewer": "Weniger anzeigen",
  "Show all {n}": "Alle {n} anzeigen",
  "Ranges widen further out because small differences add up.": "Der Bereich wird weiter in der Zukunft größer, weil sich kleine Abweichungen summieren.",

  // Cycle notes
  "Cycle notes": "Zyklushinweise",
  "Based on your last {n} cycles.": "Basierend auf deinen letzten {n} Zyklen.",
  "Based on your last {n} cycles. These notes compare numbers with common ranges. They are not a diagnosis.":
    "Basierend auf deinen letzten {n} Zyklen. Die Hinweise vergleichen Zahlen mit üblichen Bereichen. Sie sind keine Diagnose.",
  "Cycle notes are paused during pregnancy.": "Zyklushinweise sind während der Schwangerschaft pausiert.",
  "Cycle notes need {min} completed cycles. Log 1 more period to see them.":
    "Für Zyklushinweise brauchst du {min} abgeschlossene Zyklen. Trage noch 1 Periode ein, um sie zu sehen.",
  "Cycle notes need {min} completed cycles. Log {need} more periods to see them.":
    "Für Zyklushinweise brauchst du {min} abgeschlossene Zyklen. Trage noch {need} Perioden ein, um sie zu sehen.",
  "Cycle length outside the usual range": "Zykluslänge außerhalb des üblichen Bereichs",
  "{hits} of your last {n} cycles lasted fewer than {min} or more than {max} days. The usual range for adults is {min} to {max} days.":
    "Bei {hits} deiner letzten {n} Zyklen war die Länge kürzer als {min} oder länger als {max} Tage. Bei Erwachsenen sind {min} bis {max} Tage üblich.",
  "If this keeps happening, mention it at your next check-up.": "Hält das an, sprich bei deiner nächsten Kontrolle darüber.",
  "Cycle length varies a lot": "Die Zykluslänge schwankt stark",
  "Your shortest cycle lasted {short} days and your longest {long} days. That is {spread} days apart. Up to {max} days is usual.":
    "Dein kürzester Zyklus dauerte {short} Tage und dein längster {long} Tage. Das sind {spread} Tage Unterschied. Bis zu {max} Tage sind üblich.",
  "If your cycles stay this uneven for a few months, mention it at a check-up.":
    "Bleiben deine Zyklen einige Monate so unregelmäßig, sprich bei einer Kontrolle darüber.",
  "Long periods": "Lange Perioden",
  "{hits} of your last {n} cycles had bleeding for more than {max} days.":
    "Bei {hits} deiner letzten {n} Zyklen dauerte die Blutung länger als {max} Tage.",
  "If long periods continue, mention it at your next check-up.": "Bleiben die Perioden lang, sprich bei deiner nächsten Kontrolle darüber.",
  "No period for a long time": "Lange keine Periode",
  "Your last logged period started {n} days ago.": "Deine letzte eingetragene Periode begann vor {n} Tagen.",
  "If you are not pregnant, talk to a doctor or midwife. A pregnancy test is a simple first step if one could apply.":
    "Bist du nicht schwanger, sprich mit einer Ärztin, einem Arzt oder einer Hebamme. Ein Schwangerschaftstest ist ein einfacher erster Schritt, falls eine Schwangerschaft möglich wäre.",
  "Many heavy days": "Viele Tage mit starker Blutung",
  "In {hits} of your last {n} cycles you logged heavy flow on {days} or more days.":
    "In {hits} deiner letzten {n} Zyklen hast du an {days} oder mehr Tagen eine starke Blutung eingetragen.",
  "Talk to a doctor if heavy flow disrupts your day, if you soak a pad or tampon every hour for several hours, or if you feel dizzy or very tired.":
    "Sprich mit einer Ärztin oder einem Arzt, wenn die starke Blutung deinen Alltag stört, wenn du mehrere Stunden lang stündlich eine Binde oder einen Tampon durchnässt oder wenn dir schwindelig ist oder du sehr müde bist.",
  "Spotting between periods": "Schmierblutung zwischen den Perioden",
  "You logged spotting outside your period in {hits} of your last {n} cycles.":
    "In {hits} deiner letzten {n} Zyklen hast du außerhalb deiner Periode eine Schmierblutung eingetragen.",
  "If it keeps happening, or you also have pain, mention it at your next check-up.":
    "Tritt sie weiter auf oder hast du auch Schmerzen, sprich bei deiner nächsten Kontrolle darüber.",
  "Changes in cycle length are common in perimenopause, so those checks are off.":
    "In der Perimenopause ändert sich die Zykluslänge häufig. Deshalb sind diese Prüfungen aus.",
  "Your cycles are within the usual range.": "Deine Zyklen liegen im üblichen Bereich.",

  // Variation
  "Your cycles are very regular. Length changes by about {sd} days from one cycle to the next.":
    "Deine Zyklen sind sehr regelmäßig. Die Länge ändert sich von Zyklus zu Zyklus um etwa {sd} Tage.",
  "Your cycle length changes by about {sd} days from one cycle to the next. That is common.":
    "Deine Zykluslänge ändert sich von Zyklus zu Zyklus um etwa {sd} Tage. Das ist üblich.",
  "Your cycle length changes by about {sd} days from one cycle to the next. Predictions get a wider range.":
    "Deine Zykluslänge ändert sich von Zyklus zu Zyklus um etwa {sd} Tage. Die Vorhersagen bekommen deshalb einen größeren Spielraum.",

  // Symptom patterns
  "Symptom patterns": "Symptommuster",
  "No symptoms logged on cycle days 1 to {days} yet.": "An den Zyklustagen 1 bis {days} hast du noch keine Symptome eingetragen.",
  "Symptoms by cycle day": "Symptome nach Zyklustag",
  "Grid of {rows} symptoms over cycle days 1 to {days}, from {used} cycles.":
    "Raster mit {rows} Symptomen über die Zyklustage 1 bis {days} aus {used} Zyklen.",
  "Period 1 day": "Periode 1 Tag",
  "Period {n} days": "Periode {n} Tage",
  "Ovulation about day {n}": "Eisprung etwa an Tag {n}",
  "Ovulation day {n}": "Eisprung an Tag {n}",
  "Cycle day": "Zyklustag",
  "{n} of {total} cycles": "{n} von {total} Zyklen",
  "Few cycles to all cycles": "Wenige bis alle Zyklen",
  "Based on 1 cycle. Tap a row for details.": "Basierend auf 1 Zyklus. Tippe auf eine Zeile für Details.",
  "Based on {n} cycles. Tap a row for details.": "Basierend auf {n} Zyklen. Tippe auf eine Zeile für Details.",
  "No symptom repeats on the same day yet. Keep logging.": "Noch wiederholt sich kein Symptom am selben Tag. Trage weiter ein.",
  "day {n}": "Zyklustag {n}",
  "day {from} to {to}": "Zyklustag {from} bis {to}",
  "You logged {name} in {n} of {total} cycles. No single day stands out yet.":
    "{name} hast du in {n} von {total} Zyklen eingetragen. Noch sticht kein einzelner Tag heraus.",
  "You logged {name} on day {day} in {hit} of {of} cycles.": "{name} hast du an Zyklustag {day} in {hit} von {of} Zyklen eingetragen.",
  "You logged {name} on day {from} to {to} in {hit} of {of} cycles.":
    "{name} hast du an den Zyklustagen {from} bis {to} in {hit} von {of} Zyklen eingetragen.",
  "Symptom patterns need at least {min} completed cycles. You have {n} so far.":
    "Für Symptommuster brauchst du mindestens {min} abgeschlossene Zyklen. Bisher hast du {n}.",

  // Trends
  "Mood, energy and sleep by phase": "Stimmung, Energie und Schlaf nach Phase",
  "Log mood, energy or sleep on a few days to see how they change through your cycle.":
    "Trage an einigen Tagen Stimmung, Energie oder Schlaf ein, um zu sehen, wie sie sich im Zyklus verändern.",
  "Percent of days you logged {name}. A dash means fewer than 4 logged days.":
    "Anteil der Tage, an denen du {name} eingetragen hast. Ein Strich bedeutet weniger als 4 eingetragene Tage.",
  "Mood": "Stimmung",
  "Energy": "Energie",
  "Sleep": "Schlaf",
  "Happiness": "Fröhlichkeit",
  "Calm": "Ruhe",
  "Sensitivity": "Empfindsamkeit",
  "Sadness": "Traurigkeit",
  "Anxiety": "Ängstlichkeit",
  "Irritability": "Gereiztheit",
  "PMS mood": "PMS-Stimmung",
  "High energy": "Hohe Energie",
  "Normal energy": "Normale Energie",
  "Low energy": "Wenig Energie",
  "Exhaustion": "Erschöpfung",
  "Good sleep": "Guter Schlaf",
  "Too little sleep": "Zu wenig Schlaf",
  "Restless sleep": "Unruhiger Schlaf",
  "Insomnia": "Schlaflosigkeit",
  "Follicular": "Follikel",
  "Luteal": "Luteal",
  "Not enough data yet. Log {name} in at least {n} cycles.": "Noch zu wenige Daten. Trage {name} in mindestens {n} Zyklen ein.",
  "Not enough data yet to show a clear difference between phases.": "Noch zu wenige Daten für einen klaren Unterschied zwischen den Phasen.",
  "{phase} {n} percent": "{phase} {n} Prozent",
  "{label}, {cells}": "{label}, {cells}",
  "{label}, too few days": "{label}, zu wenige Tage",
  "{cat} by phase, share of logged days.": "{cat} nach Phase, Anteil der eingetragenen Tage.",
  "{cat} by phase. Nothing logged yet.": "{cat} nach Phase. Noch nichts eingetragen.",

  // Report
  "Late": "Verspätet",
  "Unknown": "Unbekannt",
  "Fertile window": "Fruchtbares Fenster",
  "Doctor report": "Arztbericht",
  "Range": "Zeitraum",
  "Last {n} cycles": "Letzte {n} Zyklen",
  "Print or save as PDF": "Drucken oder als PDF sichern",
  "Close": "Schließen",
  "Cycle report": "Zyklusbericht",
  "No complete cycles logged yet": "Noch keine vollständigen Zyklen eingetragen",
  "Created {date} with {app}": "Erstellt am {date} mit {app}",
  "Cycles": "Zyklen",
  "No data": "Keine Daten",
  "1 day": "1 Tag",
  "{n} days": "{n} Tage",
  "{min} and {max} days": "{min} und {max} Tage",
  "Shortest and longest": "Kürzester und längster",
  "Start": "Beginn",
  "Cycle length": "Zykluslänge",
  "Period length": "Periodenlänge",
  "Short": "Kurz",
  "Long": "Lang",
  "1 of {total} cycles falls outside {min} to {max} days.": "1 von {total} Zyklen liegt außerhalb von {min} bis {max} Tagen.",
  "{n} of {total} cycles fall outside {min} to {max} days.": "{n} von {total} Zyklen liegen außerhalb von {min} bis {max} Tagen.",
  "All cycles fall within {min} to {max} days.": "Alle Zyklen liegen innerhalb von {min} bis {max} Tagen.",
  "Most frequent symptoms": "Häufigste Symptome",
  "Symptom": "Symptom",
  "Days logged": "Eingetragene Tage",
  "Usual phase": "Übliche Phase",
  "No symptoms logged in this range.": "In diesem Zeitraum sind keine Symptome eingetragen.",
  "Basal body temperature": "Basaltemperatur",
  "Basal body temperature chart": "Diagramm der Basaltemperatur",
  "{from} to {to}, {n} readings.": "{from} bis {to}, {n} Messwerte.",
  "Medication and supplements": "Medikamente und Supplements",
  "{n} more": "{n} weitere",
  "{n} days changed": "{n} Tage geändert",
  "Created from self-tracked data. Cycle lengths come from logged bleeding days. It does not replace a medical assessment.":
    "Erstellt aus selbst erfassten Daten. Die Zykluslängen ergeben sich aus den eingetragenen Blutungstagen. Der Bericht ersetzt keine ärztliche Beurteilung.",

  // Everything you track
  "Everything you track": "Alles, was du erfasst",
  "Other": "Sonstiges",
  "Tags you log on at least {n} days in your last {cycles} cycles show up here.": "Hier erscheint alles, was du in deinen letzten {cycles} Zyklen an mindestens {n} Tagen einträgst.",
  "Mostly during your period": "Meist während deiner Periode",
  "Mostly in the follicular phase": "Meist in der Follikelphase",
  "Mostly in the fertile window": "Meist im fruchtbaren Fenster",
  "Mostly around ovulation": "Meist um den Eisprung",
  "Mostly in the luteal phase": "Meist in der Lutealphase",
  "Mostly when your period is late": "Meist bei verspäteter Periode",

  // Flow chart
  "Flow and pain": "Blutung und Schmerz",
  "Pain {level}": "Schmerz {level}",
  "No flow logged": "Keine Blutung eingetragen",
  "Cycle from {date}": "Zyklus ab {date}",
  "Spotting to heavy": "Schmierblutung bis stark",
  "Dots show pain": "Punkte zeigen Schmerz",
  "Your heaviest day is usually day {n}.": "Dein stärkster Tag ist meist Tag {n}.",
};
