import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { calculateCompleteness } from "@/lib/knowledge-generator";

// GET /api/knowledge/[propertyId] - Get all knowledge items for a property
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ propertyId: string }> }
) {
  try {
    const { propertyId } = await params;
    const session = await getCurrentUser();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Verify property ownership
    const property = await prisma.property.findFirst({
      where: { id: propertyId, userId: session.userId },
    });

    if (!property) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    // Parse query params
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const answered = searchParams.get("answered");

    // Build where clause
    const where: {
      propertyId: string;
      category?: string;
      answer?: { not: null } | null;
    } = { propertyId };

    if (category) {
      where.category = category;
    }

    if (answered === "true") {
      where.answer = { not: null };
    } else if (answered === "false") {
      where.answer = null;
    }

    const knowledge = await prisma.knowledgeItem.findMany({
      where,
      orderBy: [
        { isRequired: "desc" },
        { category: "asc" },
        { createdAt: "asc" },
      ],
    });

    // Calculate meta
    const allItems = await prisma.knowledgeItem.findMany({
      where: { propertyId },
      select: { answer: true, isRequired: true },
    });

    const total = allItems.length;
    const unansweredCount = allItems.filter((i: { answer: string | null }) => !i.answer || i.answer.trim() === "").length;
    const requiredUnanswered = allItems.filter(
      (i: { answer: string | null; isRequired: boolean }) => i.isRequired && (!i.answer || i.answer.trim() === "")
    ).length;

    return NextResponse.json({
      data: knowledge,
      meta: {
        total,
        unansweredCount,
        requiredUnanswered,
        completeness: calculateCompleteness(allItems),
      },
    });
  } catch (error) {
    console.error("Error fetching knowledge:", error);
    return NextResponse.json(
      { error: "Failed to fetch knowledge" },
      { status: 500 }
    );
  }
}

// POST /api/knowledge/[propertyId] - Add knowledge item (host-added)
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ propertyId: string }> }
) {
  try {
    const { propertyId } = await params;
    const session = await getCurrentUser();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Verify property ownership
    const property = await prisma.property.findFirst({
      where: { id: propertyId, userId: session.userId },
    });

    if (!property) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    const { category, question, answer } = await request.json();

    if (!category || !question) {
      return NextResponse.json(
        { error: "Category and question are required" },
        { status: 400 }
      );
    }

    const item = await prisma.knowledgeItem.create({
      data: {
        propertyId,
        category: category.trim(),
        question: question.trim(),
        answer: answer?.trim() || null,
        source: "host_added",
        isRequired: false,
      },
    });

    // Update property completeness
    await updatePropertyCompleteness(propertyId);

    return NextResponse.json({ data: item }, { status: 201 });
  } catch (error) {
    console.error("Error creating knowledge item:", error);
    return NextResponse.json(
      { error: "Failed to create knowledge item" },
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
