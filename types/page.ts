/**
 * A `page` content item: markdown prose instead of song verses.
 * `meta.title` is mandatory and drives the header + document metadata.
 */
export type TPage = {
  meta: {
    // `YYYY-MM-DD`: when the songbook last changed the page. No key when the file has no date.
    lastmod?: string;
    page?: string | string[];
    title: string;
  };
  body: string;
};
