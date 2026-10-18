import { render, screen, userEvent } from '@testing-library/react-native';

import { DayStrip } from './DayStrip';
import { type BookableSlotDay } from './api';

const day = (date: string, slotCount: number): BookableSlotDay => ({
    date,
    slots: Array.from({ length: slotCount }, (_, index) => ({
        bookableSlotUuid: `${date}-${index}`,
        startTime: '08:00',
        endTime: '09:30',
        vehicleName: 'Toyota Yaris',
    })),
});

describe('DayStrip', () => {
    it('names a day with times by its count and a day without as empty', () => {
        render(
            <DayStrip
                days={[day('2026-10-28', 0), day('2026-10-29', 2)]}
                onPick={jest.fn()}
            />,
        );

        expect(
            screen.getByLabelText('czwartek, 29.10.2026, 2 wolne terminy'),
        ).toBeTruthy();
        expect(
            screen.getByLabelText('środa, 28.10.2026, brak wolnych terminów'),
        ).toBeTruthy();
    });

    it('jumps to a day with times and leaves a day without inert', async () => {
        const onPick = jest.fn();
        render(
            <DayStrip
                days={[day('2026-10-28', 0), day('2026-10-29', 1)]}
                onPick={onPick}
            />,
        );

        await userEvent.press(
            screen.getByLabelText('środa, 28.10.2026, brak wolnych terminów'),
        );
        expect(onPick).not.toHaveBeenCalled();

        await userEvent.press(
            screen.getByLabelText('czwartek, 29.10.2026, 1 wolny termin'),
        );
        expect(onPick).toHaveBeenCalledWith('2026-10-29');
    });

    it('labels each day by its Warsaw weekday', () => {
        render(<DayStrip days={[day('2026-10-25', 1)]} onPick={jest.fn()} />);

        expect(screen.getByText('nd')).toBeTruthy();
        expect(screen.getByText('25')).toBeTruthy();
    });
});
