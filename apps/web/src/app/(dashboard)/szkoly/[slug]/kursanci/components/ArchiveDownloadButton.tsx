'use client';

import { useState } from 'react';

import { Download } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';

import { formatCountPl } from '@/utils/pluralize-pl';

const FAILED =
    'Nie udało się przygotować archiwum. Spróbuj ponownie za chwilę.';

const summary = (response: Response) => {
    const documents = Number(response.headers.get('X-Document-Count'));
    const skipped = Number(response.headers.get('X-Skipped-Count'));
    const downloaded = `Pobrano ${formatCountPl(documents, {
        one: 'dokument',
        few: 'dokumenty',
        many: 'dokumentów',
    })}`;
    return skipped > 0
        ? `${downloaded}, pominięto ${skipped}. Powody są w pliku spis.txt.`
        : `${downloaded}.`;
};

// The archive renders every document first, seconds per course, so the button
// says it is working instead of looking dead to a second click.
export const ArchiveDownloadButton = ({
    href,
    label,
    pendingLabel,
    disabled = false,
    variant = 'outline',
    size = 'sm',
    'aria-describedby': ariaDescribedBy,
}: {
    href: string;
    label: string;
    pendingLabel: string;
    disabled?: boolean;
    variant?: 'default' | 'outline';
    size?: 'default' | 'sm';
    'aria-describedby'?: string;
}) => {
    const [pending, setPending] = useState(false);

    const download = async () => {
        setPending(true);
        try {
            const response = await fetch(href);
            if (!response.ok) {
                // The route answers in a sentence when it has one to give.
                const reason = response.headers
                    .get('Content-Type')
                    ?.startsWith('text/plain')
                    ? await response.text()
                    : '';
                toast.error(reason || FAILED);
                return;
            }

            const fileName =
                /filename="([^"]+)"/.exec(
                    response.headers.get('Content-Disposition') ?? '',
                )?.[1] ?? 'komplet.zip';
            const url = URL.createObjectURL(await response.blob());
            const link = document.createElement('a');
            link.href = url;
            link.download = fileName;
            link.click();
            setTimeout(() => URL.revokeObjectURL(url));
            toast.success(summary(response));
        } catch {
            toast.error(FAILED);
        } finally {
            setPending(false);
        }
    };

    return (
        <Button
            type="button"
            variant={variant}
            size={size}
            icon={Download}
            loading={pending}
            disabled={disabled}
            aria-describedby={ariaDescribedBy}
            onClick={download}
        >
            {pending ? pendingLabel : label}
        </Button>
    );
};
