import { View } from 'react-native';
import { router } from 'expo-router';

import { BookOpen, Bookmark, Scale } from 'lucide-react-native';

import { Heading, NavRow, Screen, Text } from '@/components/ui';

/**
 * The reading half of the driver zone (L26-MOB-E01).
 *
 * The web has the whole editorial machine here: submissions, moderation, author
 * tools, reporting. None of that is work anybody does standing at a bus stop, so
 * the phone takes what somebody reads and the desktop keeps what somebody edits.
 * That split is this row's scope, not a shortfall of it.
 */
export default function DriverZoneHubScreen() {
    return (
        <Screen scroll edges={['top']} className="gap-6 p-6">
            <View className="gap-2">
                <Heading>Strefa kierowcy</Heading>
                <Text className="text-muted-foreground">
                    Materiały do nauki i zmiany w przepisach, do przeczytania
                    bez siadania do komputera.
                </Text>
            </View>

            <View className="gap-2">
                <NavRow
                    icon={BookOpen}
                    label="Materiały"
                    description="Poradniki i checklisty na każdy etap kursu"
                    onPress={() => router.push('/strefa-kierowcy/materialy')}
                />
                <NavRow
                    icon={Scale}
                    label="Aktualności prawne"
                    description="Co się zmienia i od kiedy obowiązuje"
                    onPress={() => router.push('/strefa-kierowcy/aktualnosci')}
                />
                <NavRow
                    icon={Bookmark}
                    label="Zapisane"
                    description="Materiały odłożone na później"
                    onPress={() => router.push('/strefa-kierowcy/zapisane')}
                />
            </View>
        </Screen>
    );
}
