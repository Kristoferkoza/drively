import Link from 'next/link';

import { ArrowLeft, type LucideIcon } from 'lucide-react';

import { BgIcon, type BgIconColor } from '@/components/BgIcon';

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
        iconColor?: BgIconColor;
        children?: React.ReactNode;
    };

export const DashboardHeader = ({
    icon,
    title,
    description,
    backLinkText,
    backLinkHref,
    iconColor = 'blue',
    children,
    ...props
}: DashboardHeaderProps) => (
    <div className="space-y-2">
        {backLinkHref && backLinkText && (
            <Link
                href={backLinkHref}
                className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-sm transition-colors"
            >
                <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
                {backLinkText}
            </Link>
        )}

        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4" {...props}>
                <BgIcon
                    icon={icon}
                    color={iconColor}
                    size="xl"
                    className="rounded-xl"
                />
                <div>
                    <h1 className="font-archivo text-foreground text-2xl font-bold tracking-tight">
                        {title}
                    </h1>
                    {description && (
                        <p className="text-muted-foreground">{description}</p>
                    )}
                </div>
            </div>

            {children && <div className="w-full sm:w-auto">{children}</div>}
        </div>
    </div>
);
