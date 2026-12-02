import React, { useEffect, useState } from 'react';
import { DefaultLogoEmblem } from '@/components/AppLogo';

export interface SchoolInfo {
    name_en?: string;
    name_bn?: string;
    eiin_number?: string | number | null;
    board_affiliation?: string | null;
    mpo_status?: boolean;
    address?: string | null;
    phone?: string | null;
    email?: string | null;
    website?: string | null;
    established_year?: number | string | null;
    headmaster_name_en?: string | null;
    headmaster_name_bn?: string | null;
    headmaster_photo_url?: string | null;
    logo_url?: string | null;
}

export function distinctBn(en?: string | null, bn?: string | null): string | null {
    if (!bn) {
        return null;
    }
    const cleanBn = bn.trim();
    if (!cleanBn || (en && cleanBn === en.trim())) {
        return null;
    }
    return cleanBn;
}

export function SchoolLogoGraphic({
    logoUrl,
    schoolName,
    className,
}: {
    logoUrl?: string | null;
    schoolName?: string;
    className: string;
}) {
    const [imgFailed, setImgFailed] = useState(false);

    useEffect(() => {
        setImgFailed(false);
    }, [logoUrl]);

    if (logoUrl && !imgFailed) {
        return (
            <img
                src={logoUrl}
                alt={schoolName ? `${schoolName} Logo` : 'School Logo'}
                onError={() => setImgFailed(true)}
                className={className}
            />
        );
    }

    return <DefaultLogoEmblem className={className} />;
}

export function StudentPhotoBox({
    photoUrl,
    studentName,
    fallbackText = 'Student Photo',
}: {
    photoUrl?: string | null;
    studentName: string;
    fallbackText?: string;
}) {
    const [imgFailed, setImgFailed] = useState(false);

    useEffect(() => {
        setImgFailed(false);
    }, [photoUrl]);

    if (photoUrl && !imgFailed) {
        return (
            <img
                src={photoUrl}
                alt={studentName}
                onError={() => setImgFailed(true)}
                className="h-full w-full object-cover"
            />
        );
    }

    return <span className="px-1 text-center">{fallbackText}</span>;
}

export function OfficialSealStamp({
    school,
    accentColor,
    compact = false,
}: {
    school: SchoolInfo;
    accentColor: string;
    compact?: boolean;
}) {
    return (
        <div
            style={{ borderColor: accentColor, color: accentColor }}
            className={`flex shrink-0 flex-col items-center justify-center rounded-full border border-dashed opacity-85 ${
                compact ? 'px-2.5 py-1' : 'px-3 py-1.5'
            }`}
        >
            <SchoolLogoGraphic
                logoUrl={school.logo_url}
                schoolName={school.name_en}
                className={`${compact ? 'h-4 w-4' : 'h-5 w-5'} rounded object-contain`}
            />
            <span className="mt-0.5 max-w-[115px] truncate text-[8px] font-bold tracking-wider uppercase">
                {school.name_en || 'School Seal'}
            </span>
            <span className="text-[8px] font-semibold">
                {school.eiin_number ? `EIIN: ${school.eiin_number}` : 'Official Seal'}
            </span>
        </div>
    );
}

const ONES = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function threeDigitsToWords(n: number): string {
    const parts: string[] = [];
    if (n >= 100) {
        parts.push(`${ONES[Math.floor(n / 100)]} Hundred`);
        n %= 100;
    }
    if (n >= 20) {
        parts.push(`${TENS[Math.floor(n / 10)]}${n % 10 ? ` ${ONES[n % 10]}` : ''}`);
    } else if (n > 0) {
        parts.push(ONES[n]);
    }
    return parts.join(' ').trim();
}

export function amountInWordsTaka(amount: number): string {
    const whole = Math.floor(Math.max(0, amount));
    if (whole === 0) {
        return 'Zero Taka Only';
    }

    const crore = Math.floor(whole / 10000000);
    const lakh = Math.floor((whole % 10000000) / 100000);
    const thousand = Math.floor((whole % 100000) / 1000);
    const rest = whole % 1000;

    const words: string[] = [];
    if (crore > 0) words.push(`${threeDigitsToWords(crore)} Crore`);
    if (lakh > 0) words.push(`${threeDigitsToWords(lakh)} Lakh`);
    if (thousand > 0) words.push(`${threeDigitsToWords(thousand)} Thousand`);
    if (rest > 0) words.push(threeDigitsToWords(rest));

    return `${words.join(' ')} Taka Only`;
}
