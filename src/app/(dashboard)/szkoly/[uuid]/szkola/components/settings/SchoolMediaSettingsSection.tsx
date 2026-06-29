'use client';

import { useState, type ReactNode } from 'react';
import Image from 'next/image';

import { ImageIcon } from 'lucide-react';

import { SchoolLogo } from '@/components/SchoolLogo';
import { ImageUploadControl } from '@/components/image-upload/ImageUploadControl';
import {
    schoolCoverUploadConfig,
    schoolLogoUploadConfig,
} from '@/components/image-upload/imageUploadConfig';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { cn } from '@/lib/cn';
import type { MediaUploadLimit } from '@/lib/media-upload-limits';
import { resolveMediaUrl } from '@/lib/media-url';

import {
    deleteSchoolCoverImageAction,
    deleteSchoolLogoAction,
    uploadSchoolCoverImageAction,
    uploadSchoolLogoAction,
} from '../../lib/settings/actions';
import type { SchoolSettingsData } from '../../lib/settings/schemas';
import { SettingsFormNotice } from './SettingsFormNotice';

interface SchoolMediaSettingsSectionProps {
    schoolUuid: string;
    settings: SchoolSettingsData;
    canEdit: boolean;
}

export const SchoolMediaSettingsSection = ({
    schoolUuid,
    settings,
    canEdit,
}: SchoolMediaSettingsSectionProps) => {
    const [coverImageUrl, setCoverImageUrl] = useState(settings.imageUrl);
    const [logoUrl, setLogoUrl] = useState(settings.logoUrl);
    const [coverUploadLimit, setCoverUploadLimit] = useState(
        settings.mediaLimits.coverImage,
    );
    const [logoUploadLimit, setLogoUploadLimit] = useState(
        settings.mediaLimits.logo,
    );
    const disabled = !canEdit;

    const handleCoverUploaded = (
        imageUrl: string,
        uploadLimit?: MediaUploadLimit,
    ) => {
        setCoverImageUrl(imageUrl);
        if (uploadLimit) setCoverUploadLimit(uploadLimit);
    };

    const handleCoverDeleted = (uploadLimit?: MediaUploadLimit) => {
        setCoverImageUrl('');
        if (uploadLimit) setCoverUploadLimit(uploadLimit);
    };

    const handleLogoUploaded = (
        imageUrl: string,
        uploadLimit?: MediaUploadLimit,
    ) => {
        setLogoUrl(imageUrl);
        if (uploadLimit) setLogoUploadLimit(uploadLimit);
    };

    const handleLogoDeleted = (uploadLimit?: MediaUploadLimit) => {
        setLogoUrl('');
        if (uploadLimit) setLogoUploadLimit(uploadLimit);
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>Media szkoły</CardTitle>
                <CardDescription>
                    Zarządzaj zdjęciem w tle i logo widocznymi w wyszukiwarce
                    oraz na publicznym profilu szkoły. Każdy typ obrazu można
                    zmienić raz na 12 godzin.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <SettingsFormNotice canEdit={canEdit} />

                <SchoolMediaPreview
                    schoolName={settings.name}
                    coverImageUrl={coverImageUrl}
                    logoUrl={logoUrl}
                />

                <div className="grid gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(18rem,0.85fr)]">
                    <MediaUploadPanel
                        title="Zdjęcie w tle"
                        description="Używane jako szeroki kadr w wyszukiwarce i na publicznym profilu szkoły. Najlepiej sprawdzi się zdjęcie placu, sali lub samochodu w proporcji 16:9."
                    >
                        <ImageUploadControl
                            config={schoolCoverUploadConfig}
                            currentUrl={coverImageUrl}
                            previewAlt={`Zdjęcie szkoły ${settings.name}`}
                            shape="wide"
                            disabled={disabled}
                            uploadLimit={coverUploadLimit}
                            labels={{
                                deleteButton: 'Usuń zdjęcie w tle',
                                dialogTitle: 'Dopasuj zdjęcie w tle szkoły',
                                saveButton: 'Zapisz zdjęcie',
                                emptyPreview: 'Brak zdjęcia w tle',
                            }}
                            uploadAction={(formData) =>
                                uploadSchoolCoverImageAction(
                                    schoolUuid,
                                    formData,
                                )
                            }
                            deleteAction={
                                coverImageUrl
                                    ? () =>
                                          deleteSchoolCoverImageAction(
                                              schoolUuid,
                                          )
                                    : undefined
                            }
                            onUploaded={handleCoverUploaded}
                            onDeleted={handleCoverDeleted}
                            onUploadLimitChange={setCoverUploadLimit}
                        />
                    </MediaUploadPanel>

                    <MediaUploadPanel
                        title="Logo"
                        description="Kwadratowy znak szkoły pokazywany przy nazwie w wyszukiwarce i profilu publicznym. Jeśli nie dodasz logo, aplikacja pokaże inicjały szkoły."
                    >
                        <ImageUploadControl
                            config={schoolLogoUploadConfig}
                            currentUrl={logoUrl}
                            previewAlt={`Logo szkoły ${settings.name}`}
                            shape="square"
                            disabled={disabled}
                            uploadLimit={logoUploadLimit}
                            labels={{
                                deleteButton: 'Usuń logo',
                                dialogTitle: 'Dopasuj logo szkoły',
                                saveButton: 'Zapisz logo',
                                emptyPreview: 'Brak logo szkoły',
                            }}
                            uploadAction={(formData) =>
                                uploadSchoolLogoAction(schoolUuid, formData)
                            }
                            deleteAction={
                                logoUrl
                                    ? () => deleteSchoolLogoAction(schoolUuid)
                                    : undefined
                            }
                            onUploaded={handleLogoUploaded}
                            onDeleted={handleLogoDeleted}
                            onUploadLimitChange={setLogoUploadLimit}
                        />
                    </MediaUploadPanel>
                </div>
            </CardContent>
        </Card>
    );
};

interface MediaUploadPanelProps {
    title: string;
    description: string;
    children: ReactNode;
}

const MediaUploadPanel = ({
    title,
    description,
    children,
}: MediaUploadPanelProps) => {
    return (
        <section className="border-border bg-muted/20 space-y-4 rounded-2xl border p-4">
            <div className="space-y-1">
                <h3 className="font-bold">{title}</h3>
                <p className="text-muted-foreground text-sm">{description}</p>
            </div>
            {children}
        </section>
    );
};

interface SchoolMediaPreviewProps {
    schoolName: string;
    coverImageUrl?: string | null;
    logoUrl?: string | null;
}

const SchoolMediaPreview = ({
    schoolName,
    coverImageUrl,
    logoUrl,
}: SchoolMediaPreviewProps) => {
    const resolvedCoverImageUrl = resolveMediaUrl(coverImageUrl);

    return (
        <section
            className="space-y-3"
            aria-labelledby="school-media-preview-title"
        >
            <div className="space-y-1">
                <h3 id="school-media-preview-title" className="font-bold">
                    Podgląd w aplikacji
                </h3>
                <p className="text-muted-foreground text-sm">
                    Tak media będą odbierane w karcie szkoły: zdjęcie buduje
                    tło, a logo pomaga szybko rozpoznać szkołę przy nazwie.
                </p>
            </div>

            <div className="border-border bg-card max-w-xl overflow-hidden rounded-2xl border shadow-xs">
                <div className="bg-muted relative aspect-video overflow-hidden">
                    {resolvedCoverImageUrl ? (
                        <Image
                            src={resolvedCoverImageUrl}
                            alt={`Podgląd zdjęcia szkoły ${schoolName}`}
                            fill
                            sizes="(max-width: 768px) 100vw, 640px"
                            className="object-cover"
                        />
                    ) : (
                        <div className="text-muted-foreground flex size-full flex-col items-center justify-center gap-2 text-sm">
                            <ImageIcon className="size-8" aria-hidden="true" />
                            <span>Brak zdjęcia w tle</span>
                        </div>
                    )}
                    <div
                        className={cn(
                            'pointer-events-none absolute inset-0',
                            'bg-linear-to-t from-black/45 via-black/10 to-transparent',
                        )}
                        aria-hidden="true"
                    />
                </div>
                <div className="flex items-start gap-3 p-4">
                    <SchoolLogo
                        logoUrl={logoUrl}
                        schoolName={schoolName}
                        className="size-12"
                    />
                    <div className="min-w-0 space-y-1">
                        <p className="truncate font-bold">{schoolName}</p>
                        <p className="text-muted-foreground text-sm">
                            Podgląd karty w wyszukiwarce i profilu publicznym.
                        </p>
                    </div>
                </div>
            </div>
        </section>
    );
};
