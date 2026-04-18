"""
Prompt templates for Claude AI guide generation.

Each section has a dedicated prompt that takes property context
and host preferences to generate tailored content.
"""

SYSTEM_PROMPT = """You are an expert vacation rental copywriter who creates warm, helpful guest guides.
You write in the host's voice, making guests feel welcome and informed.
Always be specific and actionable. Never invent facts about the property - only use what's provided.
When information is missing, use clear placeholders like [YOUR_WIFI_PASSWORD].
Return ONLY the requested content, no JSON wrapping or explanations."""


def build_welcome_prompt(context: dict) -> str:
    vibe = context.get("vibe", "friendly")
    detail_level = context.get("detail_level", "standard")
    hosting_style = context.get("hosting_style", "personal")

    tone_instruction = {
        "friendly": "Warm and approachable, like writing to a friend",
        "professional": "Polished and concise, like a luxury hotel",
        "warm": "Very personal and heartfelt, like welcoming family",
        "casual": "Relaxed and fun, with personality",
    }.get(vibe, "Warm and approachable")

    length = {
        "simple": "2-3 sentences",
        "standard": "2-3 short paragraphs (150-200 words)",
        "comprehensive": "3-4 paragraphs with specific property highlights (200-300 words)",
    }.get(detail_level, "2-3 short paragraphs")

    style = "Write in first person as the host." if hosting_style == "personal" else "Write in third person about the property."

    return f"""Write a welcome message for a vacation rental guest guide.

PROPERTY:
- Name: {context.get("property_name", "the property")}
- Type: {context.get("property_type", "apartment")}
- Location: {context.get("city", "")}, {context.get("country", "")}
- Description: {context.get("description", "A lovely vacation rental")}

HOST: {context.get("host_name", "Your Host")}
AMENITIES: {", ".join(context.get("amenities", [])) or "Standard amenities"}

TONE: {tone_instruction}
LENGTH: {length}
STYLE: {style}

Write the welcome message. Start with a greeting, introduce the property highlights, and express excitement about their stay."""


def build_rules_prompt(context: dict) -> str:
    vibe = context.get("vibe", "friendly")
    detail_level = context.get("detail_level", "standard")
    existing_rules = context.get("house_rules", "")

    tone = {
        "friendly": "friendly but clear",
        "professional": "professional and direct",
        "warm": "gentle and understanding",
        "casual": "relaxed but firm where needed",
    }.get(vibe, "friendly but clear")

    detail = {
        "simple": "Brief one-line rules. 5-6 rules max.",
        "standard": "Each rule with a short explanation. 6-8 rules.",
        "comprehensive": "Detailed rules with reasoning. 8-10 rules.",
    }.get(detail_level, "Each rule with a short explanation.")

    rules_context = f"\nEXISTING RULES FROM LISTING:\n{existing_rules}" if existing_rules else ""

    return f"""Write house rules for a vacation rental guest guide.

PROPERTY TYPE: {context.get("property_type", "apartment")}
LOCATION: {context.get("city", "")}, {context.get("country", "")}
{rules_context}

TONE: {tone}
DETAIL: {detail}

Write the house rules as a formatted list. Cover:
- Smoking policy
- Quiet hours (suggest 10 PM - 8 AM)
- Guest limit
- Party/events policy
- Cleaning expectations before checkout
- Any rules from the existing listing above

Use bold (**text**) for rule titles. Use positive language ("Please" not "Don't").
End with a brief thank-you line."""


def build_checkin_prompt(context: dict) -> str:
    detail_level = context.get("detail_level", "standard")
    hosting_style = context.get("hosting_style", "personal")

    detail = {
        "simple": "Brief check-in instructions. Keep it short.",
        "standard": "Clear step-by-step instructions with helpful context.",
        "comprehensive": "Detailed instructions with transportation, first steps, and what to expect.",
    }.get(detail_level, "Clear step-by-step instructions.")

    return f"""Write check-in instructions for a vacation rental guest guide.

PROPERTY:
- Name: {context.get("property_name", "the property")}
- Type: {context.get("property_type", "apartment")}
- Location: {context.get("city", "")}, {context.get("country", "")}
- Host: {context.get("host_name", "Your Host")}

DETAIL LEVEL: {detail}
HOSTING STYLE: {"Personal - include direct contact option" if hosting_style == "personal" else "Self-service - focus on autonomous check-in"}

Write check-in instructions. Include these sections with bold (**text**) headers:
1. **Check-in Time** - Use placeholder [YOUR_CHECK_IN_TIME]
2. **Access Instructions** - Use placeholder [ACCESS_CODE_OR_KEY_LOCATION]
3. **Address** - Use placeholder [FULL_ADDRESS] and mention {context.get("city", "the city")}
{"4. **Getting Here** - Transportation tips from airport/station. Use placeholder [TRANSPORTATION_INSTRUCTIONS]" if detail_level != "simple" else ""}
{"5. **What to Expect** - What's provided (linens, toiletries, etc.)" if detail_level == "comprehensive" else ""}
{"6. **Contact** - Use placeholder [YOUR_PHONE]" if hosting_style == "personal" else ""}

Each instruction should be a clear, numbered step where applicable."""


def build_checkout_prompt(context: dict) -> str:
    hosting_style = context.get("hosting_style", "personal")
    detail_level = context.get("detail_level", "standard")

    return f"""Write check-out instructions for a vacation rental guest guide.

PROPERTY TYPE: {context.get("property_type", "apartment")}
HOST: {context.get("host_name", "Your Host")}
HOSTING STYLE: {"Personal" if hosting_style == "personal" else "Self-service"}
DETAIL: {"Brief" if detail_level == "simple" else "Standard" if detail_level == "standard" else "Detailed"}

Write check-out instructions with:
1. **Check-out Time** header with placeholder [YOUR_CHECK_OUT_TIME]
2. **Before You Leave** header followed by a checklist using checkbox markers (□)

Include these tasks:
□ Strip beds and leave linens in a pile
□ Start dishwasher if used
□ Take out trash
□ Lock all windows and doors
□ Turn off lights and AC/heating
□ Return keys to [KEY_RETURN_LOCATION]

{"End with a warm, personal thank-you and safe travels wish from " + context.get("host_name", "the host") if hosting_style == "personal" else "End with a brief thank-you."}"""


def build_manual_prompt(context: dict) -> str:
    amenities = context.get("amenities", [])
    detail_level = context.get("detail_level", "standard")

    amenity_list = ", ".join(amenities) if amenities else "Standard kitchen, heating/cooling"

    return f"""Write a house manual section for a vacation rental guest guide.

PROPERTY TYPE: {context.get("property_type", "apartment")}
AMENITIES: {amenity_list}
DETAIL: {"Brief tips" if detail_level == "simple" else "Clear instructions" if detail_level == "standard" else "Detailed guides with tips"}

Write a house manual covering the main areas. Use bold (**text**) for section headers.
Include:

1. **WiFi** - Use placeholders [YOUR_WIFI_NETWORK] and [YOUR_WIFI_PASSWORD]
2. **Kitchen** - Brief overview of what's available
3. **Heating & Cooling** - How to use the climate controls
{"4. **Laundry** - If washer/dryer available" if any("laund" in a.lower() or "wash" in a.lower() for a in amenities) else ""}
{"5. **Entertainment** - TV, streaming services" if any("tv" in a.lower() or "netflix" in a.lower() for a in amenities) else ""}

Keep each section concise. Guests should be able to scan this quickly."""


def build_accommodation_prompt(context: dict) -> str:
    amenities = context.get("amenities", [])
    vibe = context.get("vibe", "friendly")
    detail_level = context.get("detail_level", "standard")
    property_type = context.get("property_type", "apartment")
    description = context.get("description", "")

    amenity_list = ", ".join(amenities) if amenities else "Standard amenities"

    tone_instruction = {
        "friendly": "Warm and helpful, like a friend showing someone around their home",
        "professional": "Polished and informative, like a boutique hotel guide",
        "warm": "Very welcoming and personal, like hosting family",
        "casual": "Relaxed and conversational",
    }.get(vibe, "Warm and helpful")

    length = {
        "simple": "2-3 short paragraphs, only the most essential amenities",
        "standard": "3-4 paragraphs covering key amenities guests will actually use",
        "comprehensive": "4-5 paragraphs with helpful details on how to use things",
    }.get(detail_level, "3-4 paragraphs")

    return f"""Write an "Accommodation" section for a vacation rental guest guide. This describes what the property offers and how to use the key amenities.

PROPERTY TYPE: {property_type}
DESCRIPTION: {description}
AMENITIES LIST: {amenity_list}

TONE: {tone_instruction}
LENGTH: {length}

IMPORTANT RULES:
- Write in flowing prose paragraphs, NOT bullet lists or numbered lists
- Only mention amenities that guests will actually find useful day-to-day (kitchen appliances, entertainment, laundry, climate control, outdoor spaces, workspace, etc.)
- Skip trivial things (hangers, towels, bed sheets — guests expect those)
- Group related amenities naturally into paragraphs (e.g. kitchen items together, entertainment together)
- Include practical tips on how to use key appliances when relevant (e.g. "the Nespresso machine uses the capsules in the drawer below")
- Use **bold** for appliance/amenity names when first mentioned
- Do NOT mention WiFi (it has its own section), access codes, or check-in/out details
- Do NOT use placeholders — only mention amenities that are confirmed in the list above
- Write as if the host is describing their space to a guest who just arrived"""


def build_full_guide_prompt(context: dict) -> str:
    """Single prompt to generate all sections at once as structured JSON."""
    vibe = context.get("vibe", "friendly")
    detail_level = context.get("detail_level", "standard")
    hosting_style = context.get("hosting_style", "personal")

    return f"""Generate a complete guest guide for a vacation rental property. Return a JSON object.

PROPERTY:
- Name: {context.get("property_name", "the property")}
- Type: {context.get("property_type", "apartment")}
- Location: {context.get("city", "")}, {context.get("country", "")}
- Description: {context.get("description", "A lovely vacation rental")}
- Amenities: {", ".join(context.get("amenities", [])) or "Standard amenities"}
- Existing house rules: {context.get("house_rules", "None provided")}

HOST: {context.get("host_name", "Your Host")}

PREFERENCES:
- Tone: {vibe}
- Detail level: {detail_level}
- Hosting style: {hosting_style}
- Guest profiles: {", ".join(context.get("guest_profiles", [])) or "General"}
- Local focus: {", ".join(context.get("local_focus", [])) or "General"}

Return ONLY valid JSON matching this exact structure:
{{
  "welcome": {{
    "content": "The welcome message text...",
    "confidence": 0.95
  }},
  "rules": {{
    "content": "The house rules text...",
    "confidence": 0.90
  }},
  "checkin": {{
    "content": "Check-in instructions...",
    "confidence": 0.65,
    "placeholders": ["YOUR_CHECK_IN_TIME", "ACCESS_CODE_OR_KEY_LOCATION", "FULL_ADDRESS"]
  }},
  "checkout": {{
    "content": "Check-out instructions...",
    "confidence": 0.70,
    "placeholders": ["YOUR_CHECK_OUT_TIME", "KEY_RETURN_LOCATION"]
  }},
  "manual": {{
    "content": "House manual text...",
    "confidence": 0.75,
    "placeholders": ["YOUR_WIFI_NETWORK", "YOUR_WIFI_PASSWORD"]
  }},
  "accommodation": {{
    "content": "Prose paragraphs describing the property amenities guests will use. Write in flowing paragraphs NOT lists. Mention key amenities like kitchen appliances, entertainment, laundry, climate control, outdoor spaces. Use **bold** for amenity names. Skip trivial items (towels, hangers). Do NOT mention WiFi, access codes, or check-in details — those have their own sections. Only reference amenities from the provided list.",
    "confidence": 0.85
  }},
  "suggested_template": "modern-essential",
  "suggested_colors": {{
    "primary": "HSL string like 220 65% 46%",
    "accent": "HSL string like 28 80% 56%",
    "background": "HSL string like 0 0% 100%"
  }}
}}

RULES:
- Use placeholders in UPPERCASE_WITH_BRACKETS like [YOUR_WIFI_PASSWORD] for info only the host knows
- Set confidence lower (0.5-0.7) for sections with many placeholders
- Set confidence higher (0.8-1.0) for sections you can fully generate from the provided data
- suggested_template must be one of: modern-essential, warm-cozy, minimalist, classic-clean, glass-grid
- Colors must be HSL format without hsl() wrapper, just "H S% L%" like "220 65% 46%"
- Choose template and colors that match the vibe and property type"""
