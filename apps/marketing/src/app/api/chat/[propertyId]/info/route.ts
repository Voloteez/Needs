import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

// GET /api/chat/[propertyId]/info - Get property info for guest chat (no auth required)
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ propertyId: string }> }
) {
  try {
    const { propertyId } = await params;

    const property = await prisma.property.findUnique({
      where: { id: propertyId },
      select: {
        id: true,
        name: true,
        description: true,
        isActive: true,
      },
    });

    if (!property) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    // Get some common quick questions from knowledge base
    const quickQuestions = await prisma.knowledgeItem.findMany({
      where: {
        propertyId,
        answer: { not: null },
        category: { in: ["critical", "amenity"] },
      },
      select: {
        question: true,
      },
      take: 4,
      orderBy: { timesUsed: "desc" },
    });

    return NextResponse.json({
      id: property.id,
      name: property.name,
      description: property.description,
      isActive: property.isActive,
      quickQuestions: quickQuestions.map((q: { question: string }) => q.question),
    });
  } catch (error) {
    console.error("Error fetching property info:", error);
    return NextResponse.json(
      { error: "Failed to fetch property info" },
      { status: 500 }
    );
  }
}
