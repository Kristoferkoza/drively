import { type ReactNode } from 'react';

import { fireEvent, render, screen } from '@testing-library/react-native';

import { authRoutes } from '@/lib/routes';

import { EmailSentActions } from './EmailSentActions';

const mockLink = jest.fn(
    ({ children }: { href: string; children: ReactNode }) => children,
);

jest.mock('expo-router', () => ({
    Link: (props: { href: string; children: ReactNode }) => mockLink(props),
}));

describe('EmailSentActions', () => {
    it('hands the address back for correction', () => {
        const onEditAddress = jest.fn();
        render(<EmailSentActions onEditAddress={onEditAddress} />);

        fireEvent.press(screen.getByText('Popraw adres'));

        expect(onEditAddress).toHaveBeenCalledTimes(1);
    });

    it('leads back to sign-in', () => {
        render(<EmailSentActions onEditAddress={jest.fn()} />);

        expect(screen.getByText('Wróć do logowania')).toBeTruthy();
        expect(mockLink).toHaveBeenCalledWith(
            expect.objectContaining({ href: authRoutes.login.format() }),
        );
    });
});
