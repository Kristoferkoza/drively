import Link from 'next/link';

import { ArrowLeft } from 'lucide-react';

import { Heading } from '@/components/Heading';

type BackLinkProps =
    | {
          backLinkHref: string;
          backLinkText: string;
      }
    | {
          backLinkHref?: never;
          backLinkText?: never;
      };

type DashboardHeaderProps = React.HTMLAttributes<HTMLDivElement> &
    BackLinkProps & {
        title: string;
        description?: string;
        // A section inside an area whose layout already titled the page needs
        // the same header without a second h1 under it.
        titleAs?: 'h1' | 'h2';
        children?: React.ReactNode;
    };

// No glyph: the sidebar already names the module and the title names the page,
// so an icon beside them reads as an orphan.
export const DashboardHeader = ({
    title,
    description,
    titleAs = 'h1',
    backLinkText,
    backLinkHref,
    children,
    ...props
}: DashboardHeaderProps) => {
    const titleLevel = titleAs === 'h1' ? 1 : 2;
    return (
        <div className="space-y-2">
            {backLinkHref && backLinkText && (
                <Link
                    href={backLinkHref}
                    // On every panel route, and a line of text is 21 px tall.
                    className="text-muted-foreground hover:text-foreground focus-visible:focus-ring inline-flex items-center gap-1 rounded-md text-sm transition-colors max-sm:min-h-11"
                >
                    <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
                    {backLinkText}
                </Link>
            )}

            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 space-y-1" {...props}>
                    {/* A title is often a person's name, which may be one long word. */}
                    <Heading
                        level={titleLevel}
                        size="lg"
                        className="wrap-break-word"
                    >
                        {title}
                    </Heading>
                    {description && (
                        <p className="text-muted-foreground max-w-prose text-sm">
                            {description}
                        </p>
                    )}
                </div>

                {/* Several routes pass more than one action, and without a row
                    of its own they touched each other and overflowed the card. */}
                {children && (
                    <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:justify-end">
                        {children}
                    </div>
                )}
            </div>
        </div>
    );
};
