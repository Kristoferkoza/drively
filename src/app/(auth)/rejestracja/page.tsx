import { LogoLink } from '@/components/LogoLink';

import { RegisterWizard } from './components/RegisterWizard';

export default function RegistrationPage() {
    return (
        <div className="flex flex-col justify-center space-y-8 p-6 sm:p-10">
            <div className="flex justify-center">
                <LogoLink />
            </div>
            <div className="mx-auto w-full max-w-md space-y-6">
                <RegisterWizard />
            </div>
        </div>
    );
}
