'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

import { toast } from 'sonner';

import { useDashboardNavState } from '@/app/(dashboard)/components/DashboardNavStateProvider';
import { safeGet } from '@/utils/safe-get';

import { updateNotificationPreferencesAction } from '../lib/actions';
import { CHANNEL_ROWS, TYPE_ROWS, UI_ROWS } from '../lib/constants';
import {
    notificationPreferencesSchema,
    type NotificationPreferences,
} from '../lib/schemas';
import { PreferenceCard } from './PreferenceCard';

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

        // A dropped request never reaches the action, so it answers here.
        const state = await updateNotificationPreferencesAction(next).catch(
            () => ({
                success: false,
                message:
                    'Nie udało się zapisać preferencji. Spróbuj ponownie za chwilę.',
                preferences: undefined,
            }),
        );
        const saved = state.success ? state.preferences : undefined;

        if (saved) {
            setPrefs(saved);

            if (isLearningSectionToggle) {
                setNavState((current) => ({
                    ...current,
                    hideLearningSection: !saved.showLearningSection,
                }));
                router.refresh();
            }

            toast.success(state.message);
        } else {
            setPrefs(previousPrefs);

            if (isLearningSectionToggle) {
                setNavState((current) => ({
                    ...current,
                    hideLearningSection: !previousPrefs.showLearningSection,
                }));
            }

            toast.error(state.message);
        }

        setPendingKey(null);
    };

    return (
        <div className="space-y-4">
            <PreferenceCard
                title="Kanały powiadomień"
                description="Wybierz, jak chcesz otrzymywać powiadomienia"
                rows={CHANNEL_ROWS}
                prefs={prefs}
                onToggle={toggle}
                pendingKey={pendingKey}
            />
            <PreferenceCard
                title="Rodzaje powiadomień"
                description="Wybierz, o czym chcesz dostawać powiadomienia"
                rows={TYPE_ROWS}
                prefs={prefs}
                onToggle={toggle}
                pendingKey={pendingKey}
            />
            <PreferenceCard
                title="Interfejs"
                description="Dostosuj wygląd aplikacji"
                rows={UI_ROWS}
                prefs={prefs}
                onToggle={toggle}
                pendingKey={pendingKey}
            />
        </div>
    );
};
