'use client';

import { useState } from 'react';
import dynamic from 'next/dynamic';

import { Dialog, DialogTrigger } from '@/components/ui/dialog';

import { cn } from '@/lib/cn';
import type { SupportSurface } from '@/lib/support/schemas';

const loadContent = () => import('./SupportReportDialogContent');

// Loaded on the first click, never with the page: the content carries the form
// stack (react-hook-form, zod, the field adapters), which was the largest
// client graph every public page shipped, for a control that almost no visit
// opens (QA-03). Nothing renders on the server for it either, so the footer's
// HTML is the same trigger it always was.
const SupportReportDialogContent = dynamic(
    () => loadContent().then((mod) => mod.SupportReportDialogContent),
    { ssr: false },
);

interface SupportReportDialogProps {
    surface: SupportSurface;
    triggerClassName?: string;
}

/**
 * The one report channel every surface shares (L26-OPER-05). The Radix root
 * and trigger stay here: the same primitive already ships with every page
 * through the mobile navigation sheet, so the trigger keeps its ARIA wiring
 * and the focus return for free. Only the content mounts on the first click,
 * and it stays mounted afterwards, so a half-written report survives closing
 * and reopening the way it did when the form lived here.
 */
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
