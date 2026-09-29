import { Platform } from 'react-native';
import * as Network from 'expo-network';

import { onlineManager } from '@tanstack/react-query';

// React Query refetches stale data on the browser's online event, which a native
// app never fires: without this, a screen keeps what it read before the network
// dropped. Called once, in the root layout.
export function listenToNetworkState(): void {
    if (Platform.OS === 'web') return;

    onlineManager.setEventListener((setOnline) => {
        const read = () =>
            Network.getNetworkStateAsync()
                .then((state) => setOnline(!!state.isConnected))
                .catch(() => undefined);
        let settle: ReturnType<typeof setTimeout> | undefined;

        // On Android 13+ the event for a lost network still describes it as
        // connected, so the state is read again once the switch has settled.
        const subscription = Network.addNetworkStateListener(() => {
            clearTimeout(settle);
            settle = setTimeout(() => void read(), 1000);
        });
        void read();

        return () => {
            clearTimeout(settle);
            subscription.remove();
        };
    });
}
