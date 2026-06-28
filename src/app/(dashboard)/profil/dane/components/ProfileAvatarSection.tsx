'use client';

import { UserAvatar } from '@/components/UserAvatar';
import { ImageUploadControl } from '@/components/image-upload/ImageUploadControl';
import { profileAvatarUploadConfig } from '@/components/image-upload/imageUploadConfig';

type ProfileAvatarSectionProps = {
    fullName: string;
    email: string;
    avatarUrl?: string;
    disabled?: boolean;
    onAvatarUpload: (formData: FormData) => Promise<string>;
    onAvatarDelete: () => Promise<void>;
    onAvatarUpdated: (avatarUrl: string) => void;
};

export const ProfileAvatarSection = ({
    fullName,
    email,
    avatarUrl,
    disabled = false,
    onAvatarUpload,
    onAvatarDelete,
    onAvatarUpdated,
}: ProfileAvatarSectionProps) => {
    const handleDeleted = () => onAvatarUpdated('');

    return (
        <div className="flex flex-col gap-4 rounded-lg border p-4 sm:flex-row sm:items-center">
            <div className="flex items-center gap-4">
                <UserAvatar
                    avatarUrl={avatarUrl}
                    fullName={fullName}
                    className="border-border size-20 border-2"
                    fallbackClassName="bg-primary/10 text-primary text-xl font-bold"
                />

                <div className="min-w-0 flex-1 sm:hidden">
                    <p className="text-foreground truncate font-bold">
                        {fullName}
                    </p>
                    <p className="text-muted-foreground truncate text-sm">
                        {email}
                    </p>
                </div>
            </div>

            <div className="hidden min-w-0 flex-1 sm:block">
                <p className="text-foreground truncate font-bold">{fullName}</p>
                <p className="text-muted-foreground truncate text-sm">
                    {email}
                </p>
            </div>

            <div className="w-full sm:max-w-sm">
                <ImageUploadControl
                    config={profileAvatarUploadConfig}
                    currentUrl={avatarUrl}
                    previewAlt={`Zdjęcie profilowe użytkownika ${fullName}`}
                    shape="square"
                    disabled={disabled}
                    labels={{
                        selectButton: 'Zmień zdjęcie profilowe',
                        deleteButton: 'Usuń zdjęcie',
                        dialogTitle: 'Dopasuj zdjęcie profilowe',
                        saveButton: 'Zapisz zdjęcie',
                        emptyPreview: 'Brak zdjęcia profilowego',
                    }}
                    uploadAction={onAvatarUpload}
                    deleteAction={avatarUrl ? onAvatarDelete : undefined}
                    onUploaded={onAvatarUpdated}
                    onDeleted={handleDeleted}
                />
            </div>
        </div>
    );
};
