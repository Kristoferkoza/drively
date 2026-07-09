# Static table pattern

Entity lists that render tabular data should use `StaticTable` from `src/components/static-table` instead of assembling `TableHeader`, `TableRow` and `TableCell` in every feature component.

Feature modules keep the column skeleton next to the table view:

```text
components/
  ExampleList.tsx
  columns.tsx
```

`ExampleList.tsx` should stay responsible for page-specific states such as empty states, mobile card fallbacks, pagination and pending UI. `columns.tsx` should contain the table column definitions, cell renderers and small formatting helpers that are only useful for that table.

Use static column exports when the columns never change:

```tsx
export const paymentColumns = [
    createColumn<Payment>({
        header: 'Kursant',
        cell: (payment) => <span>{payment.studentName}</span>,
    }),
];
```

`createColumn` keeps the concrete cell value type while the table receives columns as
`StaticTableColumnDef<TData>`. Do not widen column lists with `any`; use
`createColumn<TData, TValue>()` when a cell needs the accessor value type.

Use a `get...Columns()` factory when cells need route identifiers, permission flags or option lists:

```tsx
export const getVehicleColumns = ({
    schoolUuid,
    canManageVehicles,
}: VehicleColumnsParams) => [
    createColumn<Vehicle>({
        header: 'Pojazd',
        cell: (vehicle) => vehicle.registrationNumber,
    }),
    ...(canManageVehicles
        ? [
              createColumn<Vehicle>({
                  header: 'Akcje',
                  cell: (vehicle) => (
                      <VehicleDialog
                          schoolUuid={schoolUuid}
                          vehicle={vehicle}
                      />
                  ),
                  width: 'fit',
              }),
          ]
        : []),
];
```

Do not import `@/components/ui/table` directly in feature modules unless the shared table abstraction cannot represent the required markup. Add a short comment when a route deliberately needs a one-off manual table.

Use these `StaticTable` props for common cases:

- `data` and `columns` for the row data and column definition array,
- `getRowKey` for stable row keys,
- `disabled` for pending filter transitions,
- `classNames` only for table-wide presentation tweaks; prefer per-column `headerClassName`, `cellClassName` and `width` for column-level layout.

The school work-panel tables for cennik, documents, exams, finances, vehicles and pass-rate attempts now follow this pattern. Students and staff already used the same convention.
