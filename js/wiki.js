/* Wiki sahifasi: project.html?id=<loyiha-id> */
(() => {
  "use strict";
  const page = document.getElementById("wpage");
  const id = new URLSearchParams(location.search).get("id");
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const render = () => {
    const lang = getLang();
    applyI18n();
    const p = PROJECTS.find((x) => x.id === id);
    if (!p) {
      page.innerHTML = `<h1 class="wtitle">404</h1><p class="wfrom">${t("wiki.notfound")}</p><a class="btn" href="index.html#work"><span>${t("wiki.back")}</span><b>→</b></a>`;
      return;
    }
    document.title = `${p.title} — Wiki · Qobilov Izzatillo`;
    document.body.style.setProperty("--c", p.color);

    const sections = [
      ["overview", t("wiki.overview")], ["how", t("wiki.how")], ["features", t("wiki.features")],
      ["tech", t("wiki.tech")], ["see", t("wiki.see")]
    ];
    const related = PROJECTS.filter((x) => x.id !== p.id)
      .sort((a, b) => (b.cat === p.cat) - (a.cat === p.cat)).slice(0, 3);
    const idx = PROJECTS.indexOf(p) + 1;
    const host = (u) => u.replace(/^https?:\/\//, "").replace(/\/$/, "");
    const ext = 'target="_blank" rel="noopener noreferrer"';
    const links = `<div class="wlinks">
      ${p.url ? `<a class="btn" href="${esc(p.url)}" ${ext}><span>${t("wiki.visit")}</span><b>↗</b></a>` : `<span class="wlinks__off mono">${t("wiki.offline")}</span>`}
      ${p.repo ? `<a class="btn btn--ghost" href="${esc(p.repo)}" ${ext}><span>${t("wiki.code")}</span><b>↗</b></a>` : ""}
    </div>`;

    page.innerHTML = `
      <div class="crumbs mono wfade"><a href="index.html">IQ</a><span>/</span><a href="index.html#work">${t("nav.work")}</a><span>/</span><span>${esc(t("cat." + p.cat))}</span></div>
      <h1 class="wtitle wfade">${esc(p.title)}</h1>
      <div class="wfrom wfade">${t("wiki.from")}</div>
      <div class="wgrid">
        <article class="warticle wfade">
          <p class="lead">${esc(p.summary[lang]).replace(esc(p.title), `<b>${esc(p.title)}</b>`)}</p>
          ${links}
          <nav class="toc"><b>${t("wiki.toc")}</b>
            ${sections.map(([k, h], i) => `<a href="#${k}"><span>${i + 1}</span>${h}</a>`).join("")}
          </nav>
          <h2 id="overview"><span class="n">01</span>${sections[0][1]}</h2>
          <p>${esc(p.overview[lang])}</p>
          <h2 id="how"><span class="n">02</span>${sections[1][1]}</h2>
          <ol>${p.how[lang].map((s) => `<li>${esc(s)}</li>`).join("")}</ol>
          <h2 id="features"><span class="n">03</span>${sections[2][1]}</h2>
          <ul>${p.features[lang].map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
          <h2 id="tech"><span class="n">04</span>${sections[3][1]}</h2>
          <p>${t("wiki.techNote")}</p>
          <div class="chips">${p.stack.map((s) => `<span>${esc(s)}</span>`).join("")}</div>
          <h2 id="see"><span class="n">05</span>${sections[4][1]}</h2>
          <div class="seeall">${related.map((r) => `<a href="project.html?id=${r.id}" style="--c2:${r.color}"><b>${esc(r.title)}</b><small>${esc(r.tagline[lang])}</small></a>`).join("")}</div>
          <div class="note">${t("wiki.disclaimer")}</div>
        </article>
        <aside class="infobox wfade">
          <div class="infobox__head">${esc(p.title)}</div>
          <div class="infobox__img"><div class="pv" style="--c:${p.color}"><span class="mono">${String(idx).padStart(2, "0")} / ${PROJECTS.length}</span><div><b>${esc(p.title)}</b></div></div></div>
          <div class="infobox__cap">${esc(p.tagline[lang])}</div>
          <table>
            <tr><th>${t("wiki.type")}</th><td>${esc(t("cat." + p.cat))}</td></tr>
            <tr><th>${t("wiki.author")}</th><td><a href="index.html">${esc(PROFILE.name)}</a></td></tr>
            <tr><th>${t("wiki.site")}</th><td>${p.url ? `<a href="${esc(p.url)}" ${ext}>${esc(host(p.url))} ↗</a>` : `<span class="muted">${t("wiki.soon")}</span>`}</td></tr>
            ${p.repo ? `<tr><th>${t("wiki.repo")}</th><td><a href="${esc(p.repo)}" ${ext}>GitHub ↗</a></td></tr>` : ""}
            <tr><th>${t("wiki.year")}</th><td>${p.year}</td></tr>
            <tr><th>${t("wiki.status")}</th><td>${esc(p.status[lang])}</td></tr>
            <tr><th>${t("wiki.platform")}</th><td>${esc(p.platform)}</td></tr>
            <tr><th>${t("wiki.langs")}</th><td>${esc(p.langs)}</td></tr>
            <tr><th>${t("wiki.stack")}</th><td>${p.stack.map(esc).join(", ")}</td></tr>
          </table>
        </aside>
      </div>`;
  };

  document.querySelectorAll("[data-lang]").forEach((b) => b.addEventListener("click", () => {
    localStorage.setItem("lang", b.dataset.lang);
    render();
  }));
  document.addEventListener("click", (e) => {
    const a = e.target.closest('.toc a');
    if (!a) return;
    e.preventDefault();
    document.querySelector(a.getAttribute("href"))?.scrollIntoView({ behavior: "smooth" });
  });
  render();
})();
