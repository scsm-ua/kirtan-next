import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { validateAuthors } from '@/scripts/validation/validateAuthors';
import { readJson, ROOT } from '@/tests/helpers/books';

const AUTHORS = { 'srila-rupa-goswami': [{ en: 'Śrīla Rūpa Goswāmī' }, { ru: 'Ш́рӣла Рӯпа Госва̄мӣ' }] };

describe('validateAuthors', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(process, 'exit').mockImplementation(() => {
      throw new Error('process.exit');
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const expectFailure = (authors: unknown) => {
    expect(() => validateAuthors(['en', 'ru'], authors)).toThrow('process.exit');
    expect(process.exit).toHaveBeenCalledWith(1);
  };

  it('accepts the real authors for the real books', () => {
    const slugs = Object.keys(readJson<object>(ROOT, 'source/songbooks.json'));

    validateAuthors(slugs, readJson(ROOT, 'source/authors.json'));

    expect(process.exit).not.toHaveBeenCalled();
  });

  it('accepts an empty file, and two names of one book for one author', () => {
    validateAuthors(['en', 'ru'], {});
    validateAuthors(['en', 'ru'], { ...AUTHORS, kalidas: [{ en: 'Kālidās' }, { en: 'Kalidas' }] });

    expect(process.exit).not.toHaveBeenCalled();
  });

  it.each(['Srila-Rupa', 'srila_rupa', 'рупа', 'srila--rupa', '-rupa', ''])(
    'rejects the slug "%s"',
    (slug) => {
      expectFailure({ [slug]: [{ en: 'Śrīla Rūpa Goswāmī' }] });
    }
  );

  it('rejects an author without names', () => {
    expectFailure({ kalidas: [] });
  });

  it('rejects a pair that is not one book with one name', () => {
    expectFailure({ kalidas: [{}] });
    expectFailure({ kalidas: [{ en: 'Kālidās', ru: 'Калидас' }] });
    expectFailure({ kalidas: ['Kālidās'] });
    expectFailure({ kalidas: { en: 'Kālidās' } });
  });

  it('rejects an empty name and a name that is not a string', () => {
    expectFailure({ kalidas: [{ en: '' }] });
    expectFailure({ kalidas: [{ en: null }] });
  });

  it('rejects a book that is not in the list', () => {
    expectFailure({ kalidas: [{ es: 'Kālidās' }] });
  });
});
