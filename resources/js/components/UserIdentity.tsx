import React, { useEffect, useState } from 'react';
import { Link } from '@inertiajs/react';

export interface UserIdentityProps {
    name: string;
    secondaryName?: string | null;
    photoUrl?: string | null;
    href?: string | null;
    size?: 'sm' | 'md' | 'lg';
    className?: string;
}

const avatarSizes = {
    sm: 'h-8 w-8 text-xs',
    md: 'h-9 w-9 text-xs',
    lg: 'h-12 w-12 text-base',
};

export default function UserIdentity({
    name,
    secondaryName,
    photoUrl,
    href,
    size = 'md',
    className = '',
}: UserIdentityProps) {
    const [imgFailed, setImgFailed] = useState(false);

    useEffect(() => {
        setImgFailed(false);
    }, [photoUrl]);

    const initial = (name || secondaryName || 'U').trim().charAt(0).toUpperCase();
    const avatarSize = avatarSizes[size];

    const avatar =
        photoUrl && !imgFailed ? (
            <div
                className={`${avatarSize} shrink-0 overflow-hidden rounded-full ring-1 ring-slate-200 dark:ring-slate-700`}
            >
                <img
                    src={photoUrl}
                    alt={name}
                    onError={() => setImgFailed(true)}
                    className="h-full w-full object-cover"
                />
            </div>
        ) : (
            <div
                className={`${avatarSize} flex shrink-0 items-center justify-center rounded-full bg-accent-100 font-semibold text-accent-700 dark:bg-accent-950/40 dark:text-accent-300`}
            >
                {initial}
            </div>
        );

    const textBlock = (
        <div className="min-w-0">
            <div className="truncate font-medium text-slate-900 transition-colors group-hover:text-accent-600 dark:text-slate-100 dark:group-hover:text-accent-400">
                {name}
            </div>
            {secondaryName && secondaryName !== name && (
                <div className="truncate text-xs text-slate-400 dark:text-slate-500">
                    {secondaryName}
                </div>
            )}
        </div>
    );

    if (href) {
        return (
            <Link
                href={href}
                className={`group inline-flex max-w-full items-center gap-3 focus:outline-none ${className}`}
            >
                {avatar}
                {textBlock}
            </Link>
        );
    }

    return (
        <div className={`inline-flex max-w-full items-center gap-3 ${className}`}>
            {avatar}
            {textBlock}
        </div>
    );
}
