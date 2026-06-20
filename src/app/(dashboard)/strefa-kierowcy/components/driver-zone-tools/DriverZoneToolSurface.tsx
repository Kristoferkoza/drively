'use client';

import type { ComponentProps, ReactNode } from 'react';

import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

import { cn } from '@/lib/cn';

const driverZoneToolSurfaceClassName =
    'rounded-xl bg-muted/40 p-4 shadow-xs';

const driverZoneToolOptionClassName =
    'rounded-xl bg-card p-3 shadow-xs transition-[background-color,box-shadow] hover:bg-muted/40 hover:shadow-sm';

export const DriverZoneToolSurface = ({
    className,
    ...props
}: ComponentProps<'div'>) => (
    <div
        className={cn(driverZoneToolSurfaceClassName, className)}
        {...props}
    />
);

interface DriverZoneToolOptionProps {
    id: string;
    checked: boolean;
    onCheckedChange: (checked: boolean) => void;
    children: ReactNode;
    className?: string;
    checkboxClassName?: string;
}

export const DriverZoneToolOption = ({
    id,
    checked,
    onCheckedChange,
    children,
    className,
    checkboxClassName,
}: DriverZoneToolOptionProps) => (
    <Label
        htmlFor={id}
        className={cn(
            'flex cursor-pointer items-start gap-3',
            driverZoneToolOptionClassName,
            className,
        )}
    >
        <Checkbox
            id={id}
            checked={checked}
            onCheckedChange={(value) => onCheckedChange(value === true)}
            className={checkboxClassName}
        />
        {children}
    </Label>
);
