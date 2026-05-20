import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";

export async function GET(_request: NextRequest) {
  try {
    const session = await getCurrentUser();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.userId;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { settings: true },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({
      profile: {
        id: user.id,
        email: user.email,
        name: user.name,
        createdAt: user.createdAt,
      },
      settings: user.settings || {
        emailNotifications: true,
        escalationAlerts: true,
        timezone: "UTC",
        language: "en",
      },
    });
  } catch (error) {
    console.error("Error fetching settings:", error);
    return NextResponse.json(
      { error: "Failed to fetch settings" },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getCurrentUser();

    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userId = session.userId;

    const body = await request.json();
    const { name, emailNotifications, escalationAlerts, timezone, language } = body;

    if (name !== undefined) {
      await prisma.user.update({
        where: { id: userId },
        data: { name: name?.trim() || null },
      });
    }

    const settings = await prisma.userSettings.upsert({
      where: { userId },
      update: {
        emailNotifications: emailNotifications ?? undefined,
        escalationAlerts: escalationAlerts ?? undefined,
        timezone: timezone ?? undefined,
        language: language ?? undefined,
      },
      create: {
        userId,
        emailNotifications: emailNotifications ?? true,
        escalationAlerts: escalationAlerts ?? true,
        timezone: timezone ?? "UTC",
        language: language ?? "en",
      },
    });

    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { settings: true },
    });

    return NextResponse.json({
      profile: {
        id: user!.id,
        email: user!.email,
        name: user!.name,
        createdAt: user!.createdAt,
      },
      settings,
    });
  } catch (error) {
    console.error("Error updating settings:", error);
    return NextResponse.json(
      { error: "Failed to update settings" },
      { status: 500 }
    );
  }
}
