interface JsonLdProps {
    data: object;
}

// Escape "<" chroni przed wstrzyknieciem "</script>" z danych.
export const JsonLd = ({ data }: JsonLdProps) => (
    <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
            __html: JSON.stringify(data).replaceAll('<', '\\u003c'),
        }}
    />
);
