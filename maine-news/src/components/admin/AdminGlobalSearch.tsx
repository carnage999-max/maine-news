'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
    BookOpen,
    Clock3,
    LoaderCircle,
    Search,
    Ticket,
    UserRound,
    Video,
    X,
} from 'lucide-react';

type SearchResult = {
    id: string;
    type: 'Article' | 'Video' | 'Author' | 'Maine Minute' | 'Lottery';
    title: string;
    detail: string;
    href: string;
};

const resultIcons = {
    Article: BookOpen,
    Video,
    Author: UserRound,
    'Maine Minute': Clock3,
    Lottery: Ticket,
};

export default function AdminGlobalSearch() {
    const router = useRouter();
    const wrapperRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<SearchResult[]>([]);
    const [isOpen, setIsOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [hasError, setHasError] = useState(false);
    const [activeIndex, setActiveIndex] = useState(-1);

    useEffect(() => {
        const term = query.trim();
        if (term.length < 2) {
            setResults([]);
            setIsLoading(false);
            setHasError(false);
            setActiveIndex(-1);
            return;
        }

        const controller = new AbortController();
        setIsLoading(true);
        setHasError(false);

        const timeout = window.setTimeout(async () => {
            try {
                const response = await fetch(`/api/admin/search?q=${encodeURIComponent(term)}`, {
                    signal: controller.signal,
                    cache: 'no-store',
                });
                if (!response.ok) throw new Error('Search failed');
                const nextResults = await response.json() as SearchResult[];
                setResults(nextResults);
                setActiveIndex(-1);
            } catch (error) {
                if (error instanceof Error && error.name === 'AbortError') return;
                setResults([]);
                setHasError(true);
            } finally {
                if (!controller.signal.aborted) setIsLoading(false);
            }
        }, 250);

        return () => {
            window.clearTimeout(timeout);
            controller.abort();
        };
    }, [query]);

    useEffect(() => {
        function handleOutsidePointer(event: PointerEvent) {
            if (event.target instanceof Node && !wrapperRef.current?.contains(event.target)) {
                setIsOpen(false);
            }
        }

        function handleShortcut(event: KeyboardEvent) {
            if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
                event.preventDefault();
                inputRef.current?.focus();
                setIsOpen(true);
            }
        }

        document.addEventListener('pointerdown', handleOutsidePointer);
        document.addEventListener('keydown', handleShortcut);
        return () => {
            document.removeEventListener('pointerdown', handleOutsidePointer);
            document.removeEventListener('keydown', handleShortcut);
        };
    }, []);

    function selectResult(result: SearchResult) {
        setIsOpen(false);
        setQuery('');
        router.push(result.href);
    }

    function handleKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
        if (event.key === 'Escape') {
            setIsOpen(false);
            setActiveIndex(-1);
            return;
        }

        if (event.key === 'ArrowDown' && results.length) {
            event.preventDefault();
            setIsOpen(true);
            setActiveIndex((index) => (index + 1) % results.length);
        }

        if (event.key === 'ArrowUp' && results.length) {
            event.preventDefault();
            setIsOpen(true);
            setActiveIndex((index) => (index <= 0 ? results.length - 1 : index - 1));
        }

        if (event.key === 'Enter' && results.length) {
            event.preventDefault();
            selectResult(results[activeIndex >= 0 ? activeIndex : 0]);
        }
    }

    const showPanel = isOpen && query.trim().length >= 2;

    return (
        <div className="admin-global-search-wrap">
            <div className="admin-global-search" ref={wrapperRef}>
                <div className={`admin-global-search-field${showPanel ? ' is-open' : ''}`}>
                    {isLoading ? (
                        <LoaderCircle size={18} className="admin-search-leading admin-search-spinner" aria-hidden="true" />
                    ) : (
                        <Search size={18} className="admin-search-leading" aria-hidden="true" />
                    )}
                    <input
                        ref={inputRef}
                        type="search"
                        value={query}
                        onChange={(event) => {
                            setQuery(event.target.value);
                            setIsOpen(true);
                        }}
                        onFocus={() => setIsOpen(true)}
                        onKeyDown={handleKeyDown}
                        placeholder="Search articles, videos, authors..."
                        aria-label="Search all admin content"
                        aria-autocomplete="list"
                        aria-expanded={showPanel}
                        aria-controls="admin-global-search-results"
                        role="combobox"
                        autoComplete="off"
                    />
                    {query ? (
                        <button
                            type="button"
                            className="admin-search-clear"
                            onClick={() => {
                                setQuery('');
                                setResults([]);
                                setIsOpen(true);
                                inputRef.current?.focus();
                            }}
                            aria-label="Clear search"
                        >
                            <X size={16} />
                        </button>
                    ) : (
                        <span className="admin-search-shortcut" aria-hidden="true">⌘/Ctrl K</span>
                    )}
                </div>

                {showPanel && (
                    <div className="admin-search-results" id="admin-global-search-results" role="listbox" aria-label="Search suggestions">
                        {query.trim().length < 2 ? (
                            <p className="admin-search-message">Type at least 2 characters to search.</p>
                        ) : isLoading && results.length === 0 ? (
                            <p className="admin-search-message">Searching the newsroom…</p>
                        ) : hasError ? (
                            <p className="admin-search-message">Search is temporarily unavailable.</p>
                        ) : results.length === 0 ? (
                            <p className="admin-search-message">No matches for “{query.trim()}”.</p>
                        ) : (
                            results.map((result, index) => {
                                const Icon = resultIcons[result.type];
                                return (
                                    <Link
                                        key={`${result.type}-${result.id}`}
                                        href={result.href}
                                        className={`admin-search-result${activeIndex === index ? ' is-active' : ''}`}
                                        role="option"
                                        aria-selected={activeIndex === index}
                                        onMouseEnter={() => setActiveIndex(index)}
                                        onClick={() => {
                                            setIsOpen(false);
                                            setQuery('');
                                        }}
                                    >
                                        <span className="admin-search-result-icon"><Icon size={17} /></span>
                                        <span className="admin-search-result-copy">
                                            <span className="admin-search-result-title">{result.title}</span>
                                            <span className="admin-search-result-detail">{result.detail}</span>
                                        </span>
                                        <span className="admin-search-result-type">{result.type}</span>
                                    </Link>
                                );
                            })
                        )}
                        {results.length > 0 && (
                            <div className="admin-search-footer">↑↓ to navigate · Enter to open</div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}
