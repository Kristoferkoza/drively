import * as Network from 'expo-network';

import { onlineManager } from '@tanstack/react-query';

import { listenToNetworkState } from './listenToNetworkState';

jest.mock('expo-network', () => ({
    addNetworkStateListener: jest.fn(),
    getNetworkStateAsync: jest.fn(),
}));

const addListener = jest.mocked(Network.addNetworkStateListener);
const getState = jest.mocked(Network.getNetworkStateAsync);

describe('listenToNetworkState', () => {
    let notify: (state: Network.NetworkStateEvent) => void;

    beforeEach(() => {
        jest.useFakeTimers();
        addListener.mockImplementation((listener) => {
            notify = listener;
            return { remove: jest.fn() };
        });
        onlineManager.setOnline(true);
    });

    afterEach(() => jest.useRealTimers());

    it('starts offline when the app opens without a network', async () => {
        getState.mockResolvedValue({ isConnected: false });
        listenToNetworkState();

        await jest.advanceTimersByTimeAsync(0);
        expect(onlineManager.isOnline()).toBe(false);
    });

    it('reads the state again instead of trusting a stale event', async () => {
        getState.mockResolvedValue({ isConnected: true });
        listenToNetworkState();
        await jest.advanceTimersByTimeAsync(0);

        getState.mockResolvedValue({ isConnected: false });
        notify({ isConnected: true });
        await jest.advanceTimersByTimeAsync(1000);
        expect(onlineManager.isOnline()).toBe(false);

        getState.mockResolvedValue({ isConnected: true });
        notify({ isConnected: true });
        await jest.advanceTimersByTimeAsync(1000);
        expect(onlineManager.isOnline()).toBe(true);
    });
});
