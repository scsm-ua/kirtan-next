import fs from 'node:fs';
import path from 'path';

import { getBookIdList, hasAuthorPages } from '@/lib/books';
import { getAuthorsByBookId } from '@/lib/contents';
import { FILES, PATH } from '@/other/constants';
import { compareFirstLines } from '@/scripts/compareHelpers';
import type { TAuthor, TContentItem } from '@/types/common';

/**
 * Authors with an id. A book knows an author only by a name, written its own
 * way. `source/authors.json` gives every person one slug and lists the names
 * the books use: `{ [slug]: [{ [bookId]: name }, ...] }`. The slug is the id
 * of the author page and is the same in every book. The file is kept by
 * `scripts/createAuthorsMap.js` and by hand.
 *
 * A name that is not in the file has no id: that author has no page until the
 * script is run. A book with the `no_authors_page` setting has no authors here.
 */
type TAuthorsMap = Record<string, Array<Record<string, string>>>;

let idByName: Map<string, string> | undefined;

/** Reads the mapping once and reuses it (the file is static per build). */
function getIdByName(): Map<string, string> {
  if (!idByName) {
    const p = path.join(process.cwd(), PATH.DIR.SOURCE_ROOT, FILES.AUTHORS);
    const map: TAuthorsMap = JSON.parse(fs.readFileSync(p, 'utf8'));
    const ids = new Map<string, string>();

    for (const [id, pairs] of Object.entries(map)) {
      for (const pair of pairs) {
        for (const [bookId, name] of Object.entries(pair)) {
          ids.set(nameKey(bookId, name), id);
        }
      }
    }

    idByName = ids;
  }

  return idByName;
}

/**/
function nameKey(bookId: string, name: string): string {
  return `${bookId}\n${name}`;
}

/** The id of the author that `bookId` writes as `name`, if the author has a page. */
export function getAuthorId(bookId: string, name: string): string | undefined {
  return hasAuthorPages(bookId) ? getIdByName().get(nameKey(bookId, name)) : undefined;
}

/**
 * The authors of a book that have a page, in the order of its `authors.json`:
 * more songs first, then by name. Two spellings of one person are one author
 * under the spelling with more songs; songs without an author belong to nobody.
 */
export function getBookAuthors(bookId: string): Array<TAuthor> {
  const authors = new Map<string, TAuthor>();

  for (const group of getAuthorsByBookId(bookId)) {
    const id = group.name && getAuthorId(bookId, group.name);
    if (!id || !group.name) continue;

    const known = authors.get(id);

    if (known) {
      known.items = [...known.items, ...group.items].sort(byFirstLine);
    } else {
      authors.set(id, { id, items: group.items, name: group.name });
    }
  }

  // Stable: only an author with two spellings can move.
  return [...authors.values()].sort((a, b) => b.items.length - a.items.length);
}

/** As `scripts/createAuthors.js` sorts the songs of a group. */
function byFirstLine(a: TContentItem, b: TContentItem): number {
  return compareFirstLines(a.aliasName || a.title, b.aliasName || b.title);
}

/**/
export function getBookAuthor(bookId: string, authorId: string): TAuthor | undefined {
  return getBookAuthors(bookId).find((author) => author.id === authorId);
}

/** The books that have a page of this author, in site order. */
export function getAuthorBookIds(authorId: string): Array<string> {
  return getBookIdList().filter((bookId) => getBookAuthor(bookId, authorId));
}
