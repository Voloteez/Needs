import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

interface GenerateRequest {
  propertyName: string;
  city: string;
  country: string;
  propertyType: string;
  bedrooms: number;
  maxGuests: number;
  description?: string;
  amenities?: string[];
  latitude?: number;
  longitude?: number;
}

const SYSTEM_PROMPT = `You are an expert local guide and property concierge writer. Given a vacation rental property's details and location, generate rich, helpful content for each guide module.

CRITICAL RULES:
1. Write as if you are a knowledgeable local who genuinely knows the area
2. Be specific — mention real place names, neighborhoods, streets when you know the city
3. For "around-me", provide DETAILED local recommendations organized by category
4. Use a warm, helpful tone — like a friend sharing their favorite spots
5. Include practical details (walking distances, price ranges, opening hours when reasonable)
6. Respond in the same language as the property name/description. If it seems French, write in French. If English, write in English.

OUTPUT FORMAT:
Return a JSON object with these keys. Each key maps to a module's field data:

{
  "around-me": {
    "description": "Rich description with categories: restaurants, cafés, activities, shopping, transport, parks. Use emoji headers for each category. Be specific with place names and distances."
  },
  "practical-info": {
    "info": "Practical tips: nearest metro/bus, supermarkets, pharmacies, laundromats, trash collection days, local customs/tips"
  },
  "useful-numbers": {
    "numbers": ["Emergency: 112", "Police: ...", "Local taxi: ...", "Nearest hospital: ...", "Tourist office: ..."]
  },
  "arrival-info": {
    "directions": "How to get to the property from main airports/train stations. Include public transport and taxi options.",
    "parking": "Parking information near the property"
  },
  "welcome-message": {
    "message": "A warm, personal welcome message (2-3 sentences)"
  },
  "check-out": {
    "tasks": ["Practical check-out task 1", "Task 2", "Task 3"]
  },
  "departure-info": {
    "tasks": ["Pre-departure task 1", "Task 2"]
  }
}

IMPORTANT: Return ONLY valid JSON, no markdown code fences or extra text.`;

export async function POST(request: NextRequest) {
  try {
    const body: GenerateRequest = await request.json();

    if (!body.city) {
      return NextResponse.json(
        { error: "City is required" },
        { status: 400 }
      );
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "OpenAI API key not configured" },
        { status: 500 }
      );
    }

    const openai = new OpenAI({ apiKey });

    const locationContext = body.latitude && body.longitude
      ? `\nCoordinates: ${body.latitude}, ${body.longitude}`
      : "";

    const amenitiesContext = body.amenities?.length
      ? `\nAmenities: ${body.amenities.join(", ")}`
      : "";

    const descriptionContext = body.description
      ? `\nListing description: ${body.description.slice(0, 500)}`
      : "";

    const userPrompt = `Generate guide module content for this property:

Property: "${body.propertyName}"
Type: ${body.propertyType}
Location: ${body.city}, ${body.country}${locationContext}
Capacity: ${body.maxGuests} guests, ${body.bedrooms} bedrooms${amenitiesContext}${descriptionContext}

Please generate rich, location-specific content for all modules. For "around-me", be especially thorough — include at least 3 restaurants, 2 cafés, 3 activities/attractions, nearby shopping, and transport options. Use real place names for ${body.city}.`;

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userPrompt },
      ],
      max_tokens: 2000,
      temperature: 0.7,
    });

    const content = response.choices[0]?.message?.content || "";

    // Parse the JSON response, stripping any markdown fences
    const jsonStr = content.replace(/```json\n?/g, "").replace(/```\n?/g, "").trim();
    const modules = JSON.parse(jsonStr);

    return NextResponse.json({ success: true, modules });
  } catch (error) {
    console.error("Module generation failed:", error);
    return NextResponse.json(
      { error: "Failed to generate module content" },
      { status: 500 }
    );
  }
}
