# Data sensitivity classification (`data_sensitivity`)

An **additional** line of defence on top of tenant isolation and module gates,
never a replacement for either. The order of the checks is fixed:

1. **The tenant scope** decides which rows exist for this subject at all.
2. **The module's `view` gate** decides whether the panel section opens.
3. **The classification** decides whether the sensitive columns of an
   *already visible* row are readable.

The classification cannot stand in for either of the first two steps. If a query
does not filter by school, no tag will fix that.

## A tag is not a check

This separation is the whole idea (`L26-ABAC-03`):

- **The tag** says *what* a piece of data is. It sits on an entity or on a field.
- **The policy** says *who* may read it. There is exactly one:
  `can_read_sensitivity(membership, sensitivity, module=...)` in
  `apps/backend/apps/schools/sensitivity.py`.

Because of that, adding a new sensitive field means **tagging it**, not editing a
dozen permission gates and hoping none was missed.

## Four levels

| Level | What it covers | Who reads it |
|---|---|---|
| `PUBLIC` | the school's public profile, ratings | anyone the module gate let in |
| `OPERATIONAL` | course progress, lessons, calendar | anyone the module gate let in |
| `PERSONAL` | PKK, medical certificates, document numbers | `is_office`, `is_owner` **or** the `view` gate of the module the data belongs to |
| `FINANCIAL` | amounts, settlements, pay | `finances:view` and nothing else |

`OPERATIONAL` and `PUBLIC` add no second gate, and that is exactly what makes the
other two levels mean something. If everything were sensitive, nothing would be.

**There is no separate `can_view_personal` attribute.** One more flag that nobody
sets correctly is worse than using the ones that already work.

## Where the tag lives

**A whole entity**: a class attribute on the model.

```python
class CoursePayment(models.Model):
    data_sensitivity = DataSensitivity.FINANCIAL
```

Deliberately **not a database column**. The value is a property of the *type*,
identical in every row: a column would store the same constant a million times
and invite editing it per row, which is precisely how a classification stops
meaning anything.

Every model with a uniform sensitivity declares a `data_sensitivity` class
attribute. The current set is whatever
`grep -rn "data_sensitivity =" apps/backend/apps` returns, so do not keep a
copy of it here: the list grew from three models to twelve while this
paragraph still named three.

**A mixed entity** (a student, say, where progress is operational but a document
number is personal): a `{field: level}` map and `readable_fields()` in the
presenter.

```python
visible = readable_fields(membership, {
    "progress": DataSensitivity.OPERATIONAL,
    "paid_amount": DataSensitivity.FINANCIAL,
}, module="students")
```

## Harmless by default, fail-closed on an error

An entity with no tag reads as `OPERATIONAL`, because otherwise every new model
would be either a leak or a lockout. An **unknown level and a missing membership
both read as no access**, however: a typo in the classification must not open
data quietly.

## The export ceiling

`can_export_data(membership, sensitivity, module=...)` answers the question "may
this level of data be exported?", and it **resolves exactly like a read**. Export
is not a weaker right than the screen but a stronger one: the data leaves the
system and stops being revocable. So the rule reads: **never export a field the
subject could not read on screen.**

The separate name exists so that export sites say plainly what they are asking,
and so that on the day the two rules diverge, they diverge in one place rather
than in a dozen CSV generators.

The first consumer is the **finance export**. The endpoint is finance-gated, but
the file is not purely financial: its first two columns are the student's name
and e-mail. Whoever got the books did not thereby get the address book, so those
columns are **blanked** (not removed) for a subject without access to personal
data. Blanked, because a CSV with a varying number of columns would break every
spreadsheet that reads it.
