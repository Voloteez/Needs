import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { calculateCompleteness } from "@/lib/knowledge-generator";

// PATCH /api/knowledge/item/[id] - Update knowledge item answer
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getCurrentUser();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Verify ownership through property
    const existing = await prisma.knowledgeItem.findUnique({
      where: { id },
      include: { property: true },
    });

    if (!existing || existing.property.userId !== session.userId) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    const { answer, category } = await request.json();

    const item = await prisma.knowledgeItem.update({
      where: { id },
      data: {
        ...(answer !== undefined && { answer: answer?.trim() || null }),
        ...(category && { category: category.trim() }),
      },
    });

    // Update property completeness
    await updatePropertyCompleteness(existing.propertyId);

    return NextResponse.json({ data: item });
  } catch (error) {
    console.error("Error updating knowledge item:", error);
    return NextResponse.json(
      { error: "Failed to update knowledge item" },
      { status: 500 }
    );
  }
}

// PUT for backwards compatibility
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return PATCH(request, { params });
}

// DELETE /api/knowledge/item/[id] - Delete knowledge item
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await getCurrentUser();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Verify ownership through property
    const existing = await prisma.knowledgeItem.findUnique({
      where: { id },
      include: { property: true },
    });

    if (!existing || existing.property.userId !== session.userId) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    // Cannot delete required items
    if (existing.isRequired) {
      return NextResponse.json(
        { error: "Cannot delete required questions" },
        { status: 400 }
      );
    }

    await prisma.knowledgeItem.delete({ where: { id } });

    // Update property completeness
    await updatePropertyCompleteness(existing.propertyId);

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    console.error("Error deleting knowledge item:", error);
    return NextResponse.json(
      { error: "Failed to delete knowledge item" },
      { status: 500 }
    );
  }
}

async function updatePropertyCompleteness(propertyId: string) {
  const items = await prisma.knowledgeItem.findMany({
    where: { propertyId },
    select: { answer: true },
  });

  const completeness = calculateCompleteness(items);

  await prisma.property.update({
    where: { id: propertyId },
    data: { knowledgeCompleteness: completeness },
  });
}
