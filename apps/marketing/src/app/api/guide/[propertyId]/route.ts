import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { cookies } from "next/headers";
import { DEFAULT_GUIDE } from "@/types/guide";
import type { DigitalGuide } from "@/types/guide";

async function getUserId(): Promise<string | null> {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get("session");
  if (!sessionCookie) return null;

  try {
    const session = JSON.parse(sessionCookie.value);
    return session.userId || null;
  } catch {
    return null;
  }
}

// GET /api/guide/[propertyId] - Get guide data for a property
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ propertyId: string }> }
) {
  const { propertyId } = await params;
  const userId = await getUserId();

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const property = await prisma.property.findFirst({
      where: { id: propertyId, userId },
      select: {
        id: true,
        name: true,
        coverImage: true,
        guide: true,
      },
    });

    if (!property) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    // If no guide exists, return default
    const guide: DigitalGuide = property.guide
      ? (property.guide as unknown as DigitalGuide)
      : {
          ...DEFAULT_GUIDE,
          id: propertyId,
          propertyId,
          propertyName: property.name,
          propertyPhotoUrl: property.coverImage || undefined,
          lastUpdated: new Date().toISOString(),
        };

    return NextResponse.json(guide);
  } catch (error) {
    console.error("Failed to fetch guide:", error);
    return NextResponse.json(
      { error: "Failed to fetch guide" },
      { status: 500 }
    );
  }
}

// PUT /api/guide/[propertyId] - Update guide data
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ propertyId: string }> }
) {
  const { propertyId } = await params;
  const userId = await getUserId();

  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // Verify property belongs to user
    const property = await prisma.property.findFirst({
      where: { id: propertyId, userId },
    });

    if (!property) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    const guideData = await request.json();

    // Update guide with timestamp
    const updatedGuide = {
      ...guideData,
      lastUpdated: new Date().toISOString(),
    };

    await prisma.property.update({
      where: { id: propertyId },
      data: { guide: updatedGuide },
    });

    return NextResponse.json(updatedGuide);
  } catch (error) {
    console.error("Failed to update guide:", error);
    return NextResponse.json(
      { error: "Failed to update guide" },
      { status: 500 }
    );
  }
}
