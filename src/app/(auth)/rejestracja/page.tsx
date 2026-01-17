import { LogoLink } from '@/components/LogoLink';

import { RegisterWizard } from './components/RegisterWizard';

export default function RegistrationPage() {
    return (
        <div className="flex min-h-full flex-col gap-8 p-6 sm:p-10 lg:justify-center">
            <div className="flex justify-center">
                <LogoLink />
            </div>

            <div className="mx-auto w-full max-w-md">
                <RegisterWizard />
            </div>
        </div>
    );
}
