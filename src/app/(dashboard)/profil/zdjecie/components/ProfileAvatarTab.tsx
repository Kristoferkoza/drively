'use client';

import { useId, useState } from 'react';

import { ImageIcon } from 'lucide-react';

import { UserAvatar } from '@/components/UserAvatar';
import { ImageUploadControl } from '@/components/image-upload/ImageUploadControl';
import { profileAvatarUploadConfig } from '@/components/image-upload/imageUploadConfig';
import { Badge } from '@/components/ui/badge';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import type { UserProfile } from '../../dane/lib/schemas';

type ProfileAvatarTabProps = {
    initialProfile: UserProfile;
    onAvatarUpload: (formData: FormData) => Promise<string>;
    onAvatarDelete: () => Promise<void>;
};

export const ProfileAvatarTab = ({
    initialProfile,
    onAvatarUpload,
    onAvatarDelete,
}: ProfileAvatarTabProps) => {
    const id = useId();
    const [profile, setProfile] = useState(initialProfile);
    const titleId = `${id}-profile-avatar-title`;

    const handleUploaded = (avatarUrl: string) => {
        setProfile((current) => ({ ...current, avatarUrl }));
    };

    const handleDeleted = () => {
        setProfile((current) => ({ ...current, avatarUrl: '' }));
    };

    return (
        <section aria-labelledby={titleId} className="space-y-6">
            <div className="space-y-1">
                <h2 id={titleId} className="text-xl font-bold tracking-tight">
                    Zdjęcie profilowe
                </h2>
                <p className="text-muted-foreground text-sm">
                    Dodaj zdjęcie, które będzie widoczne w Twoim profilu oraz
                    w miejscach powiązanych z kontem.
                </p>
            </div>

            <Card>
                <CardHeader className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                        <div className="space-y-1">
                            <CardTitle>Aktualny avatar</CardTitle>
                            <CardDescription>
                                Zdjęcie przycinamy do kwadratu 512 × 512 px.
                            </CardDescription>
                        </div>
                        <Badge variant="secondary" className="shrink-0">
                            Limit 12 h
                        </Badge>
                    </div>
                </CardHeader>

                <CardContent className="grid gap-6 lg:grid-cols-[minmax(0,18rem)_minmax(0,1fr)]">
                    <div className="bg-muted/40 flex flex-col items-center rounded-2xl border p-6 text-center">
                        <UserAvatar
                            avatarUrl={profile.avatarUrl}
                            fullName={profile.fullName}
                            className="border-border size-32 border-2 sm:size-36"
                            fallbackClassName="bg-primary/10 text-primary text-3xl font-bold"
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
                        <div className="flex items-start gap-3 rounded-2xl border p-4">
                            <div className="bg-primary/10 text-primary rounded-full p-2">
                                <ImageIcon
                                    className="size-5"
                                    aria-hidden="true"
                                />
                            </div>
                            <div className="space-y-1 text-sm">
                                <p className="font-bold">Wybierz zdjęcie</p>
                                <p className="text-muted-foreground">
                                    Przeciągnij plik do pola poniżej albo
                                    wybierz go z dysku. Po zapisaniu kolejna
                                    zmiana zdjęcia będzie możliwa po 12
                                    godzinach.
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
                                selectButton: 'Zmień zdjęcie profilowe',
                                deleteButton: 'Usuń zdjęcie',
                                dialogTitle: 'Dopasuj zdjęcie profilowe',
                                saveButton: 'Zapisz zdjęcie',
                                emptyPreview: 'Brak zdjęcia profilowego',
                            }}
                            uploadAction={onAvatarUpload}
                            deleteAction={
                                profile.avatarUrl ? onAvatarDelete : undefined
                            }
                            onUploaded={handleUploaded}
                            onDeleted={handleDeleted}
                        />
                    </div>
                </CardContent>
            </Card>
        </section>
    );
};
