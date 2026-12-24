// Erfundene Künstler und Songs. Sie zeigen, wie die App aussieht, bis jemand verbunden ist.
export const NAME = 'Metallify', CLAIM = 'engrave ur Tracks', ZEICHEN = 'rille', VORSCHAU = false;
// Titel, Künstler, Sekunden, Gewicht, liebste Uhrzeit
export const LIEDER = [
  ['Letzte Bahn', ['Mira Feld'], 183, 30, 23], ['Beton und Glas', ['Mira Feld', 'Kaltstart'], 171, 22, 22], ['Halbes Zimmer', ['Mira Feld'], 204, 14, 23], ['Sag es leiser', ['Mira Feld'], 192, 10, 0],
  ['Volllast', ['Kaltstart'], 148, 16, 17], ['Zwei Grad', ['Kaltstart'], 162, 9, 17], ['Sommerloch', ['Juno Halm'], 215, 13, 8], ['Freibad', ['Juno Halm'], 177, 10, 8],
  ['Nordkreuz', ['Lichtung'], 239, 9, 18], ['Funkstille', ['Lichtung', 'Ada Voss'], 226, 7, 19], ['Kleingeld', ['Tonspur Ost'], 139, 7, 13], ['Rücklicht', ['Ada Voss'], 198, 6, 21],
  ['Papierflieger', ['Kolibri Klub'], 154, 5, 16], ['Hochwasser', ['Elbe 9'], 187, 4, 12], ['Neonregen', ['Vektor'], 211, 4, 1], ['Kompass', ['Nia Bergmann'], 169, 3, 15]
].map(([titel, von, sek, gewicht, uhr]) => ({ titel, von, sek, gewicht, uhr, id: null }));
export const AEHNLICH = [['Wintergarten', 'Mira Feld'], ['Paul Anders', 'Kaltstart'], ['Seerosen', 'Juno Halm'], ['Nachtbus', 'Mira Feld'], ['Fernlicht', 'Kaltstart'], ['Ina Kranz', 'Juno Halm']].map(([name, wie]) => ({ name, wie }));
