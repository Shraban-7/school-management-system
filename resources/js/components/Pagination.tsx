import { Link } from '@inertiajs/react';

export interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

interface PaginationProps {
    links?: PaginationLink[];
    from?: number | null;
    to?: number | null;
    total?: number;
}

function cleanLabel(raw: string): string {
    return raw
        .replace(/&laquo;/g, '«')
        .replace(/&raquo;/g, '»')
        .replace(/<[^>]*>/g, '')
        .trim();
}

export function Pagination({ links, from, to, total }: PaginationProps) {
    if (!links || links.length <= 3) {
        return null;
    }

    return (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/40">
            <div className="text-xs text-slate-500 dark:text-slate-400">
                {from && to && total ? (
                    <>
                        Showing <span className="font-medium text-slate-700 dark:text-slate-200">{from}</span>–
                        <span className="font-medium text-slate-700 dark:text-slate-200">{to}</span> of{' '}
                        <span className="font-medium text-slate-700 dark:text-slate-200">{total}</span>
                    </>
                ) : null}
            </div>
            <nav className="flex flex-wrap items-center gap-1" aria-label="Pagination">
                {links.map((link, idx) => {
                    const label = cleanLabel(link.label);
                    if (!link.url) {
                        return (
                            <span
                                key={idx}
                                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs text-slate-400 dark:border-slate-800 dark:text-slate-600"
                            >
                                {label}
                            </span>
                        );
                    }

                    return (
                        <Link
                            key={idx}
                            href={link.url}
                            preserveScroll
                            className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
                                link.active
                                    ? 'border-indigo-600 bg-indigo-600 text-white'
                                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
                            }`}
                        >
                            {label}
                        </Link>
                    );
                })}
            </nav>
        </div>
    );
}
