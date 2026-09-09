'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';

import { Dialog, DialogTrigger } from '@/components/ui/dialog';

import { cn } from '@/lib/cn';
import type { SupportSurface } from '@/lib/support/schemas';

const loadContent = () => import('./SupportReportDialogContent');

// Loaded on the first click: the content carries the form stack, which was the
// largest client graph every public page shipped, for a control almost no visit
// opens.
const SupportReportDialogContent = dynamic(
    () => loadContent().then((mod) => mod.SupportReportDialogContent),
    { ssr: false },
);

interface SupportReportDialogProps {
    surface: SupportSurface;
    triggerClassName?: string;
}

// The Radix root and trigger stay here, so the trigger keeps its ARIA wiring for
// free. Only the content mounts on the first click and stays mounted, so a
// half-written report survives closing and reopening.
export const SupportReportDialog = ({
    surface,
    triggerClassName,
}: SupportReportDialogProps) => {
    const [open, setOpen] = useState(false);
    const [mounted, setMounted] = useState(false);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <button
                    type="button"
                    className={cn('cursor-pointer', triggerClassName)}
                    // Warm the chunk before the click, so a pointer opens the
                    // dialog at once; a first tap on a touch screen still pays
                    // the download.
                    onPointerEnter={() => void loadContent()}
                    onFocus={() => void loadContent()}
                    onClick={() => setMounted(true)}
                >
                    Zgłoś problem
                </button>
            </DialogTrigger>
            {mounted && (
                <SupportReportDialogContent
                    surface={surface}
                    onClose={() => setOpen(false)}
                />
            )}
        </Dialog>
    );
};
