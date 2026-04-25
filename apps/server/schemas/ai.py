"""
Pydantic schemas for AI guide generation.
"""

from pydantic import BaseModel, Field


class AIGenerationLocation(BaseModel):
    city: str
    country: str
    address: str | None = None


class AIGenerationPreferences(BaseModel):
    guest_profile: list[str] = Field(default_factory=list)
    guest_profile_other: str | None = None
    local_focus: list[str] = Field(default_factory=list)
    hosting_style: str = "personal"
    detail_level: str = "standard"
    vibe: str = "friendly"


class AIGenerationRequest(BaseModel):
    """Request to generate a complete guest guide."""
    property_name: str
    property_type: str = "apartment"
    description: str = ""
    amenities: list[str] = Field(default_factory=list)
    house_rules: str | None = None
    location: AIGenerationLocation
    host_name: str = "Your Host"
    host_photo: str | None = None
    preferences: AIGenerationPreferences | None = None


class GeneratedSectionResponse(BaseModel):
    section: str
    content: str
    confidence: float
    needs_input: bool = False
    placeholders: list[str] = Field(default_factory=list)


class AIGenerationColors(BaseModel):
    primary: str
    accent: str
    background: str


class AIGenerationCustomization(BaseModel):
    template_id: str
    colors: AIGenerationColors
    booklet_title: str
    booklet_subtitle: str


class AIGenerationResponse(BaseModel):
    """Response with the complete generated guide."""
    sections: list[GeneratedSectionResponse]
    customization: AIGenerationCustomization
    enabled_modules: list[str]
    module_data: dict[str, dict]
    completeness_score: int


class RegenerateSectionRequest(BaseModel):
    """Request to regenerate a single section."""
    section: str
    property_name: str
    property_type: str = "apartment"
    description: str = ""
    amenities: list[str] = Field(default_factory=list)
    house_rules: str | None = None
    city: str = ""
    country: str = ""
    host_name: str = "Your Host"
    vibe: str = "friendly"
    detail_level: str = "standard"
    hosting_style: str = "personal"


class RegenerateSectionResponse(BaseModel):
    """Response with regenerated section content."""
    section: str
    content: str


# --- Guide review (post-completion scan) ---


class ReviewGuideModule(BaseModel):
    """Single module payload for guide review."""
    id: str
    data: dict[str, object] = Field(default_factory=dict)


class ReviewGuideRequest(BaseModel):
    """Request to scan guide content for issues."""
    modules: list[ReviewGuideModule] = Field(default_factory=list)


class ReviewGuideIssue(BaseModel):
    """One issue found by the AI scan."""
    type: str  # "nonsense" | "off" | "missing" | "placeholder" | "other"
    location: str  # e.g. "welcome-message.message"
    excerpt: str = ""  # problematic text or what's missing
    suggestion: str = ""


class ReviewGuideResponse(BaseModel):
    """Response with list of issues found."""
    issues: list[ReviewGuideIssue] = Field(default_factory=list)
