import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

// POST /api/escalations/[id]/resolve - Resolve escalation with notes
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getCurrentUser();
    const { id } = await params;

    if (!session) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const { resolution, dismiss } = await request.json();

    // Get escalation and verify ownership
    const escalation = await prisma.escalation.findUnique({
      where: { id },
      include: {
        property: {
          select: { userId: true },
        },
      },
    });

    if (!escalation) {
      return NextResponse.json(
        { error: "Escalation not found" },
        { status: 404 }
      );
    }

    if (escalation.property.userId !== session.userId) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 403 }
      );
    }

    const updated = await prisma.escalation.update({
      where: { id },
      data: {
        status: dismiss ? "DISMISSED" : "RESOLVED",
        resolution: resolution?.trim() || null,
        resolvedAt: new Date(),
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Error resolving escalation:", error);
    return NextResponse.json(
      { error: "Failed to resolve escalation" },
      { status: 500 }
    );
  }
}
