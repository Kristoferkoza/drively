'use client';

import { useState, type ReactNode } from 'react';
import Image from 'next/image';

import { ImageIcon } from 'lucide-react';

import { Heading } from '@/components/Heading';
import { SchoolLogo } from '@/components/SchoolLogo';
import { ImageUploadControl } from '@/components/image-upload/ImageUploadControl';
import {
    schoolCoverUploadConfig,
    schoolLogoUploadConfig,
} from '@/components/image-upload/image-upload-config';
import { Card, CardContent } from '@/components/ui/card';

import { cn } from '@/lib/cn';
import { isModuleEnabled } from '@/lib/feature-flags';
import { resolveMediaUrl } from '@/lib/media-url';

import { ReadOnlyNotice } from '../../../shared/components/ReadOnlyNotice';
import { getSettingsReadOnlyNotice } from '../../../shared/lib/empty-states';
import {
    deleteSchoolCoverImageAction,
    deleteSchoolLogoAction,
    uploadSchoolCoverImageAction,
    uploadSchoolLogoAction,
} from '../../lib/settings/actions';
import type { SchoolSettingsData } from '../../lib/settings/schemas';

// The search and the public profile are the only places these images show, and
// the pilot has neither, so the copy does not send the school looking there.
const isPublished = isModuleEnabled('marketplace');

interface SchoolMediaSettingsSectionProps {
    schoolSlug: string;
    settings: SchoolSettingsData;
    canEdit: boolean;
}

export const SchoolMediaSettingsSection = ({
    schoolSlug,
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

    // The upload limit is not set here: ImageUploadControl already reports it
    // through onUploadLimitChange on every success and error path, so doing it
    // again set the same state twice.
    const handleCoverUploaded = (imageUrl: string) =>
        setCoverImageUrl(imageUrl);
    const handleCoverDeleted = () => setCoverImageUrl('');
    const handleLogoUploaded = (imageUrl: string) => setLogoUrl(imageUrl);
    const handleLogoDeleted = () => setLogoUrl('');

    return (
        <Card>
            <CardContent className="space-y-6">
                <ReadOnlyNotice notice={getSettingsReadOnlyNotice(canEdit)} />

                <SchoolMediaPreview
                    schoolName={settings.name}
                    coverImageUrl={coverImageUrl}
                    logoUrl={logoUrl}
                />

                <div className="grid gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(18rem,0.85fr)]">
                    <MediaUploadPanel
                        title="Zdjęcie w tle"
                        description={
                            isPublished
                                ? 'Używane jako szeroki kadr w wyszukiwarce i na publicznym profilu szkoły. Najlepiej sprawdzi się zdjęcie placu, sali lub samochodu w proporcji 16:9.'
                                : 'Szeroki kadr karty szkoły. Najlepiej sprawdzi się zdjęcie placu, sali lub samochodu w proporcji 16:9.'
                        }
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
                                deleteConfirmTitle: 'Usunąć zdjęcie w tle?',
                                dialogTitle: 'Dopasuj zdjęcie w tle szkoły',
                                saveButton: 'Zapisz zdjęcie',
                                emptyPreview: 'Brak zdjęcia w tle',
                            }}
                            uploadAction={(formData) =>
                                uploadSchoolCoverImageAction(
                                    schoolSlug,
                                    formData,
                                )
                            }
                            deleteAction={
                                coverImageUrl
                                    ? () =>
                                          deleteSchoolCoverImageAction(
                                              schoolSlug,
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
                        description={
                            isPublished
                                ? 'Kwadratowy znak szkoły pokazywany przy nazwie w wyszukiwarce i profilu publicznym. Jeśli nie dodasz logo, aplikacja pokaże inicjały szkoły.'
                                : 'Kwadratowy znak szkoły pokazywany przy jej nazwie. Jeśli nie dodasz logo, w jego miejscu pojawią się inicjały szkoły.'
                        }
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
                                deleteConfirmTitle: 'Usunąć logo szkoły?',
                                dialogTitle: 'Dopasuj logo szkoły',
                                saveButton: 'Zapisz logo',
                                emptyPreview: 'Brak logo szkoły',
                            }}
                            uploadAction={(formData) =>
                                uploadSchoolLogoAction(schoolSlug, formData)
                            }
                            deleteAction={
                                logoUrl
                                    ? () => deleteSchoolLogoAction(schoolSlug)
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
        <section className="border-border space-y-4 rounded-md border p-4">
            <div className="space-y-1">
                <Heading level={3}>{title}</Heading>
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
                <Heading level={3} id="school-media-preview-title">
                    Podgląd w aplikacji
                </Heading>
                <p className="text-muted-foreground text-sm">
                    Tak media będą odbierane w karcie szkoły: zdjęcie buduje
                    tło, a logo pomaga szybko rozpoznać szkołę przy nazwie.
                </p>
            </div>

            <div className="border-border bg-card max-w-xl overflow-hidden rounded-md border">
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
                            {isPublished
                                ? 'Podgląd karty w wyszukiwarce i profilu publicznym.'
                                : 'Na razie obrazy widać tylko w tym podglądzie.'}
                        </p>
                    </div>
                </div>
            </div>
        </section>
    );
};
