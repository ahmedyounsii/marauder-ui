// Text to compare in a search, without capitals and accents: "algerie" finds "Algérie"
export function searchable(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}
