from ..common import get_material_duration_range_label


class DriverZoneModerationSubmissionLabelMixin:
    def get_legalScopeLabel(self, post):
        return post.get_legal_scope_display() if post.legal_scope else ""

    def get_legalImpactLevelLabel(self, post):
        if not post.legal_impact_level:
            return ""

        return post.get_legal_impact_level_display()

    def get_materialTypeLabel(self, post):
        return post.get_material_type_display() if post.material_type else ""

    def get_learningCategoryLabel(self, post):
        return post.get_learning_category_display() if post.learning_category else ""

    def get_courseStageLabel(self, post):
        return post.get_course_stage_display() if post.course_stage else ""

    def get_priceTypeLabel(self, post):
        return post.get_price_type_display() if post.price_type else ""

    def get_materialDifficultyLevelLabel(self, post):
        if not post.material_difficulty_level:
            return ""

        return post.get_material_difficulty_level_display()

    def get_materialDurationRangeLabel(self, post):
        return get_material_duration_range_label(post.estimated_learning_minutes)

    def get_commercialLabelLabel(self, post):
        return post.get_commercial_label_display() if post.commercial_label else ""

    def get_authorVerificationStatusLabel(self, post):
        if not post.author_verification_status:
            return ""

        return post.get_author_verification_status_display()

    def get_contentFreshnessStatusLabel(self, post):
        if not post.content_freshness_status:
            return ""

        return post.get_content_freshness_status_display()

    def get_employerVerificationStatusLabel(self, post):
        if not post.employer_verification_status:
            return ""

        return post.get_employer_verification_status_display()

    def get_jobOfferTypeLabel(self, post):
        return post.get_job_offer_type_display() if post.job_offer_type else ""

    def get_jobContractTypeLabel(self, post):
        return post.get_job_contract_type_display() if post.job_contract_type else ""

    def get_jobWorkModeLabel(self, post):
        return post.get_job_work_mode_display() if post.job_work_mode else ""

    def get_jobExperienceLevelLabel(self, post):
        return (
            post.get_job_experience_level_display()
            if post.job_experience_level
            else ""
        )

    def get_rejectionReasonLabel(self, post):
        return post.get_rejection_reason_display() if post.rejection_reason else ""
