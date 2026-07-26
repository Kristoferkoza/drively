import type { LucideIcon } from 'lucide-react';
import {
    Car,
    ClipboardCheck,
    GraduationCap,
    Mail,
    Tag,
    TrendingUp,
} from 'lucide-react';

import type { BgIconColor } from '@/components/BgIcon';

import type { NotificationPreferences } from './schemas';

export type PreferenceKey = keyof NotificationPreferences;

export type ToggleRowConfig = {
    id: string;
    key: PreferenceKey;
    title: string;
    description: string;
    icon?: LucideIcon;
    iconColor?: BgIconColor;
};

export const CHANNEL_ROWS: ToggleRowConfig[] = [
    {
        id: 'email-notif',
        key: 'email',
        title: 'E-mail',
        description: 'Otrzymuj powiadomienia na e-mail',
        icon: Mail,
        iconColor: 'blue',
    },
];

export const TYPE_ROWS: ToggleRowConfig[] = [
    {
        id: 'lesson-reminders',
        key: 'lessonReminders',
        title: 'Przypomnienia o lekcjach',
        description: 'Powiadomienia przed zaplanowanymi jazdami',
        icon: Car,
        iconColor: 'blue',
    },
    {
        id: 'exam-reminders',
        key: 'examReminders',
        title: 'Przypomnienia o egzaminach',
        description: 'Powiadomienia o zbliżających się egzaminach',
        icon: ClipboardCheck,
        iconColor: 'navy',
    },
    {
        id: 'progress-updates',
        key: 'progressUpdates',
        title: 'Aktualizacje postępów',
        description: 'Informacje o Twoich osiągnięciach',
        icon: TrendingUp,
        iconColor: 'green',
    },
    {
        id: 'marketing',
        key: 'marketing',
        title: 'Marketing i promocje',
        description: 'Oferty specjalne i nowości',
        icon: Tag,
        iconColor: 'yellow',
    },
];

export const UI_ROWS: ToggleRowConfig[] = [
    {
        id: 'show-learning-section',
        key: 'showLearningSection',
        title: 'Pokaż sekcję edukacyjną',
        description: 'Wyświetla element edukacyjny w menu bocznym',
        icon: GraduationCap,
        iconColor: 'gray',
    },
];

export const defaultNotificationPreferences: NotificationPreferences = {
    email: true,
    push: true,
    sms: false,
    lessonReminders: true,
    examReminders: true,
    progressUpdates: true,
    marketing: false,
    showLearningSection: true,
};
