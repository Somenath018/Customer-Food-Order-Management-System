/**
 * Tokenize a search query into normalized lowercase terms.
 * Normalizes "non veg" / "nonveg" into "non-veg".
 */
export function normalizeSearchQuery(query) {
  if (!query || typeof query !== 'string') return { normalized: '', tokens: [] };
  const normalized = query
    .toLowerCase()
    .trim()
    .replace(/\bnon[\s-]+veg\b/g, 'non-veg')
    .replace(/\bnonveg\b/g, 'non-veg')
    .replace(/\s+/g, ' ');
  if (!normalized) return { normalized: '', tokens: [] };
  return { normalized, tokens: normalized.split(' ').filter(Boolean) };
}

/**
 * Check whether every search token matches across the provided text fields
 * (with optional dietary metadata such as 'veg' | 'vegan' | 'non-veg').
 */
export function matchesSearchQuery(query, fields = [], dietary = null) {
  const { tokens } = normalizeSearchQuery(query);
  if (tokens.length === 0) return true;

  const text = fields.filter(Boolean).join(' ').toLowerCase();

  return tokens.every((token) => {
    if (token === 'veg' || token === 'veggie' || token === 'vegetarian') {
      const cleaned = text.replace(/\bnon[\s-]*veg\b/g, ' ');
      return (
        dietary === 'veg' ||
        dietary === 'vegan' ||
        /(^|[^a-z])(veg|veggie|vegetarian)\b/.test(cleaned)
      );
    }
    if (token === 'non-veg') {
      return dietary === 'non-veg' || /\bnon[\s-]*veg\b/.test(text);
    }
    return text.includes(token);
  });
}
