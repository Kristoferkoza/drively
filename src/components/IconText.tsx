import type { HTMLAttributes, ReactNode } from 'react';

import type { LucideIcon } from 'lucide-react';

import {
    BgIcon,
    type BgIconColor,
    type BgIconSize,
} from '@/components/BgIcon';

import { cn } from '@/lib/cn';

type IconTextElement = 'div' | 'span';
type IconTextAlign = 'center' | 'start';
type IconTextSize = 'xs' | 'sm' | 'md' | 'lg';
type IconTextIconTone =
    | 'default'
    | 'muted'
    | 'primary'
    | 'success'
    | 'warning'
    | 'danger';
type IconTextIconPosition = 'start' | 'end';

interface IconTextProps extends HTMLAttributes<HTMLElement> {
    as?: IconTextElement;
    icon?: LucideIcon;
    iconClassName?: string;
    textClassName?: string;
    align?: IconTextAlign;
    size?: IconTextSize;
    iconTone?: IconTextIconTone;
    iconPosition?: IconTextIconPosition;
    showBackground?: boolean;
    bgColor?: BgIconColor;
    bgSize?: BgIconSize;
    childrenAsText?: boolean;
    children: ReactNode;
}

const getGapClassName = (size: IconTextSize) => {
    switch (size) {
        case 'xs':
            return 'gap-1';
        case 'sm':
            return 'gap-1.5';
        case 'md':
            return 'gap-2';
        case 'lg':
            return 'gap-3';
    }
};

const getIconSizeClassName = (size: IconTextSize) => {
    switch (size) {
        case 'xs':
            return 'size-3';
        case 'sm':
            return 'size-4';
        case 'md':
            return 'size-5';
        case 'lg':
            return 'size-6';
    }
};

const getTextSizeClassName = (size: IconTextSize) => {
    switch (size) {
        case 'xs':
            return 'text-xs';
        case 'sm':
            return 'text-sm';
        case 'md':
            return 'text-base';
        case 'lg':
            return 'text-lg';
    }
};

const getIconToneClassName = (tone: IconTextIconTone) => {
    switch (tone) {
        case 'default':
            return 'text-foreground';
        case 'muted':
            return 'text-muted-foreground';
        case 'primary':
            return 'text-primary';
        case 'success':
            return 'text-green-600';
        case 'warning':
            return 'text-yellow-500';
        case 'danger':
            return 'text-destructive';
    }
};

export const IconText = ({
    as: Component = 'div',
    icon: Icon,
    iconClassName,
    textClassName,
    align = 'center',
    size = 'md',
    iconTone = 'muted',
    iconPosition = 'start',
    showBackground = false,
    bgColor = 'blue',
    bgSize,
    childrenAsText = false,
    children,
    className,
    ...props
}: IconTextProps) => {
    const iconElement = Icon ? (
        showBackground ? (
            <BgIcon
                icon={Icon}
                color={bgColor}
                size={bgSize}
                iconClassName={iconClassName}
            />
        ) : (
            <Icon
                className={cn(
                    getIconSizeClassName(size),
                    'shrink-0',
                    getIconToneClassName(iconTone),
                    iconClassName,
                )}
                aria-hidden="true"
            />
        )
    ) : (
        <span
            className={cn(
                getIconSizeClassName(size),
                'shrink-0',
                iconClassName,
            )}
            aria-hidden="true"
        />
    );

    const content = childrenAsText ? (
        <span
            className={cn(
                'min-w-0 wrap-break-word',
                getTextSizeClassName(size),
                textClassName,
            )}
        >
            {children}
        </span>
    ) : (
        children
    );

    return (
        <Component
            className={cn(
                'flex min-w-0',
                getGapClassName(size),
                align === 'center' && 'items-center',
                align === 'start' && 'items-start',
                className,
            )}
            {...props}
        >
            {iconPosition === 'start' && iconElement}
            {content}
            {iconPosition === 'end' && iconElement}
        </Component>
    );
};
