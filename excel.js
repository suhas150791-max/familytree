(function (root) {
  "use strict";

  const RELATIONSHIP_TYPES = ["parent", "child", "spouse", "sibling", "grandparent", "grandchild", "aunt / uncle", "niece / nephew", "cousin", "other relative"];
  const SPARE_ROWS = 50;

  const SAMPLE_STATE = {
    people: [
      { id: "s1", name: "Asha Rao", dob: "1948-03-14", dod: "", notes: "Grandmother. Loved gardening." },
      { id: "s2", name: "Ravi Rao", dob: "1974-09-02", dod: "", notes: "Asha's son. Civil engineer." },
      { id: "s3", name: "Meera Rao", dob: "2003-12-21", dod: "", notes: "Ravi's daughter. Student." },
      { id: "s4", name: "Kiran Rao", dob: "1977-06-11", dod: "", notes: "Ravi's wife. Teacher." }
    ],
    relationships: [
      { id: "r1", fromId: "s1", toId: "s2", type: "parent" },
      { id: "r2", fromId: "s2", toId: "s3", type: "parent" },
      { id: "r3", fromId: "s4", toId: "s2", type: "spouse", marriageDate: "1999-05-16" },
      { id: "r4", fromId: "s4", toId: "s3", type: "parent" }
    ]
  };

  const GUIDE_LINES = [
    ["HOW TO FILL IN THIS FAMILY TREE WORKBOOK"],
    [""],
    ["Step 1 - People sheet"],
    ["  One row per person. Give each person a unique Person ID (for example P001, P002). The ID can be any text; it only links people together."],
    ["  Full name is required. Everything else is optional."],
    ["  Date of birth / Date of passing: type as YYYY-MM-DD (for example 1974-09-02). Leave Date of passing empty for living people."],
    ["  Notes: occupation, place, memories, or anything you want to remember (up to 1000 characters)."],
    ["  Spouse's Person ID (column F) and Date of marriage (column G): type the Person ID of their husband or wife and the wedding date as YYYY-MM-DD."],
    ["  Fill this in on only one of the two rows of a couple. It is the same as a spouse row on the Relationships sheet. A second marriage can go on the Relationships sheet."],
    [""],
    ["Step 2 - Relationships sheet"],
    ["  One row per connection. Read each row as a sentence: [Person ID] is the [Relationship] of [Of Person ID]."],
    ["  Example: P001 | parent | P002  means  \"P001 is the parent of P002\"."],
    ["  Use the exact relationship words listed below. Column D shows the sentence so you can check it; do not type in column D."],
    ["  Column E (Date of marriage): only for spouse rows, typed as YYYY-MM-DD (for example 1999-05-16). Leave it empty for every other row."],
    ["  Enter each connection once. Parent/child rows decide the generation rows in the tree, so use parent or child for ancestors and descendants."],
    [""],
    ["Allowed relationship words"],
    ["  " + RELATIONSHIP_TYPES.join(", ")],
    [""],
    ["Step 3 - Import into the app"],
    ["  Save the workbook as .xlsx, then choose Export / Import > Import from Excel in the app."],
    ["  Importing replaces the people and connections currently in the app. People with the same name keep their existing photo."],
    ["  Photos cannot be stored in Excel. After importing, use the pencil icon on a person to add or change their photo."],
    ["  To keep photos safely, also use Backup (JSON), which includes them."],
    [""],
    ["Tips"],
    ["  Do not rename the sheets or change the header row. Blank rows are ignored."],
    ["  Person IDs must be unique, and every ID used in Relationships must exist in the People sheet."]
  ];

  function pad(n) { return "P" + String(n).padStart(3, "0"); }

  function textCell(value) {
    return { t: "s", v: value == null ? "" : String(value), z: "@" };
  }

  function buildWorkbook(XLSX, state, options) {
    const includeGuide = !options || options.guide !== false;
    const idMap = new Map();
    state.people.forEach((person, index) => idMap.set(person.id, pad(index + 1)));

    // One spouse link per person goes on the People sheet (columns F and G); any others stay on the Relationships sheet.
    const spouseOnRow = new Map();
    const onPeopleSheet = new Set();
    state.relationships.forEach((rel) => {
      if (rel.type !== "spouse" || !idMap.has(rel.fromId) || !idMap.has(rel.toId)) return;
      const rowOwner = !spouseOnRow.has(rel.fromId) ? rel.fromId : !spouseOnRow.has(rel.toId) ? rel.toId : null;
      if (!rowOwner) return;
      spouseOnRow.set(rowOwner, { spouse: rowOwner === rel.fromId ? rel.toId : rel.fromId, date: rel.marriageDate || "" });
      onPeopleSheet.add(rel);
    });
    const peopleRows = [["Person ID", "Full name", "Date of birth (YYYY-MM-DD)", "Date of passing (YYYY-MM-DD)", "Notes", "Spouse's Person ID", "Date of marriage (YYYY-MM-DD)"]];
    state.people.forEach((person) => {
      const married = spouseOnRow.get(person.id);
      peopleRows.push([idMap.get(person.id), person.name, person.dob || "", person.dod || "", person.notes || "", married ? idMap.get(married.spouse) : "", married ? married.date : ""]);
    });
    const peopleSheet = XLSX.utils.aoa_to_sheet(peopleRows);
    for (let row = 1; row <= peopleRows.length + SPARE_ROWS; row++) {
      [2, 3, 6].forEach((col) => {
        const ref = XLSX.utils.encode_cell({ r: row, c: col });
        const existing = peopleSheet[ref];
        peopleSheet[ref] = textCell(existing ? existing.v : "");
      });
    }
    peopleSheet["!ref"] = XLSX.utils.encode_range({ s: { r: 0, c: 0 }, e: { r: peopleRows.length + SPARE_ROWS, c: 6 } });
    peopleSheet["!cols"] = [{ wch: 11 }, { wch: 28 }, { wch: 26 }, { wch: 28 }, { wch: 60 }, { wch: 20 }, { wch: 30 }];

    const relRows = [["Person ID", "Is the (relationship)", "Of Person ID", "Reads as (automatic)", "Date of marriage (YYYY-MM-DD)"]];
    state.relationships.forEach((rel) => {
      if (idMap.has(rel.fromId) && idMap.has(rel.toId) && !onPeopleSheet.has(rel)) relRows.push([idMap.get(rel.fromId), rel.type, idMap.get(rel.toId), "", rel.type === "spouse" ? rel.marriageDate || "" : ""]);
    });
    const relSheet = XLSX.utils.aoa_to_sheet(relRows);
    const lastRelRow = relRows.length + SPARE_ROWS;
    for (let row = 2; row <= lastRelRow; row++) {
      relSheet["D" + row] = {
        t: "s",
        v: "",
        f: `IF(A${row}="","",IFERROR(VLOOKUP(A${row},People!$A:$B,2,FALSE),"?")&" is the "&B${row}&" of "&IFERROR(VLOOKUP(C${row},People!$A:$B,2,FALSE),"?"))`
      };
      const existing = relSheet["E" + row];
      relSheet["E" + row] = textCell(existing ? existing.v : "");
    }
    relSheet["!ref"] = `A1:E${lastRelRow}`;
    relSheet["!cols"] = [{ wch: 11 }, { wch: 24 }, { wch: 14 }, { wch: 55 }, { wch: 30 }];

    const workbook = XLSX.utils.book_new();
    if (includeGuide) {
      const guideSheet = XLSX.utils.aoa_to_sheet(GUIDE_LINES);
      guideSheet["!cols"] = [{ wch: 140 }];
      XLSX.utils.book_append_sheet(workbook, guideSheet, "Guide");
    }
    XLSX.utils.book_append_sheet(workbook, peopleSheet, "People");
    XLSX.utils.book_append_sheet(workbook, relSheet, "Relationships");
    return workbook;
  }
    function serialToIso(serial) {
    const date = new Date(Math.round((serial - 25569) * 86400000));
    return Number.isNaN(date.valueOf()) ? "" : date.toISOString().slice(0, 10);
  }

  function parseDate(value, label, errors) {
    if (value === "" || value == null) return "";
    if (typeof value === "number") return serialToIso(value);
    const text = String(value).trim();
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text);
    if (match) {
      const date = new Date(`${text}T12:00:00Z`);
      if (!Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === text) return text;
    }
    errors.push(`${label}: "${text}" is not a valid date. Use YYYY-MM-DD.`);
    return "";
  }

  function parseWorkbook(XLSX, data) {
    const errors = [];
    const workbook = XLSX.read(data, { type: "array" });
    const peopleSheet = workbook.Sheets["People"];
    const relSheet = workbook.Sheets["Relationships"];
    if (!peopleSheet || !relSheet) {
      return { errors: ['The workbook needs sheets named "People" and "Relationships". Download the template to start.'] };
    }

    const peopleRows = XLSX.utils.sheet_to_json(peopleSheet, { header: 1, raw: true, defval: "" }).slice(1);
    const people = [];
    const idToPerson = new Map();
    const spouseRows = [];
    peopleRows.forEach((row, index) => {
      const rowNumber = index + 2;
      const [rawId, rawName, rawDob, rawDod, rawNotes] = row;
      const id = String(rawId ?? "").trim();
      const name = String(rawName ?? "").trim();
      const hasData = [rawId, rawName, rawDob, rawDod, rawNotes].some((cell) => String(cell ?? "").trim() !== "");
      if (!hasData) return;
      if (!name) { errors.push(`People row ${rowNumber}: Full name is required.`); return; }
      if (!id) { errors.push(`People row ${rowNumber}: Person ID is required.`); return; }
      if (idToPerson.has(id.toLowerCase())) { errors.push(`People row ${rowNumber}: Person ID "${id}" is used more than once.`); return; }
      const dob = parseDate(rawDob, `People row ${rowNumber} date of birth`, errors);
      const dod = parseDate(rawDod, `People row ${rowNumber} date of passing`, errors);
      if (dob && dod && dod < dob) errors.push(`People row ${rowNumber}: date of passing is before date of birth.`);
      const person = { id: crypto_id(), name: name.slice(0, 100), dob, dod, notes: String(rawNotes ?? "").trim().slice(0, 1000), photo: "" };
      idToPerson.set(id.toLowerCase(), person);
      people.push(person);
      const spouseKey = String(row[5] ?? "").trim();
      const marriageDate = parseDate(row[6], `People row ${rowNumber} date of marriage`, errors);
      if (spouseKey || marriageDate) spouseRows.push({ rowNumber, person, spouseKey, marriageDate });
    });

    const relationships = [];
    const seen = new Set();
    const couples = new Map();
    const addSpouse = (from, to, marriageDate) => {
      const pair = [from.id, to.id].sort().join("|");
      const existing = couples.get(pair);
      if (existing) {
        if (marriageDate && !existing.marriageDate) existing.marriageDate = marriageDate;
        return;
      }
      const relationship = { id: crypto_id(), fromId: from.id, toId: to.id, type: "spouse" };
      if (marriageDate) relationship.marriageDate = marriageDate;
      couples.set(pair, relationship);
      relationships.push(relationship);
    };
    spouseRows.forEach(({ rowNumber, person, spouseKey, marriageDate }) => {
      if (!spouseKey) { errors.push(`People row ${rowNumber}: a date of marriage needs the Spouse's Person ID in column F.`); return; }
      const spouse = idToPerson.get(spouseKey.toLowerCase());
      if (!spouse) { errors.push(`People row ${rowNumber}: Spouse's Person ID "${spouseKey}" is not in the People sheet.`); return; }
      if (spouse === person) { errors.push(`People row ${rowNumber}: a person cannot be their own spouse.`); return; }
      addSpouse(person, spouse, marriageDate);
    });
    XLSX.utils.sheet_to_json(relSheet, { header: 1, raw: true, defval: "" }).slice(1).forEach((row, index) => {
      const rowNumber = index + 2;
      const fromKey = String(row[0] ?? "").trim().toLowerCase();
      const type = String(row[1] ?? "").trim().toLowerCase();
      const toKey = String(row[2] ?? "").trim().toLowerCase();
      if (!fromKey && !type && !toKey) return;
      const from = idToPerson.get(fromKey);
      const to = idToPerson.get(toKey);
      if (!from) { errors.push(`Relationships row ${rowNumber}: Person ID "${row[0]}" is not in the People sheet.`); return; }
      if (!to) { errors.push(`Relationships row ${rowNumber}: Of Person ID "${row[2]}" is not in the People sheet.`); return; }
      if (from === to) { errors.push(`Relationships row ${rowNumber}: a person cannot be related to themselves.`); return; }
      if (!RELATIONSHIP_TYPES.includes(type)) { errors.push(`Relationships row ${rowNumber}: "${row[1]}" is not an allowed relationship word.`); return; }
      const marriageDate = parseDate(row[4], `Relationships row ${rowNumber} date of marriage`, errors);
      if (type === "spouse") { addSpouse(from, to, marriageDate); return; }
      const key = `${from.id}|${type}|${to.id}`;
      if (seen.has(key)) return;
      seen.add(key);
      relationships.push({ id: crypto_id(), fromId: from.id, toId: to.id, type });
    });

    if (!people.length && !errors.length) errors.push("The People sheet has no people to import.");
    return { errors, state: { people, relationships } };
  }

  function crypto_id() {
    return root.crypto && root.crypto.randomUUID ? root.crypto.randomUUID() : "id-" + Math.random().toString(36).slice(2) + Date.now().toString(36);
  }

  const api = { RELATIONSHIP_TYPES, SAMPLE_STATE, buildWorkbook, parseWorkbook };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.KinfolkExcel = api;
})(typeof globalThis !== "undefined" ? globalThis : this);