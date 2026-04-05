import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateResponse } from "@/lib/openai";
import { getCurrentUser } from "@/lib/auth";

// POST /api/chat/[propertyId] - Send message and get AI response
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ propertyId: string }> }
) {
  try {
    const { propertyId } = await params;
    const { message, conversationId, guestName } = await request.json();

    if (!message || typeof message !== "string") {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 }
      );
    }

    // Get property with knowledge base
    const property = await prisma.property.findUnique({
      where: { id: propertyId },
      include: {
        knowledge: true,
      },
    });

    if (!property) {
      return NextResponse.json(
        { error: "Property not found" },
        { status: 404 }
      );
    }

    // Get or create conversation
    let conversation;
    if (conversationId) {
      conversation = await prisma.conversation.findFirst({
        where: { id: conversationId, propertyId },
        include: {
          messages: {
            orderBy: { createdAt: "asc" },
            take: 20, // Limit context window
          },
        },
      });
    }

    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: {
          propertyId,
          guestName: guestName || null,
        },
        include: {
          messages: true,
        },
      });
    }

    // Build conversation history for context
    const conversationHistory = conversation.messages.map((msg: { role: string; content: string }) => ({
      role: msg.role as "user" | "assistant",
      content: msg.content,
    }));

    // Generate AI response with confidence scoring
    const aiResult = await generateResponse(
      property.name,
      property.knowledge.map((k: { question: string; answer: string | null; category: string }) => ({
        question: k.question,
        answer: k.answer,
        category: k.category,
      })),
      conversationHistory,
      message
    );

    // Store guest message
    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        role: "user",
        content: message,
      },
    });

    // Store AI response with confidence score
    const assistantMessage = await prisma.message.create({
      data: {
        conversationId: conversation.id,
        role: "assistant",
        content: aiResult.response,
        confidenceScore: aiResult.confidenceScore,
      },
    });

    // Create escalation if needed
    if (aiResult.shouldEscalate && aiResult.escalationType) {
      await prisma.escalation.create({
        data: {
          propertyId,
          conversationId: conversation.id,
          messageId: assistantMessage.id,
          type: aiResult.escalationType,
          reason: aiResult.escalationReason || "Unknown reason",
          triggerText: message,
          confidenceScore: aiResult.confidenceScore,
        },
      });
    }

    // Update conversation timestamp
    await prisma.conversation.update({
      where: { id: conversation.id },
      data: { updatedAt: new Date() },
    });

    return NextResponse.json({
      response: aiResult.response,
      conversationId: conversation.id,
      escalated: aiResult.shouldEscalate,
    });
  } catch (error) {
    console.error("Chat error:", error);
    return NextResponse.json(
      { error: "Failed to process message" },
      { status: 500 }
    );
  }
}

// GET /api/chat/[propertyId] - Get conversation history (for hosts)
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

    const userId = session.userId;

    // Verify property ownership
    const property = await prisma.property.findFirst({
      where: { id: propertyId, userId },
    });

    if (!property) {
      return NextResponse.json({ error: "Property not found" }, { status: 404 });
    }

    const conversations = await prisma.conversation.findMany({
      where: { propertyId },
      include: {
        messages: {
          orderBy: { createdAt: "asc" },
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
