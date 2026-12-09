#!/usr/bin/env node
// Informative: present a CGF document as JSON-LD 1.1 (spec/08 §9) using schema/casegraph.context.jsonld.
// Element ids are resolved against a per-document base IRI, so "sam" becomes <base>sam.
// Usage: node to-jsonld.mjs doc.cgf.json [--base https://example.org/cases/123/]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readStrictFile } from './json-strict.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
export const CONTEXT_URL = 'https://handslab.org/casegraph/1.0-draft.7/casegraph.context.jsonld';
export const context = JSON.parse(fs.readFileSync(path.resolve(here, '../schema/casegraph.context.jsonld'), 'utf8'))['@context'];

/** Default base IRI: an https IRI derived from the document id (URNs cannot serve as a base for relative ids). */
export function defaultBase(doc) {
  const m = /^urn:uuid:([0-9a-f-]{36})$/i.exec(doc.id);
  return `https://handslab.org/casegraph/doc/${m ? m[1].toLowerCase() : encodeURIComponent(doc.id)}/`;
}

/** Returns a JSON-LD document; with inline=true the context is embedded instead of referenced by URL. */
export function toJsonLd(doc, { base = defaultBase(doc), inline = true } = {}) {
  const out = JSON.parse(JSON.stringify(doc));
  delete out.$schema;
  out['@context'] = [inline ? context : CONTEXT_URL, { '@base': base }];
  out.id = base; // the document itself
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2);
  const bi = a.indexOf('--base');
  const file = a.find((x, i) => !x.startsWith('--') && !(bi >= 0 && i === bi + 1));
  if (!file) { console.error('usage: to-jsonld.mjs doc.cgf.json [--base IRI] [--by-url]'); process.exit(2); }
  const doc = readStrictFile(file);
  console.log(JSON.stringify(toJsonLd(doc, { base: bi >= 0 ? a[bi + 1] : undefined, inline: !a.includes('--by-url') }), null, 2));
}
