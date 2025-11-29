import { NextResponse } from "next/server";
import { getTopScores } from "@/lib/kv";

export async function GET() {
  try {
    const scores = await getTopScores(20);

    return NextResponse.json({
      success: true,
      scores,
    });
  } catch (error) {
    console.error("Error fetching leaderboard:", error);
    return NextResponse.json(
      {
        error: "FETCH_FAILED",
        message: error instanceof Error ? error.message : "Failed to fetch leaderboard",
      },
      { status: 500 }
    );
  }
}
