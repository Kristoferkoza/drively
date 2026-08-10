'use client';

import { useId, useState, useTransition } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';

import { CheckboxFormField } from '@/components/form-fields';
import { Form } from '@/components/ui/form';

import {
    userProfileFormSchema,
    type UserProfile,
    type UserProfileFormInput,
    type UserProfileInput,
} from '../lib/schemas';
import { ProfileEditableFields } from './ProfileEditableFields';
import { ProfilePersonalHeader } from './ProfilePersonalHeader';
import { ProfileReadOnlyFields } from './ProfileReadOnlyFields';

interface ProfilePersonalTabProps {
    initialProfile: UserProfile;
    onSave: (next: UserProfileInput) => Promise<UserProfile>;
}

const toFormValues = (profile: UserProfile): UserProfileFormInput => ({
    uuid: profile.uuid,
    firstName: profile.firstName,
    lastName: profile.lastName,
    email: profile.email,
    birthDate: profile.birthDate,
    phone: profile.phone,
    confirmAccuracy: false,
});

const toProfileInput = (profile: UserProfileInput): UserProfileInput => ({
    uuid: profile.uuid,
    firstName: profile.firstName,
    lastName: profile.lastName,
    email: profile.email,
    birthDate: profile.birthDate,
    phone: profile.phone,
});

export const ProfilePersonalTab = ({
    initialProfile,
    onSave,
}: ProfilePersonalTabProps) => {
    const id = useId();

    const [isEditing, setIsEditing] = useState(false);
    const [isPending, startTransition] = useTransition();
    const [profile, setProfile] = useState<UserProfile>(initialProfile);

    const form = useForm<UserProfileFormInput, unknown, UserProfileInput>({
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

            <Form {...form}>
                <form
                    method="post"
                    id={formId}
                    onSubmit={handleSubmit}
                    className="space-y-6"
                    aria-busy={disabled}
                    noValidate
                >
                    <input type="hidden" {...form.register('uuid')} />
                    <input type="hidden" {...form.register('email')} />

                    <fieldset
                        disabled={disabled}
                        className="grid gap-4 sm:grid-cols-2"
                    >
                        {isEditing ? (
                            <ProfileEditableFields
                                control={form.control}
                                idPrefix={id}
                                email={profile.email}
                            />
                        ) : (
                            <ProfileReadOnlyFields
                                idPrefix={id}
                                profile={profile}
                            />
                        )}
                    </fieldset>

                    {isEditing && (
                        <CheckboxFormField
                            control={form.control}
                            name="confirmAccuracy"
                            label="Potwierdzam, że podane informacje są prawdziwe i aktualne."
                            description="Bez tego potwierdzenia nie można zapisać zmian."
                            disabled={disabled}
                            submitValue={false}
                        />
                    )}
                </form>
            </Form>
        </section>
    );
};
