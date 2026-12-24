// Reads the ChordPro (.cho) files listed in songs/index.json.
(function () {
  const SHORT = { sov: "start_of_verse", soc: "start_of_chorus", sob: "start_of_bridge", eov: "end_of_verse", eoc: "end_of_chorus", eob: "end_of_bridge", t: "title", c: "comment" };
  const LABELS = { verse: "Estrofa", chorus: "Estribillo", bridge: "Puente" }; // shown on screen

  function parseSong(source, id) {
    const song = { id, title: id, artist: "", tags: [], draft: true, capo: 0, key: "", originalKey: "", cover: "", sections: [] };
    let open = null, lastChorus = null;
    const addSection = (type, label, explicit) => {
      open = { type, label, lines: [], explicit };
      song.sections.push(open);
      return open;
    };

    function meta(name, value) {
      if (name === "draft") song.draft = value.toLowerCase() !== "false";
      if (name === "tags") song.tags = value.split(",").map((t) => t.trim()).filter(Boolean);
      if (name === "cover") song.cover = value;
      if (name === "original_key" && Transpose.isChord(value)) song.originalKey = value;
    }

    function directive(name, value) {
      name = SHORT[name] || name;
      if (name === "title") song.title = value || id;
      else if (name === "artist") song.artist = value;
      else if (name === "key") song.key = Transpose.isChord(value) ? value : "";
      else if (name === "capo") song.capo = Number(value) > 0 && Number(value) < 12 ? Math.floor(Number(value)) : 0;
      else if (name === "meta") {
        const [first, ...rest] = value.split(/\s+/);
        meta(first.toLowerCase(), rest.join(" "));
      } else if (name === "comment") {
        song.sections.push({ type: "comment", label: value, lines: [] });
        open = null;
      } else if (name === "chorus" && lastChorus) {
        // {chorus} repeats the last chorus.
        song.sections.push({ ...lastChorus, label: value || lastChorus.label });
        open = null;
      } else if (name.startsWith("start_of_")) {
        const type = name.slice("start_of_".length);
        const section = addSection(type, value || LABELS[type] || "", true);
        if (type === "chorus") lastChorus = section;
      } else if (name.startsWith("end_of_")) open = null;
    }

    for (const raw of source.replace(/^\uFEFF/, "").split(/\r?\n/)) {
      const line = raw.trim();
      if (line.startsWith("#")) continue;
      const found = /^\{\s*([\w-]+)\s*(?::\s*(.*?))?\s*\}$/.exec(line);
      if (found) directive(found[1].toLowerCase(), found[2] || "");
      else if (!line) { if (open && !open.explicit) open = null; }
      else (open || addSection("verse", "", false)).lines.push(line);
    }

    const chords = song.sections.flatMap((s) => s.lines).flatMap((l) => [...l.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1]));
    song.chords = [...new Set(chords.filter(Transpose.isChord))];
    return song;
  }

  async function get(url) {
    const response = await fetch(url, { cache: "no-cache" });
    if (!response.ok) throw new Error(`${url}: ${response.status}`);
    return response;
  }

  /* A file that fails to load is skipped, so one bad song does not break the site. */
  async function loadSongs() {
    const { songs } = await (await get("songs/index.json")).json();
    const results = await Promise.allSettled(songs.map(async (file) =>
      parseSong(await (await get("songs/" + encodeURIComponent(file))).text(), file.replace(/\.cho$/i, ""))));
    results.filter((r) => r.status === "rejected").forEach((r) => console.warn(r.reason));
    return results.filter((r) => r.status === "fulfilled").map((r) => r.value);
  }

  window.ChordPro = { parseSong, loadSongs };
})();
