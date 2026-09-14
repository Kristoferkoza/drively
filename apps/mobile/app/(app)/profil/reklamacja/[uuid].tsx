import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check } from 'lucide-react-native';

import {
    Button,
    Field,
    Group,
    Input,
    KeyboardAvoiding,
    Screen,
    ScreenHeader,
    Skeleton,
    Text,
} from '@/components/ui';
import {
    createComplaint,
    fetchPayment,
    type ComplaintType,
    type Payment,
} from '@/features/payments/api';
import {
    canComplain,
    formatPaymentAmount,
    getComplaintStatusLabel,
} from '@/features/payments/presentation';
import { apiErrorMessage } from '@/lib/api/errorMessage';
import { BRAND_NAME } from '@/lib/brand';
import { cn } from '@/lib/cn';
import { formatDate, toWarsawISODate } from '@/lib/date';
import { keys } from '@/lib/query/keys';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { useThemeColors } from '@/theme/useThemeColors';

// The backend's own four kinds (PaymentComplaintType). Naming them here rather
// than typing a free-form category keeps the school's queue sortable, and keeps
// "chcę zwrot" out of a message nobody triages.
const TYPES: { value: ComplaintType; label: string }[] = [
    { value: 'REFUND_REQUEST', label: 'Chcę zwrot' },
    { value: 'ACCESS_PROBLEM', label: 'Nie mam dostępu' },
    { value: 'INVOICE_REQUEST', label: 'Potrzebuję dokumentu' },
    { value: 'OTHER', label: 'Inna sprawa' },
];

const MIN_SUBJECT_LENGTH = 5;
// Both floors mirror PaymentComplaintCreateSerializer
// (apps/backend/apps/payments/serializers/complaints.py). Naming the shorter of
// the two here and not the other is how a form starts answering with a 400.
const MIN_MESSAGE_LENGTH = 20;

/** `toWarsawISODate` first: `formatDate` reformats parts, so a UTC datetime prints the wrong day. */
function paymentStats(payment: Payment): { label: string; value: string }[] {
    const moment = new Date(payment.completedAt ?? payment.createdAt);
    const day = Number.isNaN(moment.getTime())
        ? ''
        : formatDate(toWarsawISODate(moment));

    return [
        {
            label: 'Kwota',
            value: formatPaymentAmount(payment, payment.amount),
        },
        ...(day
            ? [
                  {
                      label: payment.completedAt ? 'Zapłacono' : 'Rozpoczęto',
                      value: day,
                  },
              ]
            : []),
        ...(payment.refundedAmount > 0
            ? [
                  {
                      label: 'Zwrócono',
                      value: formatPaymentAmount(
                          payment,
                          payment.refundedAmount,
                      ),
                  },
              ]
            : []),
    ];
}

/** Nothing is preselected: a refund filed because it was first is a refund nobody asked for. */
export default function PaymentComplaintScreen() {
    const { uuid } = useLocalSearchParams<{ uuid: string }>();
    const queryClient = useQueryClient();
    const [type, setType] = useState<ComplaintType | null>(null);
    const [subject, setSubject] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState<string | null>(null);

    // The key and the guard of the handoff screen (`app/(app)/platnosc/
    // [uuid].tsx`), so arriving from there reads the cache instead of the
    // network.
    const payment = useQuery({
        queryKey: keys.payments.detail(uuid),
        queryFn: () => fetchPayment(uuid),
        enabled: Boolean(uuid),
    });
    useAuthErrorSignOut(payment.error);

    const submit = useMutation({
        mutationFn: (complaintType: ComplaintType) =>
            createComplaint(uuid, {
                complaintType,
                subject: subject.trim(),
                message: message.trim(),
            }),
        // The sentence above the button describes a send that is no longer the
        // one in flight, so it goes the moment a new one starts.
        onMutate: () => setError(null),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: keys.payments.all });
            // Prefix matching does not reach this one: `keys.payments.all` and
            // `keys.payments.detail(uuid)` are different first segments, and the
            // payment this screen re-reads now carries one more complaint.
            void queryClient.invalidateQueries({
                queryKey: keys.payments.detail(uuid),
            });
            router.back();
        },
        onError: (cause) =>
            setError(
                apiErrorMessage(cause, {
                    fallback:
                        'Nie udało się wysłać zgłoszenia. Spróbuj ponownie.',
                }),
            ),
    });

    // Named, never only greyed out: a button that will not respond and does not
    // say why reads as broken. The same sentence is what assistive technology
    // gets as the button's hint.
    const missing =
        type === null
            ? 'Wybierz, czego dotyczy zgłoszenie.'
            : subject.trim().length < MIN_SUBJECT_LENGTH
              ? `Temat musi mieć co najmniej ${MIN_SUBJECT_LENGTH} znaków.`
              : // The serializer rejects a description under 20 characters
                // (payments/serializers/complaints.py). Mirroring only the
                // subject rule let "nie dziala" through to a 400, which is the
                // outcome this screen exists to prevent.
                message.trim().length < MIN_MESSAGE_LENGTH
                ? `Opisz sprawę w co najmniej ${MIN_MESSAGE_LENGTH} znakach.`
                : null;

    const data = payment.data;

    return (
        <Screen scroll edges={['bottom']} className="pb-8">
            <Stack.Screen options={{ title: 'Reklamacja' }} />

            {/* No plate: a payment has no short fact to carry on one. The
                stats answer "which charge is this" before the form asks the
                learner to describe it. */}
            <ScreenHeader
                eyebrow="Reklamacja"
                title={data?.productName ?? 'Płatność'}
                stats={data ? paymentStats(data) : []}
            >
                {payment.isLoading && (
                    // The stats row, reserved: without it the header is one line
                    // in flight and three when it lands, pushing the form down
                    // under the thumb already typing.
                    <View
                        accessibilityRole="progressbar"
                        accessibilityLabel="Wczytuję dane płatności"
                        className="gap-2 border-t border-primary-foreground/25 pt-4"
                    >
                        <Skeleton className="h-3 w-1/3" />
                        <Skeleton className="h-4 w-2/3" />
                    </View>
                )}
            </ScreenHeader>

            {/* A failed read costs the learner context, not the complaint: the
                form below still sends, so this names what is missing and
                offers the retry instead of replacing the screen. */}
            {payment.isError && (
                <View className="gap-2 px-5 pt-5">
                    <Text
                        className="text-dense text-destructive"
                        accessibilityRole="alert"
                    >
                        Nie udało się wczytać danych płatności. Zgłoszenie
                        wyślesz mimo to.
                    </Text>
                    <Button
                        variant="outline"
                        size="sm"
                        className="self-start"
                        onPress={() => void payment.refetch()}
                    >
                        Spróbuj ponownie
                    </Button>
                </View>
            )}

            {data && data.complaints.length > 0 && (
                // Titled by what is there: a file route is deep-linkable, so this
                // can open on a payment with an open ticket, and calling those
                // earlier would put a live thread in the past tense.
                <Group title="Zgłoszenia do tej płatności">
                    {data.complaints.map((complaint, index) => (
                        <View
                            key={complaint.uuid}
                            className={cn(
                                'gap-1 px-5 py-3',
                                index < data.complaints.length - 1 &&
                                    'border-b border-border',
                            )}
                        >
                            <Text className="text-dense">
                                {complaint.subject}
                            </Text>
                            <Text className="text-caption text-muted-foreground">
                                {`${getComplaintStatusLabel(complaint.status)}${
                                    complaint.resolutionNote
                                        ? ` · ${complaint.resolutionNote}`
                                        : ''
                                }`}
                            </Text>
                        </View>
                    ))}
                </Group>
            )}

            {/* A second open ticket on one charge splits the school's answer
                across two threads, which is what `canComplain` exists to
                prevent. The payments screen hides its button on the same rule,
                but a file route is deep-linkable and the backend does not
                enforce it, so the form is withheld here rather than only there.
                A settled ticket does not block a new one: a refund can go wrong
                after the first one closed. */}
            {data && !canComplain(data) ? (
                <View className="px-5 pt-5">
                    <Text className="text-dense text-muted-foreground">
                        {data.complaints.some(
                            (complaint) =>
                                complaint.status === 'NEW' ||
                                complaint.status === 'IN_REVIEW',
                        )
                            ? 'Zgłoszenie do tej płatności jest już rozpatrywane. Odpowiedź szkoły zobaczysz przy płatności.'
                            : 'Do tej płatności nie można złożyć reklamacji.'}
                    </Text>
                </View>
            ) : (
                <>
                    <Group title="Czego dotyczy zgłoszenie">
                        <View
                            accessibilityRole="radiogroup"
                            // The group's title is a sibling label, not an associated
                            // one, so without this a screen reader announces four
                            // radios belonging to nothing.
                            accessibilityLabel="Czego dotyczy zgłoszenie"
                        >
                            {TYPES.map((option, index) => (
                                <KindRow
                                    key={option.value}
                                    label={option.label}
                                    selected={option.value === type}
                                    disabled={submit.isPending}
                                    last={index === TYPES.length - 1}
                                    onPress={() => setType(option.value)}
                                />
                            ))}
                        </View>
                    </Group>

                    {/* Only the form is lifted. On iOS the padding is computed from the
                view's own frame, and a frame that also contains the header is
                taller than the screen; `bezpieczenstwo.tsx` scopes it the same
                way for the same reason. */}
                    <KeyboardAvoiding>
                        <Group title="Opis sprawy">
                            <View className="gap-4 p-5">
                                <Field label="Temat">
                                    <Input
                                        value={subject}
                                        onChangeText={setSubject}
                                        maxLength={160}
                                        placeholder="Np. Brak dostępu do materiałów"
                                        accessibilityLabel="Temat"
                                        editable={!submit.isPending}
                                    />
                                </Field>

                                <Field label="Opis">
                                    <Input
                                        value={message}
                                        onChangeText={setMessage}
                                        multiline
                                        maxLength={4000}
                                        placeholder="Opisz, co się stało i czego oczekujesz."
                                        className="min-h-[120px] py-3"
                                        accessibilityLabel="Opis"
                                        editable={!submit.isPending}
                                        textAlignVertical="top"
                                    />
                                </Field>

                                {error && (
                                    <Text
                                        className="text-dense text-destructive"
                                        accessibilityRole="alert"
                                    >
                                        {error}
                                    </Text>
                                )}

                                {missing && (
                                    <Text className="text-dense text-muted-foreground">
                                        {missing}
                                    </Text>
                                )}

                                <Button
                                    loading={submit.isPending}
                                    disabled={missing !== null}
                                    accessibilityHint={missing ?? undefined}
                                    onPress={() => {
                                        if (type) submit.mutate(type);
                                    }}
                                >
                                    Wyślij zgłoszenie
                                </Button>
                            </View>
                        </Group>
                    </KeyboardAvoiding>

                    <Text className="px-5 pt-4 text-dense text-muted-foreground">
                        Zgłoszenie trafia do obsługi {BRAND_NAME}. Odpowiedź
                        zobaczysz przy tej płatności.
                    </Text>
                </>
            )}
        </Screen>
    );
}

/** A row, not a chip: these labels are phrases, and a wrapping row of chips shrinks or breaks them. */
function KindRow({
    label,
    selected,
    disabled,
    last,
    onPress,
}: {
    label: string;
    selected: boolean;
    disabled: boolean;
    last: boolean;
    onPress: () => void;
}) {
    const colors = useThemeColors();

    return (
        <Pressable
            accessibilityRole="radio"
            accessibilityState={{ selected, disabled }}
            accessibilityLabel={label}
            disabled={disabled}
            onPress={onPress}
            className={cn(
                'min-h-[44px] flex-row items-center gap-3 px-5 py-3 active:bg-muted',
                !last && 'border-b border-border',
            )}
        >
            <Text
                className={cn(
                    'flex-1 text-dense',
                    disabled && 'text-muted-foreground',
                )}
            >
                {label}
            </Text>
            {selected && <Check size={18} color={colors.primary} />}
        </Pressable>
    );
}
