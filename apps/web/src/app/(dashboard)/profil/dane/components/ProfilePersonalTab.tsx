'use client';

import { useId, useState } from 'react';

import { CheckboxFormField } from '@/components/form-fields';
import { Card, CardContent } from '@/components/ui/card';
import { Form } from '@/components/ui/form';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';

import { saveUserProfileAction } from '../lib/actions';
import {
    userProfileFormSchema,
    type UserProfile,
    type UserProfileFormInput,
} from '../lib/schemas';
import { ProfileEditableFields } from './ProfileEditableFields';
import { ProfilePersonalHeader } from './ProfilePersonalHeader';
import { ProfileReadOnlyFields } from './ProfileReadOnlyFields';

interface ProfilePersonalTabProps {
    initialProfile: UserProfile;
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

export const ProfilePersonalTab = ({
    initialProfile,
}: ProfilePersonalTabProps) => {
    const id = useId();

    const [isEditing, setIsEditing] = useState(false);
    const [profile, setProfile] = useState<UserProfile>(initialProfile);

    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: saveUserProfileAction,
            schema: userProfileFormSchema,
            defaultFormValues: toFormValues(initialProfile),
        });

    const titleId = `${id}-profile-personal-title`;
    const formId = `${id}-profile-form`;
    const disabled = pending;

    const beginEdit = () => {
        form.reset(toFormValues(profile));
        setIsEditing(true);
    };

    const cancelEdit = () => {
        form.reset(toFormValues(profile));
        setIsEditing(false);
    };

    useFormStateToast(state, {
        onSuccess: ({ profile: saved }) => {
            if (saved) {
                setProfile(saved);
                form.reset(toFormValues(saved));
            }
            setIsEditing(false);
        },
    });

    return (
        <Card marker aria-labelledby={titleId}>
            <ProfilePersonalHeader
                titleId={titleId}
                formId={formId}
                isEditing={isEditing}
                disabled={disabled}
                onBeginEdit={beginEdit}
                onCancelEdit={cancelEdit}
            />

            <CardContent>
                <Form {...form}>
                    <form
                        ref={formRef}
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
            </CardContent>
        </Card>
    );
};
