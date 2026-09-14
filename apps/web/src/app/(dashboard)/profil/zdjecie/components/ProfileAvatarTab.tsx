'use client';

import { useId, useState } from 'react';

import { Clock, ImageIcon } from 'lucide-react';

import { Heading } from '@/components/Heading';
import { UserAvatar } from '@/components/UserAvatar';
import { ImageUploadControl } from '@/components/image-upload/ImageUploadControl';
import { profileAvatarUploadConfig } from '@/components/image-upload/image-upload-config';
import { Badge } from '@/components/ui/badge';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import {
    formatMediaUploadAvailability,
    isMediaUploadLocked,
    type MediaUploadLimit,
    type MediaUploadResult,
} from '@/lib/media-upload-limits';

import type { UserProfile } from '../../dane/lib/schemas';

type ProfileAvatarTabProps = {
    initialProfile: UserProfile;
    onAvatarUpload: (formData: FormData) => Promise<MediaUploadResult>;
    onAvatarDelete: () => Promise<MediaUploadLimit | undefined>;
};

export const ProfileAvatarTab = ({
    initialProfile,
    onAvatarUpload,
    onAvatarDelete,
}: ProfileAvatarTabProps) => {
    const id = useId();
    const [profile, setProfile] = useState(initialProfile);
    const [avatarUploadLimit, setAvatarUploadLimit] = useState(
        initialProfile.mediaLimits.avatar,
    );
    const titleId = `${id}-profile-avatar-title`;
    const uploadLocked = isMediaUploadLocked(avatarUploadLimit);
    const uploadAvailableAt = formatMediaUploadAvailability(avatarUploadLimit);
    const uploadLockedDescription = `Kolejna zmiana zdjęcia profilowego będzie możliwa ${
        uploadAvailableAt ?? 'po odnowieniu limitu'
    }.`;
    // The limit is on the badge above and in the dropzone helper text; a third
    // copy in the same card was the screen repeating itself.
    const uploadReadyDescription =
        'Przeciągnij plik do pola poniżej albo wybierz go z dysku.';
    const uploadDescription = uploadLocked
        ? uploadLockedDescription
        : uploadReadyDescription;

    const handleUploaded = (
        avatarUrl: string,
        uploadLimit?: MediaUploadLimit,
    ) => {
        setProfile((current) => ({ ...current, avatarUrl }));
        if (uploadLimit) setAvatarUploadLimit(uploadLimit);
    };

    const handleDeleted = (uploadLimit?: MediaUploadLimit) => {
        setProfile((current) => ({ ...current, avatarUrl: '' }));
        if (uploadLimit) setAvatarUploadLimit(uploadLimit);
    };

    return (
        <section aria-labelledby={titleId} className="space-y-6">
            <div className="space-y-1">
                <Heading level={2} id={titleId}>
                    Zdjęcie profilowe
                </Heading>
                <p className="text-muted-foreground text-sm">
                    Dodaj zdjęcie, które będzie widoczne w Twoim profilu oraz w
                    miejscach powiązanych z kontem.
                </p>
            </div>

            <Card>
                <CardHeader className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                            <CardTitle>Aktualne zdjęcie</CardTitle>
                            <CardDescription>
                                Zdjęcie przycinamy do kwadratu 512 × 512 px.
                            </CardDescription>
                        </div>
                        <Badge
                            variant={uploadLocked ? 'warning' : 'secondary'}
                            className="shrink-0"
                        >
                            {uploadLocked
                                ? 'Limit wykorzystany'
                                : '5 zmian na dobę'}
                        </Badge>
                    </div>
                </CardHeader>

                <CardContent className="grid gap-6 lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
                    <div className="bg-muted/40 flex flex-col items-center rounded-lg border p-6 text-center">
                        <UserAvatar
                            avatarUrl={profile.avatarUrl}
                            fullName={profile.fullName}
                            className="border-border size-32 border-2 sm:size-36"
                            fallbackClassName="bg-primary/10 text-primary-text text-3xl font-bold"
                        />

                        <div className="mt-4 min-w-0 space-y-1">
                            <p className="text-foreground truncate font-bold">
                                {profile.fullName}
                            </p>
                            <p className="text-muted-foreground truncate text-sm">
                                {profile.email}
                            </p>
                        </div>
                    </div>

                    <div className="space-y-4">
                        <div className="flex items-start gap-3 rounded-lg border p-4">
                            <div className="bg-primary/10 text-primary-text rounded-full p-2">
                                {uploadLocked ? (
                                    <Clock
                                        className="size-5"
                                        aria-hidden="true"
                                    />
                                ) : (
                                    <ImageIcon
                                        className="size-5"
                                        aria-hidden="true"
                                    />
                                )}
                            </div>
                            <div className="space-y-1 text-sm">
                                <p className="font-bold">
                                    {uploadLocked
                                        ? 'Limit zmiany jest wykorzystany'
                                        : 'Wybierz zdjęcie'}
                                </p>
                                <p className="text-muted-foreground">
                                    {uploadDescription}
                                </p>
                            </div>
                        </div>

                        <ImageUploadControl
                            config={profileAvatarUploadConfig}
                            currentUrl={profile.avatarUrl}
                            previewAlt={`Zdjęcie profilowe użytkownika ${profile.fullName}`}
                            shape="circle"
                            showPreview={false}
                            labels={{
                                deleteButton: 'Usuń zdjęcie',
                                deleteConfirmTitle: 'Usunąć zdjęcie profilowe?',
                                dialogTitle: 'Dopasuj zdjęcie profilowe',
                                saveButton: 'Zapisz zdjęcie',
                                emptyPreview: 'Brak zdjęcia profilowego',
                            }}
                            uploadLimit={avatarUploadLimit}
                            uploadAction={onAvatarUpload}
                            deleteAction={
                                profile.avatarUrl ? onAvatarDelete : undefined
                            }
                            onUploaded={handleUploaded}
                            onDeleted={handleDeleted}
                            onUploadLimitChange={setAvatarUploadLimit}
                        />
                    </div>
                </CardContent>
            </Card>
        </section>
    );
};
