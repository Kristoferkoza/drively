'use client';

import { useId, useState, useTransition } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

import {
    CheckboxFormField,
    DatePickerFormField,
    InputFormField,
} from '@/components/form-fields';
import { Form } from '@/components/ui/form';
import { Label } from '@/components/ui/label';

import { cn } from '@/lib/cn';

import {
    userProfileFormSchema,
    type UserProfile,
    type UserProfileFormInput,
    type UserProfileInput,
} from '../lib/schemas';
import { ProfileAvatarSection } from './ProfileAvatarSection';
import { ProfilePersonalHeader } from './ProfilePersonalHeader';

interface ProfilePersonalTabProps {
    initialProfile: UserProfile;
    onSave: (next: UserProfileInput) => Promise<UserProfile>;
    onAvatarChange?: () => Promise<string>;
}

interface ReadOnlyProfileFieldProps {
    id: string;
    label: string;
    value: string;
    emptyValueText?: string;
    helpText?: string;
    displayClassName?: string;
}

const toFormValues = (profile: UserProfile): UserProfileFormInput => ({
    uuid: profile.uuid,
    firstName: profile.firstName,
    lastName: profile.lastName,
    email: profile.email,
    birthDate: profile.birthDate,
    phone: profile.phone,
    avatarUrl: profile.avatarUrl,
    confirmAccuracy: false,
});

const toProfileInput = (profile: UserProfile): UserProfileInput => ({
    uuid: profile.uuid,
    firstName: profile.firstName,
    lastName: profile.lastName,
    email: profile.email,
    birthDate: profile.birthDate,
    phone: profile.phone,
    avatarUrl: profile.avatarUrl,
});

const ReadOnlyProfileField = ({
    id,
    label,
    value,
    emptyValueText = '—',
    helpText,
    displayClassName,
}: ReadOnlyProfileFieldProps) => {
    const describedBy = helpText ? `${id}-help` : undefined;

    return (
        <div className="space-y-2">
            <Label htmlFor={id}>{label}</Label>
            <div
                id={id}
                aria-describedby={describedBy}
                className={cn(
                    'bg-muted text-foreground rounded-md px-4 py-3',
                    !value && 'text-muted-foreground',
                    displayClassName,
                )}
            >
                {value || emptyValueText}
            </div>
            {helpText ? (
                <p id={describedBy} className="text-muted-foreground text-xs">
                    {helpText}
                </p>
            ) : null}
        </div>
    );
};

export const ProfilePersonalTab = ({
    initialProfile,
    onSave,
    onAvatarChange,
}: ProfilePersonalTabProps) => {
    const id = useId();

    const [isEditing, setIsEditing] = useState(false);
    const [isPending, startTransition] = useTransition();
    const [profile, setProfile] = useState<UserProfile>(initialProfile);

    const form = useForm<UserProfileFormInput, unknown, UserProfile>({
        resolver: zodResolver(userProfileFormSchema),
        defaultValues: toFormValues(initialProfile),
    });

    const titleId = `${id}-profile-personal-title`;
    const formId = `${id}-profile-form`;
    const disabled = isPending;

    const beginEdit = () => {
        form.reset(toFormValues(profile));
        setIsEditing(true);
    };

    const cancelEdit = () => {
        form.reset(toFormValues(profile));
        setIsEditing(false);
    };

    const handleSubmit = form.handleSubmit((values) => {
        const payload = toProfileInput({ ...values, uuid: profile.uuid });

        startTransition(() => {
            onSave(payload)
                .then((saved) => {
                    setProfile(saved);
                    form.reset(toFormValues(saved));
                    setIsEditing(false);
                    toast.success('Dane zostały zapisane');
                })
                .catch(() => toast.error('Nie udało się zapisać danych'));
        });
    });

    const handleAvatarClick = () => {
        if (!onAvatarChange) return;

        startTransition(() => {
            onAvatarChange()
                .then((newUrl) => {
                    form.setValue('avatarUrl', newUrl, {
                        shouldDirty: true,
                        shouldValidate: isEditing,
                    });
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

            <Form {...form}>
                <form
                    id={formId}
                    onSubmit={handleSubmit}
                    className="space-y-6"
                    aria-busy={disabled}
                    noValidate
                >
                    <input type="hidden" {...form.register('uuid')} />
                    <input type="hidden" {...form.register('email')} />
                    <input type="hidden" {...form.register('avatarUrl')} />

                    <fieldset
                        disabled={disabled}
                        className="grid gap-4 sm:grid-cols-2"
                    >
                        {isEditing ? (
                            <InputFormField
                                control={form.control}
                                name="firstName"
                                label="Imię"
                                autoComplete="given-name"
                            />
                        ) : (
                            <ReadOnlyProfileField
                                id={`${id}-firstName`}
                                label="Imię"
                                value={profile.firstName}
                            />
                        )}

                        {isEditing ? (
                            <InputFormField
                                control={form.control}
                                name="lastName"
                                label="Nazwisko"
                                autoComplete="family-name"
                            />
                        ) : (
                            <ReadOnlyProfileField
                                id={`${id}-lastName`}
                                label="Nazwisko"
                                value={profile.lastName}
                            />
                        )}

                        <ReadOnlyProfileField
                            id={`${id}-email`}
                            label="Adres e-mail"
                            value={profile.email}
                            helpText="Zmiana adresu e-mail będzie dostępna po dodaniu weryfikacji"
                            displayClassName="text-muted-foreground"
                        />

                        {isEditing ? (
                            <DatePickerFormField
                                control={form.control}
                                name="birthDate"
                                label="Data urodzenia"
                                placeholder="Wybierz datę urodzenia"
                            />
                        ) : (
                            <ReadOnlyProfileField
                                id={`${id}-birthDate`}
                                label="Data urodzenia"
                                value={profile.birthDate}
                            />
                        )}

                        {isEditing ? (
                            <InputFormField
                                control={form.control}
                                name="phone"
                                label="Numer telefonu"
                                autoComplete="tel"
                                inputMode="tel"
                            />
                        ) : (
                            <ReadOnlyProfileField
                                id={`${id}-phone`}
                                label="Numer telefonu"
                                value={profile.phone}
                            />
                        )}
                    </fieldset>

                    {isEditing ? (
                        <CheckboxFormField
                            control={form.control}
                            name="confirmAccuracy"
                            label="Potwierdzam, że podane informacje są prawdziwe i aktualne."
                            description="Bez tego potwierdzenia nie można zapisać zmian."
                            disabled={disabled}
                            submitValue={false}
                        />
                    ) : null}
                </form>
            </Form>
        </section>
    );
};
