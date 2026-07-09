# Rebrand persisted payment-catalog copy from Drively to Drivingo.
# Only human-readable name/description/label fields are touched; technical
# identifiers (code slugs like "drively-premium", source_id, metadata) are
# deliberately preserved, mirroring the source-of-truth change in catalog.py.
from django.db import migrations

OLD = "Drively"
NEW = "Drivingo"

# model name -> text fields carrying user-facing brand copy
BRAND_FIELDS = {
    "PaymentProduct": ("name", "description"),
    "PaymentPrice": ("label",),
    "PaymentCommissionPolicy": ("name",),
    "PaymentProviderFeePolicy": ("name",),
}


def _rename(apps, old, new):
    for model_name, fields in BRAND_FIELDS.items():
        model = apps.get_model("payments", model_name)
        for field in fields:
            for row in model.objects.filter(**{f"{field}__contains": old}):
                setattr(row, field, getattr(row, field).replace(old, new))
                row.save(update_fields=[field])


def forward(apps, schema_editor):
    _rename(apps, OLD, NEW)


def backward(apps, schema_editor):
    _rename(apps, NEW, OLD)


class Migration(migrations.Migration):
    dependencies = [
        ("payments", "0023_school_service_product"),
    ]

    operations = [
        migrations.RunPython(forward, backward),
    ]
