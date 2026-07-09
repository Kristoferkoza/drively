'use client';

import { useEffect, useState } from 'react';

import { Check, Copy, UserPlus } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

interface SchoolCodeDisplayProps {
    schoolCode: string;
    description?: string;
}

export const SchoolCodeDisplay = ({
    schoolCode,
    description = 'Udostępnij ten kod osobom, które chcą dołączyć do szkoły jako pracownicy.',
}: SchoolCodeDisplayProps) => {
    const [isCopied, setIsCopied] = useState(false);

    useEffect(() => {
        if (!isCopied) return;

        const timeout = setTimeout(() => {
            setIsCopied(false);
        }, 2000);

        return () => clearTimeout(timeout);
    }, [isCopied]);

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(schoolCode);
            setIsCopied(true);
        } catch (error) {
            console.error('Nie udało się skopiować kodu szkoły:', error);
        }
    };

    const copyButtonLabel = isCopied
        ? 'Kod został skopiowany'
        : 'Skopiuj kod szkoły';

    return (
        <Card className="space-y-3 p-5">
            <IconText
                icon={UserPlus}
                iconClassName="size-4 text-muted-foreground"
                className="text-muted-foreground text-sm font-bold"
            >
                <span>Kod szkoły do dołączenia</span>
            </IconText>

            <div className="flex items-center gap-3 overflow-x-auto">
                <div className="bg-muted flex-1 rounded-xl px-5 py-1 text-center">
                    <code className="text-xl font-bold tracking-widest">
                        {schoolCode}
                    </code>
                </div>

                <Button
                    variant="outline"
                    size="circle"
                    className="shrink-0"
                    onClick={handleCopy}
                    aria-label={copyButtonLabel}
                    title={copyButtonLabel}
                    type="button"
                >
                    {isCopied ? (
                        <Check
                            className="size-5 shrink-0 text-success-text"
                            aria-hidden="true"
                        />
                    ) : (
                        <Copy className="size-5 shrink-0" aria-hidden="true" />
                    )}
                </Button>
            </div>

            <p className="text-muted-foreground text-xs">{description}</p>
        </Card>
    );
};
