import { certifications } from "@/data/certifications";
import { skillGroups } from "@/data/skills";
import { safeGetItem, safeSetItem } from "@/lib/storage";
import type { GameId } from "@/components/fun/fun-provider";

export interface SnakePacketItem {
  id: string;
  kind: "cert" | "skill";
  shortLabel: string;
  title: string;
  fact: string;
  points: number;
}

const LEVEL_LABELS: Record<number, string> = {
  1: "Beginner",
  2: "Familiar",
  3: "Proficient",
  4: "Advanced",
  5: "Expert",
};

const HIGH_SCORE_KEYS: Record<GameId, string> = {
  snake: "rj:highscore-snake",
  "bug-squash": "rj:highscore-bug-squash",
};

const CERT_PACKETS: SnakePacketItem[] = certifications.map((cert) => {
  const year = cert.issueDate.slice(0, 4);
  const idPart = cert.credentialId ? ` · ID: ${cert.credentialId}` : "";
  const shortTitle =
    cert.title.length > 22 ? `${cert.title.slice(0, 19).trim()}…` : cert.title;

  return {
    id: `cert:${cert.slug}`,
    kind: "cert",
    shortLabel: shortTitle,
    title: cert.title,
    fact: `${cert.issuer} · ${year}${idPart}`,
    points: 25,
  };
});

const SKILL_PACKETS: SnakePacketItem[] = skillGroups.flatMap((group) =>
  group.skills.map((skill) => {
    const levelLabel = LEVEL_LABELS[skill.level] ?? "Proficient";
    return {
      id: `skill:${group.category.toLowerCase()}:${skill.name.toLowerCase()}`,
      kind: "skill",
      shortLabel: skill.name,
      title: skill.name,
      fact: `${group.category} · ${levelLabel} (${skill.level}/5)`,
      points: 10,
    };
  })
);

function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Builds a shuffled deck of real skills and certifications, interleaving
 * certifications near the front so players quickly encounter real credentials.
 */
export function getShuffledPacketDeck(): SnakePacketItem[] {
  const certs = shuffleArray(CERT_PACKETS);
  const skills = shuffleArray(SKILL_PACKETS);
  const deck: SnakePacketItem[] = [];

  let ci = 0;
  let si = 0;
  while (ci < certs.length || si < skills.length) {
    if (si < skills.length) {
      deck.push(skills[si]);
      si += 1;
    }
    if (ci < certs.length) {
      deck.push(certs[ci]);
      ci += 1;
    }
    if (si < skills.length) {
      deck.push(skills[si]);
      si += 1;
    }
  }

  return deck;
}

export function getGameHighScore(game: GameId): number {
  const raw = safeGetItem(HIGH_SCORE_KEYS[game]);
  if (!raw) return 0;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function saveGameHighScore(game: GameId, score: number): number {
  const normalized = Math.max(0, Math.floor(score));
  const best = getGameHighScore(game);
  if (normalized > best) {
    safeSetItem(HIGH_SCORE_KEYS[game], String(normalized));
    return normalized;
  }
  return best;
}
