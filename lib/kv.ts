import { kv } from "@vercel/kv";

export interface LeaderboardEntry {
  initials: string;
  spinUpTime: number;
  timestamp: number;
}

export interface RateLimitData {
  count: number;
  date: string;
}

const LEADERBOARD_KEY = "leaderboard";
const RATE_LIMIT_PREFIX = "ratelimit:";
const MAX_DAILY_ATTEMPTS = 5;

// Leaderboard operations
export async function addScore(entry: LeaderboardEntry): Promise<void> {
  // Use timestamp as tiebreaker in the member to ensure uniqueness
  const member = JSON.stringify({
    initials: entry.initials,
    timestamp: entry.timestamp,
  });

  await kv.zadd(LEADERBOARD_KEY, {
    score: entry.spinUpTime,
    member,
  });
}

export async function getTopScores(limit: number = 20): Promise<LeaderboardEntry[]> {
  // Get scores in ascending order (lowest/fastest times first)
  const results = await kv.zrange(LEADERBOARD_KEY, 0, limit - 1, {
    withScores: true,
  });

  // Results come as [member1, score1, member2, score2, ...]
  const entries: LeaderboardEntry[] = [];
  for (let i = 0; i < results.length; i += 2) {
    const memberData = JSON.parse(results[i] as string);
    const score = results[i + 1] as number;
    entries.push({
      initials: memberData.initials,
      spinUpTime: score,
      timestamp: memberData.timestamp,
    });
  }

  return entries;
}

export async function getScoreRank(spinUpTime: number): Promise<number> {
  // Count how many scores are lower (better) than this one
  const rank = await kv.zcount(LEADERBOARD_KEY, "-inf", spinUpTime - 1);
  return rank + 1; // 1-indexed rank
}

// Rate limiting operations
export async function checkRateLimit(ip: string): Promise<{ allowed: boolean; remaining: number }> {
  const key = `${RATE_LIMIT_PREFIX}${ip}`;
  const today = new Date().toISOString().split("T")[0];

  const data = await kv.hgetall<RateLimitData>(key);

  if (!data || data.date !== today) {
    // New day or first request - reset/initialize
    return { allowed: true, remaining: MAX_DAILY_ATTEMPTS };
  }

  const remaining = MAX_DAILY_ATTEMPTS - data.count;
  return { allowed: remaining > 0, remaining: Math.max(0, remaining) };
}

export async function incrementRateLimit(ip: string): Promise<number> {
  const key = `${RATE_LIMIT_PREFIX}${ip}`;
  const today = new Date().toISOString().split("T")[0];

  const data = await kv.hgetall<RateLimitData>(key);

  if (!data || data.date !== today) {
    // New day - reset count
    await kv.hset(key, { count: 1, date: today });
    await kv.expire(key, 86400); // 24hr TTL
    return MAX_DAILY_ATTEMPTS - 1;
  }

  const newCount = await kv.hincrby(key, "count", 1);
  return Math.max(0, MAX_DAILY_ATTEMPTS - newCount);
}

export async function getRemainingAttempts(ip: string): Promise<number> {
  const { remaining } = await checkRateLimit(ip);
  return remaining;
}
