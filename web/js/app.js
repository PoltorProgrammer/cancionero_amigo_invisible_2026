// The app: home page with the records, and one page per song.
(async function () {
  const findSong = (id) => window.SONGS.find((s) => s.id === id);
  const NO_RESULTS = `<p class="empty">No hay canciones con esos filtros. Quita alguno para ver más.</p>`;
  const $ = (id) => document.getElementById(id);
  const save = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const load = (k) => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const params = new URLSearchParams(location.search);

  try {
    // Drafts are hidden. Add ?drafts to the local address to review them.
    window.SONGS = (await ChordPro.loadSongs()).filter((song) => params.has("drafts") || !song.draft);
  } catch (error) {
    console.warn(error);
    $("records").innerHTML = `<li class="empty">${location.protocol === "file:"
      ? "Para ver las canciones, abre el cancionero con «open-songbook.bat»."
      : "No se han podido cargar las canciones. Vuelve a cargar la página."}</li>`;
    $("random").disabled = true;
    return;
  }

  /* ---------- Keys ---------- */
  // "shift" is in semitones from the chords as written in the song.
  const writtenKey = (song) => song.key || song.chords[0];
  const originalPitch = (song) => (song.originalKey ? Transpose.pitch(song.originalKey) : Transpose.mod(Transpose.pitch(writtenKey(song)) + song.capo));
  const chordsAt = (song, shift) => song.chords.map((c) => Transpose.shift(c, shift));
  const countBarres = (chords) => chords.filter(Render.isBarre).length;

  /* Easiest way to sound like the original: fewest finger barres, then the lowest capo. */
  function easiest(song) {
    return Array.from({ length: 12 }, (_, shift) => ({
      shift,
      capo: Transpose.mod(originalPitch(song) - Transpose.pitch(Transpose.shift(writtenKey(song), shift))),
      barres: countBarres(chordsAt(song, shift)),
    }))
      .filter((o) => o.capo <= 7)
      .sort((a, b) => a.barres - b.barres || (a.shift ? 1 : 0) - (b.shift ? 1 : 0) || a.capo - b.capo)[0];
  }
  /* How a song opens when she has not chosen anything else. */
  function defaults(song) {
    if (!countBarres(song.chords)) return { shift: 0, useCapo: song.capo > 0, capo: song.capo };
    const e = easiest(song);
    return { shift: e.shift, useCapo: true, capo: e.capo };
  }
  window.SONGS.forEach((song) => {
    const d = defaults(song);
    song.shownChords = chordsAt(song, d.shift);
    // "principiante": only major and minor chords, in a key with no finger barre.
    const plain = song.shownChords.every((c) => /^[A-G][#b]?m?$/.test(c));
    if (song.chords.length && plain && !countBarres(song.shownChords)) song.tags.push("principiante");
  });

  /* ---------- Home ---------- */
  const draftBadge = (song) => (!song.draft ? "" : `<span class="badge">Borrador</span>`);
  let visible = [], sort = "title";
  function renderRecords() {
    const list = [...visible];
    const byTitle = (a, b) => a.title.localeCompare(b.title, "es");
    list.sort(byTitle);
    if (sort === "artist") list.sort((a, b) => a.artist.localeCompare(b.artist, "es") || byTitle(a, b));
    // Songs that have no chords yet go last.
    if (sort === "easiest") list.sort((a, b) => (a.chords.length || 99) - (b.chords.length || 99) || byTitle(a, b));
    $("records").innerHTML = list.map((song) => `<li class="record"><a href="#${song.id}">
      <div class="sleeve"><div class="vinyl"></div>${Render.cover(song)}</div>
      <span class="title">${Render.escapeHtml(song.title)}</span><span class="subtitle">${Render.escapeHtml(song.artist)}</span>
      ${song.chords.length ? `<span class="card-chords">${song.shownChords.join(" ")}</span>` : `<span class="subtitle">Sin acordes todavía</span>`}
      ${draftBadge(song)}</a></li>`).join("") || `<li class="empty">${window.SONGS.length ? NO_RESULTS : "Todavía no hay canciones."}</li>`;
    spotRecord();
  }
  /* With no mouse to hover, one record at a time slides out of its sleeve: the one nearest
     a reading spot. Records sharing a row take turns, left to right. The spot runs from
     the first record to the last as she scrolls from top to bottom. */
  const touch = matchMedia("(hover: none)");
  let spotting = false;
  function spotRecord() {
    if (spotting) return;
    spotting = true;
    requestAnimationFrame(() => {
      spotting = false;
      if ($("home").hidden) return;
      const records = [...$("records").querySelectorAll(".record")];
      const max = document.documentElement.scrollHeight - innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
      const turns = records.map((record) => {
        const row = records.filter((other) => other.offsetTop === record.offsetTop);
        const turn = (row.indexOf(record) - (row.length - 1) / 2) * record.offsetHeight / row.length;
        const box = record.querySelector(".sleeve").getBoundingClientRect();
        return scrollY + box.top + box.height / 2 + turn;
      });
      const spot = turns[0] + progress * (turns[turns.length - 1] - turns[0]);
      const far = turns.map((y) => Math.abs(y - spot));
      const chosen = far.indexOf(Math.min(...far));
      records.forEach((record, i) => record.classList.toggle("out", touch.matches && i === chosen));
    });
  }
  addEventListener("scroll", spotRecord, { passive: true });
  addEventListener("resize", spotRecord);
  touch.addEventListener("change", spotRecord);
  const playable = () => visible.filter((s) => s.chords.length);
  setupFilters($("filters"), $("clear"), (result) => { visible = result; renderRecords(); $("random").disabled = !playable().length; });
  $("filters").append($("tools")); // same row as the tags
  $("sort").addEventListener("click", (e) => {
    const option = e.target.closest("[data-sort]");
    if (!option) return;
    sort = option.dataset.sort;
    $("sort").querySelectorAll("[data-sort]").forEach((b) => b.setAttribute("aria-pressed", b === option));
    $("sort").open = false;
    renderRecords();
  });
  document.addEventListener("click", (e) => { if (!$("sort").contains(e.target)) $("sort").open = false; });
  $("sort").addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    $("sort").open = false;
    $("sort").querySelector("summary").focus();
  });
  $("random").addEventListener("click", () => { const list = playable();
    location.hash = list[Math.floor(Math.random() * list.length)].id; });

  /* ---------- Song page ---------- */
  const book = $("book"), viewport = $("viewport"), flow = $("flow"), spread = $("spread"), view = $("song"), keyDialog = $("key-dialog");
  let current = null, mode = "book", chosenMode = "book", page = 0, pages = 1, perView = 1, views = 1, size = Number(load("size")) || 1.15;
  let speed = 3, scrolling = 0, homeScroll = 0, wakeLock = null;
  let shift = 0, useCapo = false;

  function keyInfo(n) {
    const key = Transpose.shift(writtenKey(current), n);
    const needed = Transpose.mod(originalPitch(current) - Transpose.pitch(key)); // capo fret that sounds like the original
    const capo = useCapo && needed <= 7 ? needed : 0;
    return { key, needed, capo, sounds: Transpose.atPitch(Transpose.pitch(key) + capo, writtenKey(current)), isOriginal: needed === 0 };
  }

  const titleBlock = () => `<div class="song-name"><h2>${Render.escapeHtml(current.title)}</h2><p>${Render.escapeHtml(current.artist)}</p>
        <p class="song-meta">${draftBadge(current)}</p></div>`;
  const backAndCover = () => `<a class="btn back" href="#" aria-label="Volver a los discos" title="Volver a los discos"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12H5m6-6-6 6 6 6"/></svg></a>${Render.cover(current)}`;

  function renderLyrics() {
    const transposed = (line) => line.replace(/\[([^\]]+)\]/g, (_, chord) => `[${Transpose.shift(chord, shift)}]`);
    const chordsOnly = (lines) => lines.length && lines.every((l) => !l.replace(/\[[^\]]*\]/g, "").trim());
    const named = new Set(); // names are shown the first time only, then the colour is enough
    const html = current.sections.map(({ type, label, lines }) => {
      if (type === "comment") return `<p class="comment">${Render.escapeHtml(label)}</p>`;
      const heading = (name) => (!name || named.has(name) ? "" : (named.add(name), `<h3>${Render.escapeHtml(name)}</h3>`));
      return `<section class="${Render.escapeHtml(type)}${chordsOnly(lines) ? " chords-only" : ""}${type === "verse" && label !== "Estrofa" && chordsOnly(lines) ? " instrumental" : ""}">${heading(label)}${lines.map((l) => Render.lyricLine(transposed(l))).join("")}</section>`;
    }).join("");
    flow.innerHTML = (html || `<p class="empty">Esta canción todavía no tiene letra ni acordes.</p>`) + `<i class="end-marker"></i>`;
  }

  function renderSong() {
    view.classList.toggle("no-chords", !current.chords.length);
    if (!current.chords.length) {
      $("song-header").innerHTML = backAndCover() + titleBlock();
      $("key-slot").innerHTML = $("chord-panel").innerHTML = "";
      return renderLyrics();
    }
    const info = keyInfo(shift), chords = chordsAt(current, shift);
    $("song-header").innerHTML = backAndCover() + titleBlock();
    $("key-slot").innerHTML = `
      <div class="key-control">
        <div class="key-marks">${info.capo ? `<span class="badge easy">Capo en el traste ${info.capo}</span>` : ""}${info.isOriginal ? `<span class="badge strong">Original</span>` : ""}${countBarres(chords) ? "" : `<span class="badge easy">Fácil</span>`}</div>
        <div class="key-buttons">
          <button type="button" class="btn" data-action="key-down" aria-label="Bajar medio tono">−</button>
          <button type="button" class="btn primary" data-action="show-keys">Tono ${info.key}</button>
          <button type="button" class="btn" data-action="key-up" aria-label="Subir medio tono">+</button>
        </div>
      </div>`;
    $("chord-panel").innerHTML = chords.map(Render.diagram).join("");
    renderLyrics();
  }

  function renderKeys() {
    const rows = Array.from({ length: 12 }, (_, n) => ({ n, ...keyInfo(n) })).sort((a, b) => Transpose.pitch(a.key) - Transpose.pitch(b.key));
    $("key-list").innerHTML = rows.map((row) => {
      const chords = chordsAt(current, row.n), barres = countBarres(chords);
      const badges = [
        row.isOriginal ? `<span class="badge strong">Tono original</span>` : "",
        barres ? "" : `<span class="badge easy">Fácil</span>`,
      ].join("");
      return `<li><button type="button" class="key-row" data-shift="${row.n}" aria-current="${row.n === shift}">
        <span class="key-name"><b>${row.key}</b>${Transpose.solfege(row.key)}</span>
        <span class="key-details"><span class="key-chords">${chords.join(" ")}</span><span class="key-tags">${row.capo ? `<span>Capo en el traste ${row.capo}</span>` : ""}${badges}</span></span></button></li>`;
    }).join("");
  }

  function setShift(n) {
    shift = Transpose.mod(n);
    save("key-" + current.id, shift);
    renderSong();
    layout();
  }

  /* ---------- Layout: book and scroll ---------- */
  const sizeMenu = $("size-menu"), sizeInput = $("size");
  function setSize(rem) {
    document.documentElement.style.setProperty("--lyric-size", rem + "rem");
    sizeInput.value = Math.round(rem * 100);
    sizeInput.style.setProperty("--done", ((sizeInput.value - sizeInput.min) / (sizeInput.max - sizeInput.min)) * 100 + "%");
  }
  const COLUMN_GAP = 40;
  const TURN_MS = 480;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let turning = null, column = { width: 0, height: 0 }, split = false;

  /* One sheet of paper showing page "n" of the song; blank if there is no such page. */
  function makePage(n, side) {
    const el = document.createElement("div");
    const blank = n < 0 || n >= pages;
    el.className = `page ${side}`;
    el.innerHTML = `<p class="running">${blank ? "" : Render.escapeHtml(side === "right" ? current.artist : current.title)}</p>
      <div class="window">${blank ? "" : `<div class="flow${split ? " split" : ""}">${flow.innerHTML}</div>`}</div>
      <p class="folio">${blank ? "" : n + 1}</p>`;
    const text = el.querySelector(".flow");
    if (text && column.width) {
      Object.assign(text.style, { width: column.width + "px", height: column.height + "px", columnWidth: column.width + "px",
        columnGap: COLUMN_GAP + "px", transform: `translateX(${-n * (column.width + COLUMN_GAP)}px)` });
    }
    return el;
  }

  const sides = () => (perView === 2 ? ["left", "right"] : ["single"]);
  const pagesOfView = (v) => sides().map((side, i) => makePage(v * perView + i, side));

  /* Measures the paper and counts the pages the song needs. */
  function paginate() {
    perView = book.clientWidth >= 640 ? 2 : 1;
    spread.classList.toggle("two", perView === 2);
    pages = 1; column = { width: 0, height: 0 }; split = false;
    spread.replaceChildren(...pagesOfView(0));
    const paper = spread.querySelector(".window");
    column = { width: paper.clientWidth, height: paper.clientHeight };
    const count = (allowSplit) => {
      split = allowSplit;
      const probe = makePage(0, sides()[0]);
      spread.firstElementChild.replaceWith(probe);
      const text = probe.querySelector(".flow");
      const x = text.querySelector(".end-marker").getBoundingClientRect().left - text.getBoundingClientRect().left;
      return Math.round(x / (column.width + COLUMN_GAP)) + 1;
    };
    // Sections stay whole, unless cutting them saves a page turn.
    const whole = count(false), cut = count(true);
    split = Math.ceil(cut / perView) < Math.ceil(whole / perView);
    pages = split ? cut : whole;
    views = Math.ceil(pages / perView);
  }

  const draw = (v) => spread.replaceChildren(...pagesOfView(v));

  function finishTurn() {
    if (!turning) return;
    const { animations, to } = turning;
    turning = null;
    book.classList.remove("turning");
    animations.forEach((a) => a.cancel());
    draw(to);
  }

  /* Flips one leaf: its front is the page you leave, its back the page that arrives. */
  function turn(from, to) {
    const forward = to > from, two = perView === 2;
    const face = (n, side, name) => {
      const el = document.createElement("div");
      el.className = `face ${name}`;
      el.append(makePage(n, side), Object.assign(document.createElement("i"), { className: "shade" }));
      return el;
    };
    const leaf = document.createElement("div");
    leaf.className = `leaf ${forward ? "forward" : "backward"}`;
    let under, angles;
    if (two) {
      under = forward ? [makePage(from * 2, "left"), makePage(to * 2 + 1, "right")]
                      : [makePage(to * 2, "left"), makePage(from * 2 + 1, "right")];
      leaf.append(face(forward ? from * 2 + 1 : from * 2, forward ? "right" : "left", "front"),
                  face(forward ? to * 2 : to * 2 + 1, forward ? "left" : "right", "back"));
      angles = [0, forward ? -180 : 180];
    } else {
      under = [makePage(forward ? to : from, "single")];
      leaf.append(face(forward ? from : to, "single", "front"), face(-1, "single", "back"));
      angles = forward ? [0, -120] : [-120, 0];
    }
    spread.replaceChildren(...under, leaf);
    const timing = { duration: TURN_MS, easing: "cubic-bezier(.45,.05,.35,1)", fill: "forwards" };
    const animate = (selector, frames) => [...leaf.querySelectorAll(selector)].map((el) => el.animate(frames, timing));
    const animations = [
      leaf.animate(angles.map((a) => ({ transform: `rotateY(${a}deg)` })), timing),
      ...animate(".shade", [{ opacity: 0 }, { opacity: 1 }, { opacity: 0 }]),
      // With one page there is nowhere for the leaf to land, so it fades at the far end.
      ...(two ? [] : animate(".face", forward ? [{ opacity: 1 }, { opacity: 1, offset: .5 }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1, offset: .5 }, { opacity: 1 }])),
    ];
    turning = { animations, to };
    book.classList.add("turning");
    animations[0].onfinish = () => { if (turning && turning.animations === animations) finishTurn(); };
  }

  /* Draws the chords as large as the free space allows: the fewer there are, the bigger. */
  const narrow = matchMedia("(max-width: 1099px)");
  function sizeChords() {
    const panel = $("chord-panel"), n = panel.children.length;
    if (!n) return;
    const { clientWidth: across, clientHeight: height } = panel.parentElement;
    let columns = 1, width = 0;
    if (view.classList.contains("sideways")) {
      // Beside the lyrics, between the tone and the play button: as large as fits both ways.
      const side = panel.parentElement, others = [...side.children].filter((c) => c !== panel);
      const down = height - others.reduce((sum, c) => sum + c.offsetHeight, 0) - 8 * others.length;
      for (let c = 3; c <= 6; c++) {
        const rows = Math.ceil(n / c);
        const w = Math.min(60, (across - 10 * (c - 1)) / c, (down - 6 * (rows - 1)) / rows / 1.4);
        if (w > width + 1) { width = w; columns = c; }
      }
      width = Math.max(40, width);
    } else if (narrow.matches) {
      // One row above the page, without taking too much height from the lyrics.
      width = Math.min(across < 600 ? 68 : 100, (across - 8 * (n - 1)) / n);
      if (width < 36) { // too small to read: two even rows
        const half = Math.ceil(n / 2);
        width = Math.max(44, Math.min(60, (across - 8 * (half - 1)) / half));
      }
    } else {
      const room = 300, down = height - $("key-slot").offsetHeight - 22;
      // Try one to three columns below the tone and keep the largest drawings.
      for (let c = 1; c <= 3; c++) {
        const rows = Math.ceil(n / c);
        const w = Math.min(132, (room - 14 * (c - 1)) / c, (down - 16 * (rows - 1)) / rows / 1.25);
        if (w > width + 1) { width = w; columns = c; }
      }
      width = Math.max(72, width);
    }
    panel.style.setProperty("--chord-width", Math.floor(width) + "px");
    panel.style.setProperty("--chord-columns", columns);
    panel.classList.remove("tall");
    if (!narrow.matches) panel.classList.toggle("tall", panel.offsetHeight > height - $("key-slot").offsetHeight - 20);
  }

  /* The cover lines up with the edge of the paper; the back arrow sits centred in the space left of the book.
     Where there is no room for that, the header keeps its normal flow. */
  function alignHeader() {
    const header = $("song-header"), back = header.querySelector(".back"), art = header.querySelector(".cover");
    if (!back || !art) return;
    back.style.marginLeft = art.style.marginLeft = "";
    if (!art.getClientRects().length) return; // hidden on phones
    const start = header.getBoundingClientRect().left, bookLeft = book.getBoundingClientRect().left;
    const arrow = Math.max(0, bookLeft / 2 - back.offsetWidth / 2 - start);
    const gap = parseFloat(getComputedStyle(header).columnGap) || 0;
    const extra = bookLeft + parseFloat(getComputedStyle(book).paddingLeft) - start - arrow - back.offsetWidth - gap;
    if (extra < 0) return;
    back.style.marginLeft = arrow + "px";
    art.style.marginLeft = extra + "px";
  }

  /* The page turner (or the scroll controls) sits centred under the book, without running into the buttons at the sides. */
  function centreUnderBook() {
    const middle = view.querySelector(mode === "scroll" ? ".autoscroll" : ".pager");
    middle.style.left = "";
    if (phone.matches) return; // there is nothing under the book
    const own = middle.getBoundingClientRect(), under = book.getBoundingClientRect();
    let dx = under.left + under.width / 2 - (own.left + own.width / 2);
    for (const [selector, before] of [[".mode-switch", true], [".settings", false]]) {
      const other = view.querySelector(selector).getBoundingClientRect();
      if (other.bottom <= own.top || other.top >= own.bottom) continue; // on another row
      dx = before ? Math.max(dx, Math.min(0, other.right + 8 - own.left)) : Math.min(dx, Math.max(0, other.left - 8 - own.right));
    }
    middle.style.left = dx + "px";
  }

  // Phones always scroll: pages make no sense on a screen that small.
  const phone = matchMedia("(max-width: 700px), (max-height: 500px) and (pointer: coarse)");
  const short = matchMedia("(orientation: landscape) and (max-height: 500px)");
  [phone, short].forEach((query) => query.addEventListener("change", () => layout()));

  function layout() {
    if (!current) return;
    finishTurn();
    mode = phone.matches ? "scroll" : chosenMode;
    view.classList.toggle("phone", phone.matches);
    // On a phone the footer goes: play and text size move up beside the tone.
    // Held sideways, play goes below the chords instead.
    const sideways = phone.matches && short.matches;
    view.classList.toggle("sideways", sideways);
    const autoscroll = view.querySelector(".autoscroll"), settings = view.querySelector(".settings");
    const sizeHome = view.querySelector(phone.matches ? ".toolbar" : ".controls");
    const playHome = sideways ? view.querySelector(".side") : sizeHome;
    if (autoscroll.parentElement !== playHome || settings.parentElement !== sizeHome) {
      playHome.append(autoscroll);
      sizeHome.append(settings);
    }
    const scrollMode = mode === "scroll";
    book.classList.toggle("scrolling", scrollMode);
    view.classList.toggle("scroll-mode", scrollMode);
    if (!scrollMode) stopScroll();
    setSize(size);
    sizeChords();
    if (scrollMode) { spread.replaceChildren(); pages = views = 1; }
    else paginate();
    view.querySelector(".pager").hidden = scrollMode;
    view.querySelector(".autoscroll").hidden = !scrollMode;
    view.querySelector(".mode-switch").dataset.active = mode;
    view.querySelectorAll("[data-mode]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.mode === mode));
    alignHeader();
    showPage(Math.min(page, views - 1));
    centreUnderBook(); // after the dots are drawn: they set the width
  }

  function showPage(n) {
    page = Math.max(0, n);
    if (mode === "book") draw(page);
    updatePager();
  }

  function updatePager() {
    const last = Math.min(pages, (page + 1) * perView), first = page * perView + 1;
    $("page-number").textContent = `${last > first ? `${first}–${last}` : first} de ${pages}`;
    // One dot for each turn of the page; nothing to turn, nothing to show.
    const dots = $("page-dots");
    if (dots.children.length !== views) {
      dots.innerHTML = Array.from({ length: views }, (_, i) =>
        `<button type="button" data-view="${i}" aria-label="Página ${i * perView + 1}"></button>`).join("");
      dots.classList.toggle("many", views > 8);
    }
    [...dots.children].forEach((dot, i) => dot.setAttribute("aria-current", i === page));
    view.querySelector(".pager").style.visibility = views > 1 ? "" : "hidden";
    view.querySelectorAll('[data-action="prev"]').forEach((b) => (b.disabled = page === 0));
    view.querySelectorAll('[data-action="next"]').forEach((b) => (b.disabled = page >= views - 1));
  }

  function goToPage(n) {
    const target = Math.max(0, Math.min(n, views - 1));
    if (mode !== "book" || target === page) return;
    finishTurn();
    const from = page;
    page = target;
    updatePager();
    if (calm.matches) draw(page);
    else turn(from, page);
  }

  /* ---------- Auto-scroll ---------- */
  function showPlaying(on) {
    const b = view.querySelector('[data-action="scroll"]'), name = on ? "Parar" : "Bajar sola";
    b.setAttribute("aria-pressed", on);
    view.classList.toggle("playing", on);
    b.setAttribute("aria-label", name);
    b.title = name;
  }
  function stopScroll() {
    cancelAnimationFrame(scrolling);
    scrolling = 0;
    showPlaying(false);
  }
  function toggleScroll() {
    if (scrolling) return stopScroll();
    showPlaying(true);
    let last = performance.now(), pending = 0;
    const frame = (now) => {
      pending += ((now - last) / 1000) * speed * 6;
      last = now;
      if (pending >= 1) { viewport.scrollTop += Math.floor(pending); pending %= 1; }
      if (viewport.scrollTop + viewport.clientHeight >= viewport.scrollHeight - 1) return stopScroll();
      scrolling = requestAnimationFrame(frame);
    };
    scrolling = requestAnimationFrame(frame);
  }
  function setSpeed(v) {
    speed = Math.max(1, Math.min(10, v));
    $("speed").value = speed;
    $("speed").style.setProperty("--done", `${((speed - 1) / 9) * 100}%`);
    if (current) save("speed-" + current.id, speed);
  }

  $("speed").addEventListener("input", (e) => setSpeed(Number(e.target.value)));

  /* Keep the screen on while playing, where the browser allows it. */
  async function keepAwake() {
    try { wakeLock = await navigator.wakeLock.request("screen"); } catch (e) {}
  }
  document.addEventListener("visibilitychange", () => { if (current && document.visibilityState === "visible") keepAwake(); });

  /* ---------- Navigation ---------- */
  function openSong(song) {
    stopScroll();
    current = song;
    page = 0;
    const d = defaults(song), savedShift = load("key-" + song.id);
    shift = savedShift === null ? d.shift : Transpose.mod(Number(savedShift) || 0);
    useCapo = d.useCapo;
    renderSong();
    $("home").hidden = true;
    view.hidden = false;
    document.title = `${song.title} | El cancionero`;
    viewport.scrollTop = 0;
    setSpeed(Number(load("speed-" + song.id)) || 3);

    chosenMode = params.get("mode") || load("mode-" + song.id);
    // No saved choice: book on wide screens, scroll on phones.
    if (!["book", "scroll"].includes(chosenMode)) chosenMode = book.clientWidth >= 640 ? "book" : "scroll";
    layout();
    keepAwake();
  }

  function route() {
    keyDialog.close();
    finishTurn();
    const song = findSong(decodeURIComponent(location.hash.slice(1)));
    if (song) {
      if (!current) homeScroll = scrollY;
      openSong(song);
      scrollTo(0, 0);
    } else {
      stopScroll();
      current = null;
      if (wakeLock) wakeLock.release().catch(() => {});
      view.hidden = true;
      $("home").hidden = false;
      document.title = "El cancionero";
      scrollTo(0, homeScroll);
      spotRecord();
    }
  }

  view.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.mode) { chosenMode = b.dataset.mode; save("mode-" + current.id, chosenMode); page = 0; return layout(); }
    if (b.dataset.view) return goToPage(Number(b.dataset.view));
    if (b.dataset.shift) { keyDialog.close(); return setShift(Number(b.dataset.shift)); }
    const action = b.dataset.action;
    const refocus = () => view.querySelector(`[data-action="${action}"]`).focus();
    if (action === "key-down" || action === "key-up") {
      setShift(shift + (action === "key-up" ? 1 : -1));
      return refocus();
    }
    if (action === "show-keys") { renderKeys(); keyDialog.showModal(); }
    if (action === "close-keys") keyDialog.close();
    if (action === "prev") goToPage(page - 1);
    if (action === "next") goToPage(page + 1);
    if (action === "scroll") toggleScroll();
    if (action === "slower") setSpeed(speed - 1);
    if (action === "faster") setSpeed(speed + 1);
  });

  /* Text size: the pages are counted again while the slider moves, once per frame at most. */
  let sizing = 0;
  sizeInput.addEventListener("input", () => {
    size = sizeInput.value / 100;
    save("size", size);
    cancelAnimationFrame(sizing);
    sizing = requestAnimationFrame(layout);
  });
  document.addEventListener("pointerdown", (e) => { if (!sizeMenu.contains(e.target)) sizeMenu.open = false; });
  addEventListener("hashchange", () => { sizeMenu.open = false; });

  /* Keyboard and page-turner pedals; swipe on touch screens. */
  document.addEventListener("keydown", (e) => {
    if (!current || keyDialog.open) return;
    if (e.key === "Escape") {
      if (sizeMenu.open) sizeMenu.open = false;
      else location.hash = "";
      return;
    }
    if (e.target.closest("input") || (e.target.closest("button, a, summary") && (e.key === " " || e.key === "Enter"))) return;
    const forward = ["ArrowRight", "PageDown", "ArrowDown", " "].includes(e.key);
    const back = ["ArrowLeft", "PageUp", "ArrowUp"].includes(e.key);
    if (!forward && !back) return;
    if (book.classList.contains("scrolling")) {
      if (e.key === " ") { e.preventDefault(); toggleScroll(); }
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") setSpeed(speed + (e.key === "ArrowRight" ? 1 : -1));
    } else { e.preventDefault(); goToPage(page + (forward ? 1 : -1)); }
  });
  let touchX = null;
  book.addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  book.addEventListener("touchend", (e) => {
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 50) goToPage(page + (dx < 0 ? 1 : -1));
  });

  let timer;
  const relayout = () => { clearTimeout(timer); timer = setTimeout(layout, 150); };
  new ResizeObserver(relayout).observe(book);
  addEventListener("resize", () => { alignHeader(); centreUnderBook(); }); // the book can move without changing size
  document.fonts.addEventListener("loadingdone", relayout);
  addEventListener("hashchange", route);
  document.fonts.ready.then(layout);
  route();
})();
