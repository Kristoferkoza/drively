import Link from 'next/link';

import { ArrowLeft } from 'lucide-react';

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
        children?: React.ReactNode;
    };

/**
 * Page header: back link, title, description, actions.
 *
 * No glyph. The tinted icon square was the most recognisable "dashboard
 * template" mark in the product, and the monochrome glyph that replaced it
 * still read as an orphan next to the title: the sidebar already names the
 * module, and the title already names the page.
 */
export const DashboardHeader = ({
    title,
    description,
    backLinkText,
    backLinkHref,
    children,
    ...props
}: DashboardHeaderProps) => (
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
                <h1 className="font-heading text-foreground text-2xl font-bold tracking-tight">
                    {title}
                </h1>
                {description && (
                    <p className="text-muted-foreground max-w-prose text-sm">
                        {description}
                    </p>
                )}
            </div>

            {children && <div className="w-full sm:w-auto">{children}</div>}
        </div>
    </div>
);
