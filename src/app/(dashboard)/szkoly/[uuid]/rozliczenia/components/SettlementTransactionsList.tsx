import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { formatDateTime } from '@/lib/formatters/date';
import { formatMoney } from '@/lib/formatters/money';

import type { FinanceSettlementTransaction } from '../../finanse/lib/schemas';

interface SettlementTransactionsListProps {
    transactions: FinanceSettlementTransaction[];
    transactionsTotalCount: number;
}

export const SettlementTransactionsList = ({
    transactions,
    transactionsTotalCount,
}: SettlementTransactionsListProps) => (
    <Card>
        <CardHeader>
            <CardTitle>Transakcje rozliczeniowe</CardTitle>
        </CardHeader>
        <CardContent>
            {transactions.length === 0 ? (
                <div className="text-muted-foreground rounded-lg border border-dashed p-6 text-sm">
                    Brak zakończonych transakcji przypisanych do tej
                    szkoły.
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[56rem] text-sm">
                        <thead>
                            <tr className="text-muted-foreground border-b text-left">
                                <th className="py-3 pr-4 font-normal">
                                    Źródło
                                </th>
                                <th className="px-4 py-3 font-normal">Data</th>
                                <th className="px-4 py-3 text-right font-normal">
                                    Brutto
                                </th>
                                <th className="px-4 py-3 text-right font-normal">
                                    Prowizja
                                </th>
                                <th className="px-4 py-3 text-right font-normal">
                                    Koszt płatności
                                </th>
                                <th className="px-4 py-3 text-right font-normal">
                                    Należne szkole
                                </th>
                                <th className="py-3 pl-4 text-right font-normal">
                                    Po kosztach płatności
                                </th>
                            </tr>
                        </thead>
                        <tbody>
                            {transactions.map((transaction) => (
                                <tr key={transaction.uuid} className="border-b">
                                    <td className="py-3 pr-4">
                                        <p className="font-bold">
                                            {transaction.sourceLabel ||
                                                transaction.productName}
                                        </p>
                                        <p className="text-muted-foreground text-xs">
                                            Numer transakcji:{' '}
                                            {transaction.providerReference}
                                        </p>
                                    </td>
                                    <td className="px-4 py-3">
                                        {formatDateTime(
                                            transaction.completedAt,
                                        )}
                                    </td>
                                    <td className="px-4 py-3 text-right tabular-nums">
                                        {formatMoney(transaction.amount, {
                                            currency: transaction.currency,
                                        })}
                                    </td>
                                    <td className="px-4 py-3 text-right tabular-nums">
                                        {formatMoney(
                                            transaction.platformFeeAmount,
                                            { currency: transaction.currency },
                                        )}
                                    </td>
                                    <td className="px-4 py-3 text-right tabular-nums">
                                        {formatMoney(
                                            transaction.providerFeeAmount,
                                            { currency: transaction.currency },
                                        )}
                                    </td>
                                    <td className="px-4 py-3 text-right tabular-nums">
                                        {formatMoney(transaction.sellerAmount, {
                                            currency: transaction.currency,
                                        })}
                                    </td>
                                    <td className="py-3 pl-4 text-right font-bold tabular-nums">
                                        {formatMoney(
                                            transaction.providerNetAmount,
                                            { currency: transaction.currency },
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
            {transactionsTotalCount > transactions.length && (
                <p className="text-muted-foreground mt-3 text-sm">
                    Pokazano {transactions.length} z {transactionsTotalCount}{' '}
                    transakcji.
                </p>
            )}
        </CardContent>
    </Card>
);
