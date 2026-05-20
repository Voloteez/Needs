import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ accessCode: string }> }
) {
  try {
    const { accessCode } = await params;

    const guide = await prisma.guide.findUnique({
      where: { accessCode },
      include: {
        property: {
          select: { id: true, name: true, description: true, location: true },
        },
      },
    });

    if (!guide || guide.status !== "published") {
      return NextResponse.json(
        { error: "Guide not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      guide: JSON.parse(guide.content),
      propertyId: guide.propertyId,
      accessCode: guide.accessCode,
      templateId: guide.templateId,
    });
  } catch (error) {
    console.error("Error fetching guest guide:", error);
    return NextResponse.json(
      { error: "Failed to fetch guide" },
      { status: 500 }
    );
  }
}
