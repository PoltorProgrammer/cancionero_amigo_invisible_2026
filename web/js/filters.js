// Search box (title, artist and lyrics), artist and tags.
(function () {
  const escapeHtml = Render.escapeHtml;
  // Accents, capitals and punctuation do not count when searching.
  const plain = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  // The words of a song without its chords, which can sit in the middle of a word.
  const lyrics = (song) => song.sections.filter((s) => s.type !== "comment").flatMap((s) => s.lines || []).join(" ").replace(/\[[^\]]*\]/g, "");

  // A song has one language: picking several languages shows all of them.
  const LANGUAGES = ["catalán", "español", "inglés"];
  const matchesTags = (song, chosen) => {
    const languages = chosen.filter((t) => LANGUAGES.includes(t));
    return (!languages.length || languages.some((t) => song.tags.includes(t))) &&
      chosen.filter((t) => !LANGUAGES.includes(t)).every((t) => song.tags.includes(t));
  };

  function setupFilters(container, clearButton, onChange) {
    const all = window.SONGS;
    const texts = new Map(all.map((s) => [s, [s.title, s.artist, lyrics(s)].map(plain).join("\n")]));
    const unique = (list) => [...new Set(list)].sort((a, b) => a.localeCompare(b, "es"));
    const chips = (group, values) => values.map((v) => `<button type="button" class="chip" data-group="${group}" data-value="${escapeHtml(v)}" aria-pressed="false">${escapeHtml(v)}</button>`).join("");
    container.innerHTML = `
      <input type="search" class="search" placeholder="Busca por título, artista o letra" aria-label="Buscar por título, artista o letra">
      <details class="by-artist"><summary aria-label="Artista"><span>Todos los artistas</span></summary><div class="sort-menu">${["", ...unique(all.map((s) => s.artist))].map((a) => `<button type="button" data-artist="${escapeHtml(a)}" aria-pressed="${!a}">${escapeHtml(a || "Todos los artistas")}</button>`).join("")}</div></details>
      <div class="chips tags">${chips("tags", unique(all.flatMap((s) => s.tags)))}<details class="more" hidden><summary aria-label="Más categorías" title="Más categorías">…</summary><div class="chips more-menu"></div></details></div>`;
    const selected = { tags: new Set() };
    const search = container.querySelector(".search"), artists = container.querySelector(".by-artist");
    let artist = ""; // all of them
    function pickArtist(name) {
      artist = name;
      artists.querySelector("summary span").textContent = name || "Todos los artistas";
      artists.querySelectorAll("[data-artist]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.artist === name));
    }

    // The tags take two lines at most; the ones left over go behind "…".
    const tags = container.querySelector(".tags"), more = tags.querySelector(".more"), menu = more.querySelector(".more-menu");
    const markMore = () => more.classList.toggle("active", !!menu.querySelector('[aria-pressed="true"]'));
    function fitTags() {
      if (!tags.clientWidth) return; // the home page is hidden
      more.before(...menu.children);
      more.hidden = true;
      const lines = () => new Set([...tags.children].filter((e) => !e.hidden).map((e) => e.offsetTop)).size;
      if (lines() > 2) {
        more.hidden = false;
        while (lines() > 2 && more.previousElementSibling) menu.prepend(more.previousElementSibling);
      } else more.open = false;
      markMore();
    }
    let width = 0;
    new ResizeObserver(() => {
      if (tags.clientWidth === width) return;
      width = tags.clientWidth;
      fitTags();
    }).observe(tags);
    document.fonts.ready.then(fitTags); // the chips change width when the font arrives
    // Both menus close on a click elsewhere or with Escape.
    for (const drop of [artists, more]) {
      document.addEventListener("click", (e) => { if (!drop.contains(e.target)) drop.open = false; });
      drop.addEventListener("keydown", (e) => {
        if (e.key !== "Escape") return;
        drop.open = false;
        drop.querySelector("summary").focus();
      });
    }

    function apply() {
      const query = plain(search.value);
      const result = all.filter((song) =>
        (!query || texts.get(song).includes(query)) &&
        (!artist || song.artist === artist) &&
        matchesTags(song, [...selected.tags]));
      clearButton.hidden = !(query || artist || selected.tags.size);
      markMore();
      onChange(result);
    }

    clearButton.addEventListener("click", () => {
      search.value = "";
      pickArtist("");
      selected.tags.clear();
      container.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", "false"));
      apply();
      search.focus({ preventScroll: true });
    });
    container.addEventListener("input", apply);
    container.addEventListener("click", (e) => {
      const option = e.target.closest("[data-artist]");
      if (option) {
        pickArtist(option.dataset.artist);
        artists.open = false;
        artists.querySelector("summary").focus({ preventScroll: true });
        return apply();
      }
      const chip = e.target.closest(".chip");
      if (!chip) return;
      const set = selected[chip.dataset.group], value = chip.dataset.value;
      set.has(value) ? set.delete(value) : set.add(value);
      chip.setAttribute("aria-pressed", set.has(value));
      apply();
    });
    apply();
  }

  window.setupFilters = setupFilters;
})();
