import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

// GET /api/escalations - List escalations with filters
export async function GET(request: NextRequest) {
  try {
    const session = await getCurrentUser();

    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status"); // OPEN, IN_PROGRESS, RESOLVED, DISMISSED
    const type = searchParams.get("type"); // LOW_CONFIDENCE, EMERGENCY, HOST_REQUEST, COMPLAINT
    const propertyId = searchParams.get("propertyId");

    // Get user's property IDs first
    const userProperties = await prisma.property.findMany({
      where: { userId: session.userId },
      select: { id: true },
    });

    const propertyIds = userProperties.map((p: { id: string }) => p.id);

    if (propertyIds.length === 0) {
      return NextResponse.json([]);
    }

    // Build filter
    const where: {
      propertyId: { in: string[] } | string;
      status?: string;
      type?: string;
    } = {
      propertyId: propertyId && propertyIds.includes(propertyId)
        ? propertyId
        : { in: propertyIds },
    };

    if (status) {
      where.status = status;
    }

    if (type) {
      where.type = type;
    }

    const escalations = await prisma.escalation.findMany({
      where,
      include: {
        property: {
          select: {
            id: true,
            name: true,
          },
        },
        conversation: {
          select: {
            id: true,
            guestName: true,
          },
        },
        message: {
          select: {
            id: true,
            content: true,
            role: true,
            createdAt: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json(escalations);
  } catch (error) {
    console.error("Error fetching escalations:", error);
    return NextResponse.json(
      { error: "Failed to fetch escalations" },
      { status: 500 }
    );
  }
}
