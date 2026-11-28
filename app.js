(() => {
  "use strict";

  const STORAGE_KEY = "kinfolk-family-tree-v1";
  const i18n = window.KinfolkI18n;
  const t = (key, vars) => i18n.t(key, vars);
  const peopleById = new Map();
  const treeElement = document.querySelector("#tree");
  const personDialog = document.querySelector("#person-dialog");
  const relationshipDialog = document.querySelector("#relationship-dialog");
  const personForm = document.querySelector("#person-form");
  const relationshipForm = document.querySelector("#relationship-form");
  const photoInput = document.querySelector("#person-photo");
  const photoPreview = document.querySelector("#photo-preview");
  const toast = document.querySelector("#toast");
  let state = loadState();
  let pendingPhoto = "";
  let toastTimer;
  const VIEW_KEY = "kinfolk-view";
  let view = localStorage.getItem(VIEW_KEY) === "list" ? "list" : "tree";
  let selectedId = null;
  let zoom = 1;
  let branchId = null;

  // When a branch is chosen, only that person's parents, spouses and descendants are shown (and printed).
  function visibleState() {
    if (branchId && !state.people.some((person) => person.id === branchId)) branchId = null;
    return branchId && window.KinfolkTree?.branch ? window.KinfolkTree.branch(state, branchId) : state;
  }

  function loadState() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{"people":[],"relationships":[]}');
      if (!Array.isArray(saved.people) || !Array.isArray(saved.relationships)) throw new Error("Invalid saved family tree");
      return saved;
    } catch (error) {
      console.error("Could not load the saved family tree.", error);
      return { people: [], relationships: [] };
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (error) {
      console.error("Could not save the family tree.", error);
      showToast(t("saveFailed"));
      return false;
    }
  }

  function escapeHtml(value = "") {
    return String(value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }

  function getPerson(id) {
    return peopleById.get(id);
  }

  function displayDate(value) {
    if (!value) return "";
    const date = new Date(`${value}T12:00:00`);
    return Number.isNaN(date.valueOf()) ? "" : new Intl.DateTimeFormat(i18n.locale, { year: "numeric", month: "short", day: "numeric" }).format(date);
  }

  function initials(name) {
    return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] || "").join("").toUpperCase();
  }

  function relationshipSentence(relationship) {
    const from = getPerson(relationship.fromId);
    const to = getPerson(relationship.toId);
    if (!from || !to) return "";
    const married = relationship.type === "spouse" ? displayDate(relationship.marriageDate) : "";
    return t("sentence", { a: from.name, rel: i18n.rel(relationship.type), b: to.name }) + (married ? ` · ${t("marriedOn", { date: married })}` : "");
  }

  function render() {
    peopleById.clear();
    state.people.forEach((person) => peopleById.set(person.id, person));
    state.relationships = state.relationships.filter((relationship) => getPerson(relationship.fromId) && getPerson(relationship.toId));
    const marriageLabel = document.querySelector("#relationship-marriage-label");
    if (marriageLabel) marriageLabel.innerHTML = `${escapeHtml(t("marriageDate"))} <span class="optional">${escapeHtml(t("optional"))}</span>`;
    const spouseLabel = document.querySelector("#person-spouse-label");
    if (spouseLabel) spouseLabel.textContent = `${t("spouseField")} ${t("optional")}`;
    const personMarriageLabel = document.querySelector("#person-marriage-label");
    if (personMarriageLabel) personMarriageLabel.textContent = `${t("marriageDate")} ${t("optional")}`;
    const shown = visibleState();
    document.querySelector("#tree-count").textContent = shown.people.length
      ? `${shown.people.length === 1 ? t("countPerson") : t("countPeople", { n: shown.people.length })} · ${shown.relationships.length === 1 ? t("countConnection") : t("countConnections", { n: shown.relationships.length })}`
      : t("countEmpty");

    if (!state.people.length) {
      treeElement.innerHTML = `<div class="empty-state"><div class="empty-art" aria-hidden="true"><span>✳</span><span>✦</span><span>✳</span></div><h3>${escapeHtml(t("emptyTitle"))}</h3><p>${escapeHtml(t("emptyCopy"))}</p><button class="button button-primary" type="button" data-action="add-first">${escapeHtml(t("addFirst"))}</button></div>`;
      return;
    }

    document.querySelector("#clear-button").hidden = false;
    const actions = `<div class="tree-actions"><button class="button button-quiet" type="button" data-action="add-person">＋ ${escapeHtml(t("addPerson"))}</button><button class="button button-quiet" type="button" data-action="add-relationship">↔ ${escapeHtml(t("connectRelatives"))}</button></div>`;
    const banner = branchId
      ? `<div class="branch-banner" role="status"><span>⑂ ${t("branchBanner", { name: escapeHtml(getPerson(branchId).name) })}</span><button class="button button-quiet" type="button" data-action="clear-branch">${escapeHtml(t("showWhole"))}</button></div>`
      : "";
    if (view === "tree" && window.KinfolkTree) {
      if (selectedId && !shown.people.some((person) => person.id === selectedId)) selectedId = null;
      const scroller = treeElement.querySelector(".tree-viewport");
      const scroll = scroller ? [scroller.scrollLeft, scroller.scrollTop] : null;
      treeElement.innerHTML = `<div class="tree-content tree-visual">${banner}${window.KinfolkTree.render(shown, { selectedId, zoom })}${actions}</div>`;
      if (scroll) {
        const viewport = treeElement.querySelector(".tree-viewport");
        [viewport.scrollLeft, viewport.scrollTop] = scroll;
      }
      return;
    }

    const generations = window.KinfolkTree ? window.KinfolkTree.assignGenerations(shown).levels : new Map();
    const groups = new Map();
    for (const person of shown.people) {
      const generation = generations.get(person.id) ?? 0;
      if (!groups.has(generation)) groups.set(generation, []);
      groups.get(generation).push(person);
    }

    const generationLabel = (index) => index < 0 ? (index === -1 ? t("genAbove1") : t("genAbove", { n: -index })) :
      index > 0 ? (index === 1 ? t("genBelow1") : t("genBelow", { n: index })) : t("genStart");
    const rows = [...groups.keys()].sort((a, b) => a - b).map((generation) => `
      <section class="generation" aria-label="${escapeHtml(generationLabel(generation))}">
        <div class="generation-label">${escapeHtml(generationLabel(generation))}</div>
        ${groups.get(generation).map(renderPerson).join("")}
      </section>`).join("");
    const connections = shown.relationships.length ? `
      <div class="relationship-list" aria-label="${escapeHtml(t("relationships"))}">
        ${shown.relationships.map((relationship) => `<span class="relationship-chip">${escapeHtml(relationshipSentence(relationship))}<button type="button" data-action="remove-relationship" data-id="${escapeHtml(relationship.id)}" aria-label="${escapeHtml(t("removeRelationship", { s: relationshipSentence(relationship) }))}">×</button></span>`).join("")}
      </div>` : "";

    treeElement.innerHTML = `<div class="tree-content">${banner}${rows}${connections}${actions}</div>`;
  }
    function renderPerson(person) {
    const dates = [displayDate(person.dob), displayDate(person.dod)].filter(Boolean);
    const dateText = dates.length === 2 ? `${dates[0]} — ${dates[1]}` : dates[0] || "";
    const avatar = person.photo
      ? `<span class="avatar"><img src="${person.photo}" alt=""></span>`
      : `<span class="avatar" aria-hidden="true">${escapeHtml(initials(person.name))}</span>`;
    return `<article class="person-card">
      ${avatar}
      <div class="person-copy"><span class="person-name">${escapeHtml(person.name)}</span>${dateText ? `<div class="person-dates">${escapeHtml(dateText)}</div>` : ""}${person.notes ? `<p class="person-bio">${escapeHtml(person.notes)}</p>` : ""}</div>
      <div class="card-actions">
        <button class="icon-button" type="button" data-action="branch-person" data-id="${escapeHtml(person.id)}" aria-label="${escapeHtml(t("branchName", { name: person.name }))}" title="${escapeHtml(t("branchName", { name: person.name }))}">⑂</button>
        <button class="icon-button" type="button" data-action="edit-person" data-id="${escapeHtml(person.id)}" aria-label="${escapeHtml(t("editName", { name: person.name }))}">✎</button>
        <button class="icon-button" type="button" data-action="delete-person" data-id="${escapeHtml(person.id)}" aria-label="${escapeHtml(t("removeName", { name: person.name }))}">×</button>
      </div>
    </article>`;
  }

  function showToast(message) {
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 2800);
  }

  function openPersonDialog(person = null) {
    personForm.reset();
    pendingPhoto = person?.photo || "";
    document.querySelector("#person-id").value = person?.id || "";
    document.querySelector("#person-dialog-title").textContent = person ? t("editPerson") : t("addPerson");
    document.querySelector("#person-name").value = person?.name || "";
    document.querySelector("#person-dob").value = person?.dob || "";
    document.querySelector("#person-dod").value = person?.dod || "";
    document.querySelector("#person-notes").value = person?.notes || "";
    fillSpouseFields(person);
    setPhotoPreview(pendingPhoto);
    personDialog.showModal();
    document.querySelector("#person-name").focus();
  }

  function setPhotoPreview(photo) {
    photoPreview.innerHTML = photo ? `<img src="${photo}" alt="${escapeHtml(t("selectedPhoto"))}">` : `<span aria-hidden="true">＋</span>`;
  }

  function openRelationshipDialog() {
    if (state.people.length < 2) {
      showToast(t("needTwo"));
      return;
    }
    const options = state.people.map((person) => `<option value="${escapeHtml(person.id)}">${escapeHtml(person.name)}</option>`).join("");
    document.querySelector("#relationship-from").innerHTML = options;
    document.querySelector("#relationship-to").innerHTML = options;
    document.querySelector("#relationship-type").value = "parent";
    updateRelationshipPreview();
    relationshipDialog.showModal();
  }

  // Adds the "Date of marriage" field to the connect dialog (works with an older index.html too).
  function setupMarriageField() {
    if (document.querySelector("#relationship-marriage")) return;
    const field = document.createElement("label");
    field.className = "field";
    field.innerHTML = `<span id="relationship-marriage-label"></span><input id="relationship-marriage" name="marriageDate" type="date">`;
    const preview = document.querySelector("#relationship-preview");
    preview.parentNode.insertBefore(field, preview);
  }

  // Adds "Spouse / partner" and "Date of marriage" to the person form (works with an older index.html too).
  function setupPersonMarriageFields() {
    if (document.querySelector("#person-spouse")) return;
    const notes = document.querySelector("#person-notes").closest(".field");
    const spouseField = document.createElement("label");
    spouseField.className = "field";
    spouseField.innerHTML = `<span id="person-spouse-label"></span><select id="person-spouse"></select>`;
    const dateField = document.createElement("label");
    dateField.className = "field";
    dateField.innerHTML = `<span id="person-marriage-label"></span><input id="person-marriage" type="date">`;
    notes.parentNode.insertBefore(spouseField, notes);
    notes.parentNode.insertBefore(dateField, notes);
    document.querySelector("#person-spouse").addEventListener("change", (event) => {
      const personId = document.querySelector("#person-id").value;
      document.querySelector("#person-marriage").value = (personId && findSpouseLink(personId, event.target.value)?.marriageDate) || "";
    });
  }

  function fillSpouseFields(person) {
    const select = document.querySelector("#person-spouse");
    if (!select) return;
    const others = state.people.filter((other) => other.id !== person?.id);
    select.innerHTML = `<option value="">${escapeHtml(t("noSpouse"))}</option>` +
      others.map((other) => `<option value="${escapeHtml(other.id)}">${escapeHtml(other.name)}</option>`).join("");
    const link = person ? state.relationships.find((relationship) => relationship.type === "spouse" &&
      (relationship.fromId === person.id || relationship.toId === person.id)) : null;
    select.value = link ? (link.fromId === person.id ? link.toId : link.fromId) : "";
    document.querySelector("#person-marriage").value = link?.marriageDate || "";
  }

  function findSpouseLink(a, b) {
    return state.relationships.find((relationship) => relationship.type === "spouse" &&
      ((relationship.fromId === a && relationship.toId === b) || (relationship.fromId === b && relationship.toId === a)));
  }

  function updateRelationshipPreview(event) {
    const fromId = document.querySelector("#relationship-from").value;
    const toId = document.querySelector("#relationship-to").value;
    const from = getPerson(fromId);
    const to = getPerson(toId);
    const type = document.querySelector("#relationship-type").value;
    const marriageInput = document.querySelector("#relationship-marriage");
    if (marriageInput) {
      marriageInput.closest(".field").style.display = type === "spouse" ? "" : "none";
      const changedPair = !event || event.target.id !== "relationship-marriage";
      if (changedPair) marriageInput.value = (type === "spouse" && findSpouseLink(fromId, toId)?.marriageDate) || "";
    }
    document.querySelector("#relationship-preview").textContent = from && to
      ? t("preview", { sentence: t("sentence", { a: from.name, rel: i18n.rel(type), b: to.name }) })
      : t("previewNone");
  }

  document.querySelector("#add-person-button").addEventListener("click", () => openPersonDialog());
  document.querySelector("#add-first-person-button")?.addEventListener("click", () => openPersonDialog());
  treeElement.addEventListener("click", (event) => {
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const { action, id } = button.dataset;
    if (action === "add-first" || action === "add-person") openPersonDialog();
    if (action === "add-relationship") openRelationshipDialog();
    if (action === "select-person") {
      selectedId = selectedId === id && button.classList.contains("tree-node") ? null : id;
      render();
      treeElement.querySelector(`.tree-node[data-id="${CSS.escape(selectedId || id)}"]`)?.focus({ preventScroll: !selectedId });
    }
    if (action === "clear-selection") {
      selectedId = null;
      render();
    }
    if (action === "branch-person" && getPerson(id)) {
      branchId = id;
      selectedId = null;
      render();
      treeElement.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    if (action === "clear-branch") {
      branchId = null;
      render();
    }
    if (action === "zoom-in" || action === "zoom-out" || action === "zoom-reset") {
      zoom = action === "zoom-reset" ? 1 : Math.min(1.6, Math.max(0.4, Math.round((zoom + (action === "zoom-in" ? 0.1 : -0.1)) * 10) / 10));
      render();
    }
    if (action === "edit-person") openPersonDialog(getPerson(id));
    if (action === "delete-person" && confirm(t("confirmDelete", { name: getPerson(id)?.name || t("thisPersonLower") }))) {
      state.people = state.people.filter((person) => person.id !== id);
      state.relationships = state.relationships.filter((relationship) => relationship.fromId !== id && relationship.toId !== id);
      saveState();
      render();
    }
    if (action === "remove-relationship") {
      state.relationships = state.relationships.filter((relationship) => relationship.id !== id);
      saveState();
      render();
    }
  });

  treeElement.addEventListener("keydown", (event) => {
    if ((event.key === "Enter" || event.key === " ") && event.target.classList.contains("tree-node")) {
      event.preventDefault();
      event.target.click();
    }
    if (event.key === "Escape" && selectedId) {
      selectedId = null;
      render();
    }
  });

  document.querySelectorAll(".view-toggle [data-view]").forEach((button) => {
    button.setAttribute("aria-pressed", String(button.dataset.view === view));
    button.addEventListener("click", () => {
      view = button.dataset.view;
      localStorage.setItem(VIEW_KEY, view);
      document.querySelectorAll(".view-toggle [data-view]").forEach((other) => other.setAttribute("aria-pressed", String(other === button)));
      render();
    });
  });
    personForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const id = document.querySelector("#person-id").value;
    const person = {
      id: id || crypto.randomUUID(),
      name: document.querySelector("#person-name").value.trim(),
      dob: document.querySelector("#person-dob").value,
      dod: document.querySelector("#person-dod").value,
      notes: document.querySelector("#person-notes").value.trim(),
      photo: pendingPhoto
    };
    if (!person.name) return;
    if (person.dob && person.dod && person.dod < person.dob) {
      showToast(t("dodBeforeDob"));
      return;
    }
    const spouseId = document.querySelector("#person-spouse")?.value || "";
    const marriageDate = document.querySelector("#person-marriage")?.value || "";
    if (marriageDate && !spouseId) {
      showToast(t("marriageNeedsSpouse"));
      return;
    }
    const existingIndex = state.people.findIndex((entry) => entry.id === id);
    if (existingIndex >= 0) state.people[existingIndex] = person;
    else state.people.push(person);
    if (spouseId && getPerson(spouseId)) {
      const link = findSpouseLink(person.id, spouseId);
      if (!link) state.relationships.push({ id: crypto.randomUUID(), fromId: person.id, toId: spouseId, type: "spouse", ...(marriageDate ? { marriageDate } : {}) });
      else if (marriageDate) link.marriageDate = marriageDate;
      else delete link.marriageDate;
    }
    if (!saveState()) return;
    personDialog.close();
    render();
    showToast(existingIndex >= 0 ? t("personUpdated") : t("personAdded"));
  });

  photoInput.addEventListener("change", () => {
    const file = photoInput.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      showToast(t("chooseImage"));
      photoInput.value = "";
      return;
    }
    const image = new Image();
    const reader = new FileReader();
    reader.onload = () => {
      image.onload = () => {
        const scale = Math.min(1, 480 / Math.max(image.width, image.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
        pendingPhoto = canvas.toDataURL("image/jpeg", 0.78);
        setPhotoPreview(pendingPhoto);
      };
      image.onerror = () => showToast(t("imageOpenFail"));
      image.src = reader.result;
    };
    reader.onerror = () => showToast(t("photoReadFail"));
    reader.readAsDataURL(file);
  });

  relationshipForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const fromId = document.querySelector("#relationship-from").value;
    const toId = document.querySelector("#relationship-to").value;
    const type = document.querySelector("#relationship-type").value;
    const marriageDate = type === "spouse" ? (document.querySelector("#relationship-marriage")?.value || "") : "";
    if (fromId === toId) {
      showToast(t("samePerson"));
      return;
    }
    const existingSpouse = type === "spouse" ? findSpouseLink(fromId, toId) : null;
    if (existingSpouse) {
      if ((existingSpouse.marriageDate || "") === marriageDate) {
        showToast(t("relExists"));
        return;
      }
      if (marriageDate) existingSpouse.marriageDate = marriageDate;
      else delete existingSpouse.marriageDate;
      if (!saveState()) return;
      relationshipDialog.close();
      render();
      showToast(t("marriageSaved"));
      return;
    }
    if (state.relationships.some((relationship) => relationship.fromId === fromId && relationship.toId === toId && relationship.type === type)) {
      showToast(t("relExists"));
      return;
    }
    const relationship = { id: crypto.randomUUID(), fromId, toId, type };
    if (marriageDate) relationship.marriageDate = marriageDate;
    state.relationships.push(relationship);
    if (!saveState()) return;
    relationshipDialog.close();
    render();
    showToast(t("relAdded"));
  });

  document.querySelectorAll("[data-close]").forEach((button) => {
    button.addEventListener("click", () => document.getElementById(button.dataset.close).close());
  });
  setupMarriageField();
  setupPersonMarriageFields();
  ["#relationship-from", "#relationship-to", "#relationship-type"].forEach((selector) => {
    document.querySelector(selector).addEventListener("change", updateRelationshipPreview);
  });

  const dataMenu = document.querySelector("#data-menu");
  dataMenu.addEventListener("click", (event) => {
    if (event.target.closest("button, label")) setTimeout(() => dataMenu.removeAttribute("open"), 0);
  });
  document.addEventListener("click", (event) => {
    if (!dataMenu.contains(event.target)) dataMenu.removeAttribute("open");
  });

  function excelReady() {
    if (typeof XLSX !== "undefined") return true;
    showToast(t("excelMissing"));
    return false;
  }

  function downloadWorkbook(build, filename, message) {
    try {
      XLSX.writeFile(build(), filename);
      showToast(message);
    } catch (error) {
      console.error("Could not create the Excel file.", error);
      showToast(t("excelFailed"));
    }
  }

  document.querySelector("#export-excel-button").addEventListener("click", () => {
    if (!excelReady()) return;
    if (!state.people.length) {
      showToast(t("addPeopleFirst"));
      return;
    }
    downloadWorkbook(() => KinfolkExcel.buildWorkbook(XLSX, state), "my-family-tree.xlsx", t("excelDownloaded"));
  });

  document.querySelector("#template-button").addEventListener("click", () => {
    if (!excelReady()) return;
    downloadWorkbook(() => KinfolkExcel.buildWorkbook(XLSX, KinfolkExcel.SAMPLE_STATE), "family-tree-template.xlsx", t("templateDownloaded"));
  });

  document.querySelector("#import-excel-file").addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const result = KinfolkExcel.parseWorkbook(XLSX, new Uint8Array(await file.arrayBuffer()));
      if (result.errors.length) {
        const shown = result.errors.slice(0, 8).join("\n");
        const more = result.errors.length > 8 ? `\n${t("andMore", { n: result.errors.length - 8 })}` : "";
        alert(`${t("importErrors")}\n\n${shown}${more}`);
        return;
      }
      const imported = result.state;
      if (!confirm(t("confirmExcelImport", { p: imported.people.length, c: imported.relationships.length }))) return;
      const photosByName = new Map(state.people.filter((person) => person.photo).map((person) => [person.name.toLowerCase(), person.photo]));
      imported.people.forEach((person) => { person.photo = photosByName.get(person.name.toLowerCase()) || ""; });
      const previous = state;
      state = imported;
      if (!saveState()) { state = previous; return; }
      render();
      showToast(t("excelImported"));
    } catch (error) {
      console.error("Could not import Excel file.", error);
      showToast(t("excelReadFail"));
    } finally {
      event.target.value = "";
    }
  });

  document.querySelector("#export-button").addEventListener("click", () => {
    const file = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = "my-family-tree.json";
    link.click();
    URL.revokeObjectURL(link.href);
    showToast(t("treeExported"));
  });

  document.querySelector("#import-file").addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const imported = JSON.parse(await file.text());
      const validPeople = Array.isArray(imported.people) && imported.people.every((person) => person.id && person.name);
      const validRelationships = Array.isArray(imported.relationships) && imported.relationships.every((relationship) =>
        relationship.id && relationship.fromId && relationship.toId && relationship.type);
      if (!validPeople || !validRelationships) throw new Error("The selected file is not a valid Kinfolk family tree.");
      if (!confirm(t("confirmJsonImport"))) return;
      state = imported;
      if (!saveState()) return;
      render();
      showToast(t("jsonImported"));
    } catch (error) {
      console.error("Could not import family tree.", error);
      showToast(t("jsonImportFail"));
    } finally {
      event.target.value = "";
    }
  });

  document.querySelector("#clear-button").addEventListener("click", () => {
    if (!state.people.length || !confirm(t("confirmClear"))) return;
    state = { people: [], relationships: [] };
    if (saveState()) {
      render();
      showToast(t("cleared"));
    }
  });

  // English / Kannada switch. Added here so it works even with an older index.html.
  function setupLanguageToggle() {
    let toggle = document.querySelector(".lang-toggle");
    if (!toggle) {
      toggle = document.createElement("div");
      toggle.className = "view-toggle lang-toggle";
      toggle.setAttribute("role", "group");
      toggle.innerHTML = `<button type="button" data-lang="en" lang="en">English</button><button type="button" data-lang="kn" lang="kn">ಕನ್ನಡ</button>`;
      document.querySelector(".topbar-actions").insertBefore(toggle, dataMenu);
    }
    toggle.addEventListener("click", (event) => {
      const button = event.target.closest("[data-lang]");
      if (!button || button.dataset.lang === i18n.lang) return;
      i18n.setLang(button.dataset.lang);
      i18n.applyStatic(document);
      render();
    });
  }

  // Lets the PDF export print exactly what is on screen (whole tree or one branch).
  window.KinfolkApp = {
    visibleState,
    get branchName() { return branchId ? getPerson(branchId)?.name || "" : ""; }
  };

  setupLanguageToggle();
  i18n.applyStatic(document);
  render();
})();