import {
  filterSearchItems,
  normalizeSearchText,
  type SearchIndexItem,
} from '../utils/archive';

const SVG_NS = 'http://www.w3.org/2000/svg';
const DEBOUNCE_MS = 220;

const indexCache = new Map<string, Promise<SearchIndexItem[]>>();

function createSvg(attrs: Record<string, string>, paths: Array<Record<string, string>>): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  for (const [key, value] of Object.entries(attrs)) {
    svg.setAttribute(key, value);
  }
  for (const pathAttrs of paths) {
    const path = document.createElementNS(SVG_NS, 'path');
    for (const [key, value] of Object.entries(pathAttrs)) {
      path.setAttribute(key, value);
    }
    svg.appendChild(path);
  }
  return svg;
}

function setVisible(el: HTMLElement | null, visible: boolean, displayClass: string): void {
  if (!el) return;
  el.hidden = !visible;
  if (visible) {
    el.classList.remove('hidden');
    if (displayClass) {
      el.classList.add(displayClass);
    }
  } else {
    if (displayClass) {
      el.classList.remove(displayClass);
    }
    el.classList.add('hidden');
  }
}

function fetchSearchIndex(indexUrl: string): Promise<SearchIndexItem[]> {
  const cached = indexCache.get(indexUrl);
  if (cached) {
    return cached;
  }

  const request = fetch(indexUrl, {
    headers: {
      Accept: 'application/json',
    },
  })
    .then(async (response) => {
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      const data: unknown = await response.json();
      if (!Array.isArray(data)) {
        throw new Error('Invalid search index payload');
      }
      return data as SearchIndexItem[];
    })
    .catch((error) => {
      indexCache.delete(indexUrl);
      throw error;
    });

  indexCache.set(indexUrl, request);
  return request;
}

function buildMemoryCard(item: SearchIndexItem): HTMLElement {
  const article = document.createElement('article');
  article.className =
    'group relative flex flex-col bg-white rounded-2xl overflow-hidden shadow-xs border border-stone-200/80 hover:shadow-md hover:border-stone-300/90 transition-all duration-300';

  const mediaWrap = document.createElement('div');
  mediaWrap.className = 'aspect-[4/3] overflow-hidden bg-stone-100';

  if (item.imageUrl) {
    const img = document.createElement('img');
    img.src = item.imageUrl;
    img.alt = `Foto ${item.name}`;
    img.setAttribute('width', '400');
    img.setAttribute('height', '300');
    img.loading = 'lazy';
    img.decoding = 'async';
    img.className =
      'w-full h-full object-cover object-top grayscale group-hover:grayscale-0 transition-all duration-500';
    mediaWrap.appendChild(img);
  } else {
    const placeholder = document.createElement('div');
    placeholder.className = 'w-full h-full flex items-center justify-center bg-stone-200';
    placeholder.appendChild(
      createSvg(
        {
          'aria-hidden': 'true',
          class: 'w-16 h-16 text-stone-500',
          fill: 'currentColor',
          viewBox: '0 0 24 24',
        },
        [
          {
            d: 'M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z',
          },
        ]
      )
    );
    mediaWrap.appendChild(placeholder);
  }

  const body = document.createElement('div');
  body.className = 'flex-1 p-5 sm:p-6 pb-4';

  const heading = document.createElement('h2');
  heading.className = 'font-serif text-xl font-semibold text-stone-900 mb-1.5 leading-snug';

  const detailLink = document.createElement('a');
  detailLink.href = `/memory/${item.id}`;
  detailLink.className =
    "text-stone-900 group-hover:text-stone-700 transition-colors after:content-[''] after:absolute after:inset-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-700 focus-visible:ring-offset-2 rounded-sm";
  detailLink.textContent = item.name;
  heading.appendChild(detailLink);

  const dates = document.createElement('p');
  dates.className = 'text-xs text-stone-600 mb-3 font-medium tracking-wide';
  dates.textContent = `${item.birthDateFormatted} — ${item.deathDateFormatted}`;

  const desc = document.createElement('p');
  desc.className = 'text-sm text-stone-600 line-clamp-3 leading-relaxed';
  desc.textContent = item.description;

  body.append(heading, dates, desc);

  const footer = document.createElement('div');
  footer.className = 'px-5 sm:px-6 py-2.5 border-t border-stone-100 flex items-center justify-between gap-3';

  const readMore = document.createElement('span');
  readMore.setAttribute('aria-hidden', 'true');
  readMore.className =
    'inline-flex items-center gap-1.5 text-xs font-medium text-stone-600 group-hover:text-stone-900 transition-colors';
  readMore.append('Baca Kisah');
  readMore.appendChild(
    createSvg(
      {
        'aria-hidden': 'true',
        class: 'w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform',
        fill: 'none',
        stroke: 'currentColor',
        viewBox: '0 0 24 24',
      },
      [
        {
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
          'stroke-width': '2',
          d: 'M9 5l7 7-7 7',
        },
      ]
    )
  );

  const posterLink = document.createElement('a');
  posterLink.href = `/poster/${item.id}`;
  posterLink.setAttribute('aria-label', `Lihat poster duka cita ${item.name}`);
  posterLink.className =
    'relative z-10 inline-flex items-center gap-1.5 min-h-11 px-2.5 -mr-2.5 text-xs font-medium text-stone-600 hover:text-stone-900 hover:bg-stone-100 rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-stone-700 focus-visible:ring-offset-2';
  posterLink.appendChild(
    createSvg(
      {
        'aria-hidden': 'true',
        class: 'w-3.5 h-3.5 text-stone-500 shrink-0',
        fill: 'none',
        stroke: 'currentColor',
        viewBox: '0 0 24 24',
      },
      [
        {
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
          'stroke-width': '1.75',
          d: 'M5 4h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V5a1 1 0 011-1zm3 5h8m-8 4h8m-8 4h5',
        },
      ]
    )
  );
  posterLink.append('Poster');

  footer.append(readMore, posterLink);
  article.append(mediaWrap, body, footer);

  return article;
}

function buildPosterCard(item: SearchIndexItem): HTMLElement {
  const link = document.createElement('a');
  link.href = `/poster/${item.id}`;
  link.className = 'poster-card group';

  const arabic = document.createElement('div');
  arabic.className = 'arabic-mini';
  arabic.setAttribute('lang', 'ar');
  arabic.setAttribute('dir', 'rtl');
  arabic.textContent = 'إِنَّا لِلَّهِ وَإِنَّا إِلَيْهِ رَاجِعُونَ';

  const photoWrap = document.createElement('div');
  photoWrap.className = 'photo-wrap';

  const photoRing = document.createElement('div');
  photoRing.className = 'photo-ring';

  const photoInner = document.createElement('div');
  photoInner.className = 'photo-inner';

  if (item.imageUrl) {
    const img = document.createElement('img');
    img.src = item.imageUrl;
    img.alt = `Foto ${item.name}`;
    img.setAttribute('width', '200');
    img.setAttribute('height', '240');
    img.loading = 'lazy';
    img.decoding = 'async';
    img.className = 'photo-img';
    photoInner.appendChild(img);
  } else {
    const blank = document.createElement('div');
    blank.className = 'photo-blank';
    blank.appendChild(
      createSvg(
        {
          'aria-hidden': 'true',
          viewBox: '0 0 24 24',
          fill: 'currentColor',
          width: '36',
          height: '36',
        },
        [
          {
            d: 'M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z',
          },
        ]
      )
    );
    photoInner.appendChild(blank);
  }

  photoRing.appendChild(photoInner);
  photoWrap.appendChild(photoRing);

  const identity = document.createElement('div');
  identity.className = 'card-identity';

  const label = document.createElement('p');
  label.className = 'card-label';
  label.textContent = 'ATAS WAFATNYA :';

  const name = document.createElement('h2');
  name.className = 'card-name';
  name.textContent = item.name;

  const divider = document.createElement('div');
  divider.setAttribute('aria-hidden', 'true');
  divider.className = 'card-divider';

  const years = document.createElement('p');
  years.className = 'card-years';
  years.textContent = `${item.birthYear} - ${item.deathYear}`;

  identity.append(label, name, divider, years);

  const desc = document.createElement('p');
  desc.className = 'card-desc';
  desc.textContent = item.description;

  const cta = document.createElement('span');
  cta.className = 'card-cta';
  cta.append('Lihat Poster');
  cta.appendChild(
    createSvg(
      {
        'aria-hidden': 'true',
        width: '12',
        height: '12',
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': '2',
        class: 'cta-arrow',
      },
      [
        {
          'stroke-linecap': 'round',
          'stroke-linejoin': 'round',
          d: 'M9 5l7 7-7 7',
        },
      ]
    )
  );

  link.append(arabic, photoWrap, identity, desc, cta);
  return link;
}

function syncQueryParam(rawQuery: string): void {
  const url = new URL(window.location.href);
  const trimmed = rawQuery.trim();
  if (trimmed) {
    url.searchParams.set('q', trimmed);
  } else {
    url.searchParams.delete('q');
  }

  const nextUrl = `${url.pathname}${url.search}${url.hash}`;
  const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (nextUrl !== currentUrl) {
    window.history.replaceState({}, '', nextUrl);
  }
}

export function initArchiveSearch(): void {
  document.querySelectorAll<HTMLElement>('[data-archive-search]').forEach((root) => {
    if (root.dataset.searchBound === 'true') return;
    root.dataset.searchBound = 'true';

    const mode = root.dataset.mode === 'poster' ? 'poster' : 'memory';
    const indexUrl = root.dataset.indexUrl || '/search-index.json';
    const currentPage = Number.parseInt(root.dataset.currentPage || '1', 10) || 1;
    const itemNoun = mode === 'poster' ? 'poster' : 'kenangan';

    const ssrGrid = root.dataset.ssrGridId
      ? document.getElementById(root.dataset.ssrGridId)
      : null;
    const resultsGrid = root.dataset.resultsGridId
      ? document.getElementById(root.dataset.resultsGridId)
      : null;
    const emptyEl = root.dataset.emptyId
      ? document.getElementById(root.dataset.emptyId)
      : null;
    const paginationEl = root.dataset.paginationId
      ? document.getElementById(root.dataset.paginationId)
      : null;

    const form = root.querySelector<HTMLFormElement>('[data-search-form]');
    const input = root.querySelector<HTMLInputElement>('[data-search-input]');
    const clearBtn = root.querySelector<HTMLButtonElement>('[data-search-clear]');
    const statusEl = root.querySelector<HTMLElement>('[data-search-status]');
    const errorEl = root.querySelector<HTMLElement>('[data-search-error]');
    const retryBtn = root.querySelector<HTMLButtonElement>('[data-search-retry]');

    const emptyMessageEl = emptyEl?.querySelector<HTMLElement>('[data-search-empty-message]') ?? null;
    const emptyResetBtn = emptyEl?.querySelector<HTMLButtonElement>('[data-search-reset]') ?? null;

    if (!input) return;

    let cachedItems: SearchIndexItem[] | null = null;
    let debounceTimer: number | undefined;
    let requestSeq = 0;

    const setStatus = (message: string) => {
      if (statusEl) {
        statusEl.textContent = message;
      }
    };

    const restoreArchive = () => {
      setVisible(errorEl, false, 'flex');
      setVisible(emptyEl, false, 'block');
      if (resultsGrid) {
        resultsGrid.replaceChildren();
        setVisible(resultsGrid, false, 'grid');
      }
      setVisible(ssrGrid, true, 'grid');
      setVisible(paginationEl, true, 'flex');
      setStatus('');
    };

    const showMatches = (matches: SearchIndexItem[], displayQuery: string) => {
      setVisible(errorEl, false, 'flex');
      setVisible(ssrGrid, false, 'grid');
      setVisible(paginationEl, false, 'flex');

      if (matches.length === 0) {
        if (resultsGrid) {
          resultsGrid.replaceChildren();
          setVisible(resultsGrid, false, 'grid');
        }
        if (emptyMessageEl) {
          emptyMessageEl.textContent = `Tidak ada ${itemNoun} yang cocok dengan "${displayQuery}".`;
        }
        setVisible(emptyEl, true, 'block');
      } else {
        setVisible(emptyEl, false, 'block');
        if (resultsGrid) {
          const fragment = document.createDocumentFragment();
          for (const item of matches) {
            fragment.appendChild(
              mode === 'poster' ? buildPosterCard(item) : buildMemoryCard(item)
            );
          }
          resultsGrid.replaceChildren(fragment);
          setVisible(resultsGrid, true, 'grid');
        }
      }

      const suffix = currentPage > 1 ? ' Menampilkan hasil dari seluruh daftar.' : '';
      setStatus(`Ditemukan ${matches.length} ${itemNoun}.${suffix}`);
    };

    const executeSearch = async (rawQuery: string) => {
      if (debounceTimer !== undefined) {
        window.clearTimeout(debounceTimer);
        debounceTimer = undefined;
      }

      const trimmed = rawQuery.trim();
      setVisible(clearBtn, rawQuery.length > 0, 'inline-flex');
      syncQueryParam(trimmed);

      const normalized = normalizeSearchText(trimmed);
      if (!normalized) {
        requestSeq += 1;
        restoreArchive();
        return;
      }

      const seq = (requestSeq += 1);
      setVisible(errorEl, false, 'flex');

      if (!cachedItems) {
        setVisible(emptyEl, false, 'block');
        setStatus('Memuat indeks pencarian...');
      }

      try {
        const items = cachedItems ?? (await fetchSearchIndex(indexUrl));
        cachedItems = items;
        if (seq !== requestSeq) return;

        const matches = filterSearchItems(items, trimmed);
        showMatches(matches, trimmed);
      } catch {
        if (seq !== requestSeq) return;
        cachedItems = null;
        if (resultsGrid) {
          resultsGrid.replaceChildren();
          setVisible(resultsGrid, false, 'grid');
        }
        setVisible(emptyEl, false, 'block');
        setVisible(ssrGrid, true, 'grid');
        setVisible(paginationEl, true, 'flex');
        setVisible(errorEl, true, 'flex');
        setStatus('Gagal memuat indeks pencarian.');
      }
    };

    const clearAndRestore = (focusInput: boolean) => {
      if (debounceTimer !== undefined) {
        window.clearTimeout(debounceTimer);
        debounceTimer = undefined;
      }
      requestSeq += 1;
      input.value = '';
      setVisible(clearBtn, false, 'inline-flex');
      syncQueryParam('');
      restoreArchive();
      if (focusInput) {
        input.focus();
      }
    };

    input.addEventListener('focus', () => {
      if (!cachedItems && !indexCache.has(indexUrl)) {
        fetchSearchIndex(indexUrl)
          .then((items) => {
            cachedItems = items;
          })
          .catch(() => {
            // Silent prefetch failure; active search handles user-visible error state.
          });
      }
    });

    input.addEventListener('input', () => {
      const value = input.value;
      setVisible(clearBtn, value.length > 0, 'inline-flex');

      if (debounceTimer !== undefined) {
        window.clearTimeout(debounceTimer);
      }

      if (!normalizeSearchText(value)) {
        void executeSearch(value);
        return;
      }

      debounceTimer = window.setTimeout(() => {
        void executeSearch(value);
      }, DEBOUNCE_MS);
    });

    input.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && input.value.length > 0) {
        event.preventDefault();
        clearAndRestore(true);
      }
    });

    form?.addEventListener('submit', (event) => {
      event.preventDefault();
      void executeSearch(input.value);
    });

    clearBtn?.addEventListener('click', () => {
      clearAndRestore(true);
    });

    emptyResetBtn?.addEventListener('click', () => {
      clearAndRestore(true);
    });

    retryBtn?.addEventListener('click', () => {
      cachedItems = null;
      indexCache.delete(indexUrl);
      void executeSearch(input.value);
    });

    const initialQuery = new URLSearchParams(window.location.search).get('q');
    if (initialQuery && initialQuery.trim().length > 0) {
      input.value = initialQuery;
      setVisible(clearBtn, true, 'inline-flex');
      void executeSearch(initialQuery);
    }
  });
}
