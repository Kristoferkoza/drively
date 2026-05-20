import type { LucideIcon } from 'lucide-react';
import {
    Bell,
    Car,
    ClipboardCheck,
    GraduationCap,
    Mail,
    Smartphone,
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
    {
        id: 'push-notif',
        key: 'push',
        title: 'Powiadomienia push',
        description: 'Powiadomienia w przeglądarce',
        icon: Bell,
        iconColor: 'purple',
    },
    {
        id: 'sms-notif',
        key: 'sms',
        title: 'SMS',
        description: 'Ważne powiadomienia przez SMS',
        icon: Smartphone,
        iconColor: 'green',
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
        iconColor: 'purple',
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
