import '@/components/contents/ContentItem.scss';
import './AuthorList.scss';
import { translate } from '@/other/i18n';
import { getAuthorPath } from '@/other/paths';

import type { TContentGroup } from '@/types/common';

/**/
type Props = {
  bookId: string;
  /** Authors that have a page (`authorId`). */
  authors: Array<TContentGroup>;
};

/**/
type TRow = { authorId: string; count: number; name: string };

/**
 * A row per author page. A book may spell one author in two ways: two groups
 * with one `authorId`. They are one row, under the spelling that comes first
 * (the one with more songs), with the songs of both, as on the author page.
 */
export function getAuthorRows(authors: Array<TContentGroup>): Array<TRow> {
  const rows = new Map<string, TRow>();

  for (const { authorId, items, name } of authors) {
    const row = rows.get(authorId);

    if (row) row.count += items.length;
    else rows.set(authorId, { authorId, count: items.length, name });
  }

  return [...rows.values()];
}

/**
 * Authors of the book, with the look of the rows of the contents
 * (`ContentItem`): the name, the number of songs where the contents have the
 * page number, and a chevron. A row opens the page of the author.
 */
function AuthorList({ authors, bookId }: Props) {
  return (
    <ul className="AuthorList">
      {getAuthorRows(authors).map(({ authorId, count, name }) => (
        <li className="ContentItem" key={authorId}>
          <a className="ContentItem__link" href={getAuthorPath(bookId, authorId)}>
            <div className="ContentItem__box">
              <div className="ContentItem__title">{name}</div>

              <div className="ContentItem__info">
                <span className="ContentItem__page" title={translate(bookId, 'BOOK_LIST_PAGE.SONG_COUNT')}>
                  {count}
                </span>
              </div>
            </div>

            <div className="ContentItem__suffix">
              <div className="ContentItem__icon icon-chevron-right" />
            </div>
          </a>
        </li>
      ))}
    </ul>
  );
}

/**/
export default AuthorList;
