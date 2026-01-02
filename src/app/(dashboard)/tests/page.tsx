import { Button } from '@/components/ui/button';

export default function Page() {
    return (
        <div className="bg-background min-h-screen p-6 md:p-10">
            <div className="mx-auto max-w-5xl space-y-10">
                <header className="space-y-1">
                    <h1 className="text-2xl font-bold text-gray-900">
                        Button playground
                    </h1>
                    <p className="text-sm text-gray-600">
                        Wszystkie warianty i rozmiary (default / sm / circle) +
                        disabled.
                    </p>
                </header>

                {/* Filled */}
                <section className="space-y-4">
                    <h2 className="text-sm font-bold tracking-wide text-gray-600 uppercase">
                        Filled
                    </h2>

                    <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5">
                        <div className="flex flex-wrap items-center gap-3">
                            <Button variant="default">Primary</Button>
                            <Button variant="secondary">Secondary</Button>
                            <Button variant="success">Success</Button>
                            <Button variant="destructive">Destructive</Button>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                            <Button variant="default" disabled>
                                Primary disabled
                            </Button>
                            <Button variant="secondary" disabled>
                                Secondary disabled
                            </Button>
                            <Button variant="success" disabled>
                                Success disabled
                            </Button>
                            <Button variant="destructive" disabled>
                                Destructive disabled
                            </Button>
                        </div>
                    </div>
                </section>

                {/* Outline / Ghost / Link */}
                <section className="space-y-4">
                    <h2 className="text-sm font-bold tracking-wide text-gray-600 uppercase">
                        Outline / Ghost / Link
                    </h2>

                    <div className="space-y-4 rounded-2xl border border-gray-200 bg-white p-5">
                        <div className="flex flex-wrap items-center gap-3">
                            <Button variant="outline">Outline</Button>
                            <Button variant="destructive-outline">
                                Destructive outline
                            </Button>
                            <Button variant="ghost">Ghost</Button>
                            <Button variant="link">Link</Button>
                        </div>

                        <div className="flex flex-wrap items-center gap-3">
                            <Button variant="outline" disabled>
                                Outline disabled
                            </Button>
                            <Button variant="destructive-outline" disabled>
                                Destructive outline disabled
                            </Button>
                            <Button variant="ghost" disabled>
                                Ghost disabled
                            </Button>
                            <Button variant="link" disabled>
                                Link disabled
                            </Button>
                        </div>
                    </div>
                </section>

                {/* Sizes */}
                <section className="space-y-4">
                    <h2 className="text-sm font-bold tracking-wide text-gray-600 uppercase">
                        Sizes
                    </h2>

                    <div className="space-y-6 rounded-2xl border border-gray-200 bg-white p-5">
                        <div className="space-y-2">
                            <p className="text-xs font-bold tracking-wide text-gray-600 uppercase">
                                Default
                            </p>
                            <div className="flex flex-wrap items-center gap-3">
                                <Button variant="default">Primary</Button>
                                <Button variant="secondary">Secondary</Button>
                                <Button variant="outline">Outline</Button>
                                <Button variant="ghost">Ghost</Button>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <p className="text-xs font-bold tracking-wide text-gray-600 uppercase">
                                Small
                            </p>
                            <div className="flex flex-wrap items-center gap-3">
                                <Button variant="default" size="sm">
                                    Primary
                                </Button>
                                <Button variant="secondary" size="sm">
                                    Secondary
                                </Button>
                                <Button variant="outline" size="sm">
                                    Outline
                                </Button>
                                <Button variant="ghost" size="sm">
                                    Ghost
                                </Button>
                                <Button variant="link" size="sm">
                                    Link
                                </Button>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <p className="text-xs font-bold tracking-wide text-gray-600 uppercase">
                                Circle (icon-only)
                            </p>
                            <div className="flex flex-wrap items-center gap-3">
                                <Button
                                    variant="default"
                                    size="circle"
                                    aria-label="Primary circle"
                                >
                                    +
                                </Button>
                                <Button
                                    variant="secondary"
                                    size="circle"
                                    aria-label="Secondary circle"
                                >
                                    +
                                </Button>
                                <Button
                                    variant="success"
                                    size="circle"
                                    aria-label="Success circle"
                                >
                                    ✓
                                </Button>
                                <Button
                                    variant="destructive"
                                    size="circle"
                                    aria-label="Destructive circle"
                                >
                                    ×
                                </Button>
                                <Button
                                    variant="outline"
                                    size="circle"
                                    aria-label="Outline circle"
                                >
                                    ○
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="circle"
                                    aria-label="Ghost circle"
                                >
                                    •
                                </Button>
                            </div>
                        </div>

                        <div className="space-y-2">
                            <p className="text-xs font-bold tracking-wide text-gray-600 uppercase">
                                Disabled circles
                            </p>
                            <div className="flex flex-wrap items-center gap-3">
                                <Button
                                    variant="default"
                                    size="circle"
                                    disabled
                                    aria-label="Primary disabled"
                                >
                                    +
                                </Button>
                                <Button
                                    variant="secondary"
                                    size="circle"
                                    disabled
                                    aria-label="Secondary disabled"
                                >
                                    +
                                </Button>
                                <Button
                                    variant="success"
                                    size="circle"
                                    disabled
                                    aria-label="Success disabled"
                                >
                                    ✓
                                </Button>
                                <Button
                                    variant="destructive"
                                    size="circle"
                                    disabled
                                    aria-label="Destructive disabled"
                                >
                                    x
                                </Button>
                                <Button
                                    variant="outline"
                                    size="circle"
                                    disabled
                                    aria-label="Outline disabled"
                                >
                                    ○
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="circle"
                                    disabled
                                    aria-label="Ghost disabled"
                                >
                                    •
                                </Button>
                            </div>
                        </div>
                    </div>
                </section>

                <footer className="text-xs text-gray-500">
                    Tip: przetestuj focus Tabem (focus-visible ring).
                </footer>
            </div>
        </div>
    );
}
