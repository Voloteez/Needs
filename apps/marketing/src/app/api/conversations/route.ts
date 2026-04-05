import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

// GET /api/conversations - Get all conversations for user's properties
export async function GET(request: NextRequest) {
  try {
    const session = await getCurrentUser();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.userId;

    // Get user's property IDs
    const properties = await prisma.property.findMany({
      where: { userId },
      select: { id: true, name: true },
    });

    const propertyIds = properties.map((p: { id: string }) => p.id);

    if (propertyIds.length === 0) {
      return NextResponse.json([]);
    }

    // Get conversations with messages
    const conversations = await prisma.conversation.findMany({
      where: {
        propertyId: { in: propertyIds },
      },
      include: {
        property: {
          select: {
            id: true,
            name: true,
          },
        },
        messages: {
          orderBy: { createdAt: "desc" },
          take: 1, // Just get the last message for preview
        },
        _count: {
          select: { messages: true },
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    return NextResponse.json(conversations);
  } catch (error) {
    console.error("Error fetching conversations:", error);
    return NextResponse.json(
      { error: "Failed to fetch conversations" },
      { status: 500 }
    );
  }
}
