import { useEffect, useState } from "react";
import { Star } from "lucide-react";

const REPO = "VishalRaut2106/mitra";
const REPO_URL = `https://github.com/${REPO}`;
const API_URL = `https://api.github.com/repos/${REPO}`;
const CACHE_KEY = "mitra_gh_stars_v1";
const CACHE_TTL_MS = 5 * 60 * 1000;

interface CachedStars {
  count: number;
  ts: number;
}

function readCachedStars(): CachedStars | null {
  try {
    const raw = window.sessionStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedStars>;
    if (typeof parsed.count === "number" && typeof parsed.ts === "number") {
      return { count: parsed.count, ts: parsed.ts };
    }
  } catch {
    // Ignore storage access errors in restricted contexts
  }
  return null;
}

function writeCachedStars(count: number): void {
  try {
    const payload: CachedStars = { count, ts: Date.now() };
    window.sessionStorage.setItem(CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage write errors
  }
}

function formatStarCount(count: number): string {
  if (count >= 10000) return `${(count / 1000).toFixed(0)}k`;
  if (count >= 1000) return `${(count / 1000).toFixed(1).replace(/\.0$/, "")}k`;
  return count.toLocaleString("en-US");
}

function GitHubMark() {
  return (
    <svg
      className="gh-star-mark"
      viewBox="0 0 16 16"
      width="15"
      height="15"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  );
}

export function GitHubStarBadge() {
  const [stars, setStars] = useState<number | null>(() => {
    if (typeof window === "undefined") return null;
    return readCachedStars()?.count ?? null;
  });

  useEffect(() => {
    const cached = readCachedStars();
    if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
      setStars(cached.count);
      return;
    }

    const controller = new AbortController();
    fetch(API_URL, {
      signal: controller.signal,
      headers: { Accept: "application/vnd.github+json" },
    })
      .then((res) => {
        if (!res.ok) throw new Error(`GitHub API ${res.status}`);
        return res.json() as Promise<{ stargazers_count?: unknown }>;
      })
      .then((data) => {
        if (typeof data.stargazers_count === "number") {
          setStars(data.stargazers_count);
          writeCachedStars(data.stargazers_count);
        }
      })
      .catch(() => {
        // Keep cached value or omit count gracefully when offline/rate-limited
      });

    return () => controller.abort();
  }, []);

  const label =
    stars === null
      ? `Star ${REPO} on GitHub`
      : `Star ${REPO} on GitHub (${stars.toLocaleString("en-US")} ${stars === 1 ? "star" : "stars"})`;

  return (
    <a
      href={REPO_URL}
      target="_blank"
      rel="noreferrer noopener"
      className="gh-star-badge"
      aria-label={label}
      title={label}
    >
      <span className="gh-star-main">
        <GitHubMark />
        <span className="gh-star-text">GitHub</span>
      </span>
      <span className="gh-star-count tabular">
        <Star
          className="gh-star-icon"
          size={12}
          strokeWidth={2}
          aria-hidden="true"
        />
        <span>{stars === null ? "Star" : formatStarCount(stars)}</span>
      </span>
    </a>
  );
}
