import React, { useState } from 'react';
import { Link, router } from '@inertiajs/react';
import AppIcon from '@/components/AppIcon';

interface NotificationBellProps {
    count?: number;
}

export default function NotificationBell({ count = 0 }: NotificationBellProps) {
    const [open, setOpen] = useState(false);

    return (
        <div className="relative">
            <button
                type="button"
                className="relative inline-flex h-9 w-9 items-center justify-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                aria-label="Notifications"
                onClick={() => setOpen(!open)}
            >
                <AppIcon name="bell" className="h-5 w-5" />
                {count > 0 && (
                    <span className="absolute top-1.5 right-1.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-600 px-1 text-[10px] leading-none font-semibold text-white">
                        {count > 9 ? '9+' : count}
                    </span>
                )}
            </button>

            {open && (
                <>
                    <div
                        className="fixed inset-0 z-30"
                        onClick={() => setOpen(false)}
                    />
                    <div className="fixed inset-x-3 top-15 z-40 overflow-hidden rounded-lg border border-slate-200 bg-white shadow-lg sm:absolute sm:inset-x-auto sm:top-auto sm:right-0 sm:mt-2 sm:w-80 sm:origin-top-right dark:border-slate-700 dark:bg-slate-900">
                        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-700">
                            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                Notifications
                            </h3>
                            <button
                                type="button"
                                onClick={() => router.post('/notifications/read-all', {}, { preserveScroll: true, onSuccess: () => setOpen(false) })}
                                className="text-xs font-medium text-accent-600 hover:text-accent-700 dark:text-accent-400"
                            >
                                Mark all read
                            </button>
                        </div>
                        <div className="max-h-80 overflow-y-auto px-4 py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                            <AppIcon
                                name="bell"
                                className="mx-auto mb-2 h-8 w-8 text-slate-300 dark:text-slate-600"
                            />
                            <p className="mb-3">
                                {count > 0 ? `You have ${count} unread notification(s).` : "You're all caught up."}
                            </p>
                            <Link
                                href="/notifications"
                                onClick={() => setOpen(false)}
                                className="inline-flex items-center rounded-md bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                            >
                                View all notifications
                            </Link>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
