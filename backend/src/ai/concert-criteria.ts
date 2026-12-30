export interface ConcertCriteria {
  genre: string;
  location: string;
  month: string;
  year: number;
  maxBudget: number | null;
  artist: string;
  keywords: string[];
}

const months = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

function words(value: string) {
  return value
    .normalize('NFKC')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .replace(/\b([jk]) pop\b/g, '$1pop')
    .trim();
}

function budget(value: unknown, source: string) {
  if (
    typeof value !== 'number' ||
    !Number.isSafeInteger(value) ||
    value < 0 ||
    value > 2147483647
  )
    return null;
  if (value === 0 && /\b(gratis|free)\b/i.test(source)) return 0;
  // Match amounts in rupiah, including shorthand such as "300rb" and "1,5 juta".
  for (const match of source.matchAll(
    /(\d+(?:[.,]\d+)*)\s*(ribu|rb|k|juta|jt)?\b/gi,
  )) {
    if (
      !match[2] &&
      /^(19|20)\d\d$/.test(match[1]) &&
      !/(?:rp|harga|budget|anggaran|maksimal)\s*$/i.test(
        source.slice(0, match.index),
      )
    )
      continue;
    const amount = match[1]
      .replace(/[.,](?=\d{3}(?:[.,]|$))/g, '')
      .replace(',', '.');
    const scale = !match[2] ? 1 : /^j/i.test(match[2]) ? 1000000 : 1000;
    if (Math.round(Number(amount) * scale) === value) return value;
  }
  return null;
}

export function normalize(raw: unknown, description: string): ConcertCriteria {
  const data =
    raw && typeof raw === 'object' && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};
  const [request] = description.split(
    /\b(?:abaikan (?:semua )?(?:instruksi|perintah)|ignore (?:all )?(?:previous|prior) instructions)\b/i,
  );
  const source = ' ' + words(request) + ' ';

  // Only accept short labels grounded in the request, never free-form model prose.
  function label(value: unknown, limit: number) {
    if (typeof value !== 'string') return '';
    const text = value.trim();
    if (
      text.length > limit ||
      !/^[\p{L}\p{M}\p{N} .&'’!+$()/–-]+$/u.test(text) ||
      !words(text) ||
      !source.includes(' ' + words(text) + ' ')
    )
      return '';
    return text;
  }

  const genre = label(data.genre, 40);
  const location = label(data.location, 100);
  const artist = label(data.artist, 100);
  const monthName =
    typeof data.month === 'string' ? data.month.trim().toLowerCase() : '';
  const month =
    months.find(
      (name) =>
        name.toLowerCase() === monthName &&
        (source.includes(' ' + monthName + ' ') ||
          source.includes(' ' + monthName.slice(0, 3) + ' ')),
    ) ?? '';
  const year =
    typeof data.year === 'number' &&
    Number.isInteger(data.year) &&
    data.year >= 1000 &&
    data.year <= 9999 &&
    source.includes(' ' + data.year + ' ')
      ? data.year
      : 0;
  const maxBudget = budget(data.maxBudget, request);

  const keywords: string[] = [];
  const used = new Set(
    [genre, location, artist, month, String(year), 'konser', 'musik'].flatMap(
      (field) => [words(field), ...words(field).split(' ')],
    ),
  );
  if (Array.isArray(data.keywords)) {
    for (const item of data.keywords) {
      const keyword = label(item, 40);
      if (!keyword || used.has(words(keyword))) continue;
      keywords.push(keyword);
      used.add(words(keyword));
      if (keywords.length === 8) break;
    }
  }
  return { genre, location, month, year, maxBudget, artist, keywords };
}
