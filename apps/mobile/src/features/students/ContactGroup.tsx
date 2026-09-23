import { Linking, View } from 'react-native';
import { router } from 'expo-router';

import { Mail, MessageCircle, Phone } from 'lucide-react-native';

import { Group, NavRow, Text } from '@/components/ui';
import { schoolRoutes } from '@/lib/routes';

import { type StudentDetail as Student } from './api';

// The number is the label rather than the description, so it is what a screen
// reader announces first, as in `szkola/jazda/[uuid].tsx`.
export function ContactGroup({
    student,
    enrollmentUuid,
    canChat,
}: {
    student: Student;
    enrollmentUuid: string;
    canChat: boolean;
}) {
    const hasContact = !!student.phoneNumber || !!student.email || canChat;

    return (
        <Group title="Kontakt">
            {!!student.phoneNumber && (
                <NavRow
                    icon={Phone}
                    label={student.phoneNumber}
                    description="Zadzwoń do kursanta"
                    className={student.email ? 'border-b border-border' : ''}
                    onPress={() =>
                        void Linking.openURL(
                            `tel:${student.phoneNumber.replace(/\s/g, '')}`,
                        )
                    }
                />
            )}

            {!!student.email && (
                <NavRow
                    icon={Mail}
                    label={student.email}
                    description="Napisz mailem"
                    onPress={() =>
                        void Linking.openURL(`mailto:${student.email}`)
                    }
                    className={canChat ? 'border-b border-border' : ''}
                    last={!canChat}
                />
            )}

            {/* The thread the learner actually reads. Mail leaves the app and
                lands outside the school's history of the conversation. */}
            {canChat && (
                <NavRow
                    icon={MessageCircle}
                    label="Wiadomości"
                    description="Napisz w aplikacji"
                    onPress={() =>
                        router.push(
                            schoolRoutes.thread.format({
                                uuid: enrollmentUuid,
                            }),
                        )
                    }
                    last
                />
            )}

            {!hasContact && (
                <View className="px-5 py-3">
                    <Text className="text-dense text-muted-foreground">
                        Kursant nie ma zapisanych danych kontaktowych.
                    </Text>
                </View>
            )}
        </Group>
    );
}
