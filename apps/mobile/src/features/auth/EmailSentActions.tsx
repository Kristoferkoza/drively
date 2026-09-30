import { View } from 'react-native';
import { Link } from 'expo-router';

import { Button } from '@/components/ui';
import { authRoutes } from '@/lib/routes';

// Two peers side by side rather than full-width buttons: after the send the next
// step happens in a mailbox, and stacking them would say one of these is it.
export function EmailSentActions({
    onEditAddress,
}: {
    /** Back to the form with the address still typed in it. */
    onEditAddress: () => void;
}) {
    return (
        <View className="flex-row justify-center gap-2">
            <Button variant="ghost" size="sm" onPress={onEditAddress}>
                Popraw adres
            </Button>

            <Link href={authRoutes.login.format()} asChild>
                <Button variant="ghost" size="sm">
                    Wróć do logowania
                </Button>
            </Link>
        </View>
    );
}
