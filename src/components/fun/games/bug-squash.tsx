"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { Pause, Play, RotateCcw, Shield, X } from "lucide-react";
import { useFun, type GameId } from "@/components/fun/fun-provider";
import { getGameHighScore, saveGameHighScore } from "@/lib/game-facts";
import { playBlip } from "@/lib/sound";
import { cn } from "@/lib/utils";

export interface BugSquashProps {
  onComplete: (score: number) => void;
  onSwitchGame: (game: GameId) => void;
  onClose: () => void;
}

type GameStatus = "idle" | "playing" | "paused" | "gameover";
type RoundOutcome = "clean" | "interrupted";

interface FallingBug {
  id: number;
  lane: number;
  x: number;
  y: number;
  radius: number;
  speedRatio: number;
  tag: string;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  isRing: boolean;
}

interface FloatingPopup {
  x: number;
  y: number;
  text: string;
  life: number;
  maxLife: number;
}

interface LaneFlash {
  until: number;
  kind: "hit" | "breach";
}

interface SimulationState {
  nextBugId: number;
  bugs: FallingBug[];
  particles: BurstParticle[];
  popups: FloatingPopup[];
  laneFlashes: [LaneFlash | null, LaneFlash | null, LaneFlash | null, LaneFlash | null];
  floorFlashUntil: number;
  timeLeft: number;
  spawnCooldown: number;
  score: number;
  streak: number;
  combo: number;
  maxCombo: number;
  shields: number;
  squashedCount: number;
  elapsed: number;
  finished: boolean;
}

const ROUND_DURATION_SECONDS = 60;
const INITIAL_SHIELDS = 5;
const MAX_COMBO = 5;
const TOUCH_HIT_PADDING = 16;

const LANES = ["Laravel", "Next.js", "MySQL", "API"] as const;
const ERROR_TAGS = [
  "500",
  "CORS",
  "N+1",
  "CSRF",
  "Hydration",
  "TypeErr",
  "NullRef",
  "Timeout",
  "Race",
  "422",
] as const;

const CANVAS_BG = "#16120F";
const HEADER_HEIGHT = 28;
const FLOOR_MARGIN = 26;

function createInitialSimulation(): SimulationState {
  return {
    nextBugId: 1,
    bugs: [],
    particles: [],
    popups: [],
    laneFlashes: [null, null, null, null],
    floorFlashUntil: 0,
    timeLeft: ROUND_DURATION_SECONDS,
    spawnCooldown: 0.15,
    score: 0,
    streak: 0,
    combo: 1,
    maxCombo: 1,
    shields: INITIAL_SHIELDS,
    squashedCount: 0,
    elapsed: 0,
    finished: false,
  };
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
): void {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function BugSquash({
  onComplete,
  onSwitchGame,
  onClose,
}: BugSquashProps) {
  const { reducedMotion, pageVisible, soundEnabled } = useFun();

  const [status, setStatus] = useState<GameStatus>("idle");
  const [outcome, setOutcome] = useState<RoundOutcome>("clean");
  const [timeLeftSec, setTimeLeftSec] = useState<number>(ROUND_DURATION_SECONDS);
  const [score, setScore] = useState<number>(0);
  const [combo, setCombo] = useState<number>(1);
  const [maxCombo, setMaxCombo] = useState<number>(1);
  const [shields, setShields] = useState<number>(INITIAL_SHIELDS);
  const [squashedCount, setSquashedCount] = useState<number>(0);
  const [bestScore, setBestScore] = useState<number>(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sizeRef = useRef<{ width: number; height: number; dpr: number }>({
    width: 360,
    height: 270,
    dpr: 1,
  });
  const simRef = useRef<SimulationState>(createInitialSimulation());
  const statusRef = useRef<GameStatus>(status);
  const reducedMotionRef = useRef<boolean>(reducedMotion);
  const soundEnabledRef = useRef<boolean>(soundEnabled);
  const onCompleteRef = useRef<(finalScore: number) => void>(onComplete);

  statusRef.current = status;
  reducedMotionRef.current = reducedMotion;
  soundEnabledRef.current = soundEnabled;
  onCompleteRef.current = onComplete;

  useEffect(() => {
    setBestScore(getGameHighScore("bug-squash"));
  }, []);

  const drawScene = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }

    const { width, height, dpr } = sizeRef.current;
    if (width <= 0 || height <= 0) {
      return;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const sim = simRef.current;
    const laneWidth = width / LANES.length;
    const floorY = height - FLOOR_MARGIN;

    // Espresso backdrop
    ctx.fillStyle = CANVAS_BG;
    ctx.fillRect(0, 0, width, height);

    // Subtle lane flash feedback
    for (let i = 0; i < LANES.length; i += 1) {
      const flash = sim.laneFlashes[i];
      if (flash && sim.elapsed < flash.until) {
        ctx.fillStyle =
          flash.kind === "hit"
            ? "rgba(212, 184, 150, 0.08)"
            : "rgba(224, 92, 74, 0.12)";
        ctx.fillRect(i * laneWidth, HEADER_HEIGHT, laneWidth, floorY - HEADER_HEIGHT);
      }
    }

    // Header bar background
    ctx.fillStyle = "rgba(31, 26, 22, 0.92)";
    ctx.fillRect(0, 0, width, HEADER_HEIGHT);

    ctx.strokeStyle = "rgba(212, 184, 150, 0.16)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, HEADER_HEIGHT + 0.5);
    ctx.lineTo(width, HEADER_HEIGHT + 0.5);
    ctx.stroke();

    // Vertical lane dividers
    ctx.strokeStyle = "rgba(212, 184, 150, 0.12)";
    ctx.lineWidth = 1;
    for (let i = 1; i < LANES.length; i += 1) {
      const x = Math.round(i * laneWidth) + 0.5;
      ctx.beginPath();
      ctx.moveTo(x, 4);
      ctx.lineTo(x, floorY);
      ctx.stroke();
    }

    // Top lane labels
    ctx.font = "600 11px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#D4B896";
    for (let i = 0; i < LANES.length; i += 1) {
      ctx.fillText(LANES[i], (i + 0.5) * laneWidth, HEADER_HEIGHT / 2 + 0.5);
    }

    // Production deploy zone & warm gold threshold line
    const floorBreached = sim.elapsed < sim.floorFlashUntil;
    ctx.fillStyle = floorBreached
      ? "rgba(224, 92, 74, 0.18)"
      : "rgba(158, 126, 90, 0.1)";
    ctx.fillRect(0, floorY, width, height - floorY);

    ctx.strokeStyle = floorBreached ? "#E06C5A" : "#C4A47A";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, floorY);
    ctx.lineTo(width, floorY);
    ctx.stroke();

    ctx.font = "600 10px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillStyle = floorBreached ? "#F3A193" : "#D4B896";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("PRODUCTION DEPLOY LINE", width / 2, floorY + FLOOR_MARGIN / 2 + 1);

    // Falling bugs
    for (const bug of sim.bugs) {
      const pillW = Math.min(Math.max(54, laneWidth - 10), 84);
      const pillH = 26;
      const left = bug.x - pillW / 2;
      const top = bug.y - pillH / 2;

      // Geometric bug legs & antennae
      ctx.strokeStyle = "rgba(224, 122, 95, 0.78)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      // Antennae
      ctx.moveTo(bug.x - 6, top);
      ctx.lineTo(bug.x - 10, top - 5);
      ctx.moveTo(bug.x + 6, top);
      ctx.lineTo(bug.x + 10, top - 5);
      // Left legs
      ctx.moveTo(left, bug.y - 5);
      ctx.lineTo(left - 5, bug.y - 7);
      ctx.moveTo(left, bug.y);
      ctx.lineTo(left - 6, bug.y);
      ctx.moveTo(left, bug.y + 5);
      ctx.lineTo(left - 5, bug.y + 7);
      // Right legs
      ctx.moveTo(left + pillW, bug.y - 5);
      ctx.lineTo(left + pillW + 5, bug.y - 7);
      ctx.moveTo(left + pillW, bug.y);
      ctx.lineTo(left + pillW + 6, bug.y);
      ctx.moveTo(left + pillW, bug.y + 5);
      ctx.lineTo(left + pillW + 5, bug.y + 7);
      ctx.stroke();

      // Bug shell
      drawRoundedRectPath(ctx, left, top, pillW, pillH, 7);
      ctx.fillStyle = "#2E1916";
      ctx.fill();
      ctx.strokeStyle = "#E07A5F";
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Crisp error tag
      ctx.font = "700 10px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillStyle = "#FDFCFA";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(bug.tag, bug.x, bug.y + 0.5);
    }

    // Golden squash burst particles
    for (const particle of sim.particles) {
      const alpha = Math.max(0, 1 - particle.life / particle.maxLife);
      if (particle.isRing) {
        const radius = 10 + (1 - alpha) * 16;
        ctx.strokeStyle = `rgba(212, 184, 150, ${alpha.toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, radius, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = `rgba(212, 184, 150, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Floating point popups
    ctx.font = "700 11px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const popup of sim.popups) {
      const alpha = Math.max(0, 1 - popup.life / popup.maxLife);
      ctx.fillStyle = `rgba(244, 217, 179, ${alpha.toFixed(3)})`;
      ctx.fillText(popup.text, popup.x, popup.y);
    }
  }, []);

  const finishRound = useCallback((roundOutcome: RoundOutcome) => {
    const sim = simRef.current;
    if (sim.finished) {
      return;
    }
    sim.finished = true;

    const finalScore = sim.score;
    const updatedBest = saveGameHighScore("bug-squash", finalScore);

    setOutcome(roundOutcome);
    setScore(finalScore);
    setSquashedCount(sim.squashedCount);
    setMaxCombo(sim.maxCombo);
    setShields(sim.shields);
    setBestScore(updatedBest);
    setStatus("gameover");
    statusRef.current = "gameover";

    if (roundOutcome === "clean" && soundEnabledRef.current) {
      playBlip("success");
    }

    onCompleteRef.current(finalScore);
  }, []);

  const syncHudFromSim = useCallback(() => {
    const sim = simRef.current;
    setScore(sim.score);
    setCombo(sim.combo);
    setMaxCombo(sim.maxCombo);
    setShields(sim.shields);
    setSquashedCount(sim.squashedCount);
    setTimeLeftSec(Math.max(0, Math.ceil(sim.timeLeft)));
  }, []);

  const startRound = useCallback(() => {
    const fresh = createInitialSimulation();
    simRef.current = fresh;
    setOutcome("clean");
    setTimeLeftSec(ROUND_DURATION_SECONDS);
    setScore(0);
    setCombo(1);
    setMaxCombo(1);
    setShields(INITIAL_SHIELDS);
    setSquashedCount(0);
    statusRef.current = "playing";
    setStatus("playing");
    drawScene();
  }, [drawScene]);

  const togglePause = useCallback(() => {
    if (statusRef.current === "playing") {
      statusRef.current = "paused";
      setStatus("paused");
    } else if (statusRef.current === "paused") {
      statusRef.current = "playing";
      setStatus("playing");
    }
  }, []);

  const squashBug = useCallback(
    (bugId: number) => {
      const sim = simRef.current;
      const index = sim.bugs.findIndex((b) => b.id === bugId);
      if (index === -1) {
        return;
      }

      const [bug] = sim.bugs.splice(index, 1);
      if (soundEnabledRef.current) {
        playBlip("squash");
      }
      sim.streak += 1;
      sim.combo = Math.min(MAX_COMBO, 1 + Math.floor(sim.streak / 3));
      sim.maxCombo = Math.max(sim.maxCombo, sim.combo);
      sim.squashedCount += 1;

      const points = 10 * sim.combo;
      sim.score += points;

      sim.laneFlashes[bug.lane] = {
        until: sim.elapsed + 0.14,
        kind: "hit",
      };

      if (reducedMotionRef.current) {
        sim.particles.push({
          x: bug.x,
          y: bug.y,
          vx: 0,
          vy: 0,
          life: 0,
          maxLife: 0.22,
          size: 2,
          isRing: true,
        });
      } else {
        const particleCount = 8;
        for (let i = 0; i < particleCount; i += 1) {
          const angle = (Math.PI * 2 * i) / particleCount + (Math.random() - 0.5) * 0.4;
          const speed = 42 + Math.random() * 58;
          sim.particles.push({
            x: bug.x,
            y: bug.y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 0,
            maxLife: 0.34,
            size: 2 + Math.random() * 1.6,
            isRing: false,
          });
        }
        sim.popups.push({
          x: bug.x,
          y: bug.y - 10,
          text: `+${points}`,
          life: 0,
          maxLife: 0.45,
        });
      }

      syncHudFromSim();
      drawScene();
    },
    [drawScene, syncHudFromSim]
  );

  const squashLowestInLane = useCallback(
    (laneIndex: number) => {
      if (statusRef.current !== "playing") {
        return;
      }
      const sim = simRef.current;
      let target: FallingBug | null = null;
      for (const bug of sim.bugs) {
        if (bug.lane === laneIndex && (!target || bug.y > target.y)) {
          target = bug;
        }
      }
      if (target) {
        squashBug(target.id);
      }
    },
    [squashBug]
  );

  const squashLowestOverall = useCallback(() => {
    if (statusRef.current !== "playing") {
      return;
    }
    const sim = simRef.current;
    let target: FallingBug | null = null;
    for (const bug of sim.bugs) {
      if (!target || bug.y > target.y) {
        target = bug;
      }
    }
    if (target) {
      squashBug(target.id);
    }
  }, [squashBug]);

  // ResizeObserver for crisp DPR-scaled canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const updateCanvasSize = () => {
      const rect = canvas.getBoundingClientRect();
      const width = Math.max(240, Math.round(rect.width));
      const height = Math.max(180, Math.round(rect.height));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      sizeRef.current = { width, height, dpr };
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);

      // Re-center active bugs in their lanes when canvas resizes
      const laneWidth = width / LANES.length;
      const bugRadius = Math.max(16, Math.min(22, laneWidth * 0.24));
      for (const bug of simRef.current.bugs) {
        bug.x = (bug.lane + 0.5) * laneWidth;
        bug.radius = bugRadius;
      }

      drawScene();
    };

    updateCanvasSize();

    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", updateCanvasSize);
      return () => {
        window.removeEventListener("resize", updateCanvasSize);
      };
    }

    const observer = new ResizeObserver(() => {
      updateCanvasSize();
    });
    observer.observe(canvas);

    return () => {
      observer.disconnect();
    };
  }, [drawScene]);

  // Auto-pause immediately when page becomes hidden or window loses focus
  useEffect(() => {
    if (!pageVisible && statusRef.current === "playing") {
      statusRef.current = "paused";
      setStatus("paused");
    }
  }, [pageVisible]);

  useEffect(() => {
    const handleBlur = () => {
      if (statusRef.current === "playing") {
        statusRef.current = "paused";
        setStatus("paused");
      }
    };

    window.addEventListener("blur", handleBlur);
    return () => {
      window.removeEventListener("blur", handleBlur);
    };
  }, []);

  // Keyboard controls: 1-4 for lanes, Space for lowest bug, P for pause/resume
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.isComposing
      ) {
        return;
      }

      const target = event.target;
      if (target instanceof HTMLElement) {
        const tag = target.tagName.toLowerCase();
        if (
          tag === "input" ||
          tag === "textarea" ||
          tag === "select" ||
          target.isContentEditable
        ) {
          return;
        }
      }

      if (event.key === "p" || event.key === "P") {
        if (!event.repeat && (statusRef.current === "playing" || statusRef.current === "paused")) {
          event.preventDefault();
          togglePause();
        }
        return;
      }

      if (statusRef.current !== "playing") {
        return;
      }

      if (event.key === "1" || event.key === "2" || event.key === "3" || event.key === "4") {
        event.preventDefault();
        squashLowestInLane(Number(event.key) - 1);
        return;
      }

      if (event.key === " " || event.code === "Space") {
        event.preventDefault();
        squashLowestOverall();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [squashLowestInLane, squashLowestOverall, togglePause]);

  // Main requestAnimationFrame loop (runs only while playing and visible)
  useEffect(() => {
    if (status !== "playing" || !pageVisible) {
      return;
    }

    let rafId = 0;
    let lastTimestamp = performance.now();

    const step = (now: number) => {
      if (statusRef.current !== "playing") {
        return;
      }

      const rawDt = (now - lastTimestamp) / 1000;
      lastTimestamp = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      const sim = simRef.current;
      const { width, height } = sizeRef.current;
      const laneWidth = width / LANES.length;
      const floorY = height - FLOOR_MARGIN;
      const playableHeight = Math.max(100, floorY - HEADER_HEIGHT);
      const calm = reducedMotionRef.current;

      sim.elapsed += dt;
      sim.timeLeft = Math.max(0, sim.timeLeft - dt);

      const progress = Math.min(
        1,
        Math.max(0, (ROUND_DURATION_SECONDS - sim.timeLeft) / ROUND_DURATION_SECONDS)
      );

      // Spawn bugs with gentle difficulty ramp
      sim.spawnCooldown -= dt;
      if (sim.spawnCooldown <= 0 && sim.timeLeft > 0.4) {
        const availableLanes = [0, 1, 2, 3].filter(
          (lane) => !sim.bugs.some((b) => b.lane === lane && b.y < HEADER_HEIGHT + 44)
        );
        const lanePool = availableLanes.length > 0 ? availableLanes : [0, 1, 2, 3];
        const lane = lanePool[Math.floor(Math.random() * lanePool.length)];
        const tag = ERROR_TAGS[Math.floor(Math.random() * ERROR_TAGS.length)];
        const bugRadius = Math.max(16, Math.min(22, laneWidth * 0.24));

        // Base travel rate in playable-height fractions per second
        const baseRatio = calm
          ? 0.16 + progress * 0.13
          : 0.21 + progress * 0.19;
        const speedRatio = baseRatio * (0.94 + Math.random() * 0.14);

        sim.bugs.push({
          id: sim.nextBugId,
          lane,
          x: (lane + 0.5) * laneWidth,
          y: HEADER_HEIGHT + 14,
          radius: bugRadius,
          speedRatio,
          tag,
        });
        sim.nextBugId += 1;

        const baseInterval = calm
          ? 1.32 - progress * 0.56
          : 1.12 - progress * 0.56;
        sim.spawnCooldown = Math.max(0.45, baseInterval * (0.9 + Math.random() * 0.2));
      }

      // Advance bugs & detect Production line breaches
      let breached = false;
      const survivingBugs: FallingBug[] = [];
      for (const bug of sim.bugs) {
        bug.y += bug.speedRatio * playableHeight * dt;
        if (bug.y + 12 >= floorY) {
          breached = true;
          sim.shields = Math.max(0, sim.shields - 1);
          sim.streak = 0;
          sim.combo = 1;
          sim.laneFlashes[bug.lane] = {
            until: sim.elapsed + 0.24,
            kind: "breach",
          };
          sim.floorFlashUntil = sim.elapsed + 0.26;
        } else {
          survivingBugs.push(bug);
        }
      }
      sim.bugs = survivingBugs;

      // Advance squash particles & popups
      sim.particles = sim.particles.filter((p) => {
        p.life += dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        return p.life < p.maxLife;
      });

      sim.popups = sim.popups.filter((popup) => {
        popup.life += dt;
        popup.y -= 24 * dt;
        return popup.life < popup.maxLife;
      });

      const nextSec = Math.max(0, Math.ceil(sim.timeLeft));
      setTimeLeftSec((prev) => (prev === nextSec ? prev : nextSec));

      if (breached) {
        setShields(sim.shields);
        setCombo(1);
      }

      drawScene();

      if (sim.shields <= 0) {
        finishRound("interrupted");
        return;
      }

      if (sim.timeLeft <= 0) {
        finishRound("clean");
        return;
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [drawScene, finishRound, pageVisible, status]);

  const handleCanvasPointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (statusRef.current !== "playing") {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const px = event.clientX - rect.left;
    const py = event.clientY - rect.top;

    let closestBug: FallingBug | null = null;
    let closestDistance = Number.POSITIVE_INFINITY;

    for (const bug of simRef.current.bugs) {
      const distance = Math.hypot(px - bug.x, py - bug.y);
      if (distance <= bug.radius + TOUCH_HIT_PADDING && distance < closestDistance) {
        closestDistance = distance;
        closestBug = bug;
      }
    }

    if (closestBug) {
      squashBug(closestBug.id);
    }
  };

  return (
    <div className="flex w-full flex-col gap-3">
      {/* Top DOM HUD Bar */}
      <div
        className="mx-auto grid w-full max-w-[420px] grid-cols-[repeat(3,minmax(0,1fr))_auto] items-center gap-2 border border-border/80 bg-card/90 px-2.5 py-2 text-xs"
        aria-label="Game status"
      >
        <div className="flex flex-col">
          <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            Time<span className="sr-only">: </span>
          </span>
          <span className="font-mono text-sm font-semibold text-foreground tabular-nums">
            {timeLeftSec}s
          </span>
        </div>

        <div className="flex flex-col">
          <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            Score<span className="sr-only">: </span>
          </span>
          <span className="font-mono text-sm font-semibold text-foreground tabular-nums">
            {score}
          </span>
        </div>

        <div className="flex flex-col">
          <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            Combo<span className="sr-only">: </span>
          </span>
          <span
            className={cn(
              "font-mono text-sm font-semibold tabular-nums",
              combo > 1 ? "text-primary" : "text-foreground"
            )}
          >
            x{combo}
          </span>
        </div>

        <div
          className="flex flex-col items-end"
          aria-label={`Integrity: ${shields} of ${INITIAL_SHIELDS} shields`}
        >
          <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
            Integrity
          </span>
          <div className="mt-1 flex items-center gap-0.5 sm:gap-1" aria-hidden="true">
            {Array.from({ length: INITIAL_SHIELDS }).map((_, idx) => {
              const intact = idx < shields;
              return (
                <Shield
                  key={idx}
                  className={cn(
                    "h-3 w-3 sm:h-3.5 sm:w-3.5 transition-colors",
                    intact
                      ? "fill-primary/25 text-primary"
                      : "text-muted-foreground/30"
                  )}
                />
              );
            })}
          </div>
        </div>
      </div>

      {/* Stage Container + Canvas + Lifecycle Overlays */}
      <div className="relative mx-auto min-h-[268px] w-full max-w-[420px] overflow-hidden border border-border bg-[#16120F] sm:min-h-0">
        <canvas
          ref={canvasRef}
          onPointerDown={handleCanvasPointerDown}
          aria-label="Bug Squash game board with four deployment stack lanes"
          className="mx-auto block aspect-[4/3] min-h-[268px] w-full max-w-[420px] touch-none select-none sm:aspect-[5/4] sm:min-h-0"
        />

        {/* Pause quick toggle while playing */}
        {status === "playing" && (
          <button
            type="button"
            onClick={togglePause}
            aria-label="Pause game (P)"
            className="absolute right-2 top-8 inline-flex min-h-[30px] items-center gap-1 border border-border/60 bg-[#1F1A16]/90 px-2 py-1 font-mono text-[10px] text-[#F7F4EF] transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <Pause className="h-3 w-3" aria-hidden="true" />
            <span>Pause</span>
          </button>
        )}

        {/* Idle Overlay */}
        {status === "idle" && (
          <div className="absolute inset-0 flex overflow-y-auto bg-[#16120F]/92 p-3 text-center text-[#F7F4EF] backdrop-blur-[2px] sm:p-5">
            <div className="my-auto flex w-full flex-col items-center">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#D4B896]">
                Deploy Defense
              </p>
              <h3 className="mt-1 font-serif text-lg font-normal text-[#FDFCFA] sm:text-xl">
                Bug Squash (60s)
              </h3>
              <p className="mt-1.5 max-w-[30ch] text-xs leading-relaxed text-[#D4CBBF]">
                Clear falling bugs before they reach the Laravel / Next.js production deploy line
              </p>
              <p className="mt-2 font-mono text-[11px] text-[#D4B896]">
                Click / tap bugs &middot; Keys 1&ndash;4 or Space &middot; Best:{" "}
                <span className="font-semibold text-[#FDFCFA] tabular-nums">{bestScore}</span>
              </p>

              <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={startRound}
                  className="inline-flex min-h-[38px] items-center gap-1.5 border border-primary bg-primary px-4 py-2 font-sans text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Start 60s Round</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#4A4440] bg-[#231F1C] px-3.5 py-2 font-sans text-xs text-[#E8E3DA] transition-colors hover:border-[#D4B896] hover:text-[#FDFCFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Skip / Close</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Paused Overlay */}
        {status === "paused" && (
          <div className="absolute inset-0 flex overflow-y-auto bg-[#16120F]/90 p-4 text-center text-[#F7F4EF] backdrop-blur-sm">
            <div className="my-auto flex w-full flex-col items-center">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#D4B896]">
                Pipeline Paused
              </p>
              <h3 className="mt-1 font-serif text-lg font-normal text-[#FDFCFA]">
                Build Held at {timeLeftSec}s
              </h3>
              <p className="mt-1 text-xs text-[#D4CBBF]">
                Score: <span className="font-mono font-semibold tabular-nums">{score}</span> &middot;{" "}
                Shields:{" "}
                <span className="font-mono font-semibold tabular-nums">
                  {shields}/{INITIAL_SHIELDS}
                </span>
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={togglePause}
                  className="inline-flex min-h-[38px] items-center gap-1.5 border border-primary bg-primary px-4 py-2 font-sans text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Resume</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#4A4440] bg-[#231F1C] px-3.5 py-2 font-sans text-xs text-[#E8E3DA] transition-colors hover:border-[#D4B896] hover:text-[#FDFCFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Quit / Close</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Game Over Overlay */}
        {status === "gameover" && (
          <div className="absolute inset-0 flex overflow-y-auto bg-[#16120F]/94 p-3 text-center text-[#F7F4EF] backdrop-blur-sm sm:p-5">
            <div className="my-auto flex w-full flex-col items-center">
              <p
                className={cn(
                  "font-mono text-[10px] uppercase tracking-[0.2em]",
                  outcome === "clean" ? "text-[#D4B896]" : "text-[#F3A193]"
                )}
              >
                {outcome === "clean" ? "60s Complete" : "Shields Depleted"}
              </p>
              <h3 className="mt-0.5 font-serif text-lg font-normal text-[#FDFCFA] sm:text-xl">
                {outcome === "clean" ? "Deploy Clean!" : "Deploy Interrupted"}
              </h3>

              <div className="mt-2.5 grid w-full max-w-[300px] grid-cols-2 gap-1.5 text-left">
                <div className="border border-[#4A4440]/80 bg-[#231F1C] px-2.5 py-1.5">
                  <div className="font-mono text-[10px] uppercase text-[#B0A89E]">
                    Final Score
                  </div>
                  <div className="font-mono text-sm font-semibold text-[#FDFCFA] tabular-nums">
                    {score}
                  </div>
                </div>
                <div className="border border-[#4A4440]/80 bg-[#231F1C] px-2.5 py-1.5">
                  <div className="font-mono text-[10px] uppercase text-[#B0A89E]">
                    Best Score
                  </div>
                  <div className="font-mono text-sm font-semibold text-[#D4B896] tabular-nums">
                    {bestScore}
                  </div>
                </div>
                <div className="border border-[#4A4440]/80 bg-[#231F1C] px-2.5 py-1.5">
                  <div className="font-mono text-[10px] uppercase text-[#B0A89E]">
                    Bugs Squashed
                  </div>
                  <div className="font-mono text-sm font-semibold text-[#FDFCFA] tabular-nums">
                    {squashedCount}
                  </div>
                </div>
                <div className="border border-[#4A4440]/80 bg-[#231F1C] px-2.5 py-1.5">
                  <div className="font-mono text-[10px] uppercase text-[#B0A89E]">
                    Max Combo
                  </div>
                  <div className="font-mono text-sm font-semibold text-[#FDFCFA] tabular-nums">
                    x{maxCombo}
                  </div>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={startRound}
                  className="inline-flex min-h-[38px] items-center gap-1.5 border border-primary bg-primary px-4 py-2 font-sans text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Play Again</span>
                </button>
                <button
                  type="button"
                  onClick={() => onSwitchGame("snake")}
                  className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#4A4440] bg-[#231F1C] px-3.5 py-2 font-sans text-xs text-[#E8E3DA] transition-colors hover:border-[#D4B896] hover:text-[#FDFCFA] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <span>Try Packet Snake</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Compact Lane Controls (Touch & Keyboard) */}
      <div className="mx-auto grid w-full max-w-[420px] grid-cols-4 gap-1.5">
        {LANES.map((laneLabel, index) => (
          <button
            key={laneLabel}
            type="button"
            disabled={status !== "playing"}
            onClick={() => squashLowestInLane(index)}
            aria-label={`Squash lowest bug in ${laneLabel} lane (key ${index + 1})`}
            className="inline-flex min-h-[40px] min-w-0 items-center justify-center gap-0.5 border border-border bg-card px-1 py-2 font-mono text-[10px] text-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 sm:gap-1 sm:px-1.5 sm:text-[11px]"
          >
            <span className="text-muted-foreground">[{index + 1}]</span>
            <span className="truncate">{laneLabel}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
