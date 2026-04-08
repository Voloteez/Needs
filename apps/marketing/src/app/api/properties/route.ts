import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

// GET /api/properties - List user's properties
export async function GET(request: NextRequest) {
  try {
    const session = await getCurrentUser();

    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const userId = session.userId;

    const properties = await prisma.property.findMany({
      where: { userId },
      include: {
        _count: {
          select: {
            knowledge: true,
            conversations: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(properties);
  } catch (error) {
    console.error("Error fetching properties:", error);
    return NextResponse.json(
      { error: "Failed to fetch properties" },
      { status: 500 }
    );
  }
}

// POST /api/properties - Create a new property
export async function POST(request: NextRequest) {
  try {
    const session = await getCurrentUser();

    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const userId = session.userId;

    const body = await request.json();
    const {
      name,
      description,
      propertyType,
      location,
      bedrooms,
      bathrooms,
      maxGuests,
      amenities,
      checkInTime,
      checkOutTime,
      coverImage,
    } = body;

    if (!name || typeof name !== "string") {
      return NextResponse.json(
        { error: "Property name is required" },
        { status: 400 }
      );
    }

    const property = await prisma.property.create({
      data: {
        name: name.trim(),
        description: description?.trim() || null,
        propertyType: propertyType || null,
        location: location || null,
        bedrooms: bedrooms ? parseInt(bedrooms, 10) : null,
        bathrooms: bathrooms ? parseInt(bathrooms, 10) : null,
        maxGuests: maxGuests ? parseInt(maxGuests, 10) : null,
        amenities: Array.isArray(amenities) ? amenities : [],
        checkInTime: checkInTime || null,
        checkOutTime: checkOutTime || null,
        coverImage: coverImage || null,
        userId,
      },
    });

    return NextResponse.json(property, { status: 201 });
  } catch (error) {
    console.error("Error creating property:", error);
    return NextResponse.json(
      { error: "Failed to create property" },
      { status: 500 }
    );
  }
}
