// Shared by both command-line indexes. Require all remaining terms to match.
export function topicTerms(query: string) {
  return query.toLowerCase().match(/[\p{L}\p{N}]+/gu)?.filter(term =>
    !/^(?:a|an|the|do|does|is|are|why|how|what|where|when|can|we|to|of|in|on|one|it|i|this|that|with|my)$/.test(term)) ?? [];
}
