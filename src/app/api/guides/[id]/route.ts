import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const { content, templateId, status } = await request.json();

    const guide = await prisma.guide.findUnique({
      where: { id },
      include: { property: { select: { userId: true } } },
    });

    if (!guide || guide.property.userId !== session.userId) {
      return NextResponse.json({ error: "Guide not found" }, { status: 404 });
    }

    const updated = await prisma.guide.update({
      where: { id },
      data: {
        ...(content && { content: JSON.stringify(content) }),
        ...(templateId && { templateId }),
        ...(status && { status }),
      },
    });

    return NextResponse.json({
      id: updated.id,
      propertyId: updated.propertyId,
      accessCode: updated.accessCode,
      templateId: updated.templateId,
      status: updated.status,
      content: JSON.parse(updated.content),
      updatedAt: updated.updatedAt,
    });
  } catch (error) {
    console.error("Error updating guide:", error);
    return NextResponse.json(
      { error: "Failed to update guide" },
      { status: 500 }
    );
  }
}
