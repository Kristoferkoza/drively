'use client';

import { useMemo, useState } from 'react';

import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

import { useDashboardNavState } from '@/app/(dashboard)/components/DashboardNavStateProvider';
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

    const router = useRouter();
    const { setNavState } = useDashboardNavState();
    const [prefs, setPrefs] = useState(initial);
    const [pendingKey, setPendingKey] = useState<string | null>(null);

    const toggle = async (key: keyof NotificationPreferences) => {
        const previousPrefs = prefs;
        const next = { ...previousPrefs, [key]: !safeGet(previousPrefs, key) };
        const isLearningSectionToggle = key === 'showLearningSection';

        setPrefs(next);
        setPendingKey(String(key));

        if (isLearningSectionToggle) {
            setNavState((current) => ({
                ...current,
                hideLearningSection: !next.showLearningSection,
            }));
        }

        try {
            const saved = await updateNotificationPreferencesAction(next);
            setPrefs(saved);

            if (isLearningSectionToggle) {
                setNavState((current) => ({
                    ...current,
                    hideLearningSection: !saved.showLearningSection,
                }));
                router.refresh();
            }

            toast.success('Preferencje zostały zapisane');
        } catch {
            setPrefs(previousPrefs);

            if (isLearningSectionToggle) {
                setNavState((current) => ({
                    ...current,
                    hideLearningSection: !previousPrefs.showLearningSection,
                }));
            }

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
