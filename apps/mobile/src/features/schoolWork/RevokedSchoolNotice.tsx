import { View } from 'react-native';

import { ShieldOff } from 'lucide-react-native';

import { Button, Card, Text } from '@/components/ui';
import { useActiveSchool } from '@/features/memberships/ActiveSchoolProvider';

// MOBP-01: losing access to one school is not a sign-out. The user stays logged
// in and keeps their other schools, so the app owes them an explanation for why
// the screen changed under them — otherwise the switch reads as a bug.
export function RevokedSchoolNotice() {
    const { revokedSchool, dismissRevokedSchool, activeSchool } =
        useActiveSchool();

    if (!revokedSchool) return null;

    return (
        <Card className="gap-3 border-destructive/40 p-4">
            <View className="flex-row items-start gap-3">
                <ShieldOff
                    size={20}
                    className="mt-0.5 text-destructive"
                    accessibilityElementsHidden
                />
                <View className="flex-1 gap-1">
                    <Text className="font-bold">
                        Nie masz już dostępu do szkoły {revokedSchool.name}
                    </Text>
                    <Text className="text-sm text-muted-foreground">
                        {activeSchool
                            ? `Twój dostęp został cofnięty lub zawieszony. Pracujesz teraz w szkole ${activeSchool.schoolName}.`
                            : 'Twój dostęp został cofnięty lub zawieszony.'}
                    </Text>
                </View>
            </View>

            <Button variant="outline" size="sm" onPress={dismissRevokedSchool}>
                Rozumiem
            </Button>
        </Card>
    );
}
