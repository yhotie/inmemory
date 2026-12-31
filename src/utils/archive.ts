export type ArchiveBasePath = '/memory' | '/poster';

export interface SearchIndexItem {
  id: string;
  name: string;
  description: string;
  birthDateFormatted: string;
  deathDateFormatted: string;
  birthYear: number;
  deathYear: number;
  imageUrl: string | null;
}

export interface PaginatedResult<T> {
  items: T[];
  currentPage: number;
  totalPages: number;
  totalItems: number;
  prevUrl: string | undefined;
  nextUrl: string | undefined;
}

export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function filterSearchItems(
  items: readonly SearchIndexItem[],
  rawQuery: string
): SearchIndexItem[] {
  const normalizedQuery = normalizeSearchText(rawQuery);
  if (!normalizedQuery) {
    return [...items];
  }

  const tokens = normalizedQuery.split(' ');

  return items.filter((item) => {
    const haystack = normalizeSearchText(`${item.name} ${item.description}`);
    return tokens.every((token) => haystack.includes(token));
  });
}

export function getPageUrl(basePath: ArchiveBasePath, page: number): string {
  return page <= 1 ? basePath : `${basePath}/page/${page}`;
}

export function paginateItems<T>(
  items: readonly T[],
  currentPage: number,
  pageSize: number,
  basePath: ArchiveBasePath
): PaginatedResult<T> {
  const safePageSize = Math.max(1, Math.floor(pageSize));
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));
  const safeCurrentPage = Math.min(Math.max(1, Math.floor(currentPage)), totalPages);

  const startIndex = (safeCurrentPage - 1) * safePageSize;
  const pageItems = items.slice(startIndex, startIndex + safePageSize);

  const prevUrl = safeCurrentPage > 1 ? getPageUrl(basePath, safeCurrentPage - 1) : undefined;
  const nextUrl =
    safeCurrentPage < totalPages ? getPageUrl(basePath, safeCurrentPage + 1) : undefined;

  return {
    items: pageItems,
    currentPage: safeCurrentPage,
    totalPages,
    totalItems,
    prevUrl,
    nextUrl,
  };
}

export function getExtraPageNumbers(totalItems: number, pageSize: number): number[] {
  const safePageSize = Math.max(1, Math.floor(pageSize));
  if (totalItems <= safePageSize) {
    return [];
  }

  const totalPages = Math.ceil(totalItems / safePageSize);
  const pages: number[] = [];
  for (let page = 2; page <= totalPages; page += 1) {
    pages.push(page);
  }
  return pages;
}

export function getPaginationRange(
  currentPage: number,
  totalPages: number
): Array<number | 'ellipsis'> {
  if (totalPages <= 0) {
    return [];
  }

  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const safeCurrent = Math.min(Math.max(1, Math.floor(currentPage)), totalPages);
  const start = Math.max(2, safeCurrent - 1);
  const end = Math.min(totalPages - 1, safeCurrent + 1);

  const range: Array<number | 'ellipsis'> = [1];

  if (start > 2) {
    range.push('ellipsis');
  }

  for (let page = start; page <= end; page += 1) {
    range.push(page);
  }

  if (end < totalPages - 1) {
    range.push('ellipsis');
  }

  range.push(totalPages);

  return range;
}

export function computeSearchIndexVersion(
  entries: ReadonlyArray<{
    id: string;
    name: string;
    description: string;
    deathTimestamp: number;
  }>
): string {
  const payload = entries
    .map((entry) =>
      [entry.id, entry.name, entry.description, String(entry.deathTimestamp)].join('\u001f')
    )
    .join('\u001e');

  let hash = 0x811c9dc5;
  for (let i = 0; i < payload.length; i += 1) {
    hash ^= payload.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }

  return (hash >>> 0).toString(16).padStart(8, '0');
}
