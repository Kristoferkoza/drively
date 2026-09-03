import * as Haptics from 'expo-haptics';

export type FeedbackKind = 'confirm' | 'reject';

/**
 * Semantic feedback, so a screen names what happened rather than how strong the
 * buzz should be. The OS decides how that feels on this particular device.
 *
 * Haptics reinforce a message and never carry one on their own, the same rule
 * `DESIGN.md` §5 applies to colour: removing the buzz must not remove meaning.
 * There is deliberately no neutral "you tapped something" kind: that is what a
 * routine button press or a selection change already turned out to be, and it
 * belongs to the visual pressed/selected state, not to the motor.
 *
 * Failures are swallowed on purpose. A device without a motor, or an OS that
 * refuses, must not turn a completed payment into a crash.
 */
export async function feedback(kind: FeedbackKind): Promise<void> {
    try {
        return await Haptics.notificationAsync(
            kind === 'confirm'
                ? Haptics.NotificationFeedbackType.Success
                : Haptics.NotificationFeedbackType.Error,
        );
    } catch {
        // Nothing depends on this succeeding.
    }
}
