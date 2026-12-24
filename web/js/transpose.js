// Chord transposition. "Barre" is the finger barre; the movable one is always called "capo".
(function () {
  const MAJOR = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];
  const MINOR = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "G#", "A", "Bb", "B"];
  const SOLFEGE = ["Do", "Do#", "Re", "Mib", "Mi", "Fa", "Fa#", "Sol", "Lab", "La", "Sib", "Si"];
  const NATURALS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const mod = (n) => ((n % 12) + 12) % 12;
  const CHORD = /^([A-G])([#b]?)((?:maj|min|dim|aug|sus|add|m|M|[0-9#b+\-()°ø])*)(?:\/([A-G][#b]?))?$/;
  const parse = (chord) => {
    const m = CHORD.exec(chord);
    return m && { pitch: mod(NATURALS[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0)), quality: m[3], bass: m[4] };
  };
  const isMinor = (quality) => quality.startsWith("m") && !quality.startsWith("maj");

  function shift(chord, semitones) {
    const c = parse(chord);
    if (!c || !mod(semitones)) return chord;
    const bass = c.bass ? "/" + MAJOR[mod(parse(c.bass).pitch + semitones)] : "";
    return (isMinor(c.quality) ? MINOR : MAJOR)[mod(c.pitch + semitones)] + c.quality + bass;
  }

  window.Transpose = {
    mod, shift,
    isChord: (text) => CHORD.test(text),
    pitch: (chord) => parse(chord).pitch,
    // Spanish note name, shown in the interface.
    solfege: (chord) => { const c = parse(chord); return SOLFEGE[c.pitch] + (isMinor(c.quality) ? " menor" : ""); },
    // Name of the key at that pitch, major or minor like the model chord.
    atPitch: (pitch, model) => shift(model, pitch - parse(model).pitch),
  };
})();
