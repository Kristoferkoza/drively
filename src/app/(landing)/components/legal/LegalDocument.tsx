'use client';

import type { ReactNode } from 'react';
import Link from 'next/link';

import { ChevronDown, Mail } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { LogoLink } from '@/components/LogoLink';
import { SectionEyebrow } from '@/components/brand/SectionEyebrow';
import { ThemeToggle } from '@/components/theme/ThemeToggle';
import { Button } from '@/components/ui/button';

import { BRAND_EMAIL } from '@/lib/brand';

import { LandingFooter } from '../LandingFooter';
import { LegalLaneNav } from './LegalLaneNav';
import { LegalSection } from './LegalSection';
import type { LegalDocumentMeta, LegalSectionData } from './legal-types';
import { useActiveSection } from './useActiveSection';

const formatLegalDate = (iso: string) =>
    new Intl.DateTimeFormat('pl-PL', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
    }).format(new Date(`${iso}T00:00:00`));

interface LegalDocumentProps {
    meta: LegalDocumentMeta;
    /** Rendered SignTile element - passed in already-rendered so no component
     *  reference crosses the server→client boundary. */
    iconSlot: ReactNode;
    sections: LegalSectionData[];
}

export const LegalDocument = ({
    meta,
    iconSlot,
    sections,
}: LegalDocumentProps) => {
    const activeId = useActiveSection(sections.map((section) => section.id));

    return (
        <div className="bg-background flex h-screen w-full flex-col">
            <header className="border-border/70 bg-background/85 shrink-0 border-b backdrop-blur-md">
                <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-8 lg:px-10">
                    <LogoLink />
                    <div className="flex items-center gap-1 sm:gap-2">
                        <ThemeToggle compact />
                        <Button asChild variant="ghost" size="xs">
                            <Link href="/">Strona główna</Link>
                        </Button>
                    </div>
                </div>
            </header>

            <main className="min-w-0 flex-1 overflow-auto scroll-smooth motion-reduce:scroll-auto">
                <div className="mx-auto w-full max-w-6xl px-4 pb-4 sm:px-8 lg:px-10">
                    {/* Hero */}
                    <div className="pt-12 pb-8 sm:pt-16">
                        <div className="flex items-start justify-between gap-6">
                            <div className="min-w-0">
                                <SectionEyebrow>{meta.eyebrow}</SectionEyebrow>
                                <h1 className="font-archivo mt-4 text-4xl font-bold tracking-tight sm:text-5xl">
                                    {meta.title}
                                </h1>
                                <p className="text-muted-foreground mt-3 max-w-xl text-base leading-relaxed">
                                    {meta.lede}
                                </p>
                            </div>
                            <div className="hidden sm:block">{iconSlot}</div>
                        </div>

                        <dl className="text-muted-foreground mt-7 flex flex-wrap items-center gap-x-7 gap-y-2 text-xs font-bold tracking-[0.14em] uppercase">
                            <div className="flex items-center gap-2">
                                <dt>Wersja</dt>
                                <dd className="text-foreground tabular-nums">
                                    {meta.version}
                                </dd>
                            </div>
                            <div className="flex items-center gap-2">
                                <dt>Aktualizacja</dt>
                                <dd className="text-foreground">
                                    {formatLegalDate(meta.updatedAt)}
                                </dd>
                            </div>
                            <div className="flex items-center gap-2">
                                <dt>Sekcji</dt>
                                <dd className="text-foreground tabular-nums">
                                    {sections.length}
                                </dd>
                            </div>
                        </dl>
                    </div>

                    {/* Dashed lane divider */}
                    <div
                        aria-hidden="true"
                        className="border-t-2 border-dashed border-blue-600/20"
                    />

                    {/* Mobile: collapsible lane nav */}
                    <details className="group border-border bg-card mt-6 rounded-xl border lg:hidden">
                        <summary className="font-archivo flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-bold tracking-tight [&::-webkit-details-marker]:hidden">
                            Przejdź do sekcji
                            <ChevronDown
                                className="text-muted-foreground size-4 shrink-0 transition-transform duration-200 group-open:rotate-180"
                                aria-hidden="true"
                            />
                        </summary>
                        <div className="border-border/70 border-t px-4 py-4">
                            <LegalLaneNav
                                sections={sections}
                                activeId={activeId}
                            />
                        </div>
                    </details>

                    {/* Two-column: lane TOC + document body */}
                    <div className="mt-10 grid grid-cols-1 gap-x-14 gap-y-10 pb-16 lg:grid-cols-[15rem_minmax(0,1fr)]">
                        <aside className="hidden lg:block">
                            <div className="sticky top-8">
                                <LegalLaneNav
                                    sections={sections}
                                    activeId={activeId}
                                />
                            </div>
                        </aside>

                        <div className="min-w-0">
                            <div className="max-w-2xl space-y-12">
                                {sections.map((section) => (
                                    <LegalSection
                                        key={section.id}
                                        section={section}
                                    />
                                ))}

                                {/* Closing contact */}
                                <div className="rounded-2xl border border-blue-600/20 bg-blue-600/5 p-5 sm:p-6">
                                    <p className="font-archivo text-lg font-bold tracking-tight">
                                        Masz pytanie do tego dokumentu?
                                    </p>
                                    <p className="text-muted-foreground mt-1.5 text-sm leading-relaxed">
                                        Napisz do nas - odpowiemy i, jeśli
                                        trzeba, poprawimy zapis tak, aby był
                                        jasny.
                                    </p>
                                    <a
                                        href={`mailto:${BRAND_EMAIL}`}
                                        className="focus-ring text-info-text mt-4 inline-block rounded-sm font-bold"
                                    >
                                        <IconText
                                            as="span"
                                            icon={Mail}
                                            size="sm"
                                        >
                                            {BRAND_EMAIL}
                                        </IconText>
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <LandingFooter />
            </main>
        </div>
    );
};
