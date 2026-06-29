'use client';

import { useState } from 'react';

import type { MediaUploadLimit } from '@/lib/media-upload-limits';

import { ImageUploadControl } from '@/components/image-upload/ImageUploadControl';
import {
    schoolCoverUploadConfig,
    schoolLogoUploadConfig,
} from '@/components/image-upload/imageUploadConfig';

import {
    deleteSchoolCoverImageAction,
    deleteSchoolLogoAction,
    uploadSchoolCoverImageAction,
    uploadSchoolLogoAction,
} from '../../lib/settings/actions';
import type { SchoolSettingsData } from '../../lib/settings/schemas';

interface SchoolMediaSettingsSectionProps {
    schoolUuid: string;
    settings: SchoolSettingsData;
    disabled: boolean;
}

export const SchoolMediaSettingsSection = ({
    schoolUuid,
    settings,
    disabled,
}: SchoolMediaSettingsSectionProps) => {
    const [coverImageUrl, setCoverImageUrl] = useState(settings.imageUrl);
    const [logoUrl, setLogoUrl] = useState(settings.logoUrl);
    const [coverUploadLimit, setCoverUploadLimit] = useState(
        settings.mediaLimits.coverImage,
    );
    const [logoUploadLimit, setLogoUploadLimit] = useState(
        settings.mediaLimits.logo,
    );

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
        <section className="space-y-4" aria-labelledby="school-media-title">
            <div className="space-y-1">
                <h3 id="school-media-title" className="font-bold">
                    Zdjęcia i logo szkoły
                </h3>
                <p className="text-muted-foreground text-sm">
                    Dodaj zdjęcie w tle i logo widoczne w wyszukiwarce oraz na
                    publicznym profilu szkoły. Po zapisie kolejną zmianę tego
                    samego obrazu będzie można wykonać po 12 godzinach.
                </p>
            </div>

            <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(16rem,1fr)]">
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
                        uploadSchoolCoverImageAction(schoolUuid, formData)
                    }
                    deleteAction={
                        coverImageUrl
                            ? () => deleteSchoolCoverImageAction(schoolUuid)
                            : undefined
                    }
                    onUploaded={handleCoverUploaded}
                    onDeleted={handleCoverDeleted}
                    onUploadLimitChange={setCoverUploadLimit}
                />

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
            </div>
        </section>
    );
};
