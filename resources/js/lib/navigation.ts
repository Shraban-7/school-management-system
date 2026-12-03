/**
 * Normalize a URL or route pattern to a leading-slash path.
 * Strips the origin, query string, hash and trailing slashes.
 */
export function normalizePath(value: string): string {
    let path = value.trim();

    if (/^https?:\/\//i.test(path)) {
        try {
            path = new URL(path).pathname;
        } catch {
            // Keep the original value if it cannot be parsed.
        }
    }

    path = path.split('#')[0].split('?')[0];
    path = `/${path.replace(/^\/+/, '').replace(/\/+$/, '')}`;

    return path === '/' ? '/' : path;
}

export function pathSegments(value: string): string[] {
    return normalizePath(value).split('/').filter(Boolean);
}

/**
 * Check whether the current URL is the route itself or one of its
 * descendants. A wildcard segment matches any single URL segment, so
 * "parent/children/(student)/results" matches
 * "/parent/children/12/results".
 */
export function matchesPath(currentUrl: string, pattern: string): boolean {
    return matchScore(currentUrl, pattern) >= 0;
}

/**
 * Score a URL against a pattern. The score is the number of matched
 * segments, which lets callers prefer the most specific match, or -1
 * when the pattern does not match at all.
 */
export function matchScore(currentUrl: string, pattern: string): number {
    const current = pathSegments(currentUrl);
    const expected = pathSegments(pattern);

    if (expected.length === 0) {
        return current.length === 0 ? 0 : -1;
    }

    if (current.length < expected.length) {
        return -1;
    }

    const matches = expected.every(
        (segment, index) => segment === '*' || segment === current[index],
    );

    return matches ? expected.length : -1;
}

function patternsFor(
    patterns: string | string[] | undefined,
    fallback?: string,
): string[] {
    if (patterns === undefined) {
        return fallback ? [fallback] : [];
    }

    return Array.isArray(patterns) ? patterns : [patterns];
}

/**
 * Match a URL against one or more patterns, falling back to the item href.
 */
export function matchesAnyPath(
    currentUrl: string,
    patterns: string | string[] | undefined,
    fallback?: string,
): boolean {
    return patternsFor(patterns, fallback).some((pattern) =>
        matchesPath(currentUrl, pattern),
    );
}

/**
 * Return the highest score across one or more patterns, or -1 when none
 * of them match.
 */
export function bestMatchScore(
    currentUrl: string,
    patterns: string | string[] | undefined,
    fallback?: string,
): number {
    return patternsFor(patterns, fallback).reduce(
        (best, pattern) => Math.max(best, matchScore(currentUrl, pattern)),
        -1,
    );
}
