'use client';

import { useState } from 'react';

import { Download } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';

// The archive renders every document first, a few seconds per course, so the
// button says it is working instead of looking dead to a second click.
export const CoursePackageDownloadButton = ({ href }: { href: string }) => {
    const [pending, setPending] = useState(false);

    const download = async () => {
        setPending(true);
        try {
            const response = await fetch(href);
            if (!response.ok) throw new Error(String(response.status));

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
        } catch {
            toast.error(
                'Nie udało się przygotować kompletu. Spróbuj ponownie za chwilę.',
            );
        } finally {
            setPending(false);
        }
    };

    return (
        <Button
            type="button"
            variant="outline"
            size="sm"
            icon={Download}
            loading={pending}
            onClick={download}
        >
            {pending ? 'Przygotowujemy komplet…' : 'Pobierz komplet (ZIP)'}
        </Button>
    );
};
