"""
Mock Anthropic Client for development.

Returns realistic guide content without calling the API.
Mirrors the real client interface exactly.
"""

import asyncio
from typing import Any


class MockAnthropicClient:
    """Mock Anthropic client for development and testing."""

    async def generate_guide(self, context: dict[str, Any]) -> dict[str, Any]:
        """Generate a mock guide matching the real API response format."""
        await asyncio.sleep(0.5)  # Simulate network delay

        property_name = context.get("property_name", "Your Property")
        city = context.get("city", "the city")
        country = context.get("country", "France")
        host_name = context.get("host_name", "Your Host")
        property_type = context.get("property_type", "apartment")
        description = context.get("description", f"A lovely {property_type}")
        vibe = context.get("vibe", "friendly")
        hosting_style = context.get("hosting_style", "personal")
        detail_level = context.get("detail_level", "standard")

        # Generate vibe-appropriate welcome
        greeting = {
            "friendly": f"Welcome to {property_name}!",
            "professional": f"Welcome to {property_name}.",
            "warm": f"Welcome to {property_name}! We're so happy you're here.",
            "casual": f"Hey there! Welcome to {property_name}!",
        }.get(vibe, f"Welcome to {property_name}!")

        intro = (
            f"We're {host_name}, and we're thrilled to host you in our {property_type} in {city}, {country}."
            if hosting_style == "personal"
            else f"This {property_type} is located in {city}, {country}."
        )

        welcome_content = f"""{greeting}

{intro} {description}

{"We've prepared everything for your stay. " if detail_level == "comprehensive" else ""}Everything you need is in this guide. If you need anything, don't hesitate to reach out!

Enjoy {city}!"""

        # Rules
        rules_content = f"""To ensure everyone has a great experience, please follow these house rules:

**No Smoking**
This is a non-smoking property. Please smoke outside and dispose of cigarettes properly.

**Quiet Hours**
Please keep noise to a minimum after 10 PM out of respect for neighbors.

**Guest Limit**
The property is reserved for the number of guests you booked for. Additional guests must be approved in advance.

**No Parties or Events**
No parties or large gatherings. This helps us keep the space in great condition.

**Check-out Cleaning**
Please wash dishes, take out trash, and strip beds before leaving.

Thank you for respecting our home!"""

        # Check-in
        checkin_content = f"""Check-in begins at [YOUR_CHECK_IN_TIME]. Access instructions will be provided before your arrival so you can enter the {property_type} easily.
The key can be found at [KEY_LOCATION].
The {property_type} is located at [FULL_ADDRESS].
If you are arriving from the airport, please follow these transportation instructions: [TRANSPORTATION_INSTRUCTIONS].
The neighbourhood is well connected, making it easy to get around and explore the city. Fresh linens and towels are provided for your stay to ensure your comfort.
If you experience any issues during your stay, feel free to call or text us at [YOUR_PHONE] and we will be happy to assist you."""

        # Check-out
        checkout_content = f"""**Check-out Time**
[YOUR_CHECK_OUT_TIME]

**Before You Leave**
Please:

\u25a1 Strip beds and leave linens in a pile
\u25a1 Start dishwasher if used
\u25a1 Take out trash
\u25a1 Lock all windows and doors
\u25a1 Turn off lights and AC/heating
\u25a1 Return keys to [KEY_RETURN_LOCATION]

Thank you for staying with us! Hope to host you again.

Safe travels!
{host_name}"""

        # Manual
        manual_content = """**WiFi**
Network: [YOUR_WIFI_NETWORK]
Password: [YOUR_WIFI_PASSWORD]

**Kitchen**
Fully equipped. Coffee maker, microwave, refrigerator, and all cookware provided.

**Heating & Cooling**
Climate control in main hallway. Set to your preferred temperature."""

        # Accommodation — prose from amenities
        amenities = context.get("amenities", [])
        al = [a.lower() for a in amenities]

        acc_paragraphs = [f"Make yourself at home! Here's what you'll find in the {property_type}."]

        # Kitchen
        has_kitchen = any(k in a for a in al for k in ("kitchen", "oven", "stove", "microwave", "dishwasher", "refrigerator"))
        has_coffee = any(k in a for a in al for k in ("coffee", "espresso", "nespresso"))
        if has_kitchen or has_coffee:
            p = "The **kitchen** is fully equipped with everything you need to prepare meals."
            if has_coffee:
                p += " For your morning coffee, you'll find a **coffee machine** ready to go — supplies are in the nearby drawer."
            acc_paragraphs.append(p)

        # Entertainment
        has_tv = any(k in a for a in al for k in ("tv", "television", "netflix", "streaming"))
        has_workspace = any(k in a for a in al for k in ("workspace", "desk", "office"))
        ent = []
        if has_tv:
            ent.append("There's a **Smart TV** in the living area — feel free to log into your own streaming accounts")
        if has_workspace:
            ent.append("a **dedicated workspace** is set up for anyone who needs to get some work done")
        if ent:
            acc_paragraphs.append(". Also, ".join(ent) + ".")

        # Climate & laundry
        has_ac = any(k in a for a in al for k in ("air condition", "ac", "cooling"))
        has_heating = any(k in a for a in al for k in ("heat", "radiator", "thermostat"))
        has_laundry = any(k in a for a in al for k in ("washer", "dryer", "laundry"))
        has_hairdryer = any(k in a for a in al for k in ("hair dryer", "hairdryer", "blow dryer"))
        prac = []
        if has_ac or has_heating:
            prac.append("The **heating and air conditioning** can be adjusted from the thermostat — we recommend around 20°C in winter and 24°C in summer")
        if has_laundry:
            prac.append("a **washing machine** is available if you need to do laundry — detergent is provided")
        if has_hairdryer:
            prac.append("you'll find a **hair dryer** in the bathroom")
        if prac:
            acc_paragraphs.append(". Also, ".join(prac) + ".")

        # Outdoor / building
        has_balcony = any(k in a for a in al for k in ("balcon", "terrace", "patio"))
        has_pool = any("pool" in a and "hot" not in a for a in al)
        has_parking = any("parking" in a or "garage" in a for a in al)
        has_elevator = any("elevator" in a or "lift" in a for a in al)
        out = []
        if has_balcony:
            out.append("the **balcony** is perfect for a morning coffee or evening drink")
        if has_pool:
            out.append("the **swimming pool** is available — please follow posted guidelines")
        if has_parking:
            out.append("**parking** is available on-site")
        if has_elevator:
            out.append("the building has an **elevator** for easy access")
        if out:
            acc_paragraphs.append("Outside, " + ". Also, ".join(out) + ".")

        if len(acc_paragraphs) <= 1:
            acc_paragraphs.append(f"The {property_type} comes with all the essentials for a comfortable stay — the kitchen is well-equipped, climate controls are easy to adjust, and fresh linens and towels are provided.")

        accommodation_content = "\n\n".join(acc_paragraphs)

        # Template & colors based on vibe
        template_map = {
            "friendly": "modern-essential",
            "professional": "minimalist",
            "warm": "warm-cozy",
            "casual": "classic-clean",
        }

        color_map = {
            "friendly": {"primary": "215 70% 55%", "accent": "185 70% 50%", "background": "0 0% 100%"},
            "professional": {"primary": "220 30% 30%", "accent": "215 20% 50%", "background": "0 0% 98%"},
            "warm": {"primary": "25 85% 55%", "accent": "35 90% 60%", "background": "45 100% 98%"},
            "casual": {"primary": "200 75% 50%", "accent": "160 70% 50%", "background": "180 30% 98%"},
        }

        return {
            "welcome": {
                "content": welcome_content.strip(),
                "confidence": 0.95,
            },
            "rules": {
                "content": rules_content.strip(),
                "confidence": 0.90,
            },
            "checkin": {
                "content": checkin_content.strip(),
                "confidence": 0.65,
                "placeholders": [
                    "YOUR_CHECK_IN_TIME",
                    "KEY_LOCATION",
                    "FULL_ADDRESS",
                    "TRANSPORTATION_INSTRUCTIONS",
                    "YOUR_PHONE",
                ],
            },
            "checkout": {
                "content": checkout_content.strip(),
                "confidence": 0.70,
                "placeholders": ["YOUR_CHECK_OUT_TIME", "KEY_RETURN_LOCATION"],
            },
            "manual": {
                "content": manual_content.strip(),
                "confidence": 0.75,
                "placeholders": ["YOUR_WIFI_NETWORK", "YOUR_WIFI_PASSWORD"],
            },
            "accommodation": {
                "content": accommodation_content.strip(),
                "confidence": 0.85 if len(amenities) > 3 else 0.70,
            },
            "suggested_template": template_map.get(vibe, "modern-essential"),
            "suggested_colors": color_map.get(vibe, color_map["friendly"]),
        }

    async def regenerate_section(
        self, section: str, context: dict[str, Any]
    ) -> str:
        """Regenerate a single section with mock content."""
        await asyncio.sleep(0.3)

        mock_content = {
            "welcome": f"Welcome to {context.get('property_name', 'your stay')}! We're excited to host you.",
            "rules": "Please follow our house rules for a comfortable stay.",
            "checkin": "Check in at [YOUR_CHECK_IN_TIME]. Access: [ACCESS_CODE_OR_KEY_LOCATION].",
            "checkout": "Check out by [YOUR_CHECK_OUT_TIME]. Please tidy up before leaving.",
            "manual": "WiFi: [YOUR_WIFI_NETWORK] / [YOUR_WIFI_PASSWORD]. Kitchen is fully equipped.",
            "accommodation": f"Make yourself at home! The {context.get('property_type', 'property')} is fully equipped with everything you need for a comfortable stay. The **kitchen** has all the essentials, and climate controls are easy to adjust.",
        }

        return mock_content.get(section, "Content not available.")
