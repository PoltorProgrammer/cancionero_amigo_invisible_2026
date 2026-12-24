// Rendering: covers, chord diagrams and lyric lines with chords above.
(function () {
  // Frets from 6th to 1st string; "x" is not played.
  const OPEN_SHAPES = {
    C: "x32010", A: "x02220", G: "320003", E: "022100", D: "xx0232",
    Am: "x02210", Em: "022000", Dm: "xx0231", A7: "x02020", E7: "020100",
    D7: "xx0212", G7: "320001", B7: "x21202", Fmaj7: "xx3210",
    Am7: "x02010", Em7: "022030", Dm7: "xx0211", Bm7: "x20202", C7: "x32310", Cmaj7: "x32000", Dmaj7: "xx0222", Amaj7: "x02120", Gmaj7: "320002",
    Cadd9: "x32033", A7sus4: "x02033",
    Csus4: "x33010", Gsus4: "330013", D7sus4: "xx0213", E7sus4: "020200", Aadd9: "x02420", Eadd9: "024100", Fadd9: "xx3213", Gadd9: "3x0203",
    Asus2: "x02200", Asus4: "x02230", Dsus2: "xx0230", Dsus4: "xx0233", Esus4: "022200",
  };
  // Barre shapes rooted on the 6th (E) and 5th (A) strings, by chord quality.
  const E_SHAPES = { "": "022100", m: "022000", 7: "020100", m7: "020000", maj7: "021100", sus2: "024400", sus4: "022200", "7sus4": "020200", add9: "024100" };
  const A_SHAPES = { "": "x02220", m: "x02210", 7: "x02020", m7: "x02010", maj7: "x02120", sus2: "x02200", sus4: "x02230", "7sus4": "x02030", add9: "x02420" };

  function shape(name) {
    const base = name.split("/")[0];
    if (OPEN_SHAPES[base]) return { frets: [...OPEN_SHAPES[base]].map((v) => (v === "x" ? -1 : Number(v))), barre: 0 };
    const m = /^([A-G][#b]?)(.*)$/.exec(base);
    if (!m || !(m[2] in E_SHAPES)) return null;
    const pitch = Transpose.pitch(m[1]);
    const onE = Transpose.mod(pitch - 4), onA = Transpose.mod(pitch - 9);
    const useE = onE && (!onA || onE <= onA);
    const fret = useE ? onE : onA;
    return { frets: [...(useE ? E_SHAPES : A_SHAPES)[m[2]]].map((v) => (v === "x" ? -1 : Number(v) + fret)), barre: fret };
  }

  const escapeHtml = (t) => String(t).replace(/[&<>"]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[m]));

  /* Placeholder covers: a different, stable one for each song. */
  const PALETTES = [
    ["#12355b", "#ff6f59", "#f7d488"], ["#3d1e6d", "#ffb400", "#f25f8b"], ["#0b6e4f", "#f4e04d", "#f7f7f2"],
    ["#b3233b", "#ffd6a5", "#2b2d42"], ["#1f7a8c", "#e1e5f2", "#022b3a"], ["#e85d04", "#370617", "#ffba08"],
  ];
  function cover(song) {
    if (song.cover) return `<img class="cover" src="assets/img/covers/${encodeURIComponent(song.cover)}" alt="">`;
    let h = 0;
    for (const l of song.id) h = (h * 31 + l.charCodeAt(0)) >>> 0;
    const [bg, a, b] = PALETTES[h % PALETTES.length];
    const patterns = [
      `<circle cx="50" cy="62" r="34" fill="${a}"/><rect y="62" width="100" height="38" fill="${b}"/>`,
      [0, 1, 2, 3].map((i) => `<circle cx="0" cy="100" r="${100 - i * 24}" fill="${i % 2 ? b : a}"/>`).join(""),
      [0, 1, 2, 3, 4].map((i) => `<rect x="${i * 22 + 4}" y="${18 + ((h >>> i) % 5) * 9}" width="14" height="100" fill="${i % 2 ? b : a}"/>`).join(""),
      `<path d="M0 100 50 12 100 100Z" fill="${a}"/><circle cx="74" cy="26" r="13" fill="${b}"/>`,
      `<circle cx="36" cy="42" r="28" fill="${a}"/><circle cx="64" cy="60" r="28" fill="${b}" opacity=".85"/>`,
    ];
    return `<svg class="cover" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect width="100" height="100" fill="${bg}"/>${patterns[(h >>> 3) % patterns.length]}</svg>`;
  }

  function diagram(name) {
    const s = shape(name);
    if (!s) return `<figure class="diagram"><figcaption>${escapeHtml(name)}</figcaption></figure>`;
    const first = Math.max(...s.frets) > 4 ? s.barre : 1;
    // Four frets, or five for the wider shapes.
    const rows = Math.max(4, Math.max(...s.frets) - first + 1), step = 40 / rows;
    const y = (fret) => 16 + (fret - first + 0.5) * step;
    let svg = "";
    for (let i = 0; i < 6; i++) svg += `<path d="M${10 + i * 8} 16v40" />`;
    for (let i = 0; i <= rows; i++) svg += `<path d="M10 ${16 + i * step}h40" ${i || first > 1 ? "" : 'stroke-width="3"'}/>`;
    if (first > 1) svg += `<text x="1" y="24" font-size="8" fill="currentColor" stroke="none">${first}</text>`;
    if (s.barre) {
      const from = s.frets.indexOf(s.barre), to = s.frets.lastIndexOf(s.barre);
      svg += `<rect class="dot" x="${10 + from * 8 - 3.6}" y="${y(s.barre) - 3.6}" width="${(to - from) * 8 + 7.2}" height="7.2" rx="3.6"/>`;
    }
    s.frets.forEach((fret, i) => {
      const x = 10 + i * 8;
      if (fret < 0) svg += `<path d="M${x - 2.5} 7l5 5m0-5l-5 5" />`;
      else if (fret === 0) svg += `<circle cx="${x}" cy="9.5" r="2.8" />`;
      else if (fret !== s.barre) svg += `<circle class="dot" cx="${x}" cy="${y(fret)}" r="3.6" />`;
    });
    return `<figure class="diagram"><svg viewBox="0 0 60 60" role="img" aria-label="Acorde ${escapeHtml(name)}${s.barre ? ", con cejilla" : ""}">${svg}</svg><figcaption>${escapeHtml(name)}</figcaption></figure>`;
  }

  /* One ChordPro line to HTML: each chord stays with its syllable, even when the line wraps on a phone. */
  function lyricLine(source) {
    const pieces = source.split(/\[([^\]]+)\]/);
    const words = [[]];
    for (let i = 0; i < pieces.length; i += 2) {
      let chord = i ? pieces[i - 1] : "";
      // With enough text after it, a wide chord may overhang instead of stretching the syllable.
      const roomy = pieces[i].trim().length > chord.length + 2;
      pieces[i].split(/(\s+)/).forEach((t) => {
        if (/^\s+$/.test(t)) words.push([]);
        else if (t || chord) { words[words.length - 1].push([chord, t, chord && roomy]); chord = ""; }
      });
    }
    return `<p class="line">${words.filter((w) => w.length).map((w) =>
      `<span class="word">${w.map(([chord, t, overhang]) => `<span class="syl"><b${overhang || !chord ? ' class="overhang"' : ""}>${escapeHtml(chord) || "&nbsp;"}</b><span>${escapeHtml(t) || "&nbsp;"}</span></span>`).join("")}</span>`
    ).join(" ")}</p>`;
  }

  window.Render = {
    escapeHtml, cover, diagram, lyricLine,
    isBarre: (name) => { const s = shape(name); return !s || s.barre > 0; },
  };
})();
