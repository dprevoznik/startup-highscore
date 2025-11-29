import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { getRemainingAttempts } from "@/lib/kv";

function getClientIP(headersList: Headers): string {
  const forwardedFor = headersList.get("x-forwarded-for");
  if (forwardedFor) {
    return forwardedFor.split(",")[0].trim();
  }

  const realIP = headersList.get("x-real-ip");
  if (realIP) {
    return realIP;
  }

  return "127.0.0.1";
}

export async function GET() {
  try {
    const headersList = await headers();
    const clientIP = getClientIP(headersList);

    const remaining = await getRemainingAttempts(clientIP);

    return NextResponse.json({
      success: true,
      remaining,
      maxDaily: 5,
    });
  } catch (error) {
    console.error("Error checking rate limit:", error);
    return NextResponse.json(
      {
        error: "CHECK_FAILED",
        message: error instanceof Error ? error.message : "Failed to check rate limit",
      },
      { status: 500 }
    );
  }
}
