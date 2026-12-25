import { afterAll, describe, expect, it, vi } from 'vitest';

import { itemRoute } from '@/lib/pageData/routes/item';
import LdJsonPage from '@/other/metadata/LdJsonPage';
import LdJsonSong from '@/other/metadata/LdJsonSong';
import { getAuthorIdByName, getAuthorIds, getBookIds, getBooksMap, getItems, getSongItems } from '@/tests/helpers/books';
import { findBook, findSong } from '@/tests/helpers/cases';
import { loadPage, loadSongPage } from '@/tests/helpers/pageData';

import type { ReactElement } from 'react';

// As in `next build`: lib/ caches the contents of the books.
vi.stubEnv('NODE_ENV', 'production');
afterAll(() => vi.unstubAllEnvs());

describe('itemRoute', () => {
  it.each(getBookIds())('lists every contents item of %s once', (bookId) => {
    const slugs = [...new Set(getItems(bookId).map((item) => item.id))];

    expect(itemRoute.list(bookId)).toEqual(slugs.map((slug) => ({ kind: 'item', bookId, slug })));
  });

  it('loads a song as a `song` page with the metadata of the song', async () => {
    const { bookId, slug } = findSong('in-several-books');
    const loaded = await itemRoute.load({ kind: 'item', bookId, slug }, getBooksMap()[bookId]);

    expect(loaded.kind).toBe('song');
    expect(loaded.meta).toEqual(await itemRoute.meta({ kind: 'item', bookId, slug }));
  });

  it.each(getBookIds())('gives a song of %s the id of the page of its author, when the author has one', async (bookId) => {
    const authorIds = getAuthorIds(bookId);
    let withPage = 0;

    for (const item of getSongItems(bookId)) {
      const { data } = await loadPage({ kind: 'item', bookId, slug: item.id }, 'song');
      const expected = item.author ? getAuthorIdByName(bookId, item.author) : undefined;

      expect(data.authorId, item.id).toBe(expected);
      // Page data is plain JSON: no key without a value.
      if (!expected) expect(data, item.id).not.toHaveProperty('authorId');
      if (expected) {
        expect(authorIds, item.id).toContain(expected);
        withPage++;
      }
    }

    expect(withPage > 0).toBe(authorIds.length > 0);
  });

  it('loads a markdown page as a `page` page with the metadata of the page', async () => {
    const bookId = findBook('markdown-pages');
    const { id: slug } = getItems(bookId).find((item) => item.type === 'page');
    const loaded = await itemRoute.load({ kind: 'item', bookId, slug }, getBooksMap()[bookId]);

    expect(loaded.kind).toBe('page');
    expect(loaded.meta).toEqual(await itemRoute.meta({ kind: 'item', bookId, slug }));
  });

  it('has no page for a slug that is not in the contents', async () => {
    const [bookId] = getBookIds();
    const route = { kind: 'item', bookId, slug: 'no-such-item' } as const;

    expect(await itemRoute.load(route, getBooksMap()[bookId])).toBeNull();
  });

  it('keeps `meta.lastmod` in the page data of a song and of a markdown page', async ({ skip }) => {
    const dated = getBookIds()
      .flatMap((bookId) => getItems(bookId).map((item) => ({ bookId, item })))
      .filter(({ item }) => item.lastmod);
    // The songbooks may not have dates yet: nothing to check then, skipped, not passed.
    if (!dated.length) skip('no item with `lastmod` in any book');

    const song = dated.find(({ item }) => item.type === 'song');
    const markdown = dated.find(({ item }) => item.type === 'page');

    expect(song && markdown).toBeTruthy();

    const songPage = await loadPage({ kind: 'item', bookId: song.bookId, slug: song.item.id }, 'song');
    const markdownPage = await loadPage({ kind: 'item', bookId: markdown.bookId, slug: markdown.item.id }, 'page');

    expect(songPage.data.song.meta.lastmod).toBe(song.item.lastmod);
    expect(markdownPage.data.page.meta.lastmod).toBe(markdown.item.lastmod);
    // The JSON-LD of the page takes the date from there.
    expect((itemRoute.jsonLd(markdownPage) as ReactElement<{ dateModified: string }>).props.dateModified).toBe(
      markdown.item.lastmod
    );
  });

  it('gives the sitemap `lastmod` of the contents item, and nothing for an item without it', ({ skip }) => {
    const items = getBookIds().flatMap((bookId) => getItems(bookId).map((item) => ({ bookId, item })));
    const wrong = items.filter(
      ({ bookId, item }) => itemRoute.lastModified({ kind: 'item', bookId, slug: item.id }) !== item.lastmod
    );

    expect(wrong).toEqual([]);
    // Without a dated item only the half "nothing for an item without it" was checked: skipped, not passed.
    if (!items.some(({ item }) => item.lastmod)) skip('no item with `lastmod` in any book');
  });

  it('gives a song the JSON-LD of songs', async () => {
    const page = await loadSongPage('in-several-books');
    const element = itemRoute.jsonLd(page) as ReactElement<{ slug: string }>;

    expect(element.type).toBe(LdJsonSong);
    expect(element.props.slug).toBe(page.route.slug);
  });

  it('gives a markdown page the JSON-LD of pages', async () => {
    const bookId = findBook('markdown-pages');
    const { id: slug } = getItems(bookId).find((item) => item.type === 'page');
    const page = await loadPage({ kind: 'item', bookId, slug }, 'page');
    const element = itemRoute.jsonLd(page) as ReactElement<{ title: string }>;

    expect(element.type).toBe(LdJsonPage);
    expect(element.props.title).toBe(page.data.page.meta.title);
  });
});
