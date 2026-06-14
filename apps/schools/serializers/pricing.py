from .common import (
    CourseOfferVariantType,
    LicenseCategory,
    SchoolCourseExtra,
    SchoolCourseOffer,
    SchoolCourseVariant,
    serializers,
)


class SchoolCourseExtraManagementSerializer(serializers.ModelSerializer):
    uuid = serializers.UUIDField(required=False)
    isActive = serializers.BooleanField(source="is_active", default=True)

    class Meta:
        model = SchoolCourseExtra
        fields = ("uuid", "name", "description", "price", "isActive")
        extra_kwargs = {
            "name": {"required": True, "allow_blank": False},
            "description": {"required": False, "allow_blank": True},
            "price": {"min_value": 0},
        }


class SchoolCourseVariantManagementSerializer(serializers.ModelSerializer):
    uuid = serializers.UUIDField(required=False)
    variantType = serializers.ChoiceField(
        source="variant_type",
        choices=CourseOfferVariantType.choices,
        default=CourseOfferVariantType.STANDARD,
    )
    theoryHours = serializers.IntegerField(
        source="theory_hours",
        min_value=0,
        max_value=255,
    )
    practiceHours = serializers.IntegerField(
        source="practice_hours",
        min_value=0,
        max_value=255,
    )
    sortOrder = serializers.IntegerField(
        source="sort_order",
        min_value=0,
        max_value=255,
        default=0,
    )
    isDefault = serializers.BooleanField(source="is_default", default=False)
    isActive = serializers.BooleanField(source="is_active", default=True)
    acceptsEnrollments = serializers.BooleanField(source="accepts_enrollments", default=True)

    class Meta:
        model = SchoolCourseVariant
        fields = (
            "uuid",
            "variantType",
            "name",
            "description",
            "price",
            "theoryHours",
            "practiceHours",
            "sortOrder",
            "isDefault",
            "isActive",
            "acceptsEnrollments",
        )
        extra_kwargs = {
            "name": {"required": True, "allow_blank": False},
            "description": {"required": False, "allow_blank": True},
            "price": {"min_value": 0},
        }


class SchoolCourseOfferManagementSerializer(serializers.ModelSerializer):
    category = serializers.CharField(source="category.code")
    categoryName = serializers.CharField(source="category.name")
    basePrice = serializers.IntegerField(source="base_price")
    theoryHours = serializers.IntegerField(source="theory_hours")
    practiceHours = serializers.IntegerField(source="practice_hours")
    installmentsAvailable = serializers.BooleanField(source="installments_available")
    isActive = serializers.BooleanField(source="is_active")
    acceptsEnrollments = serializers.BooleanField(source="accepts_enrollments")
    createdAt = serializers.DateTimeField(source="created_at")
    updatedAt = serializers.DateTimeField(source="updated_at")
    extras = SchoolCourseExtraManagementSerializer(many=True)
    variants = SchoolCourseVariantManagementSerializer(many=True)

    class Meta:
        model = SchoolCourseOffer
        fields = (
            "uuid",
            "name",
            "category",
            "categoryName",
            "basePrice",
            "theoryHours",
            "practiceHours",
            "installmentsAvailable",
            "isActive",
            "acceptsEnrollments",
            "variants",
            "extras",
            "createdAt",
            "updatedAt",
        )


class SchoolCourseOfferWriteSerializer(serializers.Serializer):
    category = serializers.CharField(required=True)
    name = serializers.CharField(required=False, allow_blank=True, max_length=255)
    basePrice = serializers.IntegerField(required=False, min_value=0, default=0)
    theoryHours = serializers.IntegerField(
        required=False,
        min_value=0,
        max_value=255,
        default=30,
    )
    practiceHours = serializers.IntegerField(
        required=False,
        min_value=0,
        max_value=255,
        default=30,
    )
    installmentsAvailable = serializers.BooleanField(required=False, default=True)
    isActive = serializers.BooleanField(required=False, default=True)
    acceptsEnrollments = serializers.BooleanField(required=False, default=True)
    variants = SchoolCourseVariantManagementSerializer(many=True, required=False)
    extras = SchoolCourseExtraManagementSerializer(many=True, required=False)

    def validate_category(self, value):
        category_code = value.strip().upper()
        try:
            return LicenseCategory.objects.get(code=category_code, is_active=True)
        except LicenseCategory.DoesNotExist as exc:
            raise serializers.ValidationError("Nieprawidłowa kategoria prawa jazdy.") from exc

    def validate_variants(self, value):
        default_count = sum(1 for variant in value if variant.get("is_default"))
        if default_count > 1:
            raise serializers.ValidationError(
                "Tylko jeden wariant kursu może być oznaczony jako domyślny."
            )
        names = [variant["name"].strip().lower() for variant in value]
        if len(names) != len(set(names)):
            raise serializers.ValidationError("Nazwy wariantów kursu muszą być unikalne.")
        return value

    def validate(self, attrs):
        school = self.context["school"]
        category = attrs.get("category")
        if category is not None:
            queryset = SchoolCourseOffer.objects.filter(school=school, category=category)
            if self.instance is not None:
                queryset = queryset.exclude(pk=self.instance.pk)
            if queryset.exists():
                raise serializers.ValidationError(
                    {"category": "Oferta dla tej kategorii już istnieje."}
                )
        return attrs

    @staticmethod
    def _sync_extras(offer, extras_data):
        if extras_data is None:
            return

        seen_ids = []
        for extra_data in extras_data:
            extra_uuid = extra_data.pop("uuid", None)
            if extra_uuid:
                extra = offer.extras.filter(uuid=extra_uuid).first()
                if extra is None:
                    raise serializers.ValidationError(
                        {"extras": "Nie znaleziono dodatku kursu do edycji."}
                    )
                for field, value in extra_data.items():
                    setattr(extra, field, value)
                extra.save()
            else:
                extra = SchoolCourseExtra.objects.create(
                    course_offer=offer,
                    **extra_data,
                )
            seen_ids.append(extra.uuid)

        offer.extras.exclude(uuid__in=seen_ids).delete()

    @staticmethod
    def _sync_variants(offer, variants_data):
        if variants_data is None:
            return

        if any(variant_data.get("is_default") for variant_data in variants_data):
            offer.variants.update(is_default=False)

        seen_ids = []
        for variant_data in variants_data:
            variant_uuid = variant_data.pop("uuid", None)
            if variant_uuid:
                variant = offer.variants.filter(uuid=variant_uuid).first()
                if variant is None:
                    raise serializers.ValidationError(
                        {"variants": "Nie znaleziono wariantu kursu do edycji."}
                    )
                for field, value in variant_data.items():
                    setattr(variant, field, value)
                variant.save()
            else:
                variant = SchoolCourseVariant.objects.create(
                    course_offer=offer,
                    **variant_data,
                )
            seen_ids.append(variant.uuid)

        offer.variants.exclude(uuid__in=seen_ids).delete()

    def create(self, validated_data):
        extras_data = validated_data.pop("extras", None)
        variants_data = validated_data.pop("variants", None)
        school = self.context["school"]
        offer = SchoolCourseOffer.objects.create(
            school=school,
            category=validated_data.pop("category"),
            name=validated_data.get("name", ""),
            base_price=validated_data.get("basePrice", 0),
            theory_hours=validated_data.get("theoryHours", 30),
            practice_hours=validated_data.get("practiceHours", 30),
            installments_available=validated_data.get("installmentsAvailable", True),
            is_active=validated_data.get("isActive", True),
            accepts_enrollments=validated_data.get("acceptsEnrollments", True),
        )
        self._sync_variants(offer, variants_data)
        self._sync_extras(offer, extras_data)
        return offer

    def update(self, instance, validated_data):
        extras_data = validated_data.pop("extras", None)
        variants_data = validated_data.pop("variants", None)
        category = validated_data.pop("category", None)
        if category is not None:
            instance.category = category

        field_map = {
            "name": "name",
            "basePrice": "base_price",
            "theoryHours": "theory_hours",
            "practiceHours": "practice_hours",
            "installmentsAvailable": "installments_available",
            "isActive": "is_active",
            "acceptsEnrollments": "accepts_enrollments",
        }
        for input_key, model_field in field_map.items():
            if input_key in validated_data:
                setattr(instance, model_field, validated_data[input_key])

        instance.save()
        self._sync_variants(instance, variants_data)
        self._sync_extras(instance, extras_data)
        return instance
