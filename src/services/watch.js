// Feed data is untrusted: identities, categories and HTTPS origins are local constants.
import sourceConfig from '../data/watch-sources.json' with { type: 'json' };
export const WATCH_SOURCES = Object.freeze(sourceConfig.map(s => Object.freeze(s)));
const bySource = new Map(WATCH_SOURCES.map(s => [s.id, s]));
const validDate = (input) => typeof input === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/.test(input) && Number.isFinite(Date.parse(input));
export function normalizeArticle(value) {
  if (!value || typeof value !== 'object') return null;
  const source = bySource.get(value.source);
  if (!source || typeof value.title !== 'string' || !value.title.trim() || value.title.length > 500 || !validDate(value.published) || typeof value.url !== 'string' || value.url.length > 1500) return null;
  try {
    const url = new URL(value.url);
    if (url.protocol !== 'https:' || url.hostname !== source.host || url.username || url.password || url.port || url.pathname === '/') return null;
    url.hash = '';
    return { id: url.href, source: source.id, title: value.title.trim(), url: url.href, published: value.published };
  } catch { return null; }
}
export function normalizeSnapshot(input) {
  if (!input || input.version !== 1 || !validDate(input.checkedAt) || !Array.isArray(input.articles) || input.articles.length > 300) throw new Error('Invalid watch snapshot');
  const seen = new Set();
  const articles = input.articles.map(normalizeArticle).filter(a => a && !seen.has(a.id) && seen.add(a.id)).sort((a,b) => b.published.localeCompare(a.published));
  if (input.articles.length && !articles.length) throw new Error('No safe articles');
  const sources = {};
  for (const source of WATCH_SOURCES) {
    const entry = input.sources?.[source.id];
    const lastSuccess = validDate(entry?.lastSuccess) && entry.lastSuccess <= input.checkedAt ? entry.lastSuccess : null;
    sources[source.id] = {status: entry?.status === 'ok' && lastSuccess ? 'ok' : 'error', lastSuccess};
  }
  return {version:1, checkedAt:input.checkedAt, articles, sources};
}
export function articleSource(article) { return bySource.get(article.source); }
export function filterArticles(articles, filters, journal) {
  const q = filters.query.trim().toLocaleLowerCase('en');
  return articles.filter(a => {
    const s = articleSource(a), entry = journal[a.id];
    return s && (filters.category === 'all' || s.category === filters.category)
      && (filters.region === 'all' || s.region === filters.region)
      && (filters.status === 'all' || (filters.status === 'saved' && entry?.saved) || (filters.status === 'read' && entry?.read) || (filters.status === 'unread' && !entry?.read))
      && (!q || [a.title,s.name,s.topic].join(' ').toLocaleLowerCase('en').includes(q));
  }).sort((a,b) => b.published.localeCompare(a.published));
}
export function mergeJournal(articles,journal) {
  const map = new Map(articles.map(a => [a.id, a]));
  for (const entry of Object.values(journal)) {
    const article = normalizeArticle(entry?.article);
    if (article && (entry.saved || entry.read || entry.notes) && !map.has(article.id)) map.set(article.id,article);
  }
  return [...map.values()];
}
export function readJournal(storage) {
  const result = Object.create(null);
  try {
    const raw = JSON.parse(storage.getItem('lexascend_watch_journal_v1') || '{}');
    for (const entry of Object.values(raw).slice(0,1000)) {
      const article = normalizeArticle(entry?.article);
      if (article) result[article.id] = {article, saved:entry.saved === true, read:entry.read === true, notes:typeof entry.notes === 'string' ? entry.notes.slice(0,6000) : ''};
    }
  } catch {}
  return result;
}
