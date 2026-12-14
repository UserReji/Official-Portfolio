"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  Cpu,
  Pause,
  Play,
  RotateCcw,
  X,
} from "lucide-react";
import { useFun, type GameId } from "@/components/fun/fun-provider";
import {
  getGameHighScore,
  getShuffledPacketDeck,
  saveGameHighScore,
  type SnakePacketItem,
} from "@/lib/game-facts";
import { playBlip } from "@/lib/sound";
import { cn } from "@/lib/utils";

export interface PacketSnakeProps {
  onComplete: (score: number) => void;
  onSwitchGame: (game: GameId) => void;
  onClose: () => void;
}

type GameStatus = "idle" | "playing" | "paused" | "gameover";
type Direction = "UP" | "DOWN" | "LEFT" | "RIGHT";

interface GridPoint {
  x: number;
  y: number;
}

const GRID_SIZE = 18;
const SWIPE_THRESHOLD_PX = 24;
const MAX_DIR_QUEUE = 2;

const INITIAL_SNAKE: readonly GridPoint[] = [
  { x: 8, y: 9 },
  { x: 7, y: 9 },
  { x: 6, y: 9 },
];

const INITIAL_DIRECTION: Direction = "RIGHT";

const DIRECTION_VECTORS: Record<Direction, GridPoint> = {
  UP: { x: 0, y: -1 },
  DOWN: { x: 0, y: 1 },
  LEFT: { x: -1, y: 0 },
  RIGHT: { x: 1, y: 0 },
};

const COLORS = {
  backdrop: "#16120F",
  gridLine: "rgba(212, 184, 150, 0.08)",
  head: "#D4B896",
  body: "#9E7E5A",
  eye: "#16120F",
  certOrb: "#F0D9B5",
  certRing: "rgba(240, 217, 181, 0.45)",
  skillOrb: "#C4A47A",
  skillRing: "rgba(196, 164, 122, 0.3)",
} as const;

function isOppositeDirection(a: Direction, b: Direction): boolean {
  return (
    (a === "UP" && b === "DOWN") ||
    (a === "DOWN" && b === "UP") ||
    (a === "LEFT" && b === "RIGHT") ||
    (a === "RIGHT" && b === "LEFT")
  );
}

function getStepIntervalMs(collectedCount: number, reducedMotion: boolean): number {
  if (reducedMotion) {
    return Math.max(125, 165 - collectedCount * 2);
  }
  return Math.max(95, 145 - collectedCount * 2.5);
}

function spawnFoodOffSnake(snake: readonly GridPoint[]): GridPoint | null {
  const occupied = new Set(snake.map((segment) => `${segment.x},${segment.y}`));
  const freeCells: GridPoint[] = [];

  for (let y = 0; y < GRID_SIZE; y += 1) {
    for (let x = 0; x < GRID_SIZE; x += 1) {
      if (!occupied.has(`${x},${y}`)) {
        freeCells.push({ x, y });
      }
    }
  }

  if (freeCells.length === 0) {
    return null;
  }

  const randomIndex = Math.floor(Math.random() * freeCells.length);
  return freeCells[randomIndex];
}

function fillRoundedRect(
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
  ctx.fill();
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tagName = target.tagName.toLowerCase();
  return (
    tagName === "input" ||
    tagName === "textarea" ||
    tagName === "select" ||
    target.isContentEditable
  );
}

export function PacketSnake({
  onComplete,
  onSwitchGame,
  onClose,
}: PacketSnakeProps) {
  const { reducedMotion, pageVisible, soundEnabled } = useFun();
  const soundEnabledRef = useRef<boolean>(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  const [status, setStatus] = useState<GameStatus>("idle");
  const [score, setScore] = useState<number>(0);
  const [bestScore, setBestScore] = useState<number>(0);
  const [packetsCollected, setPacketsCollected] = useState<number>(0);
  const [latestPacket, setLatestPacket] = useState<SnakePacketItem | null>(null);
  const [discoveredPackets, setDiscoveredPackets] = useState<SnakePacketItem[]>([]);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasMetricsRef = useRef<{ size: number; dpr: number }>({
    size: 340,
    dpr: 1,
  });

  const snakeRef = useRef<GridPoint[]>(INITIAL_SNAKE.map((pt) => ({ ...pt })));
  const dirRef = useRef<Direction>(INITIAL_DIRECTION);
  const dirQueueRef = useRef<Direction[]>([]);
  const foodRef = useRef<GridPoint | null>({ x: 13, y: 9 });
  const deckRef = useRef<SnakePacketItem[]>([]);
  const deckIndexRef = useRef<number>(0);
  const currentPacketRef = useRef<SnakePacketItem | null>(null);
  const scoreRef = useRef<number>(0);
  const collectedRef = useRef<number>(0);
  const discoveredIdsRef = useRef<Set<string>>(new Set());
  const roundCompleteCalledRef = useRef<boolean>(false);

  const accumulatorRef = useRef<number>(0);
  const lastFrameTimeRef = useRef<number | null>(null);
  const swipeStartRef = useRef<{ pointerId: number; x: number; y: number } | null>(
    null
  );

  useEffect(() => {
    setBestScore(getGameHighScore("snake"));
  }, []);

  const drawNextPacket = useCallback((): SnakePacketItem => {
    if (
      deckRef.current.length === 0 ||
      deckIndexRef.current >= deckRef.current.length
    ) {
      deckRef.current = getShuffledPacketDeck();
      deckIndexRef.current = 0;
    }
    const nextItem = deckRef.current[deckIndexRef.current];
    deckIndexRef.current += 1;
    return nextItem;
  }, []);

  const drawCanvas = useCallback(
    (nowMs: number) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        return;
      }
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        return;
      }

      const { size, dpr } = canvasMetricsRef.current;
      if (size <= 0) {
        return;
      }

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Espresso backdrop
      ctx.fillStyle = COLORS.backdrop;
      ctx.fillRect(0, 0, size, size);

      const cellSize = size / GRID_SIZE;

      // Faint grid lines
      ctx.strokeStyle = COLORS.gridLine;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 1; i < GRID_SIZE; i += 1) {
        const pos = Math.round(i * cellSize) + 0.5;
        ctx.moveTo(pos, 0);
        ctx.lineTo(pos, size);
        ctx.moveTo(0, pos);
        ctx.lineTo(size, pos);
      }
      ctx.stroke();

      // Glowing packet orb
      const food = foodRef.current;
      const packet = currentPacketRef.current;
      if (food) {
        const cx = (food.x + 0.5) * cellSize;
        const cy = (food.y + 0.5) * cellSize;
        const isCert = packet?.kind === "cert";
        const pulse = reducedMotion ? 0 : Math.sin(nowMs * 0.006) * 0.12;
        const orbRadius = cellSize * (isCert ? 0.31 : 0.28);

        ctx.save();
        if (isCert) {
          const ringRadius = cellSize * (0.43 + pulse * 0.35);
          ctx.strokeStyle = COLORS.certRing;
          ctx.lineWidth = Math.max(1.25, cellSize * 0.08);
          ctx.beginPath();
          ctx.arc(cx, cy, ringRadius, 0, Math.PI * 2);
          ctx.stroke();

          ctx.shadowColor = COLORS.certOrb;
          ctx.shadowBlur = reducedMotion ? 6 : 12;
          ctx.fillStyle = COLORS.certOrb;
          ctx.beginPath();
          ctx.arc(cx, cy, orbRadius, 0, Math.PI * 2);
          ctx.fill();
        } else {
          const ringRadius = cellSize * (0.39 + pulse * 0.25);
          ctx.strokeStyle = COLORS.skillRing;
          ctx.lineWidth = Math.max(1, cellSize * 0.06);
          ctx.beginPath();
          ctx.arc(cx, cy, ringRadius, 0, Math.PI * 2);
          ctx.stroke();

          ctx.shadowColor = COLORS.skillOrb;
          ctx.shadowBlur = reducedMotion ? 4 : 9;
          ctx.fillStyle = COLORS.skillOrb;
          ctx.beginPath();
          ctx.arc(cx, cy, orbRadius, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // Snake body (draw tail to head)
      const snake = snakeRef.current;
      const bodyInset = Math.max(1.2, cellSize * 0.12);
      const headInset = Math.max(1, cellSize * 0.08);

      for (let i = snake.length - 1; i >= 1; i -= 1) {
        const seg = snake[i];
        const x = seg.x * cellSize + bodyInset;
        const y = seg.y * cellSize + bodyInset;
        const w = Math.max(2, cellSize - bodyInset * 2);
        ctx.fillStyle = COLORS.body;
        fillRoundedRect(ctx, x, y, w, w, Math.max(2, cellSize * 0.18));
      }

      // Snake head + directional eyes
      if (snake.length > 0) {
        const head = snake[0];
        const hx = head.x * cellSize + headInset;
        const hy = head.y * cellSize + headInset;
        const hw = Math.max(3, cellSize - headInset * 2);
        ctx.fillStyle = COLORS.head;
        fillRoundedRect(ctx, hx, hy, hw, hw, Math.max(2.5, cellSize * 0.24));

        const eyeRadius = Math.max(1.2, cellSize * 0.085);
        const dir = dirRef.current;
        let eye1: GridPoint;
        let eye2: GridPoint;

        if (dir === "RIGHT") {
          eye1 = { x: hx + hw * 0.72, y: hy + hw * 0.28 };
          eye2 = { x: hx + hw * 0.72, y: hy + hw * 0.72 };
        } else if (dir === "LEFT") {
          eye1 = { x: hx + hw * 0.28, y: hy + hw * 0.28 };
          eye2 = { x: hx + hw * 0.28, y: hy + hw * 0.72 };
        } else if (dir === "UP") {
          eye1 = { x: hx + hw * 0.28, y: hy + hw * 0.28 };
          eye2 = { x: hx + hw * 0.72, y: hy + hw * 0.28 };
        } else {
          eye1 = { x: hx + hw * 0.28, y: hy + hw * 0.72 };
          eye2 = { x: hx + hw * 0.72, y: hy + hw * 0.72 };
        }

        ctx.fillStyle = COLORS.eye;
        ctx.beginPath();
        ctx.arc(eye1.x, eye1.y, eyeRadius, 0, Math.PI * 2);
        ctx.arc(eye2.x, eye2.y, eyeRadius, 0, Math.PI * 2);
        ctx.fill();
      }
    },
    [reducedMotion]
  );

  const finishRound = useCallback(
    (finalScore: number) => {
      const updatedBest = saveGameHighScore("snake", finalScore);
      setBestScore(updatedBest);
      setStatus("gameover");

      if (!roundCompleteCalledRef.current) {
        roundCompleteCalledRef.current = true;
        if (soundEnabledRef.current) {
          playBlip("squash");
        }
        onComplete(finalScore);
      }
    },
    [onComplete]
  );

  const startRound = useCallback(() => {
    const initialSnake = INITIAL_SNAKE.map((pt) => ({ ...pt }));
    snakeRef.current = initialSnake;
    dirRef.current = INITIAL_DIRECTION;
    dirQueueRef.current = [];

    deckRef.current = getShuffledPacketDeck();
    deckIndexRef.current = 0;
    const firstPacket = drawNextPacket();
    currentPacketRef.current = firstPacket;
    foodRef.current = spawnFoodOffSnake(initialSnake);

    scoreRef.current = 0;
    collectedRef.current = 0;
    discoveredIdsRef.current = new Set();
    roundCompleteCalledRef.current = false;
    accumulatorRef.current = 0;
    lastFrameTimeRef.current = null;

    setScore(0);
    setPacketsCollected(0);
    setLatestPacket(null);
    setDiscoveredPackets([]);
    setStatus("playing");

    drawCanvas(performance.now());
  }, [drawCanvas, drawNextPacket]);

  const enqueueDirection = useCallback((nextDir: Direction) => {
    const queue = dirQueueRef.current;
    const referenceDir =
      queue.length > 0 ? queue[queue.length - 1] : dirRef.current;

    if (nextDir === referenceDir || isOppositeDirection(nextDir, referenceDir)) {
      return;
    }

    if (queue.length < MAX_DIR_QUEUE) {
      queue.push(nextDir);
    }
  }, []);

  const togglePause = useCallback(() => {
    setStatus((prev) => {
      if (prev === "playing") {
        return "paused";
      }
      if (prev === "paused") {
        lastFrameTimeRef.current = null;
        return "playing";
      }
      return prev;
    });
  }, []);

  // Sync canvas dimensions with ResizeObserver & DPR
  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) {
      return;
    }

    const syncCanvasSize = () => {
      const rect = stage.getBoundingClientRect();
      const cssSize = Math.max(1, Math.floor(Math.min(rect.width, rect.height)));
      const dpr = Math.min(window.devicePixelRatio || 1, 3);

      canvasMetricsRef.current = { size: cssSize, dpr };
      const targetWidth = Math.max(1, Math.round(cssSize * dpr));
      const targetHeight = Math.max(1, Math.round(cssSize * dpr));

      if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
        canvas.width = targetWidth;
        canvas.height = targetHeight;
      }

      drawCanvas(performance.now());
    };

    syncCanvasSize();

    const observer = new ResizeObserver(syncCanvasSize);
    observer.observe(stage);
    window.addEventListener("resize", syncCanvasSize);

    return () => {
      observer.disconnect();
      window.removeEventListener("resize", syncCanvasSize);
    };
  }, [drawCanvas]);

  // Auto-pause when page loses visibility or window blurs
  useEffect(() => {
    if (status !== "playing") {
      return;
    }

    if (!pageVisible) {
      setStatus("paused");
      return;
    }

    const handleWindowBlur = () => {
      setStatus((prev) => (prev === "playing" ? "paused" : prev));
    };

    window.addEventListener("blur", handleWindowBlur);
    return () => {
      window.removeEventListener("blur", handleWindowBlur);
    };
  }, [pageVisible, status]);

  // Keyboard controls while component is mounted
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

      if (isEditableTarget(event.target)) {
        return;
      }

      const key = event.key;
      const lowerKey = key.toLowerCase();

      if (lowerKey === "p") {
        if (status === "playing" || status === "paused") {
          event.preventDefault();
          togglePause();
        }
        return;
      }

      if (key === " ") {
        const isButtonFocused =
          event.target instanceof HTMLButtonElement ||
          event.target instanceof HTMLAnchorElement;
        if (!isButtonFocused && (status === "playing" || status === "paused")) {
          event.preventDefault();
          togglePause();
        }
        return;
      }

      if (status !== "playing") {
        return;
      }

      let nextDir: Direction | null = null;
      if (key === "ArrowUp" || lowerKey === "w") {
        nextDir = "UP";
      } else if (key === "ArrowDown" || lowerKey === "s") {
        nextDir = "DOWN";
      } else if (key === "ArrowLeft" || lowerKey === "a") {
        nextDir = "LEFT";
      } else if (key === "ArrowRight" || lowerKey === "d") {
        nextDir = "RIGHT";
      }

      if (nextDir) {
        if (key.startsWith("Arrow")) {
          event.preventDefault();
        }
        enqueueDirection(nextDir);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [enqueueDirection, status, togglePause]);

  // Fixed-timestep rAF loop (active ONLY when playing & visible)
  useEffect(() => {
    if (status !== "playing" || !pageVisible) {
      lastFrameTimeRef.current = null;
      drawCanvas(performance.now());
      return;
    }

    let rafId = 0;

    const tickSimulation = (): boolean => {
      if (dirQueueRef.current.length > 0) {
        const queued = dirQueueRef.current.shift();
        if (queued) {
          dirRef.current = queued;
        }
      }

      const vector = DIRECTION_VECTORS[dirRef.current];
      const currentSnake = snakeRef.current;
      const currentHead = currentSnake[0];
      const nextHead: GridPoint = {
        x: currentHead.x + vector.x,
        y: currentHead.y + vector.y,
      };

      // Wall collision
      if (
        nextHead.x < 0 ||
        nextHead.x >= GRID_SIZE ||
        nextHead.y < 0 ||
        nextHead.y >= GRID_SIZE
      ) {
        finishRound(scoreRef.current);
        return false;
      }

      const food = foodRef.current;
      const willGrow =
        food !== null && nextHead.x === food.x && nextHead.y === food.y;

      // Self collision (tail vacates unless growing)
      const bodyCheckLength = willGrow
        ? currentSnake.length
        : currentSnake.length - 1;
      for (let i = 0; i < bodyCheckLength; i += 1) {
        const seg = currentSnake[i];
        if (seg.x === nextHead.x && seg.y === nextHead.y) {
          finishRound(scoreRef.current);
          return false;
        }
      }

      const nextSnake = willGrow
        ? [nextHead, ...currentSnake]
        : [nextHead, ...currentSnake.slice(0, currentSnake.length - 1)];
      snakeRef.current = nextSnake;

      if (willGrow) {
        const collectedPacket = currentPacketRef.current;
        if (collectedPacket) {
          const nextScore = scoreRef.current + collectedPacket.points;
          scoreRef.current = nextScore;
          setScore(nextScore);

          const nextCollectedCount = collectedRef.current + 1;
          collectedRef.current = nextCollectedCount;
          setPacketsCollected(nextCollectedCount);

          setLatestPacket(collectedPacket);
          if (soundEnabledRef.current) {
            playBlip(collectedPacket.kind === "cert" ? "success" : "click");
          }
          if (!discoveredIdsRef.current.has(collectedPacket.id)) {
            discoveredIdsRef.current.add(collectedPacket.id);
            setDiscoveredPackets((prev) => [...prev, collectedPacket]);
          }
        }

        const nextFood = spawnFoodOffSnake(nextSnake);
        if (!nextFood) {
          foodRef.current = null;
          currentPacketRef.current = null;
          finishRound(scoreRef.current);
          return false;
        }

        foodRef.current = nextFood;
        currentPacketRef.current = drawNextPacket();
      }

      return true;
    };

    const frame = (now: number) => {
      if (lastFrameTimeRef.current === null) {
        lastFrameTimeRef.current = now;
      }

      const rawDt = now - lastFrameTimeRef.current;
      lastFrameTimeRef.current = now;
      const clampedDt = Math.min(Math.max(rawDt, 0), 100);
      accumulatorRef.current += clampedDt;

      let alive = true;
      let stepMs = getStepIntervalMs(collectedRef.current, reducedMotion);

      while (accumulatorRef.current >= stepMs && alive) {
        accumulatorRef.current -= stepMs;
        alive = tickSimulation();
        stepMs = getStepIntervalMs(collectedRef.current, reducedMotion);
      }

      drawCanvas(now);

      if (alive) {
        rafId = window.requestAnimationFrame(frame);
      }
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      lastFrameTimeRef.current = null;
    };
  }, [drawCanvas, drawNextPacket, finishRound, pageVisible, reducedMotion, status]);

  const handleCanvasPointerDown = (
    event: ReactPointerEvent<HTMLCanvasElement>
  ) => {
    if (status !== "playing") {
      return;
    }
    swipeStartRef.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
    };
  };

  const handleCanvasPointerUp = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const start = swipeStartRef.current;
    if (!start || start.pointerId !== event.pointerId) {
      return;
    }
    swipeStartRef.current = null;

    if (status !== "playing") {
      return;
    }

    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;

    if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_THRESHOLD_PX) {
      return;
    }

    if (Math.abs(dx) >= Math.abs(dy)) {
      enqueueDirection(dx > 0 ? "RIGHT" : "LEFT");
    } else {
      enqueueDirection(dy > 0 ? "DOWN" : "UP");
    }
  };

  const handleCanvasPointerCancel = () => {
    swipeStartRef.current = null;
  };

  const handleDpadPress = (dir: Direction) => {
    if (status === "playing") {
      enqueueDirection(dir);
    }
  };

  const summaryFacts = discoveredPackets.slice(0, 4);

  return (
    <div className="mx-auto flex w-full max-w-[420px] flex-col gap-3 overflow-x-hidden select-none">
      {/* Top HUD */}
      <div className="flex flex-wrap items-center justify-between gap-2 border border-border/80 bg-card/80 px-3 py-2 text-xs">
        <div className="flex items-center gap-3 font-mono tabular-nums">
          <div>
            <span className="text-muted-foreground">SCORE </span>
            <span className="font-semibold text-foreground">{score}</span>
          </div>
          <div className="text-border">|</div>
          <div>
            <span className="text-muted-foreground">PACKETS </span>
            <span className="font-semibold text-foreground">{packetsCollected}</span>
          </div>
          <div className="text-border">|</div>
          <div>
            <span className="text-muted-foreground">BEST </span>
            <span className="font-semibold text-primary">{bestScore}</span>
          </div>
        </div>

        {(status === "playing" || status === "paused") && (
          <button
            type="button"
            onClick={togglePause}
            aria-label={status === "playing" ? "Pause game" : "Resume game"}
            className="inline-flex min-h-[32px] items-center gap-1.5 border border-primary/40 bg-background/80 px-2.5 py-1 font-mono text-[11px] text-foreground transition-colors hover:border-primary hover:text-primary focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            {status === "playing" ? (
              <>
                <Pause className="h-3 w-3" aria-hidden="true" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-3 w-3" aria-hidden="true" />
                <span>Resume</span>
              </>
            )}
          </button>
        )}
      </div>

      {/* Canvas Stage */}
      <div
        ref={stageRef}
        className="relative mx-auto aspect-square w-full max-w-[340px] overflow-hidden border border-[#9E7E5A]/45 bg-[#16120F] shadow-inner sm:max-w-[380px]"
      >
        <canvas
          ref={canvasRef}
          onPointerDown={handleCanvasPointerDown}
          onPointerUp={handleCanvasPointerUp}
          onPointerCancel={handleCanvasPointerCancel}
          aria-label="Packet Snake game board"
          className="block h-full w-full touch-none"
        />

        {/* Idle Overlay */}
        {status === "idle" && (
          <div className="absolute inset-0 flex overflow-y-auto bg-[#16120F]/90 p-4 text-center text-[#F7F4EF] backdrop-blur-[2px] sm:p-5">
            <div className="my-auto flex w-full flex-col items-center">
              <span className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[#D4B896]">
                Terminal Arcade
              </span>
              <h3 className="font-serif text-xl font-semibold tracking-tight text-[#F7F4EF] sm:text-2xl">
                Packet Snake
              </h3>
              <p className="mt-2 max-w-[270px] text-xs leading-relaxed text-[#E8E3DA]/85">
                Collect RJ&apos;s real skills &amp; certifications to stream verified
                facts.
              </p>
              <div className="mt-3 flex flex-col gap-1 border border-[#D4B896]/25 bg-[#1F1A16]/80 px-3 py-2 text-[11px] text-[#D4B896]">
                <span>Controls: Arrow / WASD or swipe / D-pad</span>
                <span className="font-mono text-[#F0D9B5]">
                  Local Best: {bestScore} pts
                </span>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={startRound}
                  className="inline-flex min-h-[40px] items-center gap-1.5 bg-[#D4B896] px-4 py-2 font-sans text-xs font-medium tracking-wide text-[#16120F] transition-colors hover:bg-[#F0D9B5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F0D9B5]"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Start Game</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#D4B896]/40 bg-transparent px-3.5 py-2 font-sans text-xs text-[#E8E3DA] transition-colors hover:border-[#D4B896] hover:text-[#F7F4EF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4B896]"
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
          <div className="absolute inset-0 flex overflow-y-auto bg-[#16120F]/88 p-4 text-center text-[#F7F4EF] backdrop-blur-[2px] sm:p-5">
            <div className="my-auto flex w-full flex-col items-center">
              <span className="mb-1 font-mono text-[10px] uppercase tracking-[0.2em] text-[#D4B896]">
                Stream Suspended
              </span>
              <h3 className="font-serif text-xl font-semibold text-[#F7F4EF]">
                Paused
              </h3>
              <p className="mt-1.5 font-mono text-xs text-[#E8E3DA]/80">
                Score {score} · {packetsCollected} packets
              </p>
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={togglePause}
                  className="inline-flex min-h-[40px] items-center gap-1.5 bg-[#D4B896] px-4 py-2 font-sans text-xs font-medium text-[#16120F] transition-colors hover:bg-[#F0D9B5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F0D9B5]"
                >
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Resume</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex min-h-[40px] items-center gap-1.5 border border-[#D4B896]/40 bg-transparent px-3.5 py-2 font-sans text-xs text-[#E8E3DA] transition-colors hover:border-[#D4B896] hover:text-[#F7F4EF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4B896]"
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
          <div className="absolute inset-0 flex flex-col justify-between overflow-y-auto bg-[#16120F]/94 p-3.5 text-[#F7F4EF] backdrop-blur-[2px] sm:p-4">
            <div className="text-center">
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#D4B896]">
                Transmission Ended
              </span>
              <h3 className="mt-0.5 font-serif text-lg font-semibold text-[#F7F4EF] sm:text-xl">
                Game Over
              </h3>
              <div className="mt-2 grid grid-cols-2 gap-2 border border-[#D4B896]/25 bg-[#1F1A16]/85 px-3 py-1.5 font-mono text-xs">
                <div>
                  <span className="block text-[10px] uppercase text-[#C9C3B8]">
                    Score
                  </span>
                  <span className="text-sm font-semibold text-[#F0D9B5]">
                    {score}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase text-[#C9C3B8]">
                    Best
                  </span>
                  <span className="text-sm font-semibold text-[#D4B896]">
                    {bestScore}
                  </span>
                </div>
              </div>
            </div>

            <div className="my-2.5 flex-1">
              <p className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-[#D4B896]">
                Facts Discovered ({discoveredPackets.length})
              </p>
              {summaryFacts.length === 0 ? (
                <p className="border border-[#D4B896]/15 bg-[#1F1A16]/60 px-2.5 py-2 text-[11px] text-[#C9C3B8]">
                  No packets collected this round.
                </p>
              ) : (
                <ul className="space-y-1 text-left">
                  {summaryFacts.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-start gap-2 border border-[#D4B896]/15 bg-[#1F1A16]/75 px-2 py-1 text-[11px] leading-tight"
                    >
                      <span
                        className={cn(
                          "mt-0.5 shrink-0 px-1 py-0.5 font-mono text-[9px] font-semibold uppercase",
                          item.kind === "cert"
                            ? "bg-[#F0D9B5]/20 text-[#F0D9B5]"
                            : "bg-[#C4A47A]/20 text-[#D4B896]"
                        )}
                      >
                        {item.kind === "cert" ? "CERT" : "SKILL"}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-medium text-[#F7F4EF]">
                          {item.title}
                        </div>
                        <div className="truncate text-[10px] text-[#C9C3B8]">
                          {item.fact}
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                onClick={startRound}
                className="inline-flex min-h-[38px] items-center gap-1.5 bg-[#D4B896] px-3.5 py-1.5 font-sans text-xs font-medium text-[#16120F] transition-colors hover:bg-[#F0D9B5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F0D9B5]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Play Again</span>
              </button>
              <button
                type="button"
                onClick={() => onSwitchGame("bug-squash")}
                className="inline-flex min-h-[38px] items-center gap-1.5 border border-[#D4B896]/45 bg-transparent px-3 py-1.5 font-sans text-xs text-[#F0D9B5] transition-colors hover:border-[#F0D9B5] hover:bg-[#D4B896]/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4B896]"
              >
                <span>Try Bug Squash</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Live Discovered Packet Strip */}
      <div
        aria-live="polite"
        className="min-h-[60px] border border-border/80 bg-card/85 px-3 py-2.5 text-xs"
      >
        {latestPacket ? (
          <div className="flex items-start gap-2.5">
            <span
              className={cn(
                "mt-0.5 inline-flex shrink-0 items-center gap-1 border px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wide",
                latestPacket.kind === "cert"
                  ? "border-primary/50 bg-primary/15 text-primary"
                  : "border-border bg-muted text-foreground"
              )}
            >
              {latestPacket.kind === "cert" ? (
                <Award className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Cpu className="h-3 w-3" aria-hidden="true" />
              )}
              <span>{latestPacket.kind === "cert" ? "CERT" : "SKILL"}</span>
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-foreground">
                {latestPacket.title}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                {latestPacket.fact}
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
            <span>
              Discovered Packet: collect a glowing orb to stream verified credentials
              &amp; skills.
            </span>
          </div>
        )}
      </div>

      {/* Accessible Touch D-Pad */}
      <div
        role="group"
        aria-label="Directional controls"
        className="mx-auto grid w-fit grid-cols-3 gap-1.5 pt-0.5"
      >
        <div aria-hidden="true" />
        <button
          type="button"
          onClick={() => handleDpadPress("UP")}
          disabled={status !== "playing"}
          aria-label="Move up"
          className="inline-flex min-h-[40px] min-w-[44px] touch-manipulation items-center justify-center border border-primary/40 bg-card/90 text-foreground transition-colors hover:border-primary hover:text-primary active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          <ArrowUp className="h-4 w-4" aria-hidden="true" />
        </button>
        <div aria-hidden="true" />

        <button
          type="button"
          onClick={() => handleDpadPress("LEFT")}
          disabled={status !== "playing"}
          aria-label="Move left"
          className="inline-flex min-h-[40px] min-w-[44px] touch-manipulation items-center justify-center border border-primary/40 bg-card/90 text-foreground transition-colors hover:border-primary hover:text-primary active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => handleDpadPress("DOWN")}
          disabled={status !== "playing"}
          aria-label="Move down"
          className="inline-flex min-h-[40px] min-w-[44px] touch-manipulation items-center justify-center border border-primary/40 bg-card/90 text-foreground transition-colors hover:border-primary hover:text-primary active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          <ArrowDown className="h-4 w-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={() => handleDpadPress("RIGHT")}
          disabled={status !== "playing"}
          aria-label="Move right"
          className="inline-flex min-h-[40px] min-w-[44px] touch-manipulation items-center justify-center border border-primary/40 bg-card/90 text-foreground transition-colors hover:border-primary hover:text-primary active:scale-95 disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
        >
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
