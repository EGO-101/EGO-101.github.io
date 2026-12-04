/* =====================================================================
   UI: smooth scroll, loader, kursor, i18n, animatsiyalar, loyihalar ro'yxati.
   3D sahna (scene.js) window.APP orqali shu fayl bilan bog'lanadi.
   ===================================================================== */
(() => {
  "use strict";
  const APP = (window.APP = { progress: 0, velocity: 0, mouse: { x: 0, y: 0 }, hoverColor: null, ready: false });
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const hasGsap = typeof window.gsap !== "undefined";
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;

  if (!hasGsap) {
    document.documentElement.classList.add("no-js");
    document.body.classList.remove("is-loading");
    $("#loader")?.remove();
  } else {
    gsap.registerPlugin(ScrollTrigger);
  }

  /* ---------------- Smooth scroll ---------------- */
  let lenis = null;
  if (hasGsap && window.Lenis && !reduce) {
    lenis = new Lenis({ lerp: 0.085, smoothWheel: true });
    lenis.on("scroll", (e) => { APP.velocity = e.velocity; ScrollTrigger.update(); });
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }
  const scrollTo = (target) => {
    if (lenis) lenis.scrollTo(target, { duration: 1.6, easing: (t) => 1 - Math.pow(1 - t, 4) });
    else (typeof target === "string" ? $(target) : target)?.scrollIntoView({ behavior: "smooth" });
  };
  document.addEventListener("click", (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute("href");
    if (id.length < 2 && id !== "#") return;
    e.preventDefault();
    document.body.classList.remove("menu-open");
    scrollTo(id === "#top" || id === "#" ? 0 : id);
  });

  /* Sahifa skroll progressi (3D uchun) */
  const onScroll = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    APP.progress = max > 0 ? scrollY / max : 0;
  };
  addEventListener("scroll", onScroll, { passive: true });

  /* ---------------- Nav ---------------- */
  let lastY = 0;
  const nav = $("#nav");
  addEventListener("scroll", () => {
    const y = scrollY;
    nav.classList.toggle("is-solid", y > 40);
    nav.classList.toggle("is-hidden", y > lastY && y > 400 && !document.body.classList.contains("menu-open"));
    lastY = y;
  }, { passive: true });
  $("#burger").addEventListener("click", () => document.body.classList.toggle("menu-open"));

  /* ---------------- Cursor ---------------- */
  const cursor = $("#cursor");
  const cLabel = $("#cursorLabel");
  let cx = innerWidth / 2, cy = innerHeight / 2;
  addEventListener("mousemove", (e) => {
    cx = e.clientX; cy = e.clientY;
    APP.mouse.x = (cx / innerWidth) * 2 - 1;
    APP.mouse.y = -(cy / innerHeight) * 2 + 1;
  });
  if (hasGsap && finePointer) {
    const dot = $(".cursor__dot"), ring = $(".cursor__ring");
    const dx = gsap.quickTo(dot, "x", { duration: 0.12 }), dy = gsap.quickTo(dot, "y", { duration: 0.12 });
    const rx = gsap.quickTo(ring, "x", { duration: 0.5, ease: "power3" }), ry = gsap.quickTo(ring, "y", { duration: 0.5, ease: "power3" });
    const lx = gsap.quickTo(cLabel, "x", { duration: 0.5, ease: "power3" }), ly = gsap.quickTo(cLabel, "y", { duration: 0.5, ease: "power3" });
    addEventListener("mousemove", () => { dx(cx); dy(cy); rx(cx); ry(cy); lx(cx); ly(cy); });
    document.addEventListener("mouseover", (e) => {
      const el = e.target.closest("a, button, [data-cursor]");
      cursor.classList.toggle("is-hover", !!el && !el.dataset.cursor);
      cursor.classList.toggle("is-label", !!(el && el.dataset.cursor));
      cLabel.textContent = el?.dataset.cursor || "";
    });
  }

  /* ---------------- Magnetic ---------------- */
  const bindMagnetic = (root = document) => {
    if (!hasGsap || !finePointer) return;
    $$(".magnetic", root).forEach((el) => {
      if (el._mag) return; el._mag = true;
      const xTo = gsap.quickTo(el, "x", { duration: 0.6, ease: "elastic.out(1, .4)" });
      const yTo = gsap.quickTo(el, "y", { duration: 0.6, ease: "elastic.out(1, .4)" });
      el.addEventListener("mousemove", (e) => {
        const r = el.getBoundingClientRect();
        xTo((e.clientX - r.left - r.width / 2) * 0.35);
        yTo((e.clientY - r.top - r.height / 2) * 0.35);
      });
      el.addEventListener("mouseleave", () => { xTo(0); yTo(0); });
    });
  };

  /* ---------------- Tilt kartalar ---------------- */
  const bindTilt = () => {
    if (!hasGsap || !finePointer) return;
    $$(".tilt").forEach((el) => {
      el.addEventListener("mousemove", (e) => {
        const r = el.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
        el.style.setProperty("--mx", px * 100 + "%"); el.style.setProperty("--my", py * 100 + "%");
        gsap.to(el, { rotateY: (px - 0.5) * 14, rotateX: (0.5 - py) * 14, duration: 0.6, ease: "power3" });
      });
      el.addEventListener("mouseleave", () => gsap.to(el, { rotateX: 0, rotateY: 0, duration: 1, ease: "elastic.out(1, .5)" }));
    });
  };

  /* ---------------- Split helpers ---------------- */
  const splitChars = (el) => {
    const text = el.dataset.text || el.textContent;
    el.dataset.text = text;
    el.innerHTML = [...text].map((c) => `<span class="char">${c === " " ? "&nbsp;" : c}</span>`).join("");
    return $$(".char", el);
  };
  const splitWords = (el, text) => {
    el.innerHTML = text.split(/\s+/).map((w) => `<span class="w">${w}</span>`).join(" ");
    return $$(".w", el);
  };

  /* ---------------- Typing roles ---------------- */
  let roleTimer = null;
  const startRoles = () => {
    clearTimeout(roleTimer);
    const el = $("#roles");
    const roles = t("hero.roles");
    let i = 0, n = 0, del = false;
    const tick = () => {
      const word = roles[i % roles.length];
      n += del ? -1 : 1;
      el.textContent = word.slice(0, n);
      let wait = del ? 35 : 75;
      if (!del && n === word.length) { del = true; wait = 1800; }
      else if (del && n === 0) { del = false; i++; wait = 300; }
      roleTimer = setTimeout(tick, wait);
    };
    tick();
  };

  /* ---------------- About: so'zlar skroll bilan yonadi ---------------- */
  let aboutST = null;
  const buildAbout = () => {
    const el = $("#aboutBig");
    const words = splitWords(el, t("about.big"));
    words.forEach((w) => { if (/qalqon|щит|shield|himoya|защища|protect/i.test(w.textContent)) w.classList.add("hl"); });
    if (!hasGsap) { words.forEach((w) => (w.style.opacity = 1)); return; }
    aboutST?.scrollTrigger?.kill(); aboutST?.kill();
    aboutST = gsap.to(words, {
      opacity: 1, stagger: 0.1, ease: "none",
      scrollTrigger: { trigger: el, start: "top 80%", end: "bottom 45%", scrub: true }
    });
  };

  /* ---------------- Sarlavhalarni so'zma-so'z ochish ---------------- */
  const buildWordTitles = () => {
    $$(".split-words").forEach((el) => {
      const words = splitWords(el, t(el.dataset.i18n));
      if (!hasGsap) return;
      gsap.fromTo(words, { yPercent: 110, opacity: 0, rotate: 4 }, {
        yPercent: 0, opacity: 1, rotate: 0, duration: 1.1, stagger: 0.06, ease: "expo.out",
        scrollTrigger: { trigger: el, start: "top 85%" }
      });
    });
  };

  /* ---------------- Loyihalar ro'yxati ---------------- */
  const preview = $("#preview"), previewInner = $("#previewInner");
  let pvX, pvY;
  if (hasGsap) {
    pvX = gsap.quickTo(preview, "x", { duration: 0.7, ease: "power3" });
    pvY = gsap.quickTo(preview, "y", { duration: 0.7, ease: "power3" });
    addEventListener("mousemove", (e) => { pvX(e.clientX); pvY(e.clientY); });
  }
  const renderProjects = () => {
    const lang = getLang();
    const list = $("#projects");
    list.innerHTML = PROJECTS.map((p, i) => `
      <li class="project" data-cat="${p.cat}" style="--c:${p.color}">
        <a href="project.html?id=${p.id}" data-cursor="WIKI" data-id="${p.id}">
          <span class="project__num mono">${String(i + 1).padStart(2, "0")}</span>
          <span class="project__title">${p.title}</span>
          <span class="project__tag">${p.tagline[lang]}</span>
          <span class="project__cat mono">${t("cat." + p.cat)}</span>
          <span class="project__arrow">→</span>
        </a>
      </li>`).join("");
    applyFilter(currentFilter, false);
    $$(".project a", list).forEach((a) => {
      const p = PROJECTS.find((x) => x.id === a.dataset.id);
      a.addEventListener("mouseenter", () => {
        APP.hoverColor = p.color;
        previewInner.innerHTML = `<div class="pv" style="--c:${p.color}">
          <span class="mono">${t("cat." + p.cat)} · ${p.year}</span>
          <div><b>${p.title}</b><div class="pv__stack" style="margin-top:12px">${p.stack.slice(0, 4).map((s) => `<span>${s}</span>`).join("")}</div></div></div>`;
        if (hasGsap) gsap.to(preview, { scale: 1, opacity: 1, duration: 0.6, ease: "expo.out" });
      });
      a.addEventListener("mouseleave", () => {
        APP.hoverColor = null;
        if (hasGsap) gsap.to(preview, { scale: 0, opacity: 0, duration: 0.4, ease: "power3.in" });
      });
    });
    if (hasGsap) {
      gsap.fromTo($$(".project", list), { opacity: 0, y: 50 }, {
        opacity: 1, y: 0, duration: 1, stagger: 0.07, ease: "expo.out",
        scrollTrigger: { trigger: list, start: "top 85%" }
      });
    }
  };
  let currentFilter = "all";
  const applyFilter = (f, animate = true) => {
    currentFilter = f;
    $$(".filters button").forEach((b) => b.classList.toggle("is-active", b.dataset.filter === f));
    const items = $$(".project");
    items.forEach((li) => li.classList.toggle("is-hidden", f !== "all" && li.dataset.cat !== f));
    $("#workCount").textContent = items.filter((li) => !li.classList.contains("is-hidden")).length;
    if (animate && hasGsap) {
      gsap.fromTo(items.filter((li) => !li.classList.contains("is-hidden")), { opacity: 0, y: 30 }, { opacity: 1, y: 0, stagger: 0.05, duration: 0.8, ease: "expo.out" });
      ScrollTrigger.refresh();
    }
  };
  $$(".filters button").forEach((b) => b.addEventListener("click", () => applyFilter(b.dataset.filter)));

  /* ---------------- Ijtimoiy tarmoqlar ---------------- */
  const ICONS = {
    telegram: "M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z",
    youtube: "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z",
    github: "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12",
    phone: "M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2a1 1 0 0 1 1-.25c1.12.37 2.33.57 3.6.57a1 1 0 0 1 1 1V20a1 1 0 0 1-1 1A17 17 0 0 1 3 4a1 1 0 0 1 1-1h3.5a1 1 0 0 1 1 1c0 1.25.2 2.45.57 3.57a1 1 0 0 1-.25 1z",
    email: "M2 4h20a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zm10 8.4L2.4 6.6v1.9l9.6 5.8 9.6-5.8V6.6z"
  };
  const renderSocials = () => {
    const items = [
      ["telegram", "Telegram", PROFILE.telegram],
      ["youtube", "YouTube", PROFILE.youtube],
      ["github", "GitHub", PROFILE.github],
      ["phone", t("contact.phone"), PROFILE.phone],
      ["email", t("contact.email"), PROFILE.email]
    ];
    $("#socials").innerHTML = items.map(([k, name, v]) => `
      <a class="social reveal" href="${v.url}" ${v.url.startsWith("http") ? 'target="_blank" rel="noopener"' : ""} data-cursor="${k === "phone" ? "CALL" : "OPEN"}">
        <div class="social__top"><svg viewBox="0 0 24 24"><path d="${ICONS[k]}"/></svg><span class="mono">${name}</span></div>
        <span class="social__val">${v.label}</span>
      </a>`).join("");
  };

  /* ---------------- Reveal & counters ---------------- */
  const bindReveals = () => {
    if (!hasGsap) return;
    $$(".reveal:not(.is-bound)").forEach((el) => {
      el.classList.add("is-bound");
      gsap.to(el, { opacity: 1, y: 0, duration: 1.2, ease: "expo.out", scrollTrigger: { trigger: el, start: "top 90%" } });
    });
  };
  const bindCounters = () => {
    $$("[data-count]").forEach((el) => {
      const end = +el.dataset.count, suf = el.dataset.suffix || "";
      if (!hasGsap) { el.textContent = end + suf; return; }
      const o = { v: 0 };
      gsap.to(o, { v: end, duration: 2, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 90%" },
        onUpdate: () => (el.textContent = Math.round(o.v) + suf) });
    });
  };

  /* ---------------- Marquee ---------------- */
  const bindMarquee = () => {
    const track = $("#marquee");
    track.innerHTML += track.innerHTML;
    if (!hasGsap) return;
    const tween = gsap.to(track, { xPercent: -50, duration: 28, ease: "none", repeat: -1 });
    ScrollTrigger.create({ onUpdate: (s) => {
      const v = s.getVelocity() / 300;
      gsap.to(tween, { timeScale: s.direction * Math.max(1, Math.min(6, Math.abs(v))), duration: 0.3, overwrite: true });
    } });
  };

  /* ---------------- Clock ---------------- */
  const clock = () => {
    const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Tashkent", hour: "2-digit", minute: "2-digit", second: "2-digit" });
    const tick = () => ($("#clock").textContent = fmt.format(new Date()));
    tick(); setInterval(tick, 1000);
    $("#year").textContent = new Date().getFullYear();
  };

  /* ---------------- Til ---------------- */
  const setLang = (lang) => {
    localStorage.setItem("lang", lang);
    applyI18n();
    startRoles();
    buildAbout();
    buildWordTitles();
    renderProjects();
    renderSocials();
    bindReveals();
    bindMagnetic();
    if (hasGsap) ScrollTrigger.refresh();
  };
  $$("[data-lang]").forEach((b) => b.addEventListener("click", () => setLang(b.dataset.lang)));

  /* ---------------- Init ---------------- */
  applyI18n();
  const heroChars = $$("[data-split]").map(splitChars);
  renderProjects();
  renderSocials();
  buildAbout();
  buildWordTitles();
  bindReveals();
  bindCounters();
  bindMagnetic();
  bindTilt();
  bindMarquee();
  clock();
  onScroll();

  /* ---------------- Loader → intro ---------------- */
  const intro = () => {
    document.body.classList.remove("is-loading");
    lenis?.start();
    startRoles();
    if (!hasGsap) return;
    const tl = gsap.timeline();
    tl.to("#loader", { yPercent: -100, duration: 1.2, ease: "expo.inOut" })
      .from(heroChars.flat(), { yPercent: 120, rotate: 8, duration: 1.4, stagger: 0.035, ease: "expo.out", clearProps: "all" }, "-=.5")
      .from(".hero__bottom > *, .hero__kicker, .hero__coords, .hero__scroll, .nav", { opacity: 0, y: 30, duration: 1, stagger: 0.08, ease: "expo.out" }, "-=1.1")
      .add(() => $("#loader")?.remove());
    /* Sarlavha skrollda parallaks */
    gsap.to(".hero__title .line:first-child", { xPercent: -12, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    gsap.to(".hero__title .line--outline", { xPercent: 10, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
  };

  if (hasGsap) {
    const num = $("#loaderNum"), bar = $("#loaderBar");
    const st = { v: 0 };
    const set = () => { num.textContent = Math.round(st.v); bar.style.width = st.v + "%"; };
    const first = gsap.to(st, { v: 86, duration: 2.2, ease: "power2.out", onUpdate: set });
    const finish = () => {
      if (finish.done) return; finish.done = true;
      first.kill();
      gsap.to(st, { v: 100, duration: 0.6, ease: "power2.inOut", onUpdate: set, onComplete: intro });
    };
    addEventListener("scene:ready", () => gsap.delayedCall(Math.max(0, 1.4 - first.time()), finish));
    setTimeout(finish, 6000); /* 3D yuklanmasa ham sayt ochiladi */
  } else {
    startRoles();
  }
})();
