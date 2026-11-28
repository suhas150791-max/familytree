/* Kinfolk add-on: show the full date of marriage (not just the year) above the ♥ link. */
(function () {
  "use strict";

  function loadData() {
    for (let i = 0; i < localStorage.length; i++) {
      try {
        const v = JSON.parse(localStorage.getItem(localStorage.key(i)));
        if (v && Array.isArray(v.people) && Array.isArray(v.relationships)) return v;
      } catch (e) { /* not our data */ }
    }
    return null;
  }

  function formatDate(iso) {
    const p = iso.split("-").map(Number);
    const kn = (document.documentElement.lang || "").indexOf("kn") === 0;
    try {
      return new Date(Date.UTC(p[0], p[1] - 1, p[2])).toLocaleDateString(kn ? "kn-IN" : "en-GB", {
        day: "numeric", month: "short", year: "numeric", timeZone: "UTC"
      });
    } catch (e) { return iso; }
  }

  function datesByYear() {
    const data = loadData();
    const map = {};
    if (!data) return map;
    data.relationships.forEach(function (r) {
      const d = r.marriageDate || "";
      if (r.type === "spouse" && /^\d{4}-\d{2}-\d{2}$/.test(d)) {
        (map[d.slice(0, 4)] = map[d.slice(0, 4)] || {})[d] = true;
      }
    });
    return map;
  }

  function isHeart(node) {
    if (!node || node.nodeType !== 1) return false;
    const cls = (node.getAttribute("class") || "").toLowerCase();
    return /heart|spouse|marri|couple/.test(cls) || /[♥❤]/.test(node.textContent || "");
  }

  function fix() {
    const byYear = datesByYear();
    document.querySelectorAll("body *:not(script):not(style):not(option)").forEach(function (el) {
      if (el.children.length) return;
      const m = (el.textContent || "").trim().match(/^([♥❤]\s*)?(\d{4})$/);
      if (!m || !byYear[m[2]]) return;
      const parent = el.parentElement;
      if (!parent || !(isHeart(parent) || Array.prototype.some.call(parent.children, isHeart))) return;
      const dates = Object.keys(byYear[m[2]]);
      if (dates.length !== 1) return; // two marriages in the same year: can't tell which, keep the year
      el.dataset.kinfolkMdate = dates[0];
      el.textContent = (m[1] || "") + formatDate(dates[0]);
      el.style.whiteSpace = "nowrap";
      el.style.fontWeight = "600";
      el.style.background = "rgba(255,255,255,0.85)";
      el.style.padding = "0 4px";
      el.style.borderRadius = "4px";
      // Move the label above the ♥ circle when they sit side by side in the same box.
      const heart = Array.prototype.find.call(parent.children, function (c) { return c !== el && isHeart(c); });
      if (heart && el.previousElementSibling === heart) parent.insertBefore(el, heart);
    });
  }

  let queued = false;
  function schedule() {
    if (queued) return;
    queued = true;
    setTimeout(function () { queued = false; fix(); }, 30);
  }

  function start() {
    fix();
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true, characterData: true });
    window.addEventListener("storage", schedule);
    window.addEventListener("beforeprint", fix);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
