/**
 * Exa connector: web search for the app and its agents, through the official
 * exa-js SDK. `exa.search` with `contents: { highlights: true }` returns the
 * sentences Exa judged most relevant to the query — the evidence an agent
 * needs without pulling whole pages into context.
 *
 * Honest status: no key => not_configured. The tile never runs a paid search
 * just to render, so status is key presence alone (same rule as Fathom/Plaud).
 * The key resolves through lib/creds.ts: the connect flow writes EXA_API_KEY
 * into .env.local, which outranks process.env at call time.
 */
import Exa from 'exa-js';
import { resolveCred } from '@/lib/creds';
import type { ConnectorStatus } from '@/lib/connectors/types';

export const EXA_KEY = 'EXA_API_KEY';

export function resolveExaKey(): string | undefined {
  return resolveCred(EXA_KEY, []);
}

export function exaConfigured(): boolean {
  return Boolean(resolveExaKey());
}

export type ExaWebResult = {
  title: string | null;
  url: string;
  publishedDate: string | null;
  author: string | null;
  /** The passages Exa selected as most relevant to the query. */
  highlights: string[];
};

export type ExaWebSearchOptions = {
  /** Defaults to 5; Exa accepts up to 100. */
  numResults?: number;
  includeDomains?: string[];
  excludeDomains?: string[];
  /** ISO date (YYYY-MM-DD); newer pages only. */
  startPublishedDate?: string;
};

/**
 * Search the web and return relevant pages with highlights.
 * Throws when EXA_API_KEY is unset — never a silent empty list that a caller
 * would read as "nothing matched". SDK and network errors surface unchanged.
 */
export async function exaWebSearch(
  query: string,
  options: ExaWebSearchOptions = {},
): Promise<ExaWebResult[]> {
  const q = query.trim();
  if (!q) throw new Error('exaWebSearch needs a non-empty query');
  const key = resolveExaKey();
  if (!key) throw new Error('EXA_API_KEY is not configured; set it in .env.local');

  const exa = new Exa(key);
  const response = await exa.search(q, {
    type: 'auto',
    numResults: options.numResults ?? 5,
    ...(options.includeDomains?.length ? { includeDomains: options.includeDomains } : {}),
    ...(options.excludeDomains?.length ? { excludeDomains: options.excludeDomains } : {}),
    ...(options.startPublishedDate ? { startPublishedDate: options.startPublishedDate } : {}),
    contents: { highlights: true },
  });

  return response.results.map((r) => ({
    title: r.title ?? null,
    url: r.url,
    publishedDate: r.publishedDate ?? null,
    author: r.author ?? null,
    highlights: r.highlights ?? [],
  }));
}

export async function exaStatus(): Promise<ConnectorStatus> {
  const base = { id: 'exa', name: 'Exa', kind: 'knowledge' } as const;
  if (!exaConfigured()) {
    return {
      ...base,
      state: 'not_configured',
      detail: 'Web search for the app and its agents (search results with highlights). Set EXA_API_KEY in .env.local.',
    };
  }
  return {
    ...base,
    state: 'connected',
    detail: 'Key set; exaWebSearch returns relevant pages with highlights.',
  };
}
