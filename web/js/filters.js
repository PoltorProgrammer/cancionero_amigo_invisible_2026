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
      <select class="by-artist" aria-label="Artista"><option value="">Todos los artistas</option>${unique(all.map((s) => s.artist)).map((a) => `<option>${escapeHtml(a)}</option>`).join("")}</select>
      <div class="chips tags">${chips("tags", unique(all.flatMap((s) => s.tags)))}</div>`;
    const selected = { tags: new Set() };
    const search = container.querySelector(".search"), artist = container.querySelector(".by-artist");

    function apply() {
      const query = plain(search.value);
      const result = all.filter((song) =>
        (!query || texts.get(song).includes(query)) &&
        (!artist.value || song.artist === artist.value) &&
        matchesTags(song, [...selected.tags]));
      clearButton.hidden = !(query || artist.value || selected.tags.size);
      onChange(result);
    }

    clearButton.addEventListener("click", () => {
      search.value = artist.value = "";
      selected.tags.clear();
      container.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", "false"));
      apply();
      search.focus({ preventScroll: true });
    });
    container.addEventListener("input", apply);
    container.addEventListener("click", (e) => {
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
