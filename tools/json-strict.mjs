// Strict reading of a JSON text (spec/08 §1): duplicate member names are an error, because parsers disagree on which
// value wins and the digest of 08 §7 covers only the value a parser keeps.
// The scan is iterative, so nesting depth is limited by MAX_DEPTH and not by the call stack.
import fs from 'node:fs';

export const MAX_DEPTH = 256;

/** Member names that occur twice in one object, as JSON pointers; and the deepest nesting level. */
export function scanJson(text) {
  const duplicates = [];
  const stack = [];          // { keys: Set|null (null for arrays), path: string, expectKey: boolean, index: number }
  let depth = 0;
  const STR = /"(?:[^"\\]|\\.)*"/y;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    const top = stack.at(-1);
    if (c === '"') {
      STR.lastIndex = i;
      const m = STR.exec(text);
      if (!m) break;                                   // not valid JSON; JSON.parse reports it
      if (top && top.keys && top.expectKey) {
        let key; try { key = JSON.parse(m[0]); } catch { break; }
        if (top.keys.has(key)) duplicates.push(`${top.path}/${key}`);
        top.keys.add(key); top.expectKey = false; top.last = key;
      }
      i += m[0].length - 1;
    } else if (c === '{' || c === '[') {
      const seg = top ? (top.keys ? top.last : top.index) : '';
      stack.push({ keys: c === '{' ? new Set() : null, path: top ? `${top.path}/${seg}` : '', expectKey: c === '{', index: 0, last: undefined });
      depth = Math.max(depth, stack.length);
    } else if (c === '}' || c === ']') {
      stack.pop();
    } else if (c === ',' && top) {
      if (top.keys) top.expectKey = true; else top.index += 1;
    }
  }
  return { duplicates, depth };
}

/** Parse a CGF file: JSON.parse plus the checks JSON.parse does not make. Throws an Error with a `code`. */
export function parseStrict(text) {
  let value;
  try { value = JSON.parse(text); } catch (e) { throw Object.assign(new Error(`cannot parse: ${e.message}`), { code: 'CGF-E000' }); }
  const { duplicates, depth } = scanJson(text);
  if (duplicates.length) throw Object.assign(new Error(`duplicate member name at ${duplicates.slice(0, 5).join(', ')}`), { code: 'CGF-E003' });
  if (depth > MAX_DEPTH) throw Object.assign(new Error(`nesting deeper than ${MAX_DEPTH} levels`), { code: 'CGF-E003' });
  return value;
}

/**
 * Read a JSON input file for a command-line tool with the same strictness as the validator (08 §1, §4).
 * On failure it reports the code (CGF-E000 or CGF-E003) on stderr and exits with status 2 before any output is written,
 * so a document the specification requires to be rejected never reaches signing, patching, rendering or export.
 */
export function readStrictFile(file) {
  let text;
  try { text = fs.readFileSync(file, 'utf8'); } catch (e) { console.error(`ERROR CGF-E000 ${file}: cannot read: ${e.message}`); process.exit(2); }
  try { return parseStrict(text); } catch (e) { console.error(`ERROR ${e.code ?? 'CGF-E000'} ${file}: ${e.message}`); process.exit(2); }
}
