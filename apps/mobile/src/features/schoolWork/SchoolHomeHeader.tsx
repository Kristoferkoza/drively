import { View } from 'react-native';

import { MapPin, Star } from 'lucide-react-native';

import { Badge, Card, Heading, Text } from '@/components/ui';
import { type SchoolMembershipDetail } from '@/features/memberships/api';
import { useThemeColors } from '@/theme/useThemeColors';

// Identity header for the school-work home: school name, address, registry-
// verification badge, rating, and taught license categories. A lean subset of
// the membership detail — contact/hours/join-code live on their own screens.
export function SchoolHomeHeader({
    school,
}: {
    school: SchoolMembershipDetail;
}) {
    const colors = useThemeColors();

    // city is always present; street/postalCode may be blank.
    const address = [
        school.street,
        `${school.postalCode} ${school.city}`.trim(),
    ]
        .filter(Boolean)
        .join(', ');

    return (
        <Card className="gap-3">
            <View className="gap-2">
                <Heading>{school.schoolName}</Heading>
                {school.isRegistryVerified ? (
                    <Badge variant="success">Zweryfikowana w rejestrze</Badge>
                ) : null}
            </View>

            <View className="flex-row items-start gap-2">
                <MapPin size={16} color={colors['muted-foreground']} />
                <Text className="flex-1 text-sm text-muted-foreground">
                    {address}
                </Text>
            </View>

            {school.reviewCount > 0 ? (
                <View
                    accessible
                    accessibilityLabel={`Ocena ${school.rating.toFixed(
                        1,
                    )} na podstawie ${school.reviewCount} opinii`}
                    className="flex-row items-center gap-1.5"
                >
                    <Star size={16} color={colors.warning} />
                    <Text weight="bold" className="text-sm">
                        {school.rating.toFixed(1)}
                    </Text>
                    <Text className="text-sm text-muted-foreground">
                        {`(${school.reviewCount})`}
                    </Text>
                </View>
            ) : null}

            {school.categories.length > 0 ? (
                <View
                    accessible
                    accessibilityLabel={`Kategorie: ${school.categories.join(
                        ', ',
                    )}`}
                    className="flex-row flex-wrap gap-2"
                >
                    {school.categories.map((category) => (
                        <View
                            key={category}
                            className="rounded-md border border-border px-2 py-0.5"
                        >
                            <Text weight="bold" className="text-xs">
                                {category}
                            </Text>
                        </View>
                    ))}
                </View>
            ) : null}
        </Card>
    );
}
