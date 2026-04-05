import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

// GET /api/escalations/[id] - Get single escalation with full context
export async function GET(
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

    const escalation = await prisma.escalation.findUnique({
      where: { id },
      include: {
        property: {
          select: {
            id: true,
            name: true,
            userId: true,
          },
        },
        conversation: {
          include: {
            messages: {
              orderBy: { createdAt: "asc" },
            },
          },
        },
        message: true,
      },
    });

    if (!escalation) {
      return NextResponse.json(
        { error: "Escalation not found" },
        { status: 404 }
      );
    }

    // Verify ownership
    if (escalation.property.userId !== session.userId) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 403 }
      );
    }

    return NextResponse.json(escalation);
  } catch (error) {
    console.error("Error fetching escalation:", error);
    return NextResponse.json(
      { error: "Failed to fetch escalation" },
      { status: 500 }
    );
  }
}

// PUT /api/escalations/[id] - Update escalation status
export async function PUT(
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

    const { status } = await request.json();

    if (!status || !["OPEN", "IN_PROGRESS", "RESOLVED", "DISMISSED"].includes(status)) {
      return NextResponse.json(
        { error: "Invalid status" },
        { status: 400 }
      );
    }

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
        status,
        ...(status === "RESOLVED" || status === "DISMISSED"
          ? { resolvedAt: new Date() }
          : {}),
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error("Error updating escalation:", error);
    return NextResponse.json(
      { error: "Failed to update escalation" },
      { status: 500 }
    );
  }
}
