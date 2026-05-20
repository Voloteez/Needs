import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { calculateCompleteness } from "@/lib/knowledge-generator";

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

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  return PATCH(request, { params });
}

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

    const existing = await prisma.knowledgeItem.findUnique({
      where: { id },
      include: { property: true },
    });

    if (!existing || existing.property.userId !== session.userId) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    if (existing.isRequired) {
      return NextResponse.json(
        { error: "Cannot delete required questions" },
        { status: 400 }
      );
    }

    await prisma.knowledgeItem.delete({ where: { id } });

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
