import { useFormContext } from 'react-hook-form';

import { DatePicker } from '@/components/date-picker';
import { EmailInput } from '@/components/inputs/EmailInput';
import { PasswordInput } from '@/components/inputs/PasswordInput';
import {
    FormControl,
    FormField,
    FormItem,
    FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

import type { RegisterFormValues } from '../lib/schemas';
import { StepHeader } from './StepHeader';

export const StepPersonal = () => {
    const { control } = useFormContext<RegisterFormValues>();

    return (
        <div className="space-y-4">
            <StepHeader
                title="Dane osobowe"
                description="Podaj podstawowe informacje o sobie"
            />

            <div className="grid grid-cols-2 gap-4">
                <FormField
                    control={control}
                    name="firstName"
                    render={({ field }) => (
                        <FormItem>
                            <Label htmlFor="firstName">Imię</Label>
                            <FormControl>
                                <Input
                                    id="firstName"
                                    placeholder="Jan"
                                    {...field}
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <FormField
                    control={control}
                    name="lastName"
                    render={({ field }) => (
                        <FormItem>
                            <Label htmlFor="lastName">Nazwisko</Label>
                            <FormControl>
                                <Input
                                    id="lastName"
                                    placeholder="Kowalski"
                                    {...field}
                                />
                            </FormControl>
                            <FormMessage />
                        </FormItem>
                    )}
                />
            </div>

            <FormField
                control={control}
                name="birthDate"
                render={({ field }) => (
                    <FormItem>
                        <Label htmlFor="birthDate">Data urodzenia</Label>
                        <FormControl>
                            <DatePicker
                                id="birthDate"
                                name={field.name}
                                value={field.value}
                                onValueChange={field.onChange}
                                onBlur={field.onBlur}
                                placeholder="Wybierz datę urodzenia"
                            />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            />

            <FormField
                control={control}
                name="email"
                render={({ field }) => (
                    <FormItem>
                        <Label htmlFor="email">Adres email</Label>
                        <FormControl>
                            <EmailInput
                                id="email"
                                placeholder="jan@example.com"
                                {...field}
                            />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            />

            <FormField
                control={control}
                name="phone"
                render={({ field }) => (
                    <FormItem>
                        <Label htmlFor="phone">Numer telefonu</Label>
                        <FormControl>
                            <Input
                                id="phone"
                                type="tel"
                                placeholder="+48 123 456 789"
                                {...field}
                            />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            />

            <FormField
                control={control}
                name="password"
                render={({ field }) => (
                    <FormItem>
                        <Label htmlFor="password">Hasło</Label>
                        <FormControl>
                            <PasswordInput
                                id="password"
                                placeholder="Min. 8 znaków"
                                autoComplete="new-password"
                                {...field}
                            />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            />

            <FormField
                control={control}
                name="confirmPassword"
                render={({ field }) => (
                    <FormItem>
                        <Label htmlFor="confirmPassword">Potwierdź hasło</Label>
                        <FormControl>
                            <PasswordInput
                                id="confirmPassword"
                                placeholder="Powtórz hasło"
                                autoComplete="new-password"
                                {...field}
                            />
                        </FormControl>
                        <FormMessage />
                    </FormItem>
                )}
            />
        </div>
    );
};
