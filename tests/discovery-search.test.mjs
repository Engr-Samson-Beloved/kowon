import test from 'node:test';
import assert from 'node:assert/strict';
import { readDiscoveryQuery, discoveryUrl, searchDiscovery } from '../lib/discovery-search.ts';
const base = readDiscoveryQuery(new URLSearchParams());
const documents = [
  { id: 'service', kind: 'Services', title: 'Portrait photography', description: 'Creative portraits', owner: 'Kò Wón Studio', category: 'Visual Media', location: 'Lagos', area: 'Yaba', price: 20000, delivery: 'both', skills: ['film'] },
  { id: 'product', kind: 'Products', title: 'Handmade bag', description: 'Craft', owner: 'Maker', category: 'Fashion & Crafts', location: 'Abuja', price: 15000, delivery: 'pickup', skills: [] },
  { id: 'quote', kind: 'Services', title: 'Photography retouch', description: '', owner: 'Maker', category: 'Visual Media', skills: [] },
];
test('matches multiple words across fields, independent of accents and case', () => {
  assert.deepEqual(searchDiscovery(documents, { ...base, text: 'KOWON' }), []);
  assert.deepEqual(searchDiscovery(documents, { ...base, text: 'Kò film portraits' }).map(d => d.id), ['service']);
});
test('combines kind, neighbourhood, category, price, delivery and saved filters', () => {
  const query = { ...base, kind: 'Services', location: 'yaba', category: 'Visual Media', maxPrice: '25000', delivery: 'online', savedOnly: true };
  assert.deepEqual(searchDiscovery(documents, query, ['service']).map(d => d.id), ['service']);
  assert.deepEqual(searchDiscovery(documents, { ...query, maxPrice: '10000' }, ['service']), []);
  assert.deepEqual(searchDiscovery(documents, query, []), []);
});
test('excludes quote-only prices from a numeric budget filter', () => {
  assert.deepEqual(searchDiscovery(documents, { ...base, maxPrice: '20000' }).map(d => d.id), ['service', 'product']);
});
test('round-trips shareable search state and translates legacy marketplace URLs', () => {
  for (const [tab, kind] of [['showcase', 'Services'], ['products', 'Products'], ['providers', 'Businesses'], ['exchange', 'Jobs']]) {
    const query = readDiscoveryQuery(new URLSearchParams({ tab, q: 'portrait', category: 'Visual Media', location: 'Lagos' }));
    assert.equal(query.kind, kind);
    assert.deepEqual(readDiscoveryQuery(new URL(discoveryUrl(query), 'https://kowon.ng').searchParams), query);
  }
});
