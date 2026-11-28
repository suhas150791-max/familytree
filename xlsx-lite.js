/* Kinfolk built-in Excel (.xlsx) reader/writer. No download or internet needed.
   Provides the small part of the SheetJS "XLSX" API that excel.js uses. */
(function (root) {
  "use strict";

  // ---------- cell addresses ----------
  function colName(c) {
    let name = "";
    for (c += 1; c > 0; c = Math.floor((c - 1) / 26)) name = String.fromCharCode(65 + ((c - 1) % 26)) + name;
    return name;
  }
  function encode_cell(cell) { return colName(cell.c) + (cell.r + 1); }
  function decode_cell(ref) {
    const match = /^\$?([A-Z]+)\$?(\d+)$/i.exec(String(ref).trim());
    if (!match) return { r: 0, c: 0 };
    let c = 0;
    for (const ch of match[1].toUpperCase()) c = c * 26 + ch.charCodeAt(0) - 64;
    return { r: Number(match[2]) - 1, c: c - 1 };
  }
  function encode_range(range) { return encode_cell(range.s) + ":" + encode_cell(range.e); }
  function decode_range(ref) {
    const [start, end] = String(ref || "A1").split(":");
    return { s: decode_cell(start), e: decode_cell(end || start) };
  }

  // ---------- sheets and workbooks ----------
  function aoa_to_sheet(rows) {
    const sheet = {};
    let maxR = 0;
    let maxC = 0;
    rows.forEach((row, r) => (row || []).forEach((value, c) => {
      if (value == null) return;
      const type = typeof value === "number" ? "n" : typeof value === "boolean" ? "b" : "s";
      sheet[encode_cell({ r, c })] = { t: type, v: type === "s" ? String(value) : value };
      maxR = Math.max(maxR, r);
      maxC = Math.max(maxC, c);
    }));
    sheet["!ref"] = encode_range({ s: { r: 0, c: 0 }, e: { r: maxR, c: maxC } });
    return sheet;
  }
  function book_new() { return { SheetNames: [], Sheets: {} }; }
  function book_append_sheet(book, sheet, name) {
    book.SheetNames.push(name);
    book.Sheets[name] = sheet;
  }
  function sheet_to_json(sheet, options = {}) {
    const range = decode_range(sheet["!ref"]);
    const defval = "defval" in options ? options.defval : undefined;
    const rows = [];
    for (let r = range.s.r; r <= range.e.r; r++) {
      const row = [];
      for (let c = range.s.c; c <= range.e.c; c++) {
        const cell = sheet[encode_cell({ r, c })];
        row.push(cell && cell.v !== undefined ? cell.v : defval);
      }
      rows.push(row);
    }
    return rows;
  }

  // ---------- XML helpers ----------
  const escapeXml = (text) => String(text)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "")
    .replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[ch]);
  const unescapeXml = (text) => String(text)
    .replace(/_x([0-9A-Fa-f]{4})_/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&(#x[0-9a-f]+|#\d+|lt|gt|amp|quot|apos);/gi, (_, code) => {
      const named = { lt: "<", gt: ">", amp: "&", quot: '"', apos: "'" }[code.toLowerCase()];
      if (named) return named;
      return String.fromCodePoint(code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10));
    });
  const attrs = (text) => {
    const result = {};
    String(text || "").replace(/([\w:]+)\s*=\s*"([^"]*)"/g, (_, key, value) => { result[key.replace(/^\w+:(?!id$)/, "")] = unescapeXml(value); });
    String(text || "").replace(/([\w:]+)\s*=\s*'([^']*)'/g, (_, key, value) => { result[key.replace(/^\w+:(?!id$)/, "")] = unescapeXml(value); });
    return result;
  };
  const allText = (xml) => {
    let text = "";
    String(xml).replace(/<(?:\w+:)?rPh\b[\s\S]*?<\/(?:\w+:)?rPh>/g, "")
      .replace(/<(?:\w+:)?t(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?t>/g, (_, value) => { text += unescapeXml(value); });
    return text;
  };

  // ---------- ZIP (store on write, store/deflate on read) ----------
  const CRC_TABLE = (() => {
    const table = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c >>> 0;
    }
    return table;
  })();
  function crc32(bytes) {
    let crc = 0xFFFFFFFF;
    for (let i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
    return (crc ^ 0xFFFFFFFF) >>> 0;
  }

  function zip(files) {
    const encoder = new TextEncoder();
    const now = new Date();
    const time = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
    const date = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
    const chunks = [];
    const central = [];
    let offset = 0;
    for (const [name, content] of files) {
      const nameBytes = encoder.encode(name);
      const data = typeof content === "string" ? encoder.encode(content) : content;
      const crc = crc32(data);
      const local = new DataView(new ArrayBuffer(30));
      local.setUint32(0, 0x04034b50, true);
      local.setUint16(4, 20, true);
      local.setUint16(6, 0x0800, true);
      local.setUint16(8, 0, true);
      local.setUint16(10, time, true);
      local.setUint16(12, date, true);
      local.setUint32(14, crc, true);
      local.setUint32(18, data.length, true);
      local.setUint32(22, data.length, true);
      local.setUint16(26, nameBytes.length, true);
      local.setUint16(28, 0, true);
      chunks.push(new Uint8Array(local.buffer), nameBytes, data);

      const entry = new DataView(new ArrayBuffer(46));
      entry.setUint32(0, 0x02014b50, true);
      entry.setUint16(4, 20, true);
      entry.setUint16(6, 20, true);
      entry.setUint16(8, 0x0800, true);
      entry.setUint16(10, 0, true);
      entry.setUint16(12, time, true);
      entry.setUint16(14, date, true);
      entry.setUint32(16, crc, true);
      entry.setUint32(20, data.length, true);
      entry.setUint32(24, data.length, true);
      entry.setUint16(28, nameBytes.length, true);
      entry.setUint32(42, offset, true);
      central.push(new Uint8Array(entry.buffer), nameBytes);
      offset += 30 + nameBytes.length + data.length;
    }
    const centralSize = central.reduce((sum, part) => sum + part.length, 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true);
    end.setUint16(8, files.length, true);
    end.setUint16(10, files.length, true);
    end.setUint32(12, centralSize, true);
    end.setUint32(16, offset, true);
    const parts = [...chunks, ...central, new Uint8Array(end.buffer)];
    const output = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
    let position = 0;
    for (const part of parts) { output.set(part, position); position += part.length; }
    return output;
  }

  function unzip(bytes) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    let end = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
      if (view.getUint32(i, true) === 0x06054b50) { end = i; break; }
    }
    if (end < 0) throw new Error("This is not an .xlsx file.");
    const count = view.getUint16(end + 10, true);
    let pointer = view.getUint32(end + 16, true);
    const decoder = new TextDecoder();
    const files = new Map();
    for (let i = 0; i < count; i++) {
      if (view.getUint32(pointer, true) !== 0x02014b50) throw new Error("The .xlsx file is damaged.");
      const method = view.getUint16(pointer + 10, true);
      const compressedSize = view.getUint32(pointer + 20, true);
      const size = view.getUint32(pointer + 24, true);
      const nameLength = view.getUint16(pointer + 28, true);
      const extraLength = view.getUint16(pointer + 30, true);
      const commentLength = view.getUint16(pointer + 32, true);
      const localOffset = view.getUint32(pointer + 42, true);
      const name = decoder.decode(bytes.subarray(pointer + 46, pointer + 46 + nameLength));
      pointer += 46 + nameLength + extraLength + commentLength;
      const start = localOffset + 30 + view.getUint16(localOffset + 26, true) + view.getUint16(localOffset + 28, true);
      const raw = bytes.subarray(start, start + compressedSize);
      files.set(name.replace(/^\/+/, ""), () => {
        if (method === 0) return raw;
        if (method === 8) return inflate(raw, size);
        throw new Error("Unsupported compression in .xlsx file.");
      });
    }
    return files;
  }

  // Raw DEFLATE decoder (RFC 1951).
  const LEN_BASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
  const LEN_EXTRA = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
  const DIST_BASE = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
  const DIST_EXTRA = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
  const CODE_ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

  function huffman(lengths) {
    const count = new Uint16Array(16);
    const symbols = new Uint16Array(lengths.length);
    for (const length of lengths) count[length]++;
    count[0] = 0;
    const offsets = new Uint16Array(16);
    for (let i = 1; i < 16; i++) offsets[i] = offsets[i - 1] + count[i - 1];
    for (let s = 0; s < lengths.length; s++) if (lengths[s]) symbols[offsets[lengths[s]]++] = s;
    return { count, symbols };
  }

  function inflate(input, expectedSize) {
    let out = new Uint8Array(expectedSize || input.length * 4 + 1024);
    let outPos = 0;
    let inPos = 0;
    let bitBuffer = 0;
    let bitCount = 0;
    const ensure = (extra) => {
      if (outPos + extra <= out.length) return;
      const bigger = new Uint8Array(Math.max(out.length * 2, outPos + extra));
      bigger.set(out);
      out = bigger;
    };
    const bits = (n) => {
      while (bitCount < n) {
        if (inPos >= input.length) throw new Error("The .xlsx file is damaged.");
        bitBuffer |= input[inPos++] << bitCount;
        bitCount += 8;
      }
      const value = bitBuffer & ((1 << n) - 1);
      bitBuffer >>>= n;
      bitCount -= n;
      return value;
    };
    const decode = (table) => {
      let code = 0;
      let first = 0;
      let index = 0;
      for (let length = 1; length < 16; length++) {
        code |= bits(1);
        const count = table.count[length];
        if (code - first < count) return table.symbols[index + code - first];
        index += count;
        first = (first + count) << 1;
        code <<= 1;
      }
      throw new Error("The .xlsx file is damaged.");
    };
    let fixedLit;
    let fixedDist;
    let last = 0;
    while (!last) {
      last = bits(1);
      const type = bits(2);
      if (type === 0) {
        bitBuffer = 0;
        bitCount = 0;
        const length = input[inPos] | (input[inPos + 1] << 8);
        inPos += 4;
        ensure(length);
        out.set(input.subarray(inPos, inPos + length), outPos);
        inPos += length;
        outPos += length;
        continue;
      }
      let lit;
      let dist;
      if (type === 1) {
        if (!fixedLit) {
          const lengths = new Uint8Array(288);
          lengths.fill(8, 0, 144); lengths.fill(9, 144, 256); lengths.fill(7, 256, 280); lengths.fill(8, 280, 288);
          fixedLit = huffman(lengths);
          fixedDist = huffman(new Uint8Array(30).fill(5));
        }
        lit = fixedLit;
        dist = fixedDist;
      } else if (type === 2) {
        const literalCount = bits(5) + 257;
        const distanceCount = bits(5) + 1;
        const codeCount = bits(4) + 4;
        const codeLengths = new Uint8Array(19);
        for (let i = 0; i < codeCount; i++) codeLengths[CODE_ORDER[i]] = bits(3);
        const codeTable = huffman(codeLengths);
        const lengths = new Uint8Array(literalCount + distanceCount);
        for (let i = 0; i < lengths.length;) {
          const symbol = decode(codeTable);
          if (symbol < 16) { lengths[i++] = symbol; continue; }
          let repeat;
          let value = 0;
          if (symbol === 16) { value = lengths[i - 1]; repeat = 3 + bits(2); }
          else if (symbol === 17) repeat = 3 + bits(3);
          else repeat = 11 + bits(7);
          while (repeat--) lengths[i++] = value;
        }
        lit = huffman(lengths.subarray(0, literalCount));
        dist = huffman(lengths.subarray(literalCount));
      } else throw new Error("The .xlsx file is damaged.");
      for (;;) {
        const symbol = decode(lit);
        if (symbol < 256) { ensure(1); out[outPos++] = symbol; continue; }
        if (symbol === 256) break;
        const lengthIndex = symbol - 257;
        const length = LEN_BASE[lengthIndex] + bits(LEN_EXTRA[lengthIndex]);
        const distIndex = decode(dist);
        const distance = DIST_BASE[distIndex] + bits(DIST_EXTRA[distIndex]);
        ensure(length);
        for (let i = 0; i < length; i++, outPos++) out[outPos] = out[outPos - distance];
      }
    }
    return out.subarray(0, outPos);
  }

  // ---------- write ----------
  const NS = 'xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"';
  const NS_R = 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"';
  const XML_HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
  const STYLE_TEXT = 1;
  const STYLE_HEADER = 2;

  function sheetXml(sheet) {
    const range = decode_range(sheet["!ref"]);
    const cols = (sheet["!cols"] || []).map((col, index) => col && col.wch
      ? `<col min="${index + 1}" max="${index + 1}" width="${col.wch + 0.7}" customWidth="1"/>` : "").join("");
    const rows = [];
    for (let r = range.s.r; r <= range.e.r; r++) {
      const cells = [];
      for (let c = range.s.c; c <= range.e.c; c++) {
        const ref = encode_cell({ r, c });
        const cell = sheet[ref];
        if (!cell) continue;
        const style = r === 0 ? STYLE_HEADER : cell.z === "@" ? STYLE_TEXT : 0;
        const s = style ? ` s="${style}"` : "";
        if (cell.f) cells.push(`<c r="${ref}"${s} t="str"><f>${escapeXml(cell.f)}</f></c>`);
        else if (cell.t === "n" && Number.isFinite(cell.v)) cells.push(`<c r="${ref}"${s}><v>${cell.v}</v></c>`);
        else if (cell.t === "b") cells.push(`<c r="${ref}"${s} t="b"><v>${cell.v ? 1 : 0}</v></c>`);
        else if (cell.v == null || cell.v === "") cells.push(`<c r="${ref}"${s}/>`);
        else cells.push(`<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${escapeXml(cell.v)}</t></is></c>`);
      }
      if (cells.length) rows.push(`<row r="${r + 1}">${cells.join("")}</row>`);
    }
    return `${XML_HEAD}<worksheet ${NS} ${NS_R}><dimension ref="${encode_range(range)}"/>` +
      `<sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>` +
      `${cols ? `<cols>${cols}</cols>` : ""}<sheetData>${rows.join("")}</sheetData></worksheet>`;
  }

  function write(book) {
    const names = book.SheetNames;
    const files = [];
    files.push(["[Content_Types].xml", `${XML_HEAD}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">` +
      `<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>` +
      `<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>` +
      `<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>` +
      names.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("") +
      `</Types>`]);
    files.push(["_rels/.rels", `${XML_HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      `<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`]);
    files.push(["xl/workbook.xml", `${XML_HEAD}<workbook ${NS} ${NS_R}><sheets>` +
      names.map((name, i) => `<sheet name="${escapeXml(name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("") +
      `</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`]);
    files.push(["xl/_rels/workbook.xml.rels", `${XML_HEAD}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">` +
      names.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("") +
      `<Relationship Id="rId${names.length + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`]);
    files.push(["xl/styles.xml", `${XML_HEAD}<styleSheet ${NS}>` +
      `<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts>` +
      `<fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills>` +
      `<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>` +
      `<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>` +
      `<cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>` +
      `<xf numFmtId="49" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>` +
      `<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/></cellXfs>` +
      `<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`]);
    names.forEach((name, i) => files.push([`xl/worksheets/sheet${i + 1}.xml`, sheetXml(book.Sheets[name])]));
    return zip(files);
  }

  function writeFile(book, filename) {
    const blob = new Blob([write(book)], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 4000);
  }

  // ---------- read ----------
  function resolvePath(base, target) {
    if (target.startsWith("/")) return target.slice(1);
    const parts = base.split("/").slice(0, -1);
    for (const part of target.split("/")) {
      if (part === "..") parts.pop();
      else if (part && part !== ".") parts.push(part);
    }
    return parts.join("/");
  }

  function relsFor(files, read, path) {
    const relsPath = resolvePath(path, `_rels/${path.split("/").pop()}.rels`);
    const map = new Map();
    if (!files.has(relsPath)) return map;
    read(relsPath).replace(/<(?:\w+:)?Relationship\b([^>]*)\/?>/g, (_, text) => {
      const a = attrs(text);
      map.set(a.Id, { type: a.Type || "", target: resolvePath(path, a.Target || "") });
    });
    return map;
  }

  function read(data) {
    const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
    const files = unzip(bytes);
    const decoder = new TextDecoder();
    const readText = (path) => {
      const entry = files.get(path);
      if (!entry) throw new Error(`Missing ${path} in .xlsx file.`);
      return decoder.decode(entry());
    };
    const rootRels = relsFor(files, readText, "");
    const officeDoc = [...rootRels.values()].find((rel) => /officeDocument$/.test(rel.type));
    const workbookPath = officeDoc ? officeDoc.target : "xl/workbook.xml";
    const workbookXml = readText(workbookPath);
    const workbookRels = relsFor(files, readText, workbookPath);

    const shared = [];
    const sharedRel = [...workbookRels.values()].find((rel) => /sharedStrings$/.test(rel.type));
    const sharedPath = sharedRel ? sharedRel.target : resolvePath(workbookPath, "sharedStrings.xml");
    if (files.has(sharedPath)) {
      readText(sharedPath).replace(/<(?:\w+:)?si(?:\s[^>]*)?(?:\/>|>([\s\S]*?)<\/(?:\w+:)?si>)/g, (_, inner) => { shared.push(inner ? allText(inner) : ""); });
    }

    const book = book_new();
    workbookXml.replace(/<(?:\w+:)?sheet\b([^>]*)\/?>/g, (_, text) => {
      const a = attrs(text);
      const rel = workbookRels.get(a["r:id"] || a.id);
      if (!a.name || !rel || !files.has(rel.target)) return;
      book_append_sheet(book, parseSheet(readText(rel.target), shared), a.name);
    });
    return book;
  }

  function parseSheet(xml, shared) {
    const sheet = {};
    let maxR = 0;
    let maxC = 0;
    let rowIndex = -1;
    const data = (/<(?:\w+:)?sheetData\b[^>]*>([\s\S]*?)<\/(?:\w+:)?sheetData>/.exec(xml) || [])[1] || "";
    data.replace(/<(?:\w+:)?row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?row>)/g, (_, rowAttrs, rowXml) => {
      const ra = attrs(rowAttrs);
      rowIndex = ra.r ? Number(ra.r) - 1 : rowIndex + 1;
      let colIndex = -1;
      (rowXml || "").replace(/<(?:\w+:)?c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/(?:\w+:)?c>)/g, (__, cellAttrs, inner) => {
        const a = attrs(cellAttrs);
        const position = a.r ? decode_cell(a.r) : { r: rowIndex, c: colIndex + 1 };
        colIndex = position.c;
        inner = inner || "";
        const rawValue = (/<(?:\w+:)?v(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?v>/.exec(inner) || [])[1];
        let cell;
        if (a.t === "inlineStr") cell = { t: "s", v: allText(inner) };
        else if (rawValue === undefined) return;
        else if (a.t === "s") cell = { t: "s", v: shared[Number(rawValue)] ?? "" };
        else if (a.t === "str" || a.t === "e" || a.t === "d") cell = { t: "s", v: unescapeXml(rawValue) };
        else if (a.t === "b") cell = { t: "b", v: rawValue.trim() === "1" };
        else cell = { t: "n", v: Number(rawValue) };
        sheet[encode_cell(position)] = cell;
        maxR = Math.max(maxR, position.r);
        maxC = Math.max(maxC, position.c);
      });
    });
    sheet["!ref"] = encode_range({ s: { r: 0, c: 0 }, e: { r: maxR, c: maxC } });
    return sheet;
  }

  const api = {
    utils: { encode_cell, decode_cell, encode_range, decode_range, aoa_to_sheet, book_new, book_append_sheet, sheet_to_json },
    write, writeFile, read, _inflate: inflate
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.XLSX = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
