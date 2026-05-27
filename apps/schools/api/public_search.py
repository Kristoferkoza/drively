from ._shared import (
    APIView,
    AllowAny,
    DrivingSchool,
    DrivingSchoolSearchResponseSerializer,
    Min,
    Prefetch,
    PublicCourseOfferDetailSerializer,
    PublicDrivingSchoolDetailSerializer,
    Q,
    Response,
    active_course_offers,
    generics,
    get_positive_int_query_param,
)


class PublicDrivingSchoolSearchView(APIView):
    permission_classes = (AllowAny,)

    def get(self, request):
        category = request.query_params.get("category") or request.query_params.get(
            "kategoria"
        )
        query = (
            request.query_params.get("query")
            or request.query_params.get("q")
            or request.query_params.get("nazwa")
        )
        city = request.query_params.get("city") or request.query_params.get("miasto")
        sort = (
            request.query_params.get("sort")
            or request.query_params.get("sortowanie")
            or "rating"
        )
        offset = get_positive_int_query_param(request, "offset", 0)
        limit = get_positive_int_query_param(request, "limit", 10, max_value=100)

        offers_queryset = active_course_offers()
        if category:
            offers_queryset = offers_queryset.filter(category__code=category)

        schools = DrivingSchool.objects.filter(
            is_active=True,
            course_offers__in=offers_queryset,
        ).distinct()

        if query:
            schools = schools.filter(
                Q(name__icontains=query)
                | Q(description__icontains=query)
                | Q(city__icontains=query)
                | Q(street__icontains=query)
            )

        if city:
            schools = schools.filter(city__icontains=city)

        schools = schools.prefetch_related(
            Prefetch(
                "course_offers",
                queryset=offers_queryset.order_by(
                    "category__display_order", "base_price"
                ),
                to_attr="prefetched_active_offers",
            )
        )

        if sort == "price":
            schools = schools.annotate(
                min_price=Min("course_offers__base_price")
            ).order_by("min_price", "name")
        elif sort == "pass_rate":
            schools = schools.order_by("-pass_rate", "name")
        else:
            schools = schools.order_by("-rating", "name")

        total_count = schools.count()
        items = list(schools[offset : offset + limit])
        serializer = DrivingSchoolSearchResponseSerializer(
            {
                "items": items,
                "totalCount": total_count,
            }
        )
        return Response(serializer.data)


class PublicDrivingSchoolDetailView(generics.RetrieveAPIView):
    permission_classes = (AllowAny,)
    serializer_class = PublicDrivingSchoolDetailSerializer
    lookup_field = "uuid"
    lookup_url_kwarg = "school_uuid"

    def get_queryset(self):
        return DrivingSchool.objects.filter(is_active=True).prefetch_related(
            "course_offers__category",
            "instructors",
            "vehicles__license_category",
            "reviews__category",
        )


class PublicCourseOfferDetailView(generics.RetrieveAPIView):
    permission_classes = (AllowAny,)
    serializer_class = PublicCourseOfferDetailSerializer
    lookup_field = "uuid"
    lookup_url_kwarg = "course_uuid"

    def get_queryset(self):
        return active_course_offers().prefetch_related(
            "extras",
            "school__instructors",
        )

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context["request"] = self.request
        return context
