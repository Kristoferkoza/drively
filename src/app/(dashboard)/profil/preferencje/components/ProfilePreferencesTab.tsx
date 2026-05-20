'use client';

import { useMemo, useState } from 'react';

import { toast } from 'sonner';

import { safeGet } from '@/utils/safeGet';

import { updateNotificationPreferencesAction } from '../lib/actions';
import {
    notificationPreferencesSchema,
    type NotificationPreferences,
} from '../lib/schemas';
import { PreferencesChannelsCard } from './PreferencesChannelsCard';
import { PreferencesTypesCard } from './PreferencesTypesCard';
import { PreferencesUiCard } from './PreferencesUiCard';

export const ProfilePreferencesTab = ({
    initialData,
}: {
    initialData: NotificationPreferences;
}) => {
    const initial = useMemo(
        () => notificationPreferencesSchema.parse(initialData),
        [initialData],
    );

    const [prefs, setPrefs] = useState(initial);
    const [pendingKey, setPendingKey] = useState<string | null>(null);

    const toggle = async (key: keyof NotificationPreferences) => {
        const next = { ...prefs, [key]: !safeGet(prefs, key) };

        setPrefs(next);
        setPendingKey(String(key));

        try {
            const saved = await updateNotificationPreferencesAction(next);
            setPrefs(saved);
            toast.success('Preferencje zostały zapisane');
        } catch {
            setPrefs(prefs);
            toast.error('Nie udało się zapisać preferencji');
        } finally {
            setPendingKey(null);
        }
    };

    return (
        <div className="space-y-4">
            <PreferencesChannelsCard
                prefs={prefs}
                onToggle={toggle}
                pendingKey={pendingKey}
            />
            <PreferencesTypesCard
                prefs={prefs}
                onToggle={toggle}
                pendingKey={pendingKey}
            />
            <PreferencesUiCard
                prefs={prefs}
                onToggle={toggle}
                pendingKey={pendingKey}
            />
        </div>
    );
};
