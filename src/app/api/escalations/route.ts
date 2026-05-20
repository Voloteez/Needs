import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const session = await getCurrentUser();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status");
    const type = searchParams.get("type");
    const propertyId = searchParams.get("propertyId");

    const userProperties = await prisma.property.findMany({
      where: { userId: session.userId },
      select: { id: true },
    });

    const propertyIds = userProperties.map((p) => p.id);

    if (propertyIds.length === 0) {
      return NextResponse.json([]);
    }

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
          select: { id: true, name: true },
        },
        conversation: {
          select: { id: true, guestName: true },
        },
        message: {
          select: { id: true, content: true, role: true, createdAt: true },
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
