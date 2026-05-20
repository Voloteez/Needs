import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { generateQuestionsForProperty, calculateCompleteness } from "@/lib/knowledge-generator";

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

    const property = await prisma.property.findFirst({
      where: { id: propertyId, userId: session.userId },
    });

    if (!property) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    // amenities is stored as JSON string in SQLite
    let amenities: string[] = [];
    try {
      amenities = JSON.parse(property.amenities || "[]");
    } catch {
      amenities = [];
    }

    const questions = generateQuestionsForProperty(amenities);

    const existingQuestions = await prisma.knowledgeItem.findMany({
      where: { propertyId },
      select: { question: true },
    });

    const existingSet = new Set(
      existingQuestions.map(q => q.question.toLowerCase().trim())
    );

    const newQuestions = questions.filter(
      q => !existingSet.has(q.question.toLowerCase().trim())
    );

    if (newQuestions.length > 0) {
      await prisma.knowledgeItem.createMany({
        data: newQuestions.map(q => ({
          propertyId,
          question: q.question,
          category: q.category,
          isRequired: q.isRequired,
          source: "ai_generated",
          answer: null,
        })),
      });
    }

    const allItems = await prisma.knowledgeItem.findMany({
      where: { propertyId },
      select: { answer: true },
    });

    const completeness = calculateCompleteness(allItems);

    await prisma.property.update({
      where: { id: propertyId },
      data: { knowledgeCompleteness: completeness },
    });

    return NextResponse.json({
      data: {
        generatedCount: newQuestions.length,
        totalCount: allItems.length,
      },
    });
  } catch (error) {
    console.error("Error generating knowledge:", error);
    return NextResponse.json(
      { error: "Failed to generate knowledge" },
      { status: 500 }
    );
  }
}
