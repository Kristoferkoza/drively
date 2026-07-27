import Link from 'next/link';

import { ArrowLeft, type LucideIcon } from 'lucide-react';

import type { BgIconColor } from '@/components/BgIcon';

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
        icon: LucideIcon;
        title: string;
        description?: string;
        /** @deprecated The header colour carried no information and is ignored. */
        iconColor?: BgIconColor;
        children?: React.ReactNode;
    };

const HeaderGlyph = ({ icon: Icon }: { icon: LucideIcon }) => (
    <Icon
        className="text-muted-foreground mt-1 size-6 shrink-0"
        aria-hidden="true"
    />
);

/**
 * Page header: back link, glyph, title, description, actions.
 *
 * The glyph is monochrome and sits in the text flow. The tinted square it used
 * to live in was the single most recognisable "dashboard template" mark in the
 * product: it appeared on every screen, and its colour said nothing, because
 * the same module had one colour here and another one on its tile.
 */
export const DashboardHeader = ({
    icon,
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
                className="text-muted-foreground hover:text-foreground focus-ring inline-flex items-center gap-1 rounded-sm text-sm transition-colors"
            >
                <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
                {backLinkText}
            </Link>
        )}

        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3" {...props}>
                <HeaderGlyph icon={icon} />
                <div className="space-y-1">
                    <h1 className="font-heading text-foreground text-2xl font-bold tracking-tight">
                        {title}
                    </h1>
                    {description && (
                        <p className="text-muted-foreground max-w-prose text-sm">
                            {description}
                        </p>
                    )}
                </div>
            </div>

            {children && <div className="w-full sm:w-auto">{children}</div>}
        </div>
    </div>
);
