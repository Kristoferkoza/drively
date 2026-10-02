import { View, type TextStyle } from 'react-native';

import { Text } from '@/components/ui';
import { formatAmount } from '@/features/payments/presentation';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/date';

import { type HourBalance, type ServiceOrder } from './api';
import { formatUnits, getBalanceStatus, getOrderStatus } from './presentation';

// Amounts, hours and dates are scanned down a column rather than read
// (DESIGN.md §5 point 4).
const TABULAR: TextStyle = { fontVariant: ['tabular-nums'] };

/** The available figure is the only number the learner can act on, so it takes the value column. */
export function BalanceRow({
    balance,
    showSchool,
    last,
}: {
    balance: HourBalance;
    /** Only when the header has not already named a single school. */
    showSchool: boolean;
    last: boolean;
}) {
    const available = formatUnits(balance.availableUnits, balance.unitLabel);
    const identity = meta(
        showSchool && balance.schoolName,
        balance.category && `kat. ${balance.category}`,
    );
    // The deadline leads: it is the only part of this line the learner can
    // still lose something to.
    const history = meta(
        balance.expiresAt && `ważność do ${formatDate(balance.expiresAt)}`,
        balance.scheduledUnits > 0 &&
            `zarezerwowane: ${formatUnits(
                balance.scheduledUnits,
                balance.unitLabel,
            )}`,
        balance.usedUnits > 0 &&
            `wyjeżdżone: ${formatUnits(balance.usedUnits, balance.unitLabel)}`,
    );

    return (
        <View
            // One target for the screen reader instead of four fragments. An
            // explicit label replaces the children rather than accumulating
            // them, so every line rendered below is named here too.
            accessible
            accessibilityLabel={[
                balance.serviceName,
                `${available} do umówienia`,
                identity,
                history,
            ]
                .filter(Boolean)
                .join('. ')}
            className={cn('gap-1 px-5 py-3', !last && 'border-b border-border')}
        >
            <View className="flex-row items-baseline justify-between gap-3">
                <Text weight="bold" className="shrink">
                    {balance.serviceName}
                </Text>
                <Text weight="bold" style={TABULAR}>
                    {available}
                </Text>
            </View>

            {identity !== '' && (
                <Text className="text-caption text-muted-foreground">
                    {identity}
                </Text>
            )}

            {history !== '' && (
                <Text
                    className="text-caption text-muted-foreground"
                    style={TABULAR}
                >
                    {history}
                </Text>
            )}
        </View>
    );
}

/** The state sits under the amount: what was paid and what came of it are one column. */
export function OrderRow({
    order,
    showSchool,
    last,
}: {
    order: ServiceOrder;
    showSchool: boolean;
    last: boolean;
}) {
    const status = getOrderStatus(order);
    const amount = formatAmount(order.totalAmount, 'PLN');
    const detail = meta(
        showSchool && order.schoolName,
        formatQuantity(order),
        formatDate(order.createdAt),
    );
    const settled =
        status.variant === 'success' || status.variant === 'secondary';

    return (
        <View
            accessible
            accessibilityLabel={[
                order.serviceName,
                amount,
                status.label,
                detail,
            ]
                .filter(Boolean)
                .join('. ')}
            className={cn(
                'flex-row items-start gap-3 px-5 py-3',
                !last && 'border-b border-border',
            )}
        >
            <View className="flex-1 gap-1">
                <Text weight="bold">{order.serviceName}</Text>
                <Text
                    className="text-caption text-muted-foreground"
                    style={TABULAR}
                >
                    {detail}
                </Text>
            </View>

            <View className="items-end gap-1">
                <Text weight="bold" style={TABULAR}>
                    {amount}
                </Text>
                <Text
                    weight={settled ? 'regular' : 'bold'}
                    className={cn(
                        'text-right text-caption',
                        settled && 'text-muted-foreground',
                    )}
                >
                    {status.label}
                </Text>
            </View>
        </View>
    );
}

/** It answers where the package went, so the status word takes the value column. */
export function ClosedRow({
    balance,
    showSchool,
}: {
    balance: HourBalance;
    showSchool: boolean;
}) {
    const status = getBalanceStatus(balance.status);
    // Closed means nothing left to book, which a pool reaches by having every
    // remaining hour booked as well as by expiring. Those hours are the reason it
    // shows zero, so dropping them makes a learner certain hours were stolen.
    const detail = meta(
        showSchool && balance.schoolName,
        balance.category && `kat. ${balance.category}`,
        `kupione: ${formatUnits(balance.purchasedUnits, balance.unitLabel)}`,
        balance.scheduledUnits > 0 &&
            `zarezerwowane: ${formatUnits(balance.scheduledUnits, balance.unitLabel)}`,
        balance.usedUnits > 0 &&
            `wyjeżdżone: ${formatUnits(balance.usedUnits, balance.unitLabel)}`,
        balance.expiresAt && `ważność do ${formatDate(balance.expiresAt)}`,
    );

    return (
        <View
            accessible
            accessibilityLabel={[
                balance.serviceName,
                status.label,
                detail,
            ].join('. ')}
            className="flex-row items-start gap-3 border-b border-border px-5 py-3"
        >
            <View className="flex-1 gap-1">
                <Text weight="bold">{balance.serviceName}</Text>
                <Text
                    className="text-caption text-muted-foreground"
                    style={TABULAR}
                >
                    {detail}
                </Text>
            </View>
            <Text className="text-right text-caption text-muted-foreground">
                {status.label}
            </Text>
        </View>
    );
}

/** `unit_label` is free text a school typed in the singular, so plain interpolation misdeclines it. */
function formatQuantity(order: ServiceOrder): string {
    return order.unitLabel
        ? `${order.quantity} × ${order.unitLabel}`
        : `${order.quantity} szt.`;
}

/** Joins the parts that have something to say, in the app's own separator. */
function meta(...parts: (string | false | null)[]): string {
    return parts.filter(Boolean).join(' · ');
}
