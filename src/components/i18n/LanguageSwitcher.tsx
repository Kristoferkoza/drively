'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { Languages } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

import { localeNames, locales, type Locale } from '@/i18n/config';
import { setUserLocale } from '@/i18n/locale';
import { cn } from '@/lib/cn';

interface LanguageSwitcherProps {
    className?: string;
    /** Icon-only square trigger for navbars / auth headers. */
    compact?: boolean;
}

export function LanguageSwitcher({
    className,
    compact = false,
}: LanguageSwitcherProps) {
    const t = useTranslations('common.languageSwitcher');
    const locale = useLocale() as Locale;
    const router = useRouter();
    const [isPending, startTransition] = useTransition();

    const onSelect = (next: string) => {
        const value = next as Locale;
        if (value === locale) return;

        startTransition(async () => {
            await setUserLocale(value);
            router.refresh();
        });
    };

    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                aria-label={t('label')}
                aria-busy={isPending}
                title={t('label')}
                className={cn(
                    'focus-ring inline-flex items-center rounded-md transition-colors',
                    'text-muted-foreground hover:text-foreground hover:bg-muted',
                    compact
                        ? 'size-11 justify-center'
                        : 'w-full gap-3 px-4 py-3 font-bold',
                    className,
                )}
            >
                <Languages className="size-5 shrink-0" aria-hidden="true" />
                {!compact && (
                    <span className="flex-1 text-left text-sm">
                        {/* eslint-disable-next-line security/detect-object-injection -- locale is of type Locale, constrained to localeNames keys */}
                        {localeNames[locale]}
                    </span>
                )}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                <DropdownMenuRadioGroup value={locale} onValueChange={onSelect}>
                    {locales.map((entry) => (
                        <DropdownMenuRadioItem key={entry} value={entry}>
                            {/* eslint-disable-next-line security/detect-object-injection -- entry is from locales array, constrained to localeNames keys */}
                            {localeNames[entry]}
                        </DropdownMenuRadioItem>
                    ))}
                </DropdownMenuRadioGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
