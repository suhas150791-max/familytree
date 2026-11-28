(function (root) {
  "use strict";

  const CARD_W = 168;
  const CARD_H = 140;
  const GAP_X = 48;
  const GAP_Y = 92;
  const PAD = 40;
  const STEP = CARD_W + GAP_X;

  // How many generations below the "from" person the "of" person sits.
  const GENERATION_OFFSET = { parent: 1, child: -1, grandparent: 2, grandchild: -2, "aunt / uncle": 1, "niece / nephew": -1 };
  const INVERSE = {
    parent: "child", child: "parent", grandparent: "grandchild", grandchild: "grandparent",
    "aunt / uncle": "niece / nephew", "niece / nephew": "aunt / uncle",
    spouse: "spouse", sibling: "sibling", cousin: "cousin", "other relative": "other relative"
  };
  const SYMMETRIC = new Set(["spouse", "sibling", "cousin", "other relative"]);
  const ROLE_ORDER = ["parent", "spouse", "sibling", "child", "grandparent", "grandchild", "aunt / uncle", "niece / nephew", "cousin", "parent-in-law", "child-in-law", "sibling-in-law", "other relative"];
  const lang = () => root.KinfolkI18n || (root.KinfolkI18n = require("./i18n.js"));
  const t = (key, vars) => lang().t(key, vars);
  const relLabel = (type) => lang().rel(type);

  function escapeHtml(value = "") {
    return String(value).replace(/[&<>"']/g, (character) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
  }

  function parseDate(value) {
    const date = value ? new Date(`${value}T12:00:00`) : null;
    return date && !Number.isNaN(date.valueOf()) ? date : null;
  }

  function displayDate(value) {
    const date = parseDate(value);
    return date ? new Intl.DateTimeFormat(lang().locale, { year: "numeric", month: "short", day: "numeric" }).format(date) : "";
  }

  function initials(name) {
    return name.trim().split(/\s+/).slice(0, 2).map((part) => part[0] || "").join("").toUpperCase();
  }

  function firstName(name) {
    return name.trim().split(/\s+/)[0] || name;
  }

  function ageText(dob, dod, today) {
    const start = parseDate(dob);
    if (!start) return "";
    const end = parseDate(dod) || today || new Date();
    let years = end.getFullYear() - start.getFullYear();
    if (end.getMonth() < start.getMonth() || (end.getMonth() === start.getMonth() && end.getDate() < start.getDate())) years--;
    if (!(years >= 0)) return "";
    if (dod) return years === 1 ? t("ageLived1") : t("ageLived", { n: years });
    return t("age", { n: years });
  }

  function buildFacts(state) {
    const parentsOf = new Map();
    const childrenOf = new Map();
    const spousesOf = new Map();
    const siblingsOf = new Map();
    const add = (map, key, value) => {
      if (!map.has(key)) map.set(key, new Set());
      map.get(key).add(value);
    };
    for (const relationship of state.relationships) {
      const { fromId, toId, type } = relationship;
      if (type === "parent") { add(parentsOf, toId, fromId); add(childrenOf, fromId, toId); }
      if (type === "child") { add(parentsOf, fromId, toId); add(childrenOf, toId, fromId); }
      if (type === "spouse") { add(spousesOf, fromId, toId); add(spousesOf, toId, fromId); }
      if (type === "sibling") { add(siblingsOf, fromId, toId); add(siblingsOf, toId, fromId); }
    }
	// A child of one spouse is treated as the child of both spouses.
    for (const [childId, parents] of [...parentsOf]) {
      for (const parentId of [...parents]) {
        for (const spouseId of spousesOf.get(parentId) || []) {
          if (spouseId === childId || parents.has(spouseId)) continue;
          add(parentsOf, childId, spouseId);
          add(childrenOf, spouseId, childId);
        }
      }
    }
    const get = (map, key) => map.get(key) || new Set();
    return {
      parents: (id) => get(parentsOf, id),
      children: (id) => get(childrenOf, id),
      spouses: (id) => get(spousesOf, id),
      statedSiblings: (id) => get(siblingsOf, id)
    };
  }

  function assignGenerations(state) {
    const levels = new Map();
    const component = new Map();
    let group = 0;
    for (const person of state.people) {
      if (levels.has(person.id)) continue;
      levels.set(person.id, 0);
      component.set(person.id, group);
      const queue = [person.id];
      while (queue.length) {
        const current = queue.shift();
        for (const relationship of state.relationships) {
          let next;
          let difference;
          if (relationship.fromId === current) {
            next = relationship.toId;
            difference = GENERATION_OFFSET[relationship.type] || 0;
          } else if (relationship.toId === current) {
            next = relationship.fromId;
            difference = -(GENERATION_OFFSET[relationship.type] || 0);
          } else continue;
          if (!levels.has(next)) {
            levels.set(next, levels.get(current) + difference);
            component.set(next, group);
            queue.push(next);
          }
        }
      }
      group++;
    }
    return { levels, component };
  }

  function layout(state, facts) {
    const { levels, component } = assignGenerations(state);
    const indexOf = new Map(state.people.map((person, index) => [person.id, index]));
    const levelKeys = [...new Set(levels.values())].sort((a, b) => a - b);
    const rows = levelKeys.map((level) => state.people.filter((person) => levels.get(person.id) === level).map((person) => person.id));
    const x = new Map();
    const average = (ids) => {
      const values = [...ids].filter((id) => x.has(id)).map((id) => x.get(id));
      return values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
    };

    // Order a generation so children sit under their parents and couples stay side by side.
    function orderRow(row, keyOf) {
      const keyed = row.map((id) => ({ id, key: keyOf(id) }));
      keyed.forEach((item) => {
        const partner = item.key == null ? keyed.find((other) => other.key != null && facts.spouses(item.id).has(other.id)) : null;
        item.sortKey = item.key != null ? item.key : partner ? partner.key : Infinity;
      });
      keyed.sort((a, b) => (component.get(a.id) - component.get(b.id)) || (a.sortKey - b.sortKey) || (indexOf.get(a.id) - indexOf.get(b.id)));
      const ordered = [];
      const placed = new Set();
      for (const { id } of keyed) {
        if (placed.has(id)) continue;
        ordered.push(id);
        placed.add(id);
        for (const partner of facts.spouses(id)) {
          if (row.includes(partner) && !placed.has(partner)) {
            ordered.push(partner);
            placed.add(partner);
          }
        }
      }
      return ordered;
    }

    function placeRow(row, desiredOf) {
      const desired = row.map(desiredOf);
      for (let i = 0; i < row.length;) {
        let j = i;
        while (desired[i] != null && j + 1 < row.length && desired[j + 1] === desired[i]) j++;
        const count = j - i + 1;
        if (count > 1) for (let k = i; k <= j; k++) desired[k] += (k - i - (count - 1) / 2) * STEP;
        i = j + 1;
      }
      let previous = null;
      row.forEach((id, index) => {
        let position = desired[index] != null ? desired[index] : previous == null ? 0 : previous + STEP;
        if (previous != null) position = Math.max(position, previous + STEP);
        x.set(id, position);
        previous = position;
      });
    }

    rows.forEach((row, rowIndex) => {
      const keyOf = rowIndex === 0 ? () => null : (id) => average(facts.parents(id));
      rows[rowIndex] = orderRow(row, keyOf);
      placeRow(rows[rowIndex], keyOf);
    });

    // Centre parents over their children.
    for (let rowIndex = rows.length - 2; rowIndex >= 0; rowIndex--) {
      const row = rows[rowIndex];
      placeRow(row, (id) => {
        const kids = average(facts.children(id));
        if (kids == null) return x.get(id);
        const partner = row.find((other) => other !== id && facts.spouses(id).has(other) &&
          [...facts.children(other)].some((child) => facts.children(id).has(child)));
        if (!partner) return kids;
        return row.indexOf(id) < row.indexOf(partner) ? kids - STEP / 2 : kids + STEP / 2;
      });
    }

    const minX = Math.min(...x.values());
    const positions = new Map();
    rows.forEach((row, rowIndex) => row.forEach((id) => {
      positions.set(id, { x: x.get(id) - minX + PAD, y: PAD + rowIndex * (CARD_H + GAP_Y) });
    }));
    const maxX = Math.max(...[...positions.values()].map((position) => position.x));
    return {
      positions,
      width: maxX + CARD_W + PAD,
      height: PAD * 2 + rows.length * CARD_H + (rows.length - 1) * GAP_Y
    };
  }

  function sharesParent(facts, a, b) {
    return [...facts.parents(a)].some((parent) => facts.parents(b).has(parent));
  }

  function siblingsOf(facts, id) {
    const result = new Set();
    facts.parents(id).forEach((parent) => facts.children(parent).forEach((child) => result.add(child)));
    facts.statedSiblings(id).forEach((sibling) => result.add(sibling));
    result.delete(id);
    return result;
  }
    // One person's branch: their parents, their spouses, and every descendant together with their spouses.
  function branch(state, id) {
    const facts = buildFacts(state);
    const keep = new Set([id, ...facts.parents(id)]);
    const queue = [id];
    const seen = new Set(queue);
    while (queue.length) {
      const current = queue.shift();
      facts.spouses(current).forEach((spouse) => keep.add(spouse));
      facts.children(current).forEach((child) => {
        keep.add(child);
        if (!seen.has(child)) { seen.add(child); queue.push(child); }
      });
    }
    return {
      people: state.people.filter((person) => keep.has(person.id)),
      relationships: state.relationships.filter((relationship) => keep.has(relationship.fromId) && keep.has(relationship.toId))
    };
  }

  // Every relative of one person, as "<other> is <person>'s <role>".
  function describe(state, id) {
    const facts = buildFacts(state);
    const results = new Map();
    const add = (other, role, inferred, married) => {
      if (other !== id && !results.has(other)) results.set(other, { id: other, role, inferred, married: married || "" });
    };
    for (const relationship of state.relationships) {
      const married = relationship.type === "spouse" ? relationship.marriageDate : "";
      if (relationship.toId === id) add(relationship.fromId, relationship.type, false, married);
      else if (relationship.fromId === id) add(relationship.toId, INVERSE[relationship.type] || relationship.type, false, married);
    }
    const expand = (ids, next) => {
      const output = new Set();
      ids.forEach((value) => next(value).forEach((item) => output.add(item)));
      return output;
    };
    const parents = facts.parents(id);
    const children = facts.children(id);
    const spouses = facts.spouses(id);
    const siblings = siblingsOf(facts, id);
	parents.forEach((other) => add(other, "parent", true));
    children.forEach((other) => add(other, "child", true));
    const auntsUncles = expand(parents, (parent) => siblingsOf(facts, parent));

    expand(parents, facts.parents).forEach((other) => add(other, "grandparent", true));
    expand(children, facts.children).forEach((other) => add(other, "grandchild", true));
    siblings.forEach((other) => add(other, "sibling", true));
    auntsUncles.forEach((other) => add(other, "aunt / uncle", true));
    expand(siblings, facts.children).forEach((other) => add(other, "niece / nephew", true));
    expand(auntsUncles, facts.children).forEach((other) => add(other, "cousin", true));
    expand(spouses, facts.parents).forEach((other) => add(other, "parent-in-law", true));
    expand(children, facts.spouses).forEach((other) => add(other, "child-in-law", true));
    expand(spouses, (spouse) => siblingsOf(facts, spouse)).forEach((other) => add(other, "sibling-in-law", true));
    expand(siblings, facts.spouses).forEach((other) => add(other, "sibling-in-law", true));

    const rank = (role) => {
      const index = ROLE_ORDER.indexOf(role);
      return index === -1 ? ROLE_ORDER.length : index;
    };
    return [...results.values()].sort((a, b) => rank(a.role) - rank(b.role));
  }

  function edgesMarkup(state, facts, positions, selectedId, nameOf) {
    const center = (id) => positions.get(id).x + CARD_W / 2;
    const top = (id) => positions.get(id).y;
    const stateClass = (ids) => selectedId ? (ids.includes(selectedId) ? " is-active" : " is-dimmed") : "";
    const arrow = (kind, cls) => `url(#arrow-${cls.includes("is-active") ? `${kind === "spouse" ? "spouse-" : ""}active` : kind})`;
    const lines = [];
    const marks = [];

    for (const person of state.people) {
      const parents = [...facts.parents(person.id)].filter((id) => positions.has(id));
      const used = new Set();
      for (const parent of parents) {
        if (used.has(parent)) continue;
        used.add(parent);
        const partner = parents.find((other) => !used.has(other) && facts.spouses(parent).has(other) && top(other) === top(parent));
        if (partner) used.add(partner);
        const from = partner ? [parent, partner] : [parent];
        const startX = from.reduce((sum, id) => sum + center(id), 0) / from.length;
        const startY = partner ? top(parent) + CARD_H / 2 : top(parent) + CARD_H;
        const endX = center(person.id);
        const endY = top(person.id);
        const title = t("parentTitle", { parents: from.map(nameOf).join(t("and")), child: nameOf(person.id) });
        const below = endY > startY;
        const d = below
          ? `M${startX} ${startY} V${endY - GAP_Y / 2} H${endX} V${endY - 3}`
          : `M${startX} ${startY} L${endX} ${endY + CARD_H}`;
        const cls = stateClass([...from, person.id]);
        lines.push(`<path class="edge edge-child${cls}" d="${d}" marker-end="${arrow("child", cls)}"><title>${escapeHtml(title)}</title></path>`);
        if (below) marks.push(`<text class="edge-label edge-label-child${cls}" x="${endX + 6}" y="${endY - GAP_Y / 4 - 2}" dominant-baseline="central"><title>${escapeHtml(title)}</title>${escapeHtml(t("edgeChild"))}</text>`);
      }
    }

    const seenCouples = new Set();
    for (const relationship of state.relationships) {
      const { fromId: a, toId: b, type } = relationship;
      if (!positions.has(a) || !positions.has(b) || type === "parent" || type === "child") continue;
      if (type === "sibling" && sharesParent(facts, a, b)) continue;
      const pa = positions.get(a);
      const pb = positions.get(b);
      const married = type === "spouse" ? parseDate(relationship.marriageDate) : null;
      const title = escapeHtml(t("sentence", { a: nameOf(a), rel: relLabel(type), b: nameOf(b) }) +
        (married ? ` · ${t("marriedOn", { date: displayDate(relationship.marriageDate) })}` : ""));
      const cls = stateClass([a, b]);
      if (type === "spouse") {
        const key = [a, b].sort().join("|");
        if (seenCouples.has(key)) continue;
        seenCouples.add(key);
        if (pa.y === pb.y && Math.abs(pa.x - pb.x) <= STEP + 1) {
          const left = pa.x < pb.x ? pa : pb;
          const y = left.y + CARD_H / 2;
          const midX = left.x + CARD_W + GAP_X / 2;
          lines.push(`<path class="edge edge-spouse${cls}" d="M${left.x + CARD_W} ${y} H${left.x + STEP}" marker-start="${arrow("spouse", cls)}" marker-end="${arrow("spouse", cls)}"><title>${title}</title></path>`);
          const dayMonth = married ? new Intl.DateTimeFormat(lang().locale, { month: "short", day: "numeric" }).format(married) : "";
          const year = married ? `<text class="marriage-year" x="0" y="-34" text-anchor="middle" dominant-baseline="central"><tspan x="0">${escapeHtml(dayMonth)}</tspan><tspan x="0" dy="13">${married.getFullYear()}</tspan></text>` : "";
          marks.push(`<g class="spouse-mark${cls}" transform="translate(${midX} ${y})"><title>${title}</title><circle r="10"></circle><text text-anchor="middle" dominant-baseline="central">♥</text>${year}</g>`);
          continue;
        }
      }
	        let d;
      let labelX;
      let labelY;
      // Drawn from "a" to "b", so the arrow points at the person the label describes.
      const x1 = pa.x + CARD_W / 2;
      const x2 = pb.x + CARD_W / 2;
      if (pa.y === pb.y) {
        const lift = Math.min(70, 26 + Math.abs(x2 - x1) / 8);
        d = `M${x1} ${pa.y} C${x1} ${pa.y - lift}, ${x2} ${pa.y - lift}, ${x2} ${pb.y}`;
        labelX = (x1 + x2) / 2;
        labelY = pa.y - lift * 0.75;
      } else {
        const y1 = pa.y < pb.y ? pa.y + CARD_H : pa.y;
        const y2 = pa.y < pb.y ? pb.y - 3 : pb.y + CARD_H + 3;
        const middle = (y1 + y2) / 2;
        d = `M${x1} ${y1} C${x1} ${middle}, ${x2} ${middle}, ${x2} ${y2}`;
        labelX = (x1 + x2) / 2;
        labelY = middle;
      }
      const label = (SYMMETRIC.has(type) ? relLabel(type) : t("edgeOf", { rel: relLabel(type), name: firstName(nameOf(b)) })) +
        (married ? ` · ${displayDate(relationship.marriageDate)}` : "");
      const ends = `${SYMMETRIC.has(type) ? `marker-start="${arrow("other", cls)}" ` : ""}marker-end="${arrow("other", cls)}"`;
      lines.push(`<path class="edge edge-other${cls}" d="${d}" ${ends}><title>${title}</title></path>`);
      marks.push(`<text class="edge-label${cls}" x="${labelX}" y="${labelY}" text-anchor="middle" dominant-baseline="central"><title>${title}</title>${escapeHtml(label)}</text>`);
    }
    const marker = (id, color) => `<marker id="arrow-${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="${color}"></path></marker>`;
    const defs = `<defs>${marker("child", "#7f9f89")}${marker("spouse", "#c99d5c")}${marker("other", "#97a59b")}${marker("active", "#2e5747")}${marker("spouse-active", "#b78437")}</defs>`;
    return defs + lines.join("") + marks.join("");
  }

  function nodeMarkup(person, position, stateClass, today) {
    const name = escapeHtml(person.name);
    const avatar = person.photo
      ? `<img src="${person.photo}" alt="">`
      : escapeHtml(initials(person.name));
    const birthYear = parseDate(person.dob)?.getFullYear();
    const deathYear = parseDate(person.dod)?.getFullYear();
    const dates = person.dod
      ? `${birthYear || "?"} – ${deathYear}`
      : person.dob ? t("born", { date: displayDate(person.dob) }) : "";
    const age = ageText(person.dob, person.dod, today);
    return `<article class="tree-node${stateClass}" style="left:${position.x}px;top:${position.y}px" data-action="select-person" data-id="${escapeHtml(person.id)}" tabindex="0" role="button" aria-label="${t("nodeAria", { name })}">
      <span class="tree-avatar" aria-hidden="true">${avatar}</span>
      <span class="tree-name" title="${name}">${name}</span>
      ${dates ? `<span class="tree-dates">${escapeHtml(dates)}</span>` : ""}
      ${age ? `<span class="tree-age">${escapeHtml(age)}</span>` : ""}
      <div class="card-actions">
        <button class="icon-button" type="button" data-action="branch-person" data-id="${escapeHtml(person.id)}" aria-label="${t("branchName", { name })}" title="${t("branchName", { name })}">⑂</button>
        <button class="icon-button" type="button" data-action="edit-person" data-id="${escapeHtml(person.id)}" aria-label="${t("editName", { name })}">✎</button>
        <button class="icon-button" type="button" data-action="delete-person" data-id="${escapeHtml(person.id)}" aria-label="${t("removeName", { name })}">×</button>
      </div>
    </article>`;
  }

  function panelMarkup(state, selectedId, nameOf) {
    if (!selectedId) {
      return `<div class="relation-panel is-empty"><span class="relation-hint-icon" aria-hidden="true">☝</span> ${escapeHtml(t("panelHint"))}</div>`;
    }
    const selectedName = escapeHtml(nameOf(selectedId));
    const items = describe(state, selectedId);
    const list = items.length
      ? `<ul>${items.map((item) => {
      const other = `<button type="button" class="relation-name" data-action="select-person" data-id="${escapeHtml(item.id)}">${escapeHtml(nameOf(item.id))}</button>`;
      const married = item.married && displayDate(item.married) ? ` · ${escapeHtml(t("marriedOn", { date: displayDate(item.married) }))}` : "";
      return `<li>${t("panelItem", { other, selected: selectedName, rel: escapeHtml(relLabel(item.role)) })}${married}${item.inferred ? ` <span class="inferred" title="${escapeHtml(t("workedOutTitle"))}">${escapeHtml(t("workedOut"))}</span>` : ""}</li>`;
    }).join("")}</ul>`
      : `<p class="relation-none">${t("panelNone", { name: selectedName })}</p>`;
    return `<div class="relation-panel">
      <div class="relation-head"><h3>${t("panelTitle", { name: selectedName })}</h3><span><button type="button" class="button button-quiet" data-action="branch-person" data-id="${escapeHtml(selectedId)}">⑂ ${escapeHtml(t("showBranch"))}</button> <button type="button" class="text-button" data-action="clear-selection">${escapeHtml(t("clearSelection"))}</button></span></div>
      ${list}
    </div>`;
  }

  function render(state, options = {}) {
    const zoom = options.zoom || 1;
    const facts = buildFacts(state);
    const { positions, width, height } = layout(state, facts);
    const names = new Map(state.people.map((person) => [person.id, person.name]));
    const nameOf = (id) => names.get(id) || t("unknown");
    const selectedId = options.selectedId && positions.has(options.selectedId) ? options.selectedId : null;
    const related = selectedId ? new Set(describe(state, selectedId).map((item) => item.id)) : null;
    const nodeClass = (id) => !selectedId ? "" : id === selectedId ? " is-selected" : related.has(id) ? " is-related" : " is-dimmed";
    const today = options.today || new Date();
    const nodes = state.people.map((person) => nodeMarkup(person, positions.get(person.id), nodeClass(person.id), today)).join("");
    return `<div class="tree-toolbar">
        <div class="tree-legend" aria-label="${escapeHtml(t("legend"))}">
          <span><i class="legend-line legend-arrow"></i> ${escapeHtml(t("legendChild"))}</span>
          <span><i class="legend-line legend-spouse legend-arrow legend-both"></i> ${escapeHtml(relLabel("spouse"))} (${escapeHtml(t("legendMarriage"))})</span>
          <span><i class="legend-line legend-other legend-arrow"></i> ${escapeHtml(t("legendOther"))}</span>
        </div>
        <div class="zoom-controls">
          <button type="button" data-action="zoom-out" aria-label="${escapeHtml(t("zoomOut"))}">−</button>
          <span aria-live="polite">${Math.round(zoom * 100)}%</span>
          <button type="button" data-action="zoom-in" aria-label="${escapeHtml(t("zoomIn"))}">+</button>
          <button type="button" class="zoom-reset" data-action="zoom-reset">${escapeHtml(t("zoomReset"))}</button>
        </div>
      </div>
      <div class="tree-viewport">
        <div class="tree-stage" style="width:${width * zoom}px;height:${height * zoom}px">
          <div class="tree-canvas" style="width:${width}px;height:${height}px;transform:scale(${zoom})">
            <svg class="tree-lines" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" aria-hidden="true">${edgesMarkup(state, facts, positions, selectedId, nameOf)}</svg>
            ${nodes}
          </div>
        </div>
      </div>
      ${panelMarkup(state, selectedId, nameOf)}`;
  }

  const api = { render, assignGenerations, describe, branch, layout: (state) => layout(state, buildFacts(state)) };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.KinfolkTree = api;
})(typeof globalThis !== "undefined" ? globalThis : this);