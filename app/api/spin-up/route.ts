import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { Kernel } from "@onkernel/sdk";
import { checkRateLimit, incrementRateLimit } from "@/lib/kv";

function getClientIP(headersList: Headers): string {
  // Check various headers for client IP
  const forwardedFor = headersList.get("x-forwarded-for");
  if (forwardedFor) {
    return forwardedFor.split(",")[0].trim();
  }

  const realIP = headersList.get("x-real-ip");
  if (realIP) {
    return realIP;
  }

  // Fallback for local development
  return "127.0.0.1";
}

export async function POST() {
  try {
    const headersList = await headers();
    const clientIP = getClientIP(headersList);

    // Check rate limit
    const rateLimitStatus = await checkRateLimit(clientIP);
    if (!rateLimitStatus.allowed) {
      return NextResponse.json(
        {
          error: "RATE_LIMIT_EXCEEDED",
          message: "You have reached your daily limit of 5 browser spin-ups. Try again tomorrow!",
          remaining: 0,
        },
        { status: 429 }
      );
    }

    const apiKey = process.env.KERNEL_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        {
          error: "MISSING_API_KEY",
          message: "KERNEL_API_KEY environment variable is not set",
        },
        { status: 400 }
      );
    }

    // Initialize Kernel client
    const kernel = new Kernel({ apiKey });

    // Record start time
    const startTime = performance.now();

    // Create browser
    const browser = await kernel.browsers.create({
      stealth: true,
      headless: true, // Headless for faster spin-up
    });

    // Record end time
    const endTime = performance.now();
    const spinUpTime = Math.round(endTime - startTime);

    // Destroy the browser immediately - we only care about spin-up time
    await kernel.browsers.deleteByID(browser.session_id);

    // Increment rate limit counter
    const remaining = await incrementRateLimit(clientIP);

    return NextResponse.json({
      success: true,
      spinUpTime,
      remaining,
    });
  } catch (error) {
    console.error("Error in spin-up:", error);
    return NextResponse.json(
      {
        error: "SPIN_UP_FAILED",
        message: error instanceof Error ? error.message : "Failed to spin up browser",
      },
      { status: 500 }
    );
  }
}
