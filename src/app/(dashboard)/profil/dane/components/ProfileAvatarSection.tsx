'use client';

import { Camera } from 'lucide-react';

import { UserAvatar } from '@/components/UserAvatar';
import { Button } from '@/components/ui/button';

type ProfileAvatarSectionProps = {
    fullName: string;
    email: string;
    avatarUrl?: string;

    isEditing: boolean;
    disabled?: boolean;

    onAvatarChange?: () => void;
};

export const ProfileAvatarSection = ({
    fullName,
    email,
    avatarUrl,
    isEditing,
    disabled = false,
    onAvatarChange,
}: ProfileAvatarSectionProps) => (
    <div className="flex items-center gap-4">
        <div className="relative">
            <UserAvatar
                avatarUrl={avatarUrl}
                fullName={fullName}
                className="border-border size-20 border-2"
                fallbackClassName="bg-primary/10 text-primary text-xl font-bold"
            />

            {isEditing && onAvatarChange && (
                <Button
                    type="button"
                    size="circle"
                    onClick={onAvatarChange}
                    disabled={disabled}
                    className="absolute right-0 bottom-0 size-8 shadow-md"
                    aria-label="Zmień zdjęcie profilowe"
                >
                    <Camera className="size-4 shrink-0" aria-hidden="true" />
                </Button>
            )}
        </div>

        <div className="min-w-0 flex-1">
            <p className="text-foreground truncate font-bold">{fullName}</p>
            <p className="text-muted-foreground truncate text-sm">{email}</p>
        </div>
    </div>
);
