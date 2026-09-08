import { ActivityIndicator, View } from 'react-native';

// A bare `ActivityIndicator` announces nothing, so every wait in the app goes
// through this: the role and the label are what a screen reader has to work
// with while there is nothing on screen yet.
export function Spinner({ label }: { label: string }) {
    return (
        <View
            className="items-center py-10"
            accessibilityRole="progressbar"
            accessibilityLabel={label}
        >
            <ActivityIndicator />
        </View>
    );
}
