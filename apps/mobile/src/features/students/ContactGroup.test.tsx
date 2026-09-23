import { Linking } from 'react-native';
import { router } from 'expo-router';

import { fireEvent, render, screen } from '@testing-library/react-native';

import { ContactGroup } from './ContactGroup';
import { type StudentDetail } from './api';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const student = (overrides: Partial<StudentDetail> = {}) =>
    ({
        uuid: 'enrollment-1',
        fullName: 'Jan Testowy',
        email: 'student@example.com',
        phoneNumber: '+48 500 100 200',
        ...overrides,
    }) as StudentDetail;

describe('ContactGroup', () => {
    it('opens the school thread rather than the mail client', () => {
        // Mail leaves the app, and the answer lands outside the thread the
        // learner reads and the school keeps.
        render(
            <ContactGroup
                student={student()}
                enrollmentUuid="enrollment-1"
                canChat
            />,
        );

        fireEvent.press(screen.getByLabelText('Wiadomości'));

        expect(router.push).toHaveBeenCalledWith(
            '/szkola/wiadomosci/enrollment-1',
        );
    });

    it('leaves the thread out for a member who may not chat', () => {
        render(
            <ContactGroup
                student={student()}
                enrollmentUuid="enrollment-1"
                canChat={false}
            />,
        );

        expect(screen.queryByLabelText('Wiadomości')).toBeNull();
        expect(screen.getByLabelText('student@example.com')).toBeTruthy();
    });

    it('still offers the phone and the mail client', () => {
        const openURL = jest
            .spyOn(Linking, 'openURL')
            .mockResolvedValue(undefined);

        render(
            <ContactGroup
                student={student()}
                enrollmentUuid="enrollment-1"
                canChat
            />,
        );

        fireEvent.press(screen.getByLabelText('+48 500 100 200'));
        expect(openURL).toHaveBeenCalledWith('tel:+48500100200');

        fireEvent.press(screen.getByLabelText('student@example.com'));
        expect(openURL).toHaveBeenCalledWith('mailto:student@example.com');

        openURL.mockRestore();
    });

    it('says so when the learner left no contact details and chat is closed', () => {
        render(
            <ContactGroup
                student={student({ email: '', phoneNumber: '' })}
                enrollmentUuid="enrollment-1"
                canChat={false}
            />,
        );

        expect(
            screen.getByText('Kursant nie ma zapisanych danych kontaktowych.'),
        ).toBeTruthy();
    });
});
