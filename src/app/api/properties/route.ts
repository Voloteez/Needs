import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(_request: NextRequest) {
  try {
    const session = await getCurrentUser();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.userId;

    const properties = await prisma.property.findMany({
      where: { userId },
      include: {
        guide: {
          select: {
            id: true,
            accessCode: true,
            status: true,
            templateId: true,
            content: true,
          },
        },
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

export async function POST(request: NextRequest) {
  try {
    const session = await getCurrentUser();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.userId;
    console.log("🏠 Creating property - userId:", userId);

    const { name, description, propertyType, location, amenities } =
      await request.json();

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
        amenities: amenities ? JSON.stringify(amenities) : "[]",
        userId,
      },
    });

    console.log("✅ Property created - id:", property.id, "userId:", property.userId);

    return NextResponse.json(property, { status: 201 });
  } catch (error) {
    console.error("Error creating property:", error);
    return NextResponse.json(
      { error: "Failed to create property" },
      { status: 500 }
    );
  }
}
