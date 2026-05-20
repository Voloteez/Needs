import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { generateResponse } from "@/lib/openai";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ accessCode: string }> }
) {
  try {
    const { accessCode } = await params;
    const { message, conversationId } = await request.json();

    if (!message || typeof message !== "string") {
      return NextResponse.json(
        { error: "Message is required" },
        { status: 400 }
      );
    }

    // Look up property via guide's access code
    const guide = await prisma.guide.findUnique({
      where: { accessCode },
      select: { propertyId: true },
    });

    if (!guide) {
      return NextResponse.json(
        { error: "Invalid access code" },
        { status: 404 }
      );
    }

    // Get property with knowledge base
    const property = await prisma.property.findUnique({
      where: { id: guide.propertyId },
      include: { knowledge: true },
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
        where: { id: conversationId, propertyId: property.id },
        include: {
          messages: { orderBy: { createdAt: "asc" }, take: 20 },
        },
      });
    }

    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: { propertyId: property.id, guestName: "Guest" },
        include: { messages: true },
      });
    }

    // Build conversation history for OpenAI
    const conversationHistory = conversation.messages.map((msg) => ({
      role: msg.role as "user" | "assistant",
      content: msg.content,
    }));

    // Build knowledge base context
    const knowledgeBase = property.knowledge.map((k) => ({
      question: k.question,
      answer: k.answer || "",
      category: k.category,
    }));

    // Also inject guide content as additional knowledge
    const guideData = await prisma.guide.findUnique({
      where: { accessCode },
      select: { content: true },
    });
    if (guideData) {
      try {
        const guideContent = JSON.parse(guideData.content);
        // Add WiFi info
        if (guideContent.essentials?.wifi?.networkName) {
          knowledgeBase.push({
            question: "What is the WiFi network name and password?",
            answer: `Network: ${guideContent.essentials.wifi.networkName}, Password: ${guideContent.essentials.wifi.password || "Not set"}`,
            category: "critical",
          });
        }
        // Add check-in info
        if (guideContent.checkIn?.time) {
          knowledgeBase.push({
            question: "What time is check-in?",
            answer: `Check-in time is ${guideContent.checkIn.time}`,
            category: "critical",
          });
        }
        // Add check-out info
        if (guideContent.checkOut?.time) {
          knowledgeBase.push({
            question: "What time is check-out?",
            answer: `Check-out time is ${guideContent.checkOut.time}`,
            category: "critical",
          });
        }
        // Add welcome message
        if (guideContent.welcome?.message) {
          knowledgeBase.push({
            question: "What is the welcome message?",
            answer: guideContent.welcome.message,
            category: "other",
          });
        }
      } catch {
        // Ignore JSON parse errors
      }
    }

    // Generate AI response
    const aiResponse = await generateResponse(
      property.name,
      knowledgeBase,
      conversationHistory,
      message
    );

    // Store both messages
    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        role: "user",
        content: message,
      },
    });

    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        role: "assistant",
        content: aiResponse,
      },
    });

    return NextResponse.json({
      response: aiResponse,
      conversationId: conversation.id,
    });
  } catch (error) {
    console.error("Error in guest chat:", error);
    return NextResponse.json(
      { error: "Failed to process message" },
      { status: 500 }
    );
  }
}
