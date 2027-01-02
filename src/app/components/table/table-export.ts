// Files made from a table, without any library: a CSV text, or a real .xlsx workbook

// A Date keeps its type in Excel, and is "2026-12-29 14:30" in a CSV
export type TableExportCell = string | number | Date | null;

export type TableExportColumn = {
  title: string;
  // Excel: shows the numbers with their currency. ISO code, e.g. 'EUR'
  currency?: string;
};

const two = (n: number) => String(n).padStart(2, '0');

function dateText(date: Date): string {
  const day = `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
  const midnight = !date.getHours() && !date.getMinutes();
  return midnight ? day : `${day} ${two(date.getHours())}:${two(date.getMinutes())}`;
}

// The texts that a spreadsheet would run as a formula get an apostrophe: a name typed by a user as
// =HYPERLINK(...) must not run on the computer of who opens the file
const safe = (text: string) => (/^[=+\-@\t\r]/.test(text) ? `'${text}` : text);

// separator: ';' for the Excel of the countries that write 1,5
export function toCsv(
  columns: readonly TableExportColumn[],
  rows: readonly (readonly TableExportCell[])[],
  separator = ',',
): string {
  const cell = (value: TableExportCell) => {
    if (value === null) return '';
    if (typeof value === 'number') return String(value);
    const text = value instanceof Date ? dateText(value) : safe(value);
    return /["\r\n]/.test(text) || text.includes(separator)
      ? `"${text.replaceAll('"', '""')}"`
      : text;
  };
  return [columns.map(({ title }) => title), ...rows]
    .map((row) => row.map(cell).join(separator))
    .join('\r\n');
}

const escapeXml = (text: string) =>
  text
    // Not allowed in XML: Excel would not open the file
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '')
    .replace(/[&<>"]/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]!);

// 0 is "A", 26 is "AA"
function columnName(index: number): string {
  let name = '';
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) {
    name = String.fromCharCode(65 + ((n - 1) % 26)) + name;
  }
  return name;
}

// Excel counts the days from December 30, 1899, in local time
const excelDate = (date: Date) =>
  Date.UTC(
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
    date.getHours(),
    date.getMinutes(),
    date.getSeconds(),
  ) /
    86_400_000 +
  25_569;

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const OFFICE = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PACKAGE = 'http://schemas.openxmlformats.org/package/2006';
const MAX_CELL = 32_767;

export function toXlsx(
  columns: readonly TableExportColumn[],
  rows: readonly (readonly TableExportCell[])[],
  sheetName = 'Sheet1',
): Uint8Array<ArrayBuffer> {
  // Styles: 0 normal, 1 header, 2 day, 3 day and time, then one per currency
  const currencies = [...new Set(columns.flatMap(({ currency }) => currency ?? []))];
  const widths = columns.map(({ title }) => title.length);

  const cell = (value: TableExportCell, row: number, column: number): string => {
    if (value === null || value === '') return '';
    const at = `r="${columnName(column)}${row}"`;
    let length = 12;
    let xml: string;
    if (typeof value === 'number') {
      if (!Number.isFinite(value)) return '';
      const currency = columns[column].currency;
      const style = currency ? ` s="${4 + currencies.indexOf(currency)}"` : '';
      xml = `<c ${at}${style}><v>${value}</v></c>`;
    } else if (value instanceof Date) {
      const style = value.getHours() || value.getMinutes() ? 3 : 2;
      length = 17;
      xml = `<c ${at} s="${style}"><v>${excelDate(value)}</v></c>`;
    } else {
      length = value.length;
      const text = escapeXml(value.slice(0, MAX_CELL));
      const style = row === 1 ? ' s="1"' : '';
      xml = `<c ${at} t="inlineStr"${style}><is><t xml:space="preserve">${text}</t></is></c>`;
    }
    widths[column] = Math.max(widths[column], length);
    return xml;
  };
  const sheetRows = [columns.map(({ title }) => title), ...rows].map(
    (row, r) =>
      `<row r="${r + 1}">${row.map((value, c) => cell(value, r + 1, c)).join('')}</row>`,
  );
  const cols = widths
    .map((width, i) => {
      const size = Math.min(60, Math.max(8, width + 2));
      return `<col min="${i + 1}" max="${i + 1}" width="${size}" customWidth="1"/>`;
    })
    .join('');

  const formats = [
    [164, 'yyyy\\-mm\\-dd'],
    [165, 'yyyy\\-mm\\-dd\\ hh:mm'],
    ...currencies.map((currency, i) => [166 + i, `#,##0.00\\ "${currency}"`]),
  ] as [number, string][];
  const xf = (format: number, font = 0) =>
    `<xf numFmtId="${format}" fontId="${font}" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/>`;
  const styles =
    `<styleSheet xmlns="${MAIN}">` +
    `<numFmts count="${formats.length}">${formats
      .map(([id, code]) => `<numFmt numFmtId="${id}" formatCode="${escapeXml(code)}"/>`)
      .join('')}</numFmts>` +
    '<fonts count="2"><font><sz val="11"/><name val="Calibri"/></font>' +
    '<font><b/><sz val="11"/><name val="Calibri"/></font></fonts>' +
    '<fills count="2"><fill><patternFill patternType="none"/></fill>' +
    '<fill><patternFill patternType="gray125"/></fill></fills>' +
    '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>' +
    `<cellXfs count="${formats.length + 2}">${xf(0)}${xf(0, 1)}${formats
      .map(([id]) => xf(id))
      .join('')}</cellXfs></styleSheet>`;

  // Excel refuses these characters, and more than 31 of them
  const name = escapeXml(sheetName.replace(/[[\]:*?/\\]/g, ' ').slice(0, 31).trim() || 'Sheet1');
  const type = 'application/vnd.openxmlformats-officedocument.spreadsheetml';
  return zip({
    '[Content_Types].xml':
      `<Types xmlns="${PACKAGE}/content-types">` +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      `<Override PartName="/xl/workbook.xml" ContentType="${type}.sheet.main+xml"/>` +
      `<Override PartName="/xl/worksheets/sheet1.xml" ContentType="${type}.worksheet+xml"/>` +
      `<Override PartName="/xl/styles.xml" ContentType="${type}.styles+xml"/></Types>`,
    '_rels/.rels':
      `<Relationships xmlns="${PACKAGE}/relationships">` +
      `<Relationship Id="rId1" Type="${OFFICE}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
    'xl/workbook.xml':
      `<workbook xmlns="${MAIN}" xmlns:r="${OFFICE}"><sheets>` +
      `<sheet name="${name}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/_rels/workbook.xml.rels':
      `<Relationships xmlns="${PACKAGE}/relationships">` +
      `<Relationship Id="rId1" Type="${OFFICE}/worksheet" Target="worksheets/sheet1.xml"/>` +
      `<Relationship Id="rId2" Type="${OFFICE}/styles" Target="styles.xml"/></Relationships>`,
    'xl/styles.xml': styles,
    'xl/worksheets/sheet1.xml':
      `<worksheet xmlns="${MAIN}"><sheetViews><sheetView workbookViewId="0">` +
      // The header stays in view
      '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>' +
      `<cols>${cols}</cols><sheetData>${sheetRows.join('')}</sheetData></worksheet>`,
  });
}

function crc32(bytes: Uint8Array): number {
  let crc = ~0;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
  }
  return ~crc >>> 0;
}

// An .xlsx is a zip of XML files. Stored as they are, without compression
function zip(files: Record<string, string>): Uint8Array<ArrayBuffer> {
  const encoder = new TextEncoder();
  const parts: Uint8Array[] = [];
  const directory: Uint8Array[] = [];
  let offset = 0;
  // Each value with its size in bytes, the lowest byte first
  const record = (...fields: [value: number, size: 2 | 4][]) => {
    const view = new DataView(new ArrayBuffer(fields.reduce((sum, [, size]) => sum + size, 0)));
    let at = 0;
    for (const [value, size] of fields) {
      if (size === 2) view.setUint16(at, value, true);
      else view.setUint32(at, value, true);
      at += size;
    }
    return new Uint8Array(view.buffer);
  };

  for (const [path, xml] of Object.entries(files)) {
    const name = encoder.encode(path);
    const content = encoder.encode(XML + xml);
    // Version, flags, method, time, date (January 1, 1980), checksum, sizes, length of the name
    const common: [number, 2 | 4][] = [
      [20, 2], [0, 2], [0, 2], [0, 2], [0x21, 2],
      [crc32(content), 4], [content.length, 4], [content.length, 4], [name.length, 2], [0, 2],
    ];
    const header = record([0x04034b50, 4], ...common);
    parts.push(header, name, content);
    directory.push(
      record([0x02014b50, 4], [20, 2], ...common, [0, 2], [0, 2], [0, 2], [0, 4], [offset, 4]),
      name,
    );
    offset += header.length + name.length + content.length;
  }
  const size = directory.reduce((sum, { length }) => sum + length, 0);
  const count = Object.keys(files).length;
  const end = record([0x06054b50, 4], [0, 2], [0, 2], [count, 2], [count, 2], [size, 4], [offset, 4], [0, 2]);

  const result = new Uint8Array(offset + size + end.length);
  let at = 0;
  for (const part of [...parts, ...directory, end]) {
    result.set(part, at);
    at += part.length;
  }
  return result;
}

// Hands a file to the browser, as a click on a download link
export function downloadFile(page: Document, name: string, content: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = page.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  // Not at once: some browsers read it after the click
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
