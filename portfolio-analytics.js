/* Edition 2 • public side only. No dashboard credentials in this file. */
(() => {
  "use strict";
  // Use only the public address of your own site. Empty means disabled.
  const site = "https://pier-car.goatcounter.com";
  const sh = document.querySelector("[data-analytics-note]");
  if (!/^https:\/\/[a-z0-9][a-z0-9-]*\.goatcounter\.com\/?$/i.test(site) ||
      location.origin !== "https://pier-car.github.io" || window.top !== window ||
      !["/", "/index.html", "/en.html"].includes(location.pathname)) return;
  if (sh) sh.hidden = false;

  if (navigator.globalPrivacyControl || navigator.doNotTrack === "1" ||
      window.doNotTrack === "1" || navigator.webdriver ||
      window.portfolioCounted || !window.fetch) return;
  window.portfolioCounted = true;

  // Campaign labels are public. Use coarse groups, never people or personal IDs.
  const params = new URLSearchParams(location.search);
  const slug = key => {
    const all = params.getAll(key);
    const v = all.length === 1 ? all[0].toLowerCase() : "";
    return /^[a-z][a-z0-9_-]{0,39}$/.test(v) && !/\d{7}/.test(v) ? v : "";
  };
  if (params.get("preview") === "1") {
    const toggle = document.querySelector("nav a[hreflang]");
    if (toggle) toggle.search = "preview=1";
    return;
  }
  function referringChannel() {
    if (!document.referrer) return "direct";
    try {
      const host = new URL(document.referrer).hostname;
      const is = d => host === d || host.endsWith("." + d);
      if (is("linkedin.com") || is("lnkd.in") || host === "com.linkedin.android") return "linkedin";
      if (is("github.com") || host === location.hostname) return "github";
      if (is("indeed.com") || is("indeed.it")) return "indeed";
      if (is("glassdoor.it") || is("glassdoor.com")) return "glassdoor";
      if (is("google.com") || is("google.it") || is("bing.com") || is("duckduckgo.com")) return "search";
      return "other";
    } catch { return "direct"; }
  }
  const short = slug("ref");
  let source = slug("utm_source") || (short ? "cv" : referringChannel());
  if (source === "lnkd" || source === "linkedin_com") source = "linkedin";
  const campaign = slug("utm_campaign") || short;
  const tags = new URLSearchParams({utm_source: source});
  if (campaign) tags.set("utm_campaign", campaign);
  const eventRef = campaign ? source + "~" + campaign : source;
  const lang = document.documentElement.lang === "en" ? "en" : "it";
  const alternate = document.querySelector("nav a[hreflang]");
  if (alternate && alternate.origin === location.origin) {
    alternate.search = tags.toString() + "&via=language";
  }
  let switched = false;
  try {
    switched = params.get("via") === "language" &&
               new URL(document.referrer).origin === location.origin;
  } catch {}
  if (params.has("via")) {
    try {
      const clean = new URL(location.href);
      clean.searchParams.delete("via");
      history.replaceState(history.state, "", clean);
    } catch {}
  }

  // Native page traffic can use GoatCounter sessions. Events always use a
  // per-document denominator and are counted once here, not as pageviews.
  function send(path, event) {
    const url = new URL("/count", site);
    url.searchParams.set("p", path);
    if (event) {
      url.searchParams.set("e", "1");
      url.searchParams.set("ns", "1");
      url.searchParams.set("r", eventRef);
    } else {
      url.searchParams.set("q", "?" + tags.toString());
      url.searchParams.set("r", source);
    }
    fetch(url, {mode:"no-cors", credentials:"omit", cache:"no-store",
      referrerPolicy:"origin", keepalive:true}).catch(() => {});
  }

  const seen = new Set();
  function event(name) {
    if (seen.has(name)) return;
    seen.add(name);
    send(name, true);
  }
  const projects = new Set(["computer-vision","aegis-link","air-quality",
    "endurance-rag","avvisi-docenti","rullo","matematica-arte"]);
  const sections = new Set(["career","contact"]);
  const controls = new Set(["linkedin","email","github","cv","demo","projects","language"]);
  function click(e) {
    if (!e.isTrusted || (e.type === "auxclick" && e.button !== 1)) return;
    const link = e.target.closest("a,button");
    if (!link || link.hidden || !opened) return;
    const project = link.closest("[data-project]")?.dataset.project;
    if (projects.has(project) && link.tagName === "A") {
      event("click/" + project);
      event("goal/project");
    }
    const action = link.dataset.action;
    if (controls.has(action)) {
      event("action/" + action);
      if (action === "email" || action === "linkedin") event("goal/contact");
    }
  }
  document.addEventListener("click", click, true);
  document.addEventListener("auxclick", click, true);
  for (const [selector,type] of [["#scope","pointerdown"],["#noise","input"]]) {
    document.querySelector(selector)?.addEventListener(type, e => {
      if (opened && e.isTrusted) event("action/demo");
    });
  }

  // No coordinates, keystrokes, precise durations or activity logs leave the page.
  const cards = [...document.querySelectorAll("[data-project],[data-section]")].map(el => ({
    el, id:el.dataset.project || el.dataset.section, ms:0, visible:false
  })).filter(c => projects.has(c.id) || sections.has(c.id));
  const topBar = document.querySelector("header");
  const thresholds = [15,30,60,120,300];
  let total = 0, last = 0, activeUntil = 0, opened = false, ticking = 0;
  let focused = document.hasFocus();
  function running() {
    return focused && document.visibilityState === "visible" && !document.prerendering;
  }
  function resetCards() {
    for (const c of cards) { c.ms = 0; c.visible = false; }
  }
  function sample(ms) {
    const top = topBar ? Math.max(0, topBar.getBoundingClientRect().bottom) : 0;
    for (const card of cards) {
      const {height,bottom,top:y} = card.el.getBoundingClientRect();
      const shown = Math.min(innerHeight,bottom) - Math.max(top,y);
      const visible = height > 0 && innerHeight > top && shown >= Math.min(height,innerHeight-top)*0.5;
      if (visible && card.visible) card.ms += ms;
      else card.ms = 0;
      card.visible = visible;
      if (projects.has(card.id)) {
        if (card.ms >= 1500) event("view/" + card.id);
        if (card.ms >= 8000) event("read/" + card.id);
      } else if (card.ms >= 1500) event("section/" + card.id);
    }
  }
  function stop() {
    clearInterval(ticking);
    ticking = 0;
    resetCards();
  }
  function tick() {
    if (!running()) { stop(); return; }
    const now = performance.now();
    const ms = Math.max(0, Math.min(now,activeUntil) - last);
    // Discard suspended intervals instead of treating sleep as attention.
    if (now - last <= 1500) {
      total += ms;
      for (const s of thresholds) if (total >= s * 1000) event("time/" + s);
      sample(ms);
    } else resetCards();
    last = now;
    if (now >= activeUntil) stop();
  }
  function resume() {
    if (!running()) return;
    if (!opened) {
      send(lang === "en" ? "/en.html" : "/", false);
      event((switched ? "switch/" : "open/") + lang);
      opened = true;
    }
    const now = performance.now();
    if (ticking && now > activeUntil) tick();
    activeUntil = now + 30000;
    if (!ticking) {
      last = now;
      sample(0);
      ticking = setInterval(tick,250);
    }
  }
  function activity(e) {
    if (!e.isTrusted) return;
    resume();
  }
  for (const type of ["scroll","wheel","pointerdown","touchstart","keydown","input"]) {
    window.addEventListener(type,activity,{capture:true, passive:true});
  }
  window.addEventListener("focus", () => { focused = true; resume(); });
  window.addEventListener("blur", () => { focused = false; stop(); });
  function visibility() {
    focused = document.hasFocus();
    if (running()) resume(); else stop();
  }
  document.addEventListener("visibilitychange",visibility);
  document.addEventListener("prerenderingchange",visibility);
  window.addEventListener("pagehide",stop);
  window.addEventListener("pageshow",visibility);
  visibility();
})();
