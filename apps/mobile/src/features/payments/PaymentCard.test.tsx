import { renderWithProviders, screen } from '@/test';

import { PaymentCard } from './PaymentCard';
import { type Payment } from './api';

jest.mock('expo-router', () => ({ router: { push: jest.fn() } }));

const payment = (overrides: Partial<Payment> = {}): Payment => ({
    uuid: 'payment-1',
    productName: 'Kurs teorii',
    sourceLabel: '',
    sourceType: '',
    status: 'SUCCEEDED',
    amount: 15,
    currency: 'PLN',
    orderStatus: '',
    refundedAmount: 0,
    failureReason: '',
    createdAt: '2026-08-01T10:00:00+02:00',
    completedAt: '2026-08-01T10:00:05+02:00',
    billingDocuments: [],
    complaints: [],
    checkoutUrl: '',
    ...overrides,
});

const onComplain = () => {};

describe('PaymentCard', () => {
    // QA-MOBILE-024: a course-enrollment payment's `amount` is already whole
    // zloty (copied from `SchoolCourseOffer.base_price`), not the minor
    // units the card divides by for every other payment source.
    it('shows a course-enrollment amount at its real zloty scale, not divided by 100', () => {
        renderWithProviders(
            <PaymentCard
                payment={payment({
                    productName: 'Kurs B programowy',
                    sourceType: 'course_enrollment',
                    amount: 4960,
                })}
                onComplain={onComplain}
            />,
        );

        expect(screen.getByText('4960,00 zł')).toBeTruthy();
    });

    // QA-MOBILE-012: filing a second complaint against the same payment used
    // to hide the first one's resolution note and granted refund, because the
    // card only ever read `complaints[0]`. The backend already returns the
    // full history (newest first), so the card renders all of it, same as web.
    it('keeps a resolved complaint visible after a second one is filed on the same payment', () => {
        renderWithProviders(
            <PaymentCard
                payment={payment({
                    complaints: [
                        {
                            uuid: 'complaint-2',
                            status: 'NEW',
                            subject: 'Nie zgadzam się z decyzją',
                            resolutionNote: '',
                        },
                        {
                            uuid: 'complaint-1',
                            status: 'RESOLVED',
                            subject: 'Proszę o zwrot',
                            resolutionNote:
                                'Demo: reklamacja zaakceptowana i zwrot utworzony przez support.',
                        },
                    ],
                })}
                onComplain={onComplain}
            />,
        );

        expect(screen.getByText('Reklamacja: Zgłoszona')).toBeTruthy();
        expect(
            screen.getByText(
                'Reklamacja: Rozwiązana · Demo: reklamacja zaakceptowana i zwrot utworzony przez support.',
            ),
        ).toBeTruthy();
    });

    it('renders nothing about complaints when there are none', () => {
        renderWithProviders(
            <PaymentCard payment={payment()} onComplain={onComplain} />,
        );

        expect(screen.queryByText(/Reklamacja:/)).toBeNull();
    });

    it('offers a download button for every billing document, not just the first', () => {
        renderWithProviders(
            <PaymentCard
                payment={payment({
                    billingDocuments: [
                        {
                            uuid: 'doc-2',
                            number: 'FV/2/2026',
                            documentType: 'INVOICE',
                            downloadUrl: 'https://example.test/fv-2.pdf',
                            issueDate: '2026-08-02',
                        },
                        {
                            uuid: 'doc-1',
                            number: 'RC/1/2026',
                            documentType: 'RECEIPT',
                            downloadUrl: 'https://example.test/rc-1.pdf',
                            issueDate: '2026-08-01',
                        },
                    ],
                })}
                onComplain={onComplain}
            />,
        );

        expect(screen.getByText('Dokument FV/2/2026')).toBeTruthy();
        expect(screen.getByText('Dokument RC/1/2026')).toBeTruthy();
    });

    it('skips a document without a download link instead of offering a dead button', () => {
        renderWithProviders(
            <PaymentCard
                payment={payment({
                    billingDocuments: [
                        {
                            uuid: 'doc-1',
                            number: 'RC/1/2026',
                            documentType: 'RECEIPT',
                            downloadUrl: '',
                            issueDate: '2026-08-01',
                        },
                    ],
                })}
                onComplain={onComplain}
            />,
        );

        expect(screen.queryByText(/Dokument/)).toBeNull();
    });
});
