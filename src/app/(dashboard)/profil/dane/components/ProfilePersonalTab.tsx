'use client';

import { useId, useState, useTransition } from 'react';

import { Camera, Check, Pencil, X } from 'lucide-react';
import { toast } from 'sonner';
import type z from 'zod';

import { UserAvatar } from '@/components/UserAvatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import { updateAvatarMock, updateUserProfileMock } from '../lib/mock-api';
import { userProfileSchema } from '../lib/schemas';
import type { UserProfile } from '../lib/schemas';

type UserProfileInput = z.input<typeof userProfileSchema>;

type ProfilePersonalTabProps = {
    /**
     * Profile data should be fetched in the page (Server Component) and passed here.
     */
    initialProfile: UserProfile;

    /**
     * Integration point for backend (PATCH/PUT or server action).
     * Accepts schema input (no fullName, includes uuid).
     */
    onSave?: (next: UserProfileInput) => Promise<UserProfile>;

    /**
     * Integration point for avatar upload.
     */
    onAvatarChange?: () => Promise<string>;
};

const toDraft = (p: UserProfile): UserProfileInput => ({
    uuid: p.uuid,
    firstName: p.firstName,
    lastName: p.lastName,
    email: p.email,
    phone: p.phone,
    avatarUrl: p.avatarUrl,
});

export function ProfilePersonalTab({
    initialProfile,
    onSave = updateUserProfileMock,
    onAvatarChange = updateAvatarMock,
}: ProfilePersonalTabProps) {
    const id = useId();

    const [isEditing, setIsEditing] = useState(false);
    const [isPending, startTransition] = useTransition();

    const [profile, setProfile] = useState<UserProfile>(initialProfile);
    const [draft, setDraft] = useState<UserProfileInput>(
        toDraft(initialProfile),
    );

    const titleId = `${id}-profile-personal-title`;
    const emailHelpId = `${id}-email-help`;

    const disabled = isPending;

    const beginEdit = () => {
        setDraft(toDraft(profile));
        setIsEditing(true);
    };

    const cancelEdit = () => {
        setDraft(toDraft(profile));
        setIsEditing(false);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        // uuid is immutable: force it from the current profile regardless of draft state.
        const payload: UserProfileInput = { ...draft, uuid: profile.uuid };

        // Validate locally to give fast feedback (server will validate too).
        const parsed = userProfileSchema.safeParse(payload);
        if (!parsed.success) {
            toast.error('Popraw błędy w formularzu');
            return;
        }

        startTransition(() => {
            onSave(payload)
                .then((saved) => {
                    setProfile(saved);
                    setDraft(toDraft(saved));
                    setIsEditing(false);
                    toast.success('Dane zostały zapisane');
                })
                .catch(() => toast.error('Nie udało się zapisać danych'));
        });
    };

    const handleAvatarClick = () => {
        startTransition(() => {
            onAvatarChange()
                .then((newUrl) => {
                    // Keep draft in sync during edit mode.
                    setDraft((p) => ({
                        ...p,
                        avatarUrl: newUrl,
                        uuid: profile.uuid,
                    }));

                    // Update profile while preserving computed fullName.
                    setProfile((p) => ({ ...p, avatarUrl: newUrl }));

                    toast.success('Zaktualizowano zdjęcie profilowe (mock)');
                })
                .catch(() =>
                    toast.error('Nie udało się zaktualizować zdjęcia'),
                );
        });
    };

    return (
        <section aria-labelledby={titleId} className="space-y-6">
            <header className="flex items-start justify-between gap-4">
                <div>
                    <h2
                        id={titleId}
                        className="text-lg leading-tight font-semibold"
                    >
                        Dane osobowe
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        Twoje podstawowe informacje kontaktowe
                    </p>
                </div>

                {!isEditing ? (
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={beginEdit}
                        disabled={disabled}
                        className="gap-2"
                    >
                        <Pencil
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                        Edytuj
                    </Button>
                ) : (
                    <div className="flex gap-2">
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={cancelEdit}
                            disabled={disabled}
                            className="gap-2"
                        >
                            <X className="size-4 shrink-0" aria-hidden="true" />
                            Anuluj
                        </Button>
                        <Button
                            type="submit"
                            form={`${id}-profile-form`}
                            size="sm"
                            disabled={disabled}
                            className="gap-2"
                        >
                            <Check
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            Zapisz
                        </Button>
                    </div>
                )}
            </header>

            <div className="flex items-center gap-4">
                <div className="relative">
                    <UserAvatar
                        avatarUrl={profile.avatarUrl}
                        fullName={profile.fullName}
                        className="border-border size-20 border-2"
                        fallbackClassName="bg-primary/10 text-primary text-xl font-bold"
                    />

                    {isEditing && (
                        <Button
                            type="button"
                            size="circle"
                            onClick={handleAvatarClick}
                            disabled={disabled}
                            className="absolute right-0 bottom-0 size-8 shadow-md"
                            aria-label="Zmień zdjęcie profilowe"
                        >
                            <Camera
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                        </Button>
                    )}
                </div>

                <div className="min-w-0">
                    <p className="text-foreground truncate font-semibold">
                        {profile.fullName}
                    </p>
                    <p className="text-muted-foreground truncate text-sm">
                        {profile.email}
                    </p>
                </div>
            </div>

            <form
                id={`${id}-profile-form`}
                onSubmit={handleSubmit}
                className="space-y-6"
                aria-busy={disabled}
            >
                <fieldset
                    disabled={disabled}
                    className="grid gap-4 sm:grid-cols-2"
                >
                    <div className="space-y-2">
                        <Label htmlFor={`${id}-firstName`}>Imię</Label>
                        {isEditing ? (
                            <Input
                                id={`${id}-firstName`}
                                value={draft.firstName}
                                onChange={(e) =>
                                    setDraft((p) => ({
                                        ...(p as UserProfileInput),
                                        firstName: e.target.value,
                                    }))
                                }
                                autoComplete="given-name"
                            />
                        ) : (
                            <div className="bg-muted text-foreground rounded-lg px-3 py-2 text-sm">
                                {profile.firstName || '—'}
                            </div>
                        )}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor={`${id}-lastName`}>Nazwisko</Label>
                        {isEditing ? (
                            <Input
                                id={`${id}-lastName`}
                                value={draft.lastName}
                                onChange={(e) =>
                                    setDraft((p) => ({
                                        ...(p as UserProfileInput),
                                        lastName: e.target.value,
                                    }))
                                }
                                autoComplete="family-name"
                            />
                        ) : (
                            <div className="bg-muted text-foreground rounded-lg px-3 py-2 text-sm">
                                {profile.lastName || '—'}
                            </div>
                        )}
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor={`${id}-email`}>Adres e-mail</Label>

                        {isEditing ? (
                            <Input
                                id={`${id}-email`}
                                value={draft.email}
                                onChange={(e) =>
                                    setDraft((p) => ({
                                        ...(p as UserProfileInput),
                                        email: e.target.value,
                                    }))
                                }
                                autoComplete="email"
                                inputMode="email"
                            />
                        ) : (
                            <div
                                aria-describedby={emailHelpId}
                                className="bg-muted text-muted-foreground rounded-lg px-3 py-2 text-sm"
                            >
                                {profile.email || '—'}
                            </div>
                        )}
                        <p
                            id={emailHelpId}
                            className="text-muted-foreground text-xs"
                        >
                            Zmiana wymaga weryfikacji
                        </p>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor={`${id}-phone`}>Numer telefonu</Label>
                        {isEditing ? (
                            <Input
                                id={`${id}-phone`}
                                value={draft.phone}
                                onChange={(e) =>
                                    setDraft((p) => ({
                                        ...(p as UserProfileInput),
                                        phone: e.target.value,
                                    }))
                                }
                                autoComplete="tel"
                                inputMode="tel"
                            />
                        ) : (
                            <div className="bg-muted text-foreground rounded-lg px-3 py-2 text-sm">
                                {profile.phone || '—'}
                            </div>
                        )}
                    </div>
                </fieldset>
            </form>
        </section>
    );
}
