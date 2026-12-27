import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Search } from 'lucide-react';

interface NavigationItem {
  to: string;
  label: string;
}

interface GlobalNavigationSearchProps {
  items: NavigationItem[];
}

function normalize(value: string) {
  return value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLocaleLowerCase();
}

export function GlobalNavigationSearch({ items }: GlobalNavigationSearchProps) {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const results = useMemo(() => {
    const term = normalize(query.trim());
    if (!term) return [];
    return items.filter((item) => normalize(item.label).includes(term)).slice(0, 7);
  }, [items, query]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen(true);
        inputRef.current?.focus();
      } else if (event.key === 'Escape') {
        setOpen(false);
        setQuery('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    return () => window.removeEventListener('mousedown', onPointerDown);
  }, [open]);

  const goTo = (item: NavigationItem) => {
    setOpen(false);
    setQuery('');
    navigate(item.to);
  };

  return (
    <div ref={containerRef} className="relative hidden w-44 shrink-0 md:block lg:w-64">
      <form
        role="search"
        onSubmit={(event) => {
          event.preventDefault();
          if (results[0]) goTo(results[0]);
        }}
      >
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-light-on-surface-variant dark:text-dark-on-surface-variant"
        />
        <input
          ref={inputRef}
          type="search"
          role="combobox"
          aria-label="Rechercher une page"
          aria-autocomplete="list"
          aria-expanded={open && query.trim().length > 0}
          aria-controls="global-navigation-search-results"
          placeholder="Rechercher..."
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            setQuery(event.target.value);
            setOpen(true);
          }}
          className="h-8 w-full rounded-md border border-zinc-200 bg-zinc-50 pl-9 pr-14 text-sm text-zinc-950 outline-none transition placeholder:text-zinc-400 focus:border-[#1B787B] focus:bg-white focus:ring-2 focus:ring-[#1B787B]/15 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-50 dark:focus:bg-zinc-950"
        />
        <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded border border-light-outline-variant px-1.5 py-0.5 font-mono text-[10px] text-light-on-surface-variant dark:border-dark-outline-variant dark:text-dark-on-surface-variant">
          Ctrl K
        </kbd>
      </form>

      {open && query.trim() && (
        <div
          id="global-navigation-search-results"
          role="group"
          aria-label="Pages disponibles"
          className="absolute right-0 z-50 mt-2 max-h-80 w-72 overflow-y-auto rounded-xl border border-light-outline-variant bg-light-surface-container-low p-1.5 shadow-float dark:border-dark-outline-variant dark:bg-dark-surface-container"
        >
          {results.length ? (
            results.map((item) => (
              <button
                key={item.to}
                type="button"
                aria-label={`Accéder à ${item.label}`}
                onClick={() => goTo(item)}
                className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-light-on-surface transition-colors hover:bg-light-surface-container dark:text-dark-on-surface dark:hover:bg-dark-surface-container-high"
              >
                <span className="truncate">{item.label}</span>
                <ArrowRight className="h-4 w-4 shrink-0 text-light-on-surface-variant dark:text-dark-on-surface-variant" />
              </button>
            ))
          ) : (
            <p className="px-3 py-4 text-center text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Aucune page trouvée.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
