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
    const period = searchParams.get("period") || "30d";

    const now = new Date();
    let currentStart: Date;
    let previousStart: Date;

    switch (period) {
      case "7d":
        currentStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        previousStart = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
        break;
      case "90d":
        currentStart = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        previousStart = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000);
        break;
      default:
        currentStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        previousStart = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);
    }

    const properties = await prisma.property.findMany({
      where: { userId },
      select: { id: true },
    });
    const propertyIds = properties.map((p) => p.id);

    if (propertyIds.length === 0) {
      return NextResponse.json({
        totalProperties: 0,
        activeProperties: 0,
        totalKnowledge: 0,
        totalConversations: 0,
        aiResolutionRate: null,
        openEscalations: 0,
        trends: {
          conversations: null,
          aiResolutionRate: null,
          escalations: null,
        },
      });
    }

    const [
      propertiesData,
      currentConversations,
      previousConversations,
      currentEscalations,
      previousEscalations,
      openEscalations,
      totalKnowledge,
    ] = await Promise.all([
      prisma.property.findMany({
        where: { userId },
        include: {
          _count: {
            select: { knowledge: true },
          },
        },
      }),
      prisma.conversation.findMany({
        where: {
          propertyId: { in: propertyIds },
          createdAt: { gte: currentStart },
        },
        include: {
          messages: {
            where: { role: "assistant" },
            select: { id: true },
          },
          escalations: {
            select: { id: true },
          },
        },
      }),
      prisma.conversation.findMany({
        where: {
          propertyId: { in: propertyIds },
          createdAt: { gte: previousStart, lt: currentStart },
        },
        include: {
          messages: {
            where: { role: "assistant" },
            select: { id: true },
          },
          escalations: {
            select: { id: true },
          },
        },
      }),
      prisma.escalation.count({
        where: {
          propertyId: { in: propertyIds },
          createdAt: { gte: currentStart },
        },
      }),
      prisma.escalation.count({
        where: {
          propertyId: { in: propertyIds },
          createdAt: { gte: previousStart, lt: currentStart },
        },
      }),
      prisma.escalation.count({
        where: {
          propertyId: { in: propertyIds },
          status: "OPEN",
        },
      }),
      prisma.knowledgeItem.count({
        where: {
          propertyId: { in: propertyIds },
        },
      }),
    ]);

    const totalProperties = propertiesData.length;
    const activeProperties = propertiesData.filter(
      (p) => p._count.knowledge > 0 && p.isActive
    ).length;

    const currentConvsWithAI = currentConversations.filter(
      (c) => c.messages.length > 0
    );
    const currentResolvedByAI = currentConvsWithAI.filter(
      (c) => c.escalations.length === 0
    );
    const currentAIResolutionRate =
      currentConvsWithAI.length > 0
        ? Math.round((currentResolvedByAI.length / currentConvsWithAI.length) * 100)
        : null;

    const previousConvsWithAI = previousConversations.filter(
      (c) => c.messages.length > 0
    );
    const previousResolvedByAI = previousConvsWithAI.filter(
      (c) => c.escalations.length === 0
    );
    const previousAIResolutionRate =
      previousConvsWithAI.length > 0
        ? Math.round((previousResolvedByAI.length / previousConvsWithAI.length) * 100)
        : null;

    const conversationsTrend =
      previousConversations.length > 0
        ? Math.round(
            ((currentConversations.length - previousConversations.length) /
              previousConversations.length) *
              100
          )
        : currentConversations.length > 0
        ? 100
        : null;

    const aiResolutionTrend =
      currentAIResolutionRate !== null && previousAIResolutionRate !== null
        ? currentAIResolutionRate - previousAIResolutionRate
        : null;

    const escalationsTrend =
      previousEscalations > 0
        ? Math.round(
            ((currentEscalations - previousEscalations) / previousEscalations) * 100
          )
        : currentEscalations > 0
        ? 100
        : null;

    return NextResponse.json({
      totalProperties,
      activeProperties,
      totalKnowledge,
      totalConversations: currentConversations.length,
      aiResolutionRate: currentAIResolutionRate,
      openEscalations,
      trends: {
        conversations: conversationsTrend,
        aiResolutionRate: aiResolutionTrend,
        escalations: escalationsTrend,
      },
    });
  } catch (error) {
    console.error("Error fetching dashboard stats:", error);
    return NextResponse.json(
      { error: "Failed to fetch dashboard stats" },
      { status: 500 }
    );
  }
}
