import type { Route } from './types';
export function parseRoute(hash: string): Route {
  const [page = 'home', detail = ''] = hash.replace(/^#\/?/, '').split('/');
  if (page === 'entry' && /^[a-z0-9-]+$/.test(detail)) return { page: 'entry', entryId: detail, section: '' };
  if (page === 'saved') return { page: 'notebook', section: 'favorites', entryId: '' };
  if (['home', 'wiki', 'map', 'notebook', 'tools', 'community', 'discoveries'].includes(page)) return { page: page as Route['page'], section: detail, entryId: '' };
  return { page: 'home', section: '', entryId: '' };
}
export function go(path: string) { window.location.hash = `/${path}`; }
