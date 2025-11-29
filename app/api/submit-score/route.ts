import { NextResponse } from "next/server";
import { addScore, getScoreRank } from "@/lib/kv";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { initials, spinUpTime } = body;

    // Validate initials
    if (!initials || typeof initials !== "string") {
      return NextResponse.json(
        { error: "INVALID_INITIALS", message: "Initials are required" },
        { status: 400 }
      );
    }

    const cleanInitials = initials.toUpperCase().trim();

    if (cleanInitials.length !== 3) {
      return NextResponse.json(
        { error: "INVALID_INITIALS", message: "Initials must be exactly 3 characters" },
        { status: 400 }
      );
    }

    if (!/^[A-Z0-9]{3}$/.test(cleanInitials)) {
      return NextResponse.json(
        { error: "INVALID_INITIALS", message: "Initials must be alphanumeric (A-Z, 0-9)" },
        { status: 400 }
      );
    }

    // Validate spinUpTime
    if (!spinUpTime || typeof spinUpTime !== "number" || spinUpTime <= 0) {
      return NextResponse.json(
        { error: "INVALID_SCORE", message: "Valid spin-up time is required" },
        { status: 400 }
      );
    }

    // Sanity check - spin-up times should be reasonable (50ms to 30s)
    if (spinUpTime < 50 || spinUpTime > 30000) {
      return NextResponse.json(
        { error: "INVALID_SCORE", message: "Spin-up time seems invalid" },
        { status: 400 }
      );
    }

    const timestamp = Date.now();

    // Add score to leaderboard
    await addScore({
      initials: cleanInitials,
      spinUpTime,
      timestamp,
    });

    // Get the rank of this score
    const rank = await getScoreRank(spinUpTime);

    return NextResponse.json({
      success: true,
      rank,
      initials: cleanInitials,
      spinUpTime,
    });
  } catch (error) {
    console.error("Error submitting score:", error);
    return NextResponse.json(
      {
        error: "SUBMIT_FAILED",
        message: error instanceof Error ? error.message : "Failed to submit score",
      },
      { status: 500 }
    );
  }
}
