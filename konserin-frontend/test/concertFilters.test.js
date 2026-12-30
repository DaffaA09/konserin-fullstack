import assert from "node:assert/strict";
import test from "node:test";
import { filterConcerts } from "../src/concertFilters.js";

const concerts = [
  {
    name: "Festival Senja",
    artist: "Grup A",
    category: "Internasional",
    description: "Malam K-Pop",
    location: "Jakarta",
    venue: "Senayan",
    date: "2027-01-01",
    ticketPrice: 300000,
  },
  {
    name: "Rock Malam Ini",
    artist: "Grup B",
    category: "Lokal",
    location: "Purwokerto",
    date: "2026-12-31",
    ticketPrice: 0,
  },
];

const empty = {
  genre: "",
  location: "",
  month: "",
  year: 0,
  maxBudget: null,
  artist: "",
  keywords: [],
};

function search(criteria) {
  return filterConcerts(concerts, { ...empty, ...criteria });
}

test("kriteria kosong dan lokasi nasional tidak mengecualikan kota", () => {
  assert.deepEqual(search({}), concerts);
  assert.deepEqual(search({ location: "Indonesia" }), concerts);
  assert.deepEqual(search({ location: "Jakarta, Indonesia" }), [concerts[0]]);
});

test("semua kriteria harus cocok, termasuk venue dan kata kunci", () => {
  const criteria = {
    genre: "kpop",
    location: "SENAYAN",
    month: "Januari",
    year: 2027,
    maxBudget: 300000,
    artist: "grup a",
    keywords: ["Festival", "Jakarta"],
  };
  assert.deepEqual(search(criteria), [concerts[0]]);
  for (const change of [
    { genre: "rock" },
    { location: "Solo" },
    { month: "Desember" },
    { year: 2026 },
    { maxBudget: 299999 },
    { artist: "Grup B" },
    { keywords: ["Festival", "outdoor"] },
  ]) {
    assert.deepEqual(search({ ...criteria, ...change }), []);
  }
});

test("memisahkan genre dari kategori dan harga nol dari tanpa batas", () => {
  assert.deepEqual(search({ genre: "Rock" }), [concerts[1]]);
  assert.deepEqual(search({ genre: "Pop" }), []);
  assert.deepEqual(search({ genre: "Internasional" }), []);
  assert.deepEqual(search({ maxBudget: 0 }), [concerts[1]]);
});
