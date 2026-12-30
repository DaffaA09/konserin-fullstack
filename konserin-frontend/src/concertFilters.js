export const months = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

export function readCriteria(form) {
  const fields = new FormData(form);
  return {
    genre: fields.get("genre").trim(),
    artist: fields.get("artist").trim(),
    location: fields.get("location").trim(),
    month: fields.get("month"),
    year: Number(fields.get("year")),
    maxBudget:
      fields.get("maxBudget") === "" ? null : Number(fields.get("maxBudget")),
    keywords: fields
      .get("keywords")
      .split(",")
      .map((word) => word.trim())
      .filter(Boolean),
  };
}

function simplify(text) {
  return (text ?? "")
    .normalize("NFKD")
    .toLowerCase()
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .replace(/\b([kj]) pop\b/g, "$1pop")
    .trim();
}

export function filterConcerts(concerts, criteria) {
  const genre = simplify(criteria.genre);
  const artist = simplify(criteria.artist);
  const location = simplify(criteria.location).replace(/(?:^| )indonesia$/, "");
  const month = months.indexOf(criteria.month) + 1;
  const keywords = criteria.keywords.map(simplify);

  return concerts.filter((concert) => {
    const [year, concertMonth] = concert.date.split("-").map(Number);
    if (criteria.year && year !== criteria.year) return false;
    if (month && concertMonth !== month) return false;
    if (criteria.maxBudget !== null && concert.ticketPrice > criteria.maxBudget)
      return false;
    if (artist && !simplify(concert.artist).includes(artist)) return false;
    if (
      location &&
      ![concert.location, concert.venue].some((field) =>
        simplify(field).includes(location),
      )
    )
      return false;

    const info = [concert.name, concert.description].map(simplify);
    if (
      genre &&
      !info.some((text) => (" " + text + " ").includes(" " + genre + " "))
    )
      return false;
    const fields = [
      ...info,
      ...[concert.artist, concert.location, concert.venue].map(simplify),
    ];
    return keywords.every((word) =>
      fields.some((field) => field.includes(word)),
    );
  });
}
