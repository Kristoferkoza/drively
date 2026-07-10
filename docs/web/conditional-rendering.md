# Conditional rendering

Use the most direct conditional-rendering form that matches the UI branch.

## Optional JSX

When a component should render a JSX fragment only when a condition is truthy, prefer `&&` instead of a ternary that returns `null`:

```tsx
{
    exam.resultNote && (
        <div className="text-muted-foreground max-w-80 text-xs leading-relaxed">
            {exam.resultNote}
        </div>
    );
}
```

Avoid this form for simple optional JSX:

```tsx
{
    exam.resultNote ? (
        <div className="text-muted-foreground max-w-80 text-xs leading-relaxed">
            {exam.resultNote}
        </div>
    ) : null;
}
```

## When to keep a ternary

Keep a ternary when there are two real UI branches, for example a loading state versus an icon, or one call-to-action versus another. This keeps the alternatives explicit and avoids mixing unrelated choices into chained `&&` expressions.

```tsx
{
    pending ? <Spinner /> : <Save className="size-4" aria-hidden="true" />;
}
```

Keep a ternary or use an explicit boolean expression when the condition can be a number or another value that React could render by accident. For counts, prefer a boolean comparison such as `items.length > 0 && (...)` rather than `items.length && (...)`.

## Grouping complex conditions

Wrap `||` conditions in parentheses before using `&&`, because `&&` has higher operator precedence than `||`:

```tsx
{
    (title || description) && (
        <CardHeader>
            {title && <CardTitle>{title}</CardTitle>}
            {description && <CardDescription>{description}</CardDescription>}
        </CardHeader>
    );
}
```
