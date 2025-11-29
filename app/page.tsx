"use client";

import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/8bit/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/8bit/card";
import { Input } from "@/components/ui/8bit/input";
import { Badge } from "@/components/ui/8bit/badge";

interface LeaderboardEntry {
  initials: string;
  spinUpTime: number;
  timestamp: number;
}

export default function Home() {
  const [currentScore, setCurrentScore] = useState<number | null>(null);
  const [isSpinning, setIsSpinning] = useState(false);
  const [remainingAttempts, setRemainingAttempts] = useState(5);
  const [initials, setInitials] = useState("");
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [justSubmitted, setJustSubmitted] = useState(false);
  const [submittedRank, setSubmittedRank] = useState<number | null>(null);

  // Fetch leaderboard and rate limit status on mount
  const fetchLeaderboard = useCallback(async () => {
    try {
      const res = await fetch("/api/leaderboard");
      const data = await res.json();
      if (data.success) {
        setLeaderboard(data.scores);
      }
    } catch (err) {
      console.error("Failed to fetch leaderboard:", err);
    }
  }, []);

  const fetchRateLimitStatus = useCallback(async () => {
    try {
      const res = await fetch("/api/rate-limit-status");
      const data = await res.json();
      if (data.success) {
        setRemainingAttempts(data.remaining);
      }
    } catch (err) {
      console.error("Failed to fetch rate limit:", err);
    }
  }, []);

  useEffect(() => {
    fetchLeaderboard();
    fetchRateLimitStatus();
  }, [fetchLeaderboard, fetchRateLimitStatus]);

  const handleSpinUp = async () => {
    if (isSpinning || remainingAttempts <= 0) return;

    setIsSpinning(true);
    setError(null);
    setCurrentScore(null);
    setJustSubmitted(false);
    setSubmittedRank(null);

    try {
      const res = await fetch("/api/spin-up", { method: "POST" });
      const data = await res.json();

      if (!res.ok) {
        setError(data.message || "Failed to spin up browser");
        if (data.remaining !== undefined) {
          setRemainingAttempts(data.remaining);
        }
        return;
      }

      setCurrentScore(data.spinUpTime);
      setRemainingAttempts(data.remaining);
    } catch (err) {
      setError("Network error. Please try again.");
      console.error(err);
    } finally {
      setIsSpinning(false);
    }
  };

  const handleSubmitScore = async () => {
    if (!currentScore || initials.length !== 3 || isSubmitting) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch("/api/submit-score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          initials: initials.toUpperCase(),
          spinUpTime: currentScore,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.message || "Failed to submit score");
        return;
      }

      setJustSubmitted(true);
      setSubmittedRank(data.rank);
      setInitials("");
      setCurrentScore(null);
      await fetchLeaderboard();
    } catch (err) {
      setError("Network error. Please try again.");
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getRankDisplay = (rank: number) => {
    if (rank === 1) return { label: "1ST", className: "rank-gold" };
    if (rank === 2) return { label: "2ND", className: "rank-silver" };
    if (rank === 3) return { label: "3RD", className: "rank-bronze" };
    return { label: `${rank}TH`, className: "text-muted-foreground" };
  };

  return (
    <main className="min-h-screen bg-background p-4 md:p-8">
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2 py-6">
          <h1 className="text-2xl md:text-3xl font-bold text-primary glow-green">
            KERNEL
          </h1>
          <h2 className="text-lg md:text-xl text-foreground">
            SPEED TEST
          </h2>
          <p className="text-xs text-muted-foreground mt-4">
            HOW FAST CAN YOU SPIN UP A BROWSER?
          </p>
        </div>

        {/* Score Display Card */}
        <Card className="bg-card">
          <CardHeader className="text-center pb-2">
            <CardTitle className="text-sm text-muted-foreground">
              YOUR TIME
            </CardTitle>
          </CardHeader>
          <CardContent className="text-center space-y-6">
            {/* Score Display */}
            <div className="py-4">
              {isSpinning ? (
                <div className="text-4xl md:text-5xl text-primary glow-green">
                  <span className="pixel-spin inline-block">*</span>
                </div>
              ) : currentScore !== null ? (
                <div className="text-4xl md:text-5xl text-primary glow-green">
                  {currentScore}
                  <span className="text-xl">MS</span>
                </div>
              ) : justSubmitted && submittedRank ? (
                <div className="space-y-2">
                  <div className="text-2xl text-accent">SUBMITTED!</div>
                  <div className={`text-xl ${getRankDisplay(submittedRank).className}`}>
                    RANK: {getRankDisplay(submittedRank).label}
                  </div>
                </div>
              ) : (
                <div className="text-4xl md:text-5xl text-muted-foreground">
                  ---
                  <span className="text-xl">MS</span>
                </div>
              )}
            </div>

            {/* Spin Up Button */}
            <Button
              onClick={handleSpinUp}
              disabled={isSpinning || remainingAttempts <= 0}
              className="w-full h-16 text-lg bg-primary text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
              size="lg"
            >
              {isSpinning ? "SPINNING..." : remainingAttempts <= 0 ? "NO ATTEMPTS LEFT" : "SPIN UP!"}
            </Button>

            {/* Attempts Counter */}
            <div className="text-xs text-muted-foreground">
              ATTEMPTS: {remainingAttempts}/5 TODAY
            </div>

            {/* Error Display */}
            {error && (
              <div className="text-xs text-destructive bg-destructive/10 p-3 border border-destructive">
                {error}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Initials Input Card - Only show when there's a score to submit */}
        {currentScore !== null && !justSubmitted && (
          <Card className="bg-card">
            <CardHeader className="text-center pb-2">
              <CardTitle className="text-sm text-muted-foreground">
                ENTER YOUR INITIALS
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-4 justify-center items-center">
                <Input
                  type="text"
                  maxLength={3}
                  value={initials}
                  onChange={(e) => setInitials(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
                  placeholder="AAA"
                  className="w-24 text-center text-xl tracking-widest uppercase bg-input"
                />
                <Button
                  onClick={handleSubmitScore}
                  disabled={initials.length !== 3 || isSubmitting}
                  className="bg-accent text-accent-foreground hover:bg-accent/90 disabled:opacity-50"
                >
                  {isSubmitting ? "..." : "SUBMIT"}
                </Button>
              </div>
              <p className="text-xs text-center text-muted-foreground">
                3 CHARACTERS (A-Z, 0-9)
              </p>
            </CardContent>
          </Card>
        )}

        {/* Leaderboard Card */}
        <Card className="bg-card">
          <CardHeader className="text-center pb-2">
            <CardTitle className="text-sm text-primary glow-green">
              HIGH SCORES
            </CardTitle>
          </CardHeader>
          <CardContent>
            {leaderboard.length === 0 ? (
              <div className="text-center text-muted-foreground text-xs py-8">
                NO SCORES YET
                <br />
                <span className="blink">_</span> BE THE FIRST!
              </div>
            ) : (
              <div className="space-y-2">
                {leaderboard.map((entry, index) => {
                  const rank = index + 1;
                  const rankDisplay = getRankDisplay(rank);

                  return (
                    <div
                      key={`${entry.initials}-${entry.timestamp}`}
                      className={`flex items-center justify-between py-2 px-3 ${
                        rank <= 3 ? "bg-primary/10" : "bg-muted/30"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className={`w-12 text-xs ${rankDisplay.className}`}>
                          {rankDisplay.label}
                        </span>
                        <span className="text-sm font-bold tracking-wider">
                          {entry.initials}
                        </span>
                        {rank <= 3 && (
                          <Badge
                            variant={rank === 1 ? "default" : "secondary"}
                            className="text-xs"
                          >
                            {rank === 1 ? "BEST" : rank === 2 ? "2ND" : "3RD"}
                          </Badge>
                        )}
                      </div>
                      <div className={`text-sm ${rank === 1 ? "text-primary glow-green" : "text-foreground"}`}>
                        {entry.spinUpTime}
                        <span className="text-xs text-muted-foreground">MS</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Info Section */}
        <div className="text-center space-y-4 py-6 text-xs text-muted-foreground">
          <p>
            POWERED BY{" "}
            <a
              href="https://onkernel.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary hover:underline"
            >
              KERNEL
            </a>
          </p>
          <p className="text-[10px]">
            BROWSER SPIN-UP TIMES MAY VARY BASED ON REGION AND SERVER LOAD
          </p>
        </div>
      </div>
    </main>
  );
}
