import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/property-info/[propertyId] - Public endpoint for guest chat
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ propertyId: string }> }
) {
  try {
    const { propertyId } = await params;

    const property = await prisma.property.findUnique({
      where: { id: propertyId },
      select: { id: true, name: true, description: true },
    });

    if (!property) {
      return NextResponse.json(
        { error: "Property not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(property);
  } catch (error) {
    console.error("Error fetching property info:", error);
    return NextResponse.json(
      { error: "Failed to fetch property info" },
      { status: 500 }
    );
  }
}
