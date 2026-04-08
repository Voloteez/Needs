import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { generateQuestionsForProperty, calculateCompleteness } from "@/lib/knowledge-generator";

// POST /api/knowledge/[propertyId]/generate - Generate questions for property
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

    // Generate questions based on property amenities
    const questions = generateQuestionsForProperty(property.amenities || []);

    // Get existing questions to avoid duplicates
    const existingQuestions = await prisma.knowledgeItem.findMany({
      where: { propertyId },
      select: { question: true },
    });

    const existingSet = new Set(
      existingQuestions.map((q: { question: string }) => q.question.toLowerCase().trim())
    );

    // Filter out duplicates
    const newQuestions = questions.filter(
      q => !existingSet.has(q.question.toLowerCase().trim())
    );

    // Create new knowledge items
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

    // Update property completeness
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
