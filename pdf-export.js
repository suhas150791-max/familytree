/* Kinfolk: "Export tree as PDF". Builds a print-only page (tree picture + everyone's details)
   and opens the browser's print window, where you choose "Save as PDF". */
(function () {
  "use strict";

  const STORAGE_KEY = "kinfolk-family-tree-v1";
  const i18n = window.KinfolkI18n;
  const TEXT = {
    en: {
      exportPdf: "Export tree as PDF",
      exportPdfHint: "Tree picture plus everyone's details",
      pdfDetails: "Family members",
      pdfPhoto: "Photo",
      pdfCreated: "Created {date}",
      pdfHint: "In the print window, set Destination to “Save as PDF”, then click Save.",
      pdfEmpty: "Add people first, then export the PDF.",
      pdfFailed: "Could not prepare the PDF. Please try again."
    },
    kn: {
      exportPdf: "ವೃಕ್ಷವನ್ನು PDF ಆಗಿ ರಫ್ತು ಮಾಡಿ",
      exportPdfHint: "ವೃಕ್ಷದ ಚಿತ್ರ ಮತ್ತು ಎಲ್ಲರ ವಿವರಗಳು",
      pdfDetails: "ಕುಟುಂಬದ ಸದಸ್ಯರು",
      pdfPhoto: "ಫೋಟೋ",
      pdfCreated: "ರಚಿಸಿದ ದಿನಾಂಕ {date}",
      pdfHint: "ಮುದ್ರಣ ವಿಂಡೋದಲ್ಲಿ Destination ಅನ್ನು “Save as PDF” ಎಂದು ಆರಿಸಿ, ನಂತರ Save ಕ್ಲಿಕ್ ಮಾಡಿ.",
      pdfEmpty: "ಮೊದಲು ವ್ಯಕ್ತಿಗಳನ್ನು ಸೇರಿಸಿ, ನಂತರ PDF ರಫ್ತು ಮಾಡಿ.",
      pdfFailed: "PDF ಸಿದ್ಧಪಡಿಸಲಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ."
    }
  };

  const lang = () => (i18n && i18n.lang === "kn" ? "kn" : "en");
  const own = (key, vars) => {
    const template = TEXT[lang()][key] || TEXT.en[key];
    return vars ? template.replace(/\{(\w+)\}/g, (match, name) => (name in vars ? String(vars[name]) : match)) : template;
  };
  const t = (key, vars) => (i18n ? i18n.t(key, vars) : key);

  function escapeHtml(value = "") {
    return String(value).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]);
  }

  function formatDate(date) {
    return new Intl.DateTimeFormat(i18n ? i18n.locale : undefined, { year: "numeric", month: "short", day: "numeric" }).format(date);
  }

  function displayDate(value) {
    if (!value) return "";
    const date = new Date(`${value}T12:00:00`);
    return Number.isNaN(date.valueOf()) ? "" : formatDate(date);
  }

  function initials(name) {
    return String(name).trim().split(/\s+/).slice(0, 2).map((part) => part[0] || "").join("").toUpperCase();
  }

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "{}");
      return {
        people: Array.isArray(saved.people) ? saved.people : [],
        relationships: Array.isArray(saved.relationships) ? saved.relationships : []
      };
    } catch (error) {
      return { people: [], relationships: [] };
    }
  }

  function toast(message) {
    const element = document.querySelector("#toast");
    if (!element) return;
    element.textContent = message;
    element.classList.add("show");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(() => element.classList.remove("show"), 4500);
  }

  function buildSheet(state) {
    const names = new Map(state.people.map((person) => [person.id, person.name]));
    const relationships = state.relationships.filter((rel) => names.has(rel.fromId) && names.has(rel.toId));
    const clean = { people: state.people, relationships };

        // Shrink the whole tree so it fits on one A4 landscape page (below the title and legend).
    const { width, height } = window.KinfolkTree.layout(clean);
    const fit = Math.floor(Math.min(1, 1040 / width, 590 / height) * 1000) / 1000;
    // Give the arrow markers their own ids so they don't clash with the on-screen tree.
    // Use CSS zoom instead of transform: Chrome cuts off transformed content when printing.
    const tree = window.KinfolkTree.render(clean, { zoom: fit })
      .replace(/(id="|url\(#)arrow-/g, "$1print-arrow-")
      .replace(`transform:scale(${fit})`, `zoom:${fit}`);
    const rows = state.people.map((person) => `<tr>
        <td>${person.photo ? `<img class="print-photo" src="${person.photo}" alt="">` : `<span class="print-photo print-initials">${escapeHtml(initials(person.name))}</span>`}</td>
        <td><strong>${escapeHtml(person.name)}</strong></td>
        <td>${escapeHtml(displayDate(person.dob))}</td>
        <td>${escapeHtml(displayDate(person.dod))}</td>
        <td>${escapeHtml(person.notes || "")}</td>
      </tr>`).join("");
    const sentences = relationships.map((rel) => {
      const married = rel.type === "spouse" ? displayDate(rel.marriageDate) : "";
      const text = t("sentence", { a: names.get(rel.fromId), rel: i18n.rel(rel.type), b: names.get(rel.toId) }) +
        (married ? ` · ${t("marriedOn", { date: married })}` : "");
      return `<li>${escapeHtml(text)}</li>`;
    }).join("");
    const count = document.querySelector("#tree-count")?.textContent || "";
    const branchName = window.KinfolkApp?.branchName;
    const title = branchName ? t("branchTitle", { name: branchName }) : t("treeHeading");

    const sheet = document.createElement("section");
    sheet.className = "print-sheet";
    sheet.innerHTML = `
      <header class="print-head">
        <h1>${escapeHtml(title)}</h1>
        <p>${escapeHtml(count)} · ${escapeHtml(own("pdfCreated", { date: formatDate(new Date()) }))}</p>
      </header>
      <div class="print-tree tree-visual">${tree}</div>
      <section class="print-details">
        <h2>${escapeHtml(own("pdfDetails"))}</h2>
        <table>
          <thead><tr><th>${escapeHtml(own("pdfPhoto"))}</th><th>${escapeHtml(t("fullName"))}</th><th>${escapeHtml(t("dob"))}</th><th>${escapeHtml(t("dod"))}</th><th>${escapeHtml(t("about"))}</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
        ${sentences ? `<h2>${escapeHtml(t("relationships"))}</h2><ul>${sentences}</ul>` : ""}
      </section>`;
    return sheet;
  }

  async function exportPdf() {
    // Print what is on screen: one branch if a branch is shown, otherwise the whole tree.
    const state = window.KinfolkApp?.visibleState ? window.KinfolkApp.visibleState() : loadState();
    if (!state.people.length) {
      toast(own("pdfEmpty"));
      return;
    }
    let sheet;
    const cleanup = () => {
      document.body.classList.remove("printing");
      if (sheet) sheet.remove();
    };
    try {
      document.querySelectorAll(".print-sheet").forEach((old) => old.remove());
      sheet = buildSheet(state);
      document.body.appendChild(sheet);
      document.body.classList.add("printing");
      await Promise.all([...sheet.querySelectorAll("img")].map((img) => (img.decode ? img.decode().catch(() => {}) : null)));
      window.addEventListener("afterprint", cleanup, { once: true });
      toast(own("pdfHint"));
      window.print();
    } catch (error) {
      console.error("Could not prepare the PDF.", error);
      cleanup();
      toast(own("pdfFailed"));
    }
  }

  function addStyles() {
    const style = document.createElement("style");
    style.textContent = `
      .print-sheet { display: none; }
      @media print {
        @page { size: A4 landscape; margin: 10mm; }
        body.printing { min-width: 0; background: #fff; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        body.printing > :not(.print-sheet) { display: none !important; }
        body.printing .print-sheet { display: block; color: #26352f; }
        .print-head { display: flex; justify-content: space-between; align-items: baseline; gap: 16px; margin-bottom: 10px; padding-bottom: 6px; border-bottom: 2px solid #2e5747; }
        .print-head h1 { margin: 0; font-size: 24px; letter-spacing: 0; }
        .print-head p { margin: 0; color: #78827b; font-size: 11px; }
        .print-tree .zoom-controls, .print-tree .relation-panel, .print-tree .card-actions { display: none !important; }
        .print-tree .tree-toolbar { margin-bottom: 6px; }
                .print-tree { break-inside: avoid; page-break-inside: avoid; }
        .print-tree .tree-viewport { overflow: visible; max-height: none; border: 0; background: none; }
        .print-tree .tree-stage { margin: 0 auto; }
        .print-tree .tree-node { box-shadow: none; transform: none; }
        .print-details { break-before: page; }
        .print-details h2 { margin: 0 0 10px; font: 600 18px "Playfair Display", "Noto Sans Kannada", Georgia, serif; }
        .print-details table { width: 100%; margin-bottom: 18px; border-collapse: collapse; font-size: 11px; }
        .print-details th, .print-details td { padding: 6px 8px; border-bottom: 1px solid #e9e9e2; text-align: left; vertical-align: middle; }
        .print-details th { color: #78827b; font-size: 10px; }
        .print-details tr { break-inside: avoid; }
        .print-photo { display: grid; place-items: center; width: 38px; height: 38px; border-radius: 50%; object-fit: cover; color: #2e5747; background: #eaf0e9; font-weight: 700; }
        .print-details ul { margin: 0; padding-left: 18px; columns: 2; font-size: 11px; line-height: 1.7; }
      }`;
    document.head.appendChild(style);
  }

  function addButton() {
    const panel = document.querySelector("#data-menu .menu-panel");
    if (!panel || document.querySelector("#export-pdf-button")) return;
    const button = document.createElement("button");
    button.type = "button";
    button.id = "export-pdf-button";
    button.innerHTML = "<strong></strong><small></small>";
    panel.prepend(button);
    button.addEventListener("click", () => {
      document.querySelector("#data-menu")?.removeAttribute("open");
      exportPdf();
    });
    const translate = () => {
      button.querySelector("strong").textContent = own("exportPdf");
      button.querySelector("small").textContent = own("exportPdfHint");
    };
    translate();
    // Re-translate when the English / Kannada switch changes the page language.
    new MutationObserver(translate).observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
  }

  if (!window.KinfolkTree || !i18n) {
    console.error("pdf-export.js must load after i18n.js and tree.js.");
    return;
  }
  addStyles();
  addButton();
})();