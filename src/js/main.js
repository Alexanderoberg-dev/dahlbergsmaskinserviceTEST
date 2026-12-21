/* Hemsidemall – gemensamt skript för alla sidor.
   Allt innehåll byggs av Eleventy, så skriptet sköter bara meny och animationer.
   Sidan fungerar även utan JavaScript. */
(function () {
  "use strict";
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));

  /* ---------- Header ---------- */
  const header = $(".site-header");
  const onScroll = () => header && header.classList.toggle("scrolled", window.scrollY > 10);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  const toggle = $(".menu-toggle");
  const nav = $(".main-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
      if (open) header.classList.add("scrolled"); else onScroll();
    });
    $$("a", nav).forEach((a) => a.addEventListener("click", () => { nav.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); }));
  }

  /* ---------- Sök ----------
     Sökindexet /sokindex.json byggs av Eleventy (src/sokindex.njk) och hämtas
     först när någon öppnar sökrutan. Knapparna med data-search är dolda utan JavaScript. */
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const norm = (s) => String(s || "").toLowerCase().normalize("NFC");
  let index = null;
  const loadIndex = () => index || (index = fetch("/sokindex.json")
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .catch(() => { index = null; return []; }));

  const dialog = document.createElement("div");
  dialog.className = "search-dialog";
  dialog.setAttribute("role", "dialog");
  dialog.setAttribute("aria-modal", "true");
  dialog.setAttribute("aria-label", "Sök på webbplatsen");
  dialog.innerHTML = `
    <div class="search-panel">
      <label class="search-field">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        <span class="sr-only">Sök</span>
        <input type="search" placeholder="Sök på webbplatsen…" autocomplete="off">
        <kbd>Esc</kbd>
      </label>
      <ul class="search-results" aria-live="polite"></ul>
    </div>`;
  document.body.appendChild(dialog);
  const input = $("input", dialog);
  const results = $(".search-results", dialog);
  let active = -1;
  let lastFocus = null;

  const render = async () => {
    const q = norm(input.value.trim());
    active = -1;
    if (!q) {
      results.innerHTML = '<li class="search-empty">Skriv för att söka på webbplatsen.</li>';
      return;
    }
    const poster = await loadIndex();
    if (norm(input.value.trim()) !== q) return; // användaren har hunnit skriva mer
    const terms = q.split(/\s+/);
    const hits = poster
      .map((it) => {
        const t = norm(it.titel), b = norm(it.utdrag + " " + it.text);
        let score = 0;
        for (const term of terms) {
          if (t.includes(term)) score += 3;
          else if (b.includes(term)) score += 1;
          else return null;
        }
        return { it, score };
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score)
      .slice(0, 10);
    results.innerHTML = hits.length
      ? hits.map(({ it }) => `<li><a href="${esc(it.url)}"><span class="type">${esc(it.typ)}</span><span class="title">${esc(it.titel)}</span>${it.utdrag ? `<span class="snip">${esc(it.utdrag)}</span>` : ""}</a></li>`).join("")
      : `<li class="search-empty">Inga träffar för "${esc(input.value)}".</li>`;
  };
  const openSearch = () => {
    lastFocus = document.activeElement;
    dialog.classList.add("open");
    input.value = "";
    render();
    loadIndex();
    setTimeout(() => input.focus(), 10);
  };
  const closeSearch = () => {
    dialog.classList.remove("open");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  };

  $$("[data-search]").forEach((b) => { b.hidden = false; b.addEventListener("click", openSearch); });
  input.addEventListener("input", render);
  dialog.addEventListener("click", (e) => { if (e.target === dialog) closeSearch(); });
  results.addEventListener("click", (e) => { if (e.target.closest("a")) dialog.classList.remove("open"); });
  document.addEventListener("keydown", (e) => {
    const typing = /input|textarea|select/i.test(document.activeElement.tagName) || document.activeElement.isContentEditable;
    if ((e.key === "/" && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k")) { e.preventDefault(); openSearch(); return; }
    if (!dialog.classList.contains("open")) return;
    if (e.key === "Escape") closeSearch();
    const links = $$("a", results);
    if (!links.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      active = (active + (e.key === "ArrowDown" ? 1 : -1) + links.length) % links.length;
      links.forEach((l, i) => l.classList.toggle("active", i === active));
      links[active].scrollIntoView({ block: "nearest" });
    }
    if (e.key === "Enter" && document.activeElement === input) {
      e.preventDefault();
      (links[active] || links[0]).click();
    }
  });

  /* ---------- Kontaktformulär (Formspree via fetch) ----------
     Adressen till Formspree ställs in i src/_data/site.json (contactForm.endpoint).
     Utan JavaScript skickas formuläret som vanligt och Formspree visar sin tacksida. */
  const cform = $("#contact-form");
  if (cform) {
    // Länk som /kontakt/?arende=Förslag väljer ärendet i förväg
    const topic = cform.elements.arende;
    const wanted = new URLSearchParams(location.search).get("arende");
    if (topic && wanted && Array.from(topic.options).some((o) => o.value === wanted)) topic.value = wanted;
    const status = $(".form-status", cform);
    const btn = $("button[type=submit]", cform);
    const btnLabel = $("span", btn);
    const msgs = {
      namn: "Skriv ditt namn.",
      email: "Skriv en giltig e-postadress.",
      message: "Skriv ett meddelande.",
      samtycke: "Du behöver godkänna att vi sparar dina uppgifter."
    };
    const setErr = (name, text) => {
      const el = cform.elements[name];
      const box = $(`[data-error-for="${name}"]`, cform);
      if (el) el.setAttribute("aria-invalid", text ? "true" : "false");
      if (box) box.textContent = text || "";
    };
    const validate = () => {
      let first = null;
      Object.keys(msgs).forEach((name) => {
        const el = cform.elements[name];
        const bad = el.type === "checkbox" ? !el.checked : !el.value.trim() || !el.checkValidity();
        setErr(name, bad ? msgs[name] : "");
        if (bad && !first) first = el;
      });
      if (first) first.focus();
      return !first;
    };
    Object.keys(msgs).forEach((name) => {
      const el = cform.elements[name];
      el.addEventListener(el.type === "checkbox" ? "change" : "input", () => {
        if (el.getAttribute("aria-invalid") === "true") setErr(name, "");
      });
    });

    cform.addEventListener("submit", async (e) => {
      e.preventDefault();
      status.className = "form-status"; status.textContent = "";
      if (!validate()) return;
      btn.disabled = true; btnLabel.textContent = "Skickar…";
      try {
        const res = await fetch(cform.action, { method: "POST", body: new FormData(cform), headers: { Accept: "application/json" } });
        if (res.ok) {
          const name = esc(cform.elements.namn.value.trim().split(" ")[0]);
          cform.innerHTML = `<div class="form-sent" role="status">
            <div class="ok-icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5 10 17 19 7"/></svg></div>
            <h3>Tack ${name}!</h3>
            <p>Ditt meddelande har skickats. Vi återkommer till dig via e-post.</p>
          </div>`;
          return;
        }
        const data = await res.json().catch(() => ({}));
        if (data.errors && data.errors.length) {
          data.errors.forEach((er) => { if (er.field && msgs[er.field]) setErr(er.field, msgs[er.field]); });
        }
        throw new Error();
      } catch (_) {
        status.className = "form-status err";
        const mail = esc(cform.dataset.fallbackEmail || "");
        status.innerHTML = "Något gick fel och meddelandet kunde inte skickas. Försök igen" + (mail ? ` eller mejla <a href="mailto:${mail}">${mail}</a>.` : ".");
        btn.disabled = false; btnLabel.textContent = "Skicka meddelande";
      }
    });
  }

  /* ==========================================================
     ANIMATIONER
     ========================================================== */
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Dela upp rubriker i ord (behåller t.ex. <em> inuti)
  const splitWords = (el) => {
    let i = 0;
    const walk = (node) => {
      Array.from(node.childNodes).forEach((ch) => {
        if (ch.nodeType === 3) {
          const parts = ch.textContent.split(/(\s+)/);
          const frag = document.createDocumentFragment();
          parts.forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(" ")); return; }
            const w = document.createElement("span"); w.className = "w";
            const wi = document.createElement("span"); wi.className = "wi"; wi.textContent = part;
            wi.style.setProperty("--i", i++);
            w.appendChild(wi); frag.appendChild(w);
          });
          ch.replaceWith(frag);
        } else if (ch.nodeType === 1 && !ch.classList.contains("w")) walk(ch);
      });
    };
    walk(el);
    el.classList.add("split-text");
    el.setAttribute("aria-label", el.textContent.replace(/\s+/g, " ").trim());
  };
  $$(".hero h1, .page-hero h1, .section-head h2, .split h2, .map-info h2").forEach(splitWords);
  const heroH1 = $(".hero h1");
  if (heroH1) heroH1.style.setProperty("--d", "250ms");
  $$(".page-hero h1").forEach((h) => h.style.setProperty("--d", "150ms"));

  // Förskjutning för element i samma rutnät
  $$(".quick-grid, .news-grid, .facts ul, .distance-list").forEach((grid) => {
    Array.from(grid.children).forEach((c, idx) => c.style.setProperty("--stagger", idx * 90 + "ms"));
  });
  $$(".facts li").forEach((li) => li.classList.add("reveal-facts"));

  // Räkna upp siffror
  const countUp = (el) => {
    const m = el.textContent.match(/^(\d+)(.*)$/);
    if (!m || reduce) return;
    const end = +m[1], suffix = m[2], start = end > 1000 ? end - 75 : 0, dur = 1600, t0 = performance.now();
    const tick = (t) => {
      const p = Math.min((t - t0) / dur, 1), e = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(start + (end - start) * e) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  // Gemensam observatör: lägger till .in när något syns
  const targets = $$(".reveal, .split-text, .eyebrow, .reveal-facts");
  const show = (el) => {
    el.classList.add("in");
    if (el.classList.contains("reveal-facts")) { const st = $("strong", el); if (st) setTimeout(() => countUp(st), parseInt(getComputedStyle(el).getPropertyValue("--stagger")) || 0); }
  };
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { show(en.target); io.unobserve(en.target); } });
    }, { rootMargin: "0px 0px -10% 0px" });
    targets.forEach((el) => io.observe(el));
  } else targets.forEach(show);
  // Rubriker högst upp visas direkt när sidan laddats
  requestAnimationFrame(() => $$(".hero h1, .page-hero h1").forEach((h) => h.classList.add("in")));

  // Läsförlopp överst + parallax på startbilden
  const bar = document.createElement("div");
  bar.className = "scroll-progress";
  document.body.appendChild(bar);
  const heroMedia = $(".hero-media");
  const heroContent = $(".hero-content");
  let ticking = false;
  const onScrollFx = () => {
    const y = window.scrollY, max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = `scaleX(${max > 0 ? y / max : 0})`;
    if (heroMedia && !reduce && y < innerHeight * 1.2) {
      heroMedia.style.transform = `translate3d(0, ${y * 0.35}px, 0)`;
      heroContent.style.transform = `translate3d(0, ${y * 0.12}px, 0)`;
      heroContent.style.opacity = String(Math.max(0, 1 - y / (innerHeight * 0.75)));
    }
    ticking = false;
  };
  window.addEventListener("scroll", () => { if (!ticking) { requestAnimationFrame(onScrollFx); ticking = true; } }, { passive: true });
  onScrollFx();

  // Ljuskägla som följer muspekaren
  if (window.matchMedia("(hover: hover)").matches) {
    document.addEventListener("pointermove", (e) => {
      const card = e.target.closest(".quick-card, .news-card");
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--mx", e.clientX - r.left + "px");
      card.style.setProperty("--my", e.clientY - r.top + "px");
    }, { passive: true });
  }

  // Till salu: filtrera annonser på kategori (utan JS visas alla)
  const adFilter = $("[data-salu-filter]");
  if (adFilter) {
    adFilter.hidden = false;
    const kort = $$("[data-salu-grid] .salu-card");
    adFilter.addEventListener("click", (e) => {
      const knapp = e.target.closest("button[data-kat]");
      if (!knapp) return;
      const kat = knapp.dataset.kat;
      $$("button", adFilter).forEach((b) => b.setAttribute("aria-pressed", String(b === knapp)));
      kort.forEach((k) => { k.hidden = kat !== "" && k.dataset.kategori !== kat; });
    });
  }

  // Till salu: förstoringsvy med bildspel (utan JS går korten direkt till Blocket)
  const vy = $("#annonsvy");
  const vyData = $("#annonsdata");
  if (vy && vyData && typeof vy.showModal === "function") {
    const annonser = JSON.parse(vyData.textContent || "[]");
    const bild = $("[data-bild]", vy), tummar = $("[data-tummar]", vy), raknare = $("[data-raknare]", vy);
    const blocket = $("[data-blocket]", vy);
    let aktuell = null, index = 0;
    const visa = (i) => {
      const lista = aktuell.bilder;
      if (!lista.length) return;
      index = (i + lista.length) % lista.length;
      const b = lista[index];
      bild.src = b.src;
      bild.alt = lista.length > 1 ? `${aktuell.alt}, bild ${index + 1} av ${lista.length}` : aktuell.alt;
      if (b.width) { bild.width = b.width; bild.height = b.height; }
      raknare.textContent = lista.length > 1 ? `${index + 1} / ${lista.length}` : "";
      $$("button", tummar).forEach((t, n) => t.setAttribute("aria-current", String(n === index)));
      const aktivTumme = tummar.children[index];
      if (aktivTumme) aktivTumme.scrollIntoView({ block: "nearest", inline: "nearest" });
    };
    const oppna = (nr) => {
      aktuell = annonser[nr];
      if (!aktuell) return false;
      $("[data-titel]", vy).textContent = aktuell.titel;
      $("[data-pris]", vy).textContent = aktuell.pris;
      $("[data-text]", vy).textContent = aktuell.text;
      const kat = $("[data-kat]", vy);
      kat.textContent = aktuell.kategori;
      kat.hidden = !aktuell.kategori;
      blocket.hidden = !aktuell.url;
      if (aktuell.url) blocket.href = aktuell.url;
      const flera = aktuell.bilder.length > 1;
      vy.classList.toggle("en-bild", !flera);
      vy.classList.toggle("utan-bild", !aktuell.bilder.length);
      tummar.textContent = "";
      if (flera) {
        aktuell.bilder.forEach((b, n) => {
          const t = document.createElement("button");
          t.type = "button";
          t.setAttribute("aria-label", `Visa bild ${n + 1}`);
          const img = document.createElement("img");
          img.src = b.liten || b.src; img.alt = ""; img.loading = "lazy";
          t.appendChild(img);
          t.addEventListener("click", () => visa(n));
          tummar.appendChild(t);
        });
      }
      visa(0);
      document.documentElement.classList.add("vy-oppen");
      vy.showModal();
      return true;
    };
    document.addEventListener("click", (e) => {
      const kort = e.target.closest("a[data-annons]");
      if (!kort || e.metaKey || e.ctrlKey || e.shiftKey) return;
      if (oppna(Number(kort.dataset.annons))) e.preventDefault();
    });
    $("[data-prev]", vy).addEventListener("click", () => visa(index - 1));
    $("[data-next]", vy).addEventListener("click", () => visa(index + 1));
    $("[data-stang]", vy).addEventListener("click", () => vy.close());
    vy.addEventListener("close", () => document.documentElement.classList.remove("vy-oppen"));
    vy.addEventListener("click", (e) => { if (e.target === vy) vy.close(); });
    vy.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") visa(index - 1);
      if (e.key === "ArrowRight") visa(index + 1);
    });
    // Svep mellan bilderna på mobilen
    let startX = null;
    const scen = $("[data-stage]", vy);
    scen.addEventListener("pointerdown", (e) => { startX = e.clientX; });
    scen.addEventListener("pointerup", (e) => {
      if (startX === null) return;
      const dx = e.clientX - startX;
      startX = null;
      if (Math.abs(dx) > 40) visa(index + (dx < 0 ? 1 : -1));
    });
  }
})();

