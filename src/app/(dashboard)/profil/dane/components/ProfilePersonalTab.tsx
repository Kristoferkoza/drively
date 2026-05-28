'use client';

import { useId, useState, useTransition } from 'react';

import { toast } from 'sonner';
import type z from 'zod';

import { DatePicker } from '@/components/date-picker';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

import { cn } from '@/lib/cn';

import { userProfileSchema } from '../lib/schemas';
import type { UserProfile } from '../lib/schemas';
import { EditableTextField } from './EditableTextField';
import { ProfileAvatarSection } from './ProfileAvatarSection';
import { ProfilePersonalHeader } from './ProfilePersonalHeader';

type UserProfileInput = z.input<typeof userProfileSchema>;

interface ProfilePersonalTabProps {
    initialProfile: UserProfile;
    onSave: (next: UserProfileInput) => Promise<UserProfile>;
    onAvatarChange?: () => Promise<string>;
}

const toDraft = (p: UserProfile): UserProfileInput => ({
    uuid: p.uuid,
    firstName: p.firstName,
    lastName: p.lastName,
    email: p.email,
    birthDate: p.birthDate,
    phone: p.phone,
    avatarUrl: p.avatarUrl,
});

export const ProfilePersonalTab = ({
    initialProfile,
    onSave,
    onAvatarChange,
}: ProfilePersonalTabProps) => {
    const id = useId();

    const [isEditing, setIsEditing] = useState(false);
    const [isPending, startTransition] = useTransition();

    const [profile, setProfile] = useState<UserProfile>(initialProfile);
    const [draft, setDraft] = useState<UserProfileInput>(
        toDraft(initialProfile),
    );
    const [confirmAccuracy, setConfirmAccuracy] = useState(false);

    const titleId = `${id}-profile-personal-title`;
    const formId = `${id}-profile-form`;

    const disabled = isPending;

    const beginEdit = () => {
        setDraft(toDraft(profile));
        setConfirmAccuracy(false);
        setIsEditing(true);
    };

    const cancelEdit = () => {
        setDraft(toDraft(profile));
        setConfirmAccuracy(false);
        setIsEditing(false);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();

        if (!confirmAccuracy) {
            toast.error('Musisz potwierdzić prawdziwość danych');
            return;
        }

        // uuid is immutable...
        const payload: UserProfileInput = { ...draft, uuid: profile.uuid };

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
                    setConfirmAccuracy(false);
                    toast.success('Dane zostały zapisane');
                })
                .catch(() => toast.error('Nie udało się zapisać danych'));
        });
    };

    const handleAvatarClick = () => {
        if (!onAvatarChange) return;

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

                    toast.success('Zaktualizowano zdjęcie profilowe');
                })
                .catch(() =>
                    toast.error('Nie udało się zaktualizować zdjęcia'),
                );
        });
    };

    return (
        <section aria-labelledby={titleId} className="space-y-6">
            <ProfilePersonalHeader
                titleId={titleId}
                formId={formId}
                isEditing={isEditing}
                disabled={disabled}
                onBeginEdit={beginEdit}
                onCancelEdit={cancelEdit}
            />

            <ProfileAvatarSection
                fullName={profile.fullName}
                email={profile.email}
                avatarUrl={profile.avatarUrl}
                isEditing={isEditing}
                disabled={disabled}
                onAvatarChange={onAvatarChange ? handleAvatarClick : undefined}
            />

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
                    <EditableTextField
                        id={`${id}-firstName`}
                        label="Imię"
                        isEditing={isEditing}
                        value={draft.firstName}
                        displayValue={profile.firstName}
                        onValueChange={(next) =>
                            setDraft((p) => ({ ...p, firstName: next }))
                        }
                        autoComplete="given-name"
                    />

                    <EditableTextField
                        id={`${id}-lastName`}
                        label="Nazwisko"
                        isEditing={isEditing}
                        value={draft.lastName}
                        displayValue={profile.lastName}
                        onValueChange={(next) =>
                            setDraft((p) => ({ ...p, lastName: next }))
                        }
                        autoComplete="family-name"
                    />

                    <EditableTextField
                        id={`${id}-email`}
                        label="Adres e-mail"
                        isEditing={false}
                        value={draft.email}
                        displayValue={profile.email}
                        onValueChange={(next) =>
                            setDraft((p) => ({ ...p, email: next }))
                        }
                        autoComplete="email"
                        inputMode="email"
                        helpText="Zmiana adresu e-mail będzie dostępna po dodaniu weryfikacji"
                        displayClassName="text-muted-foreground"
                    />

                    <div className="space-y-2">
                        <Label htmlFor={`${id}-birthDate`}>
                            Data urodzenia
                        </Label>

                        {isEditing ? (
                            <DatePicker
                                id={`${id}-birthDate`}
                                value={draft.birthDate}
                                onValueChange={(next) =>
                                    setDraft((p) => ({ ...p, birthDate: next }))
                                }
                                placeholder="Wybierz datę urodzenia"
                            />
                        ) : (
                            <div
                                className={cn(
                                    'bg-muted text-foreground rounded-md px-4 py-3',
                                    !profile.birthDate &&
                                        'text-muted-foreground',
                                )}
                            >
                                {profile.birthDate || '—'}
                            </div>
                        )}
                    </div>

                    <EditableTextField
                        id={`${id}-phone`}
                        label="Numer telefonu"
                        isEditing={isEditing}
                        value={draft.phone}
                        displayValue={profile.phone}
                        onValueChange={(next) =>
                            setDraft((p) => ({ ...p, phone: next }))
                        }
                        autoComplete="tel"
                        inputMode="tel"
                    />
                </fieldset>
                {isEditing && (
                    <div className="space-y-2">
                        <div className="flex items-center gap-3">
                            <Checkbox
                                id={`${id}-confirm-accuracy`}
                                checked={confirmAccuracy}
                                onCheckedChange={(v) =>
                                    setConfirmAccuracy(v === true)
                                }
                                disabled={disabled}
                            />
                            <div>
                                <label
                                    htmlFor={`${id}-confirm-accuracy`}
                                    className="text-sm font-bold"
                                >
                                    Potwierdzam, że podane informacje są
                                    prawdziwe i aktualne.
                                </label>
                                <p className="text-muted-foreground text-xs">
                                    Bez tego potwierdzenia nie można zapisać
                                    zmian.
                                </p>
                            </div>
                        </div>
                    </div>
                )}
            </form>
        </section>
    );
};
