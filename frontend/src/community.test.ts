import { afterEach, describe, expect, it, vi } from 'vitest';
import { communityRequest, filterPosts } from './community';
import type { CommunityPost } from './community';
import { parseRoute } from './routing';

const alice = { id: 'a', handle: 'alice', name: 'Álice' }, bob = { id: 'b', handle: 'bob', name: 'Bob' };
const posts: CommunityPost[] = [
  { id: '1', author: alice, body: 'Minha experiência com câmera', topic: 'dicas', spoiler: false, createdAt: '2026-11-21T12:00:00Z', likeCount: 0, liked: false, comments: [
    { id: 'c1', author: bob, body: 'Resposta pública', spoiler: false, createdAt: '2026-11-21T12:00:00Z' },
    { id: 'c2', author: bob, body: 'Segredo', spoiler: true, createdAt: '2026-11-21T12:00:00Z' },
  ] },
  { id: '2', author: bob, body: 'Relato com spoiler', topic: 'experiencias', spoiler: true, createdAt: '2026-11-21T12:00:00Z', likeCount: 1, liked: false, comments: [] },
];
afterEach(() => vi.unstubAllGlobals());
describe('Comunidade', () => {
  it('possui rota própria sem mudar a compatibilidade do caderno', () => {
    expect(parseRoute('#/community').page).toBe('community');
    expect(parseRoute('#/saved').section).toBe('favorites');
  });
  it('filtra spoilers de posts e respostas sem alterar o original', () => {
    const visible = filterPosts(posts, false, '', '');
    expect(visible).toHaveLength(1); expect(visible[0].comments).toHaveLength(1);
    expect(posts[0].comments).toHaveLength(2);
    expect(filterPosts(posts, true, '', '')).toHaveLength(2);
  });
  it('combina tema, autor e busca sem acentos em múltiplos termos', () => {
    expect(filterPosts(posts, false, 'dicas', 'ALICE camera', 'a')).toHaveLength(1);
    expect(filterPosts(posts, false, 'experiencias', 'camera')).toHaveLength(0);
    expect(filterPosts(posts, false, '', '', 'b')).toHaveLength(0);
  });
  it('envia formulários com proteção de origem e sem token no localStorage', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response('{"ok":true}', { headers: { 'Content-Type': 'application/json' } }));
    vi.stubGlobal('fetch', fetch);
    await communityRequest('posts', { body: 'Olá & boas fotos!' });
    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe('/api/community/posts'); expect(options.credentials).toBe('same-origin');
    expect(options.headers['X-Requested-With']).toBe('Leonida');
    expect(options.body.get('body')).toBe('Olá & boas fotos!');
  });
  it('preserva o erro do servidor e explica API antiga ou fora do ar', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('{"error":"Entre na conta"}', { status: 401, headers: { 'Content-Type': 'application/json' } })));
    await expect(communityRequest('posts', {})).rejects.toMatchObject({ message: 'Entre na conta', status: 401 });
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html>fallback</html>', { headers: { 'Content-Type': 'text/html' } })));
    await expect(communityRequest('posts')).rejects.toThrow('API Java atualizada');
  });
});
