"""Review payload builders for selector-level aggregates."""


def build_school_review_item(review):
    return {
        "uuid": review.uuid,
        "authorName": review.author_name,
        "authorAvatarUrl": review.author_avatar_url or None,
        "category": review.category.code,
        "categoryName": review.category.name,
        "rating": review.rating,
        "date": review.date,
        "comment": review.comment,
        "status": review.status,
        "statusLabel": review.get_status_display(),
    }


def build_school_review_items(reviews):
    return [build_school_review_item(review) for review in reviews]
