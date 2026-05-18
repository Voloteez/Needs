import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const session = await getCurrentUser();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.userId;

    const { searchParams } = new URL(request.url);
    const period = searchParams.get("period") || "7d";

    const now = new Date();
    const startDate = new Date();
    if (period === "7d") {
      startDate.setDate(now.getDate() - 7);
    } else if (period === "30d") {
      startDate.setDate(now.getDate() - 30);
    } else if (period === "90d") {
      startDate.setDate(now.getDate() - 90);
    }

    const properties = await prisma.property.findMany({
      where: { userId },
      select: { id: true },
    });

    const propertyIds = properties.map((p) => p.id);

    if (propertyIds.length === 0) {
      return NextResponse.json({
        totalConversations: 0,
        totalMessages: 0,
        avgConfidence: 0,
        escalationRate: 0,
        topQuestions: [],
        conversationsByDay: [],
      });
    }

    const conversations = await prisma.conversation.findMany({
      where: {
        propertyId: { in: propertyIds },
        createdAt: { gte: startDate },
      },
      include: { messages: true },
    });

    const totalConversations = conversations.length;

    let totalMessages = 0;
    let totalConfidence = 0;
    let confidenceCount = 0;

    conversations.forEach((conv) => {
      totalMessages += conv.messages.length;
      conv.messages.forEach((msg) => {
        if (msg.confidenceScore !== null) {
          totalConfidence += msg.confidenceScore;
          confidenceCount++;
        }
      });
    });

    const avgConfidence = confidenceCount > 0 ? totalConfidence / confidenceCount : 0;

    const escalations = await prisma.escalation.count({
      where: {
        propertyId: { in: propertyIds },
        createdAt: { gte: startDate },
      },
    });

    const escalationRate = totalConversations > 0 ? escalations / totalConversations : 0;

    const conversationsByDay: { date: string; count: number }[] = [];
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dayStart = new Date(date.setHours(0, 0, 0, 0));
      const dayEnd = new Date(date.setHours(23, 59, 59, 999));

      const count = conversations.filter((c) => {
        const created = new Date(c.createdAt);
        return created >= dayStart && created <= dayEnd;
      }).length;

      conversationsByDay.push({
        date: dayNames[dayStart.getDay()],
        count,
      });
    }

    const userMessages = conversations.flatMap((c) =>
      c.messages.filter((m) => m.role === "user").map((m) => m.content)
    );

    const questionFreq: Record<string, number> = {};
    userMessages.forEach((msg) => {
      const normalized = msg.toLowerCase().trim();
      if (normalized.length > 10 && normalized.length < 200) {
        questionFreq[msg] = (questionFreq[msg] || 0) + 1;
      }
    });

    const topQuestions = Object.entries(questionFreq)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([question, count]) => ({ question, count }));

    const knowledgeGaps = await prisma.knowledgeGap.findMany({
      where: {
        propertyId: { in: propertyIds },
        status: "OPEN",
      },
      orderBy: { frequency: "desc" },
      take: 5,
    });

    return NextResponse.json({
      totalConversations,
      totalMessages,
      avgConfidence,
      escalationRate,
      topQuestions,
      conversationsByDay,
      knowledgeGaps,
    });
  } catch (error) {
    console.error("Analytics error:", error);
    return NextResponse.json(
      { error: "Failed to fetch analytics" },
      { status: 500 }
    );
  }
}
