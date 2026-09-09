import type { ReactNode } from 'react';

interface AuthScreenProps {
    children: ReactNode;
}

// The centred auth column shared by the reset, forgot, check-email, confirm and
// consents screens. Login and register keep their own divergent shells.
export const AuthScreen = ({ children }: AuthScreenProps) => (
    <div className="flex min-h-full flex-col justify-center px-6 py-12 lg:px-12 xl:px-20">
        <div className="mx-auto w-full max-w-md space-y-8">{children}</div>
    </div>
);
