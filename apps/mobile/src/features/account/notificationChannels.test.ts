import { NOTIFICATION_CHANNELS } from './notificationChannels';

// Web dropped the SMS and push switches and pinned it with an e2e; mobile kept all
// three, so the same product decision was true on one platform and false on the
// other. These assertions name the channel, so a failure says which promise returned.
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

    it('says what e-mail carries and where it stays once switched off', () => {
        expect(NOTIFICATION_CHANNELS[0]?.description).toBe(
            'Przypomnienia o lekcjach i prośba o ocenę kursu przychodzą też na pocztę. Po wyłączeniu zostają tylko w Powiadomieniach.',
        );
    });

    it('describes each channel without promising speed nobody delivers', () => {
        for (const channel of NOTIFICATION_CHANNELS) {
            expect(channel.label.length).toBeGreaterThan(0);
            expect(channel.description.length).toBeGreaterThan(0);
            expect(channel.description).not.toMatch(/najszybszy/i);
        }
    });
});
