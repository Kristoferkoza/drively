import { NOTIFICATION_CHANNELS } from './notificationChannels';

// L26-KOM-04. Web dropped the SMS and push switches in L26-KOM-02 and pinned it
// with an e2e; mobile kept offering all three, so the same product decision was
// true on one platform and false on the other. These assertions name the channel
// rather than counting rows, because "expected 1, got 3" would not tell the next
// reader which promise came back.
describe('notification channels offered on mobile', () => {
    it('offers e-mail, the only channel with a delivery path', () => {
        expect(NOTIFICATION_CHANNELS.map((channel) => channel.key)).toEqual([
            'email',
        ]);
    });

    it.each(['push', 'sms'])(
        'does not offer %s: nothing on the backend drains it',
        (channel) => {
            expect(
                NOTIFICATION_CHANNELS.some((item) => item.key === channel),
            ).toBe(false);
        },
    );

    it('describes each channel without promising speed nobody delivers', () => {
        for (const channel of NOTIFICATION_CHANNELS) {
            expect(channel.label.length).toBeGreaterThan(0);
            expect(channel.description.length).toBeGreaterThan(0);
            expect(channel.description).not.toMatch(/najszybszy/i);
        }
    });
});
