'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { ExternalLink, ScrollText } from 'lucide-react';

import { ErrorBox } from '@/components/ErrorBox';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

import { formatDate } from '@/lib/formatters/date';
import { dashboardRoutes } from '@/lib/routes';
import { onlyItem } from '@/utils/only-item';

import { LogoutButton } from '../../wyloguj/components/LogoutButton';
import { acceptLegalDocumentsAction } from '../actions';
import type { PendingLegalDocument } from '../lib/documents';

interface LegalReconsentCardProps {
    documents: PendingLegalDocument[];
}

export const LegalReconsentCard = ({ documents }: LegalReconsentCardProps) => {
    const router = useRouter();
    const [accepted, setAccepted] = useState<string[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [pending, startTransition] = useTransition();
    const onlyDocument = onlyItem(documents);

    const everythingAccepted = documents.every((document) =>
        accepted.includes(document.key),
    );

    const toggle = (key: string, checked: boolean) => {
        setAccepted((current) =>
            checked
                ? [...current, key]
                : current.filter((accepted) => accepted !== key),
        );
    };

    const handleSubmit = () => {
        setError(null);
        startTransition(async () => {
            const result = await acceptLegalDocumentsAction(
                documents.map((document) => document.key),
            );

            if (!result.success) {
                setError(result.message ?? 'Nie udało się zapisać zgody.');
                return;
            }

            router.replace(dashboardRoutes.home.format());
            router.refresh();
        });
    };

    return (
        <Card marker>
            <CardHeader>
                {/* The card is the whole screen: no page title sits above it,
                    so its title is the h1. */}
                <CardTitle as="h1">
                    <ScrollText className="size-5" aria-hidden="true" />
                    {onlyDocument
                        ? `Zmieniliśmy ${onlyDocument.accusativeTitle}`
                        : 'Zmieniliśmy nasze dokumenty'}
                </CardTitle>
                <CardDescription>
                    Przeczytaj i zaakceptuj, żeby dalej korzystać z konta.
                    Zapisujemy, którą wersję przyjmujesz.
                </CardDescription>
            </CardHeader>

            <CardContent className="space-y-4">
                {documents.map((document) => (
                    <div className="space-y-2" key={document.key}>
                        <div className="flex items-start gap-2">
                            <Checkbox
                                aria-describedby={`${document.key}-wersja`}
                                checked={accepted.includes(document.key)}
                                id={document.key}
                                onCheckedChange={(checked) =>
                                    toggle(document.key, checked === true)
                                }
                            />
                            <Label
                                className="items-start leading-snug max-sm:min-h-11"
                                htmlFor={document.key}
                            >
                                Akceptuję {document.accusativeTitle} w wersji{' '}
                                {document.version}
                            </Label>
                        </div>

                        <p
                            className="text-muted-foreground text-xs"
                            id={`${document.key}-wersja`}
                        >
                            Aktualizacja z dnia {formatDate(document.updatedAt)}
                            .
                        </p>

                        <Button asChild icon={ExternalLink} variant="link">
                            <Link href={document.href} target="_blank">
                                Przeczytaj {document.accusativeTitle}
                            </Link>
                        </Button>
                    </div>
                ))}

                {error && <ErrorBox>{error}</ErrorBox>}

                <Button
                    className="w-full"
                    disabled={!everythingAccepted || pending}
                    onClick={handleSubmit}
                >
                    {pending
                        ? 'Zapisywanie...'
                        : 'Akceptuję i przechodzę dalej'}
                </Button>

                {/* Declining is a way out too: the backend lets a gated session sign out. */}
                <LogoutButton className="w-full" variant="ghost" />
            </CardContent>
        </Card>
    );
};
