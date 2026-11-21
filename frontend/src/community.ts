export type CommunityUser = { id: string; handle: string; name: string };
export type CommunityComment = { id: string; author: CommunityUser; body: string; spoiler: boolean; createdAt: string };
export type CommunityPost = { id: string; author: CommunityUser; body: string; topic: string; spoiler: boolean; createdAt: string; likeCount: number; liked: boolean; comments: CommunityComment[] };
export const topics = [
  { value: 'experiencias', label: 'Experiências' }, { value: 'dicas', label: 'Dicas' },
  { value: 'duvidas', label: 'Dúvidas' }, { value: 'fotografia', label: 'Fotografia' },
];
export class CommunityError extends Error {
  constructor(message: string, public status: number) { super(message); }
}
export async function communityRequest<T>(path: string, form?: Record<string, string>, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`/api/community/${path}`, {
    method: form ? 'POST' : 'GET', credentials: 'same-origin',
    headers: form ? { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8', 'X-Requested-With': 'Leonida' } : {},
    body: form ? new URLSearchParams(form) : undefined,
    signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(10000)]) : AbortSignal.timeout(10000),
  });
  if (!response.headers.get('content-type')?.includes('application/json')) throw new Error('A comunidade precisa da API Java atualizada. Inicie ou reinicie o servidor.');
  const data = await response.json();
  if (!response.ok) throw new CommunityError(data.error || 'Não foi possível concluir a operação.', response.status);
  return data as T;
}
export function filterPosts(posts: CommunityPost[], spoilers: boolean, topic: string, query: string, ownId?: string) {
  const normalize = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const terms = normalize(query).trim().split(/\s+/).filter(Boolean);
  return posts.filter(p => (spoilers || !p.spoiler) && (!topic || p.topic === topic) && (!ownId || p.author.id === ownId)
    && terms.every(t => normalize(`${p.body} ${p.author.name} ${p.author.handle}`).includes(t)))
    .map(p => ({ ...p, comments: p.comments.filter(c => spoilers || !c.spoiler) }));
}
