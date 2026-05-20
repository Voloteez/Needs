import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { generateUniqueAccessCode } from "@/lib/accessCode";

export async function POST(request: NextRequest) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { propertyId, content, templateId } = await request.json();
    console.log("📖 Creating guide - propertyId:", propertyId, "userId:", session.userId);

    if (!propertyId || !content) {
      return NextResponse.json(
        { error: "propertyId and content are required" },
        { status: 400 }
      );
    }

    // Verify property ownership
    const property = await prisma.property.findFirst({
      where: { id: propertyId, userId: session.userId },
    });
    console.log("🔍 Property lookup result:", property ? `Found: ${property.id}` : "NOT FOUND");

    if (!property) {
      // Debug: check if property exists at all
      const anyProperty = await prisma.property.findUnique({ where: { id: propertyId } });
      console.log("❓ Property exists with different user?", anyProperty ? `Yes, userId: ${anyProperty.userId}` : "No");

      return NextResponse.json(
        { error: "Property not found" },
        { status: 404 }
      );
    }

    // Check if guide already exists for this property
    const existing = await prisma.guide.findUnique({
      where: { propertyId },
    });
    if (existing) {
      // Update existing guide instead of failing
      const updated = await prisma.guide.update({
        where: { propertyId },
        data: {
          content: JSON.stringify(content),
          templateId: templateId || existing.templateId,
          status: "published",
        },
      });
      return NextResponse.json({
        id: updated.id,
        propertyId: updated.propertyId,
        accessCode: updated.accessCode,
        templateId: updated.templateId,
        status: updated.status,
        content: JSON.parse(updated.content),
        createdAt: updated.createdAt,
        updatedAt: updated.updatedAt,
      });
    }

    const accessCode = await generateUniqueAccessCode();

    const guide = await prisma.guide.create({
      data: {
        propertyId,
        accessCode,
        content: JSON.stringify(content),
        templateId: templateId || "modern-essential",
        status: "published",
      },
    });

    return NextResponse.json(
      {
        id: guide.id,
        propertyId: guide.propertyId,
        accessCode: guide.accessCode,
        templateId: guide.templateId,
        status: guide.status,
        content: JSON.parse(guide.content),
        createdAt: guide.createdAt,
        updatedAt: guide.updatedAt,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error creating guide:", error);
    return NextResponse.json(
      { error: "Failed to create guide" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getCurrentUser();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const propertyId = request.nextUrl.searchParams.get("propertyId");
    if (!propertyId) {
      return NextResponse.json(
        { error: "propertyId query parameter is required" },
        { status: 400 }
      );
    }

    const guide = await prisma.guide.findUnique({
      where: { propertyId },
      include: { property: { select: { userId: true } } },
    });

    if (!guide || guide.property.userId !== session.userId) {
      return NextResponse.json({ error: "Guide not found" }, { status: 404 });
    }

    return NextResponse.json({
      id: guide.id,
      propertyId: guide.propertyId,
      accessCode: guide.accessCode,
      templateId: guide.templateId,
      status: guide.status,
      content: JSON.parse(guide.content),
      createdAt: guide.createdAt,
      updatedAt: guide.updatedAt,
    });
  } catch (error) {
    console.error("Error fetching guide:", error);
    return NextResponse.json(
      { error: "Failed to fetch guide" },
      { status: 500 }
    );
  }
}
