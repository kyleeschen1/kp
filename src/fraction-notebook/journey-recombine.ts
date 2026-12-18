import { exact, object } from './json.ts';
import { JourneyGap } from './journey-address.ts';
import { journeyKey, resolveJourney } from './journey-compose.ts';
import { publishJourney } from './journey-transfer.ts';

// A reply can change the opening and reorder the main questions. One pin
// covers every source, every premise and the original framing, including
// optional questions that are never placed directly on the proposed route.
export function routeRequest(source: unknown) {
  const { digest, journey: { guide } } = publishJourney(source);
  return { guide: guide.id, edition: digest, introduction: guide.introduction, route: guide.route };
}

export function previewRoute(source: unknown, raw: unknown) {
  const { digest, journey: { guide, notebooks } } = publishJourney(source);
  try {
    const request = object(raw);
    exact(request, ['guide', 'edition', 'introduction', 'route']);
    if (journeyKey(request['guide']) !== guide.id || request['edition'] !== digest)
      throw new JourneyGap('stale-source', 'Get a fresh route from the current guide. Review the changes before trying again.');
    const proposed = { ...guide, introduction: request['introduction'], route: request['route'] };
    // Keep the same resolver on preview and reopen. It rejects missing
    // prerequisites and split reasoning before anything can be published.
    const result = resolveJourney({ guide: proposed, notebooks });
    const ids = new Set(result.journey.guide.route);
    if (ids.size !== guide.route.length || guide.route.some(id => !ids.has(id)))
      throw new JourneyGap('invalid-guide', 'Reorder the original main questions exactly once. Leave every optional question with its caller.');
    return result;
  } catch (error) {
    if (error instanceof JourneyGap) throw error;
    throw new JourneyGap('invalid-guide', 'Start from --route and edit only the opening paragraph and the order of the main questions.');
  }
}
