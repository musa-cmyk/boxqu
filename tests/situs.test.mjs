import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { buatSlug, bukaKatalog } from '../scripts/lib/katalog.mjs';

const katalog = bukaKatalog('data');
test('setiap karya lengkap dan raknya dikenal', () => {
  const rak = new Set(['baru', ...katalog.rak().map((r) => r.id)]);
  for (const k of katalog.semua()) {
    assert.match(k.repo, /^musa-cmyk\/[\w.-]+$/, k.slug);
    assert.equal(buatSlug(k.repo), k.slug); assert.ok(rak.has(k.rak), `${k.slug}: rak ${k.rak}`); assert.ok(k.judul && k.penjelasan, k.slug);
    if (k.ikon) assert.ok(existsSync(`data/ikon/${k.ikon}`), k.ikon);
  }
});
test('ikon SVG tidak memuat skrip', () => {
  for (const k of katalog.semua()) if (k.ikon?.endsWith('.svg')) assert.doesNotMatch(readFileSync(`data/ikon/${k.ikon}`, 'utf8'), /<script|\son\w+=|javascript:/i, k.ikon);
});
test('pengumuman lonceng valid', () => {
  const { announcements } = JSON.parse(readFileSync('meta/info.json', 'utf8'));
  assert.equal(new Set(announcements.map((a) => a.id)).size, announcements.length);
  for (const a of announcements) assert.ok(a.title && a.body && /^\d{4}-\d\d-\d\d$/.test(a.date) && ['info', 'update', 'penting'].includes(a.type), a.id);
});
test('perintah satu baris di workflow tidak terpotong tanda pagar', () => {
  for (const b of readdirSync('.github/workflows')) for (const baris of readFileSync(`.github/workflows/${b}`, 'utf8').split('\n')) if (/^\s*(- )?run: (?!\|)/.test(baris)) assert.doesNotMatch(baris, /\s#/, `${b}: ${baris}`);
});
