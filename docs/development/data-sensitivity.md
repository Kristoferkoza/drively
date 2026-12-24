# Data sensitivity classification (`data_sensitivity`)

What protects data in this product is tenant isolation (row level security and
the school filter), the module gates built on permission keys and the data scope
(`data_scope`) of a membership. The classification below sits under them and
does not replace any:

1. **The tenant scope** decides which rows exist for this subject at all.
2. **The module's `view` gate** decides whether the panel section opens.
3. **A named sensitivity check** decides, at the few places that call it,
   whether sensitive columns of an _already visible_ row are readable.

## The attribute describes, the call site checks

A model's `data_sensitivity` class attribute **is a description, not a gate**.
Nothing reads it at run time: a model tagged `PERSONAL` (the candidate profile,
say) is protected by the tenant floor, its module gate and the data scope, not by
the tag. Columns are filtered only where a serializer or an export names the
level it reads and asks the one policy,
`can_read_sensitivity(membership, sensitivity, module=...)` in
`apps/backend/apps/schools/sensitivity.py`. Today that is three places: the
financial fields of the student list (`serializers/students.py`, FINANCIAL), and
the finance overview (`services/finance_reports.py`) and its CSV
(`services/finance_csv.py`, through `can_export_data`), whose name and e-mail
columns need PERSONAL on `students`.

A new sensitive column is therefore protected by adding that call where the
column is serialized, with a test on the refusal, not by tagging the model.

## Four levels

| Level         | What it covers                              | Who reads it                                                                      |
| ------------- | ------------------------------------------- | --------------------------------------------------------------------------------- |
| `PUBLIC`      | the school's public profile, ratings        | anyone the module gate let in                                                     |
| `OPERATIONAL` | course progress, lessons, calendar          | anyone the module gate let in                                                     |
| `PERSONAL`    | PKK, medical certificates, document numbers | the `view` gate of the module the data belongs to (`{module}:view`), nothing else |
| `FINANCIAL`   | amounts, settlements, pay                   | `finances:view` and nothing else                                                  |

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

Deliberately **not a database column**. The value is a property of the _type_,
identical in every row: a column would store the same constant a million times
and invite editing it per row, which is precisely how a classification stops
meaning anything.

Models with a uniform sensitivity declare a `data_sensitivity` class attribute
as documentation of what they hold. The current set is whatever
`grep -rn "data_sensitivity =" apps/backend/apps` returns, so do not keep a
copy of it here.

## Fail-closed on an error

`can_read_sensitivity` reads an **unknown level and a missing membership as no
access**: a typo in a call site must not open data quietly.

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
