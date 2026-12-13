"use client";

import { useEffect, useRef, useState } from "react";
import Matter from "matter-js";

interface DoorprizeSphere2DProps {
  spinning: boolean;
  droppedCount?: number;
  isQuotaFull?: boolean;
  size?: number;
  onPullLever?: () => void;
  onJamLever?: () => void;
}

const BALL_IMAGES_LAYER_1 = [
  "/images/billiard/ball_1.png",
  "/images/billiard/ball_2.png",
  "/images/billiard/ball_3.png",
  "/images/billiard/ball_4.png",
  "/images/billiard/ball_5.png",
  "/images/billiard/ball_6.png",
  "/images/billiard/ball_7.png",
];

const BALL_IMAGES_LAYER_2 = [
  "/images/billiard/ball_8.png",
  "/images/billiard/ball_9.png",
  "/images/billiard/ball_10.png",
  "/images/billiard/ball_11.png",
  "/images/billiard/ball_12.png",
  "/images/billiard/ball_13.png",
  "/images/billiard/ball_14.png",
];

function pickRandom(arr: string[]) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function DoorprizeSphere2D({
  spinning,
  droppedCount = 0,
  isQuotaFull = false,
  size = 280,
  onPullLever,
  onJamLever,
}: DoorprizeSphere2DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const floorContainerRef = useRef<HTMLDivElement | null>(null);
  const floorEngineRef = useRef<Matter.Engine | null>(null);
  const droppedSoFarRef = useRef(0);
  const spinningRef = useRef(spinning);
  const [jammed, setJammed] = useState(false);

  useEffect(() => {
    spinningRef.current = spinning;
  }, [spinning]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const { Engine, Render, Runner, Bodies, Body, Composite } = Matter;

    const engine = Engine.create();
    engine.timing.timeScale = 0.45;
    engine.gravity.y = 1;
    engine.gravity.x = 0;
    engine.gravity.scale = 0.0025;

    const render = Render.create({
      element: container,
      engine,
      options: {
        width: size,
        height: size,
        background: "transparent",
        wireframes: false,
      },
    });

    const half = size / 2;
    const ballRadius = Math.max(12, size / 16);
    const layer1Category = 0x0002;
    const layer2Category = 0x0004;
    const wallCategory = 0x0001;

    const balls: Matter.Body[] = [];

    for (let i = 0; i < 16; i++) {
      const angle = (i / 16) * Math.PI * 2;
      const r = half * 0.45;
      balls.push(
        Bodies.circle(half + Math.cos(angle) * r, half + Math.sin(angle) * r, ballRadius, {
          density: 0.05,
          restitution: 0.85,
          frictionAir: 0.01,
          collisionFilter: {
            category: layer1Category,
            mask: layer1Category | wallCategory,
          },
          render: {
            sprite: {
              texture: pickRandom(BALL_IMAGES_LAYER_1),
              xScale: 0.1,
              yScale: 0.1,
            },
          },
        }),
      );
    }

    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * Math.PI * 2;
      const r = half * 0.3;
      balls.push(
        Bodies.circle(half + Math.cos(angle) * r, half + Math.sin(angle) * r, ballRadius, {
          density: 0.05,
          restitution: 0.85,
          frictionAir: 0.01,
          collisionFilter: {
            category: layer2Category,
            mask: layer2Category | wallCategory,
          },
          render: {
            sprite: {
              texture: pickRandom(BALL_IMAGES_LAYER_2),
              xScale: 0.1,
              yScale: 0.1,
            },
          },
        }),
      );
    }

    const segments = 32;
    const wallThickness = 24;
    const boundaryRadius = half - wallThickness / 2;
    const walls: Matter.Body[] = [];

    for (let i = 0; i < segments; i++) {
      const theta = (i / segments) * Math.PI * 2;
      const x = half + Math.cos(theta) * boundaryRadius;
      const y = half + Math.sin(theta) * boundaryRadius;
      const segLen = (2 * Math.PI * boundaryRadius) / segments + 6;

      walls.push(
        Bodies.rectangle(x, y, wallThickness, segLen, {
          isStatic: true,
          angle: theta,
          collisionFilter: {
            category: wallCategory,
            mask: layer1Category | layer2Category,
          },
          render: { visible: false },
        }),
      );
    }

    Composite.add(engine.world, [...balls, ...walls]);

    const shakeInterval = setInterval(() => {
      if (!spinningRef.current) return;
      const timeScale = (1000 / 60) / (engine.timing.lastDelta || 16.67);
      for (const ball of balls) {
        const forceMagnitude = 0.03 * ball.mass * timeScale;
        const dir = Math.random() < 0.5 ? 1 : -1;
        Body.applyForce(ball, ball.position, {
          x: (forceMagnitude + Math.random() * forceMagnitude) * dir,
          y: -forceMagnitude + Math.random() * -forceMagnitude,
        });
      }
    }, 180);

    Render.run(render);
    const runner = Runner.create();
    Runner.run(runner, engine);

    return () => {
      clearInterval(shakeInterval);
      Render.stop(render);
      Runner.stop(runner);
      Composite.clear(engine.world, false);
      Engine.clear(engine);
      render.canvas.remove();
    };
  }, [size]);

  // Separate Matter.js physics world for dropped 2D balls bouncing & rolling on floor
  useEffect(() => {
    const floorContainer = floorContainerRef.current;
    if (!floorContainer) return;

    const { Engine, Render, Runner, Bodies, Composite, Mouse, MouseConstraint } = Matter;
    const width = size + 200;
    const height = size + 140;

    const engine = Engine.create();
    floorEngineRef.current = engine;

    const render = Render.create({
      element: floorContainer,
      engine,
      options: {
        width,
        height,
        background: "transparent",
        wireframes: false,
      },
    });

    // Thick static walls (40px) so fast-dragged balls never tunnel out of canvas
    const floor = Bodies.rectangle(width / 2, height + 16, width + 80, 40, {
      isStatic: true,
      restitution: 0.6,
      render: { visible: false },
    });
    const ceiling = Bodies.rectangle(width / 2, -16, width + 80, 40, {
      isStatic: true,
      restitution: 0.6,
      render: { visible: false },
    });
    const leftWall = Bodies.rectangle(-16, height / 2, 40, height + 80, {
      isStatic: true,
      restitution: 0.6,
      render: { visible: false },
    });
    const rightWall = Bodies.rectangle(width + 16, height / 2, 40, height + 80, {
      isStatic: true,
      restitution: 0.6,
      render: { visible: false },
    });

    // Draggable fallen balls via MouseConstraint
    const mouse = Mouse.create(render.canvas);
    const mouseConstraint = MouseConstraint.create(engine, {
      mouse,
      constraint: {
        stiffness: 0.2,
        render: { visible: false },
      },
    });

    Composite.add(engine.world, [floor, ceiling, leftWall, rightWall, mouseConstraint]);
    render.mouse = mouse;
    Render.run(render);
    const runner = Runner.create();
    Runner.run(runner, engine);

    return () => {
      floorEngineRef.current = null;
      droppedSoFarRef.current = 0;
      Render.stop(render);
      Runner.stop(runner);
      Composite.clear(engine.world, false);
      Engine.clear(engine);
      render.canvas.remove();
    };
  }, [size]);

  // Spawn a real Matter.js billiard ball whenever droppedCount increases
  useEffect(() => {
    const engine = floorEngineRef.current;
    if (!engine) return;
    if (droppedCount === 0) {
      droppedSoFarRef.current = 0;
      const bodiesToRemove = Matter.Composite.allBodies(engine.world).filter(
        (b) => !b.isStatic,
      );
      for (const b of bodiesToRemove) {
        Matter.Composite.remove(engine.world, b);
      }
      return;
    }

    const ballRadius = Math.max(12, size / 16); // Exact same size as inside glass ball
    const width = size + 200;
    const height = size + 140;
    const spawnY = height - 95;

    while (droppedSoFarRef.current < droppedCount) {
      const idx = droppedSoFarRef.current;
      droppedSoFarRef.current += 1;
      const dir = idx % 2 === 0 ? -1 : 1;
      const ball = Matter.Bodies.circle(width / 2, spawnY, ballRadius, {
        restitution: 0.55,
        friction: 0.04,
        frictionAir: 0.008,
        render: {
          sprite: {
            texture: `/images/billiard/ball_${(idx % 14) + 1}.png`,
            xScale: 0.1,
            yScale: 0.1,
          },
        },
      });
      Matter.Body.setVelocity(ball, {
        x: dir * (2.2 + Math.random() * 1.8),
        y: 1.5,
      });
      Matter.Composite.add(engine.world, ball);
    }
  }, [droppedCount, size]);

  return (
    <div className="relative flex flex-col items-center select-none">
      <div className="relative z-10 flex items-center justify-center">
        <div
          ref={containerRef}
          style={{ width: size, height: size }}
          className="relative overflow-hidden rounded-full border-4 border-white/45 bg-gradient-to-b from-white/10 via-slate-900/35 to-slate-950/65 shadow-[inset_0_10px_30px_rgba(255,255,255,0.25),inset_0_-12px_24px_rgba(0,0,0,0.45),0_0_32px_rgba(255,255,255,0.1)]"
        >
          {/* Masked inside rounded-full */}
          <div className="pointer-events-none absolute top-3 left-6 z-20 h-12 w-24 -rotate-30 rounded-full bg-gradient-to-b from-white/35 to-transparent blur-[1px]" />
          <div className="pointer-events-none absolute top-11 left-4 z-20 h-5 w-4 -rotate-12 rounded-full bg-white/30 blur-[1px]" />
        </div>
      </div>

      <div className="relative -mt-4 flex flex-col items-center">
        <div className="h-4 w-32 rounded-t-md border-b border-red-900/50 bg-gradient-to-r from-red-700 via-red-500 to-red-700 shadow-md" />
        <div className="relative flex h-28 w-28 items-center justify-center bg-gradient-to-r from-red-700 via-red-500 to-red-700 shadow-inner">
          <div className="flex h-16 w-12 flex-col items-center justify-between rounded-lg border border-blue-900/60 bg-gradient-to-b from-blue-500 to-blue-700 p-1.5 shadow-md">
            <div
              className={`h-4 w-8 rounded-full border border-slate-900/50 bg-slate-200 shadow transition-transform duration-300 ${
                spinning ? "rotate-90" : ""
              }`}
            />
            <div className="h-5 w-8 rounded-b-md bg-blue-950/80 shadow-inner" />
          </div>

          <div
            onPointerDown={() => {
              if (spinning) return;
              if (isQuotaFull) {
                setJammed(true);
                setTimeout(() => setJammed(false), 650);
                // Spawn physical yellow spark particles right at the 2D lever mount
                const floorEngine = floorEngineRef.current;
                if (floorEngine) {
                  const sparkX = (size + 200) / 2 + 68;
                  const sparkY = size + 140 - 85;
                  for (let s = 0; s < 12; s++) {
                    const spark = Matter.Bodies.circle(sparkX, sparkY, 2.2, {
                      restitution: 0.4,
                      friction: 0.05,
                      collisionFilter: { mask: 0x0001 },
                      render: {
                        fillStyle: s % 2 === 0 ? "#fde047" : "#ffffff",
                      },
                    });
                    Matter.Body.setVelocity(spark, {
                      x: 1.5 + Math.random() * 4,
                      y: -2 - Math.random() * 3.5,
                    });
                    Matter.Composite.add(floorEngine.world, spark);
                    setTimeout(() => {
                      Matter.Composite.remove(floorEngine.world, spark);
                    }, 900);
                  }
                }
                onJamLever?.();
                return;
              }
              onPullLever?.();
            }}
            title={isQuotaFull ? "Kuota penuh (tuas macet)" : "Tarik tuas untuk mengundi"}
            className="absolute -right-8 top-1/2 -translate-y-1/2 z-30 flex cursor-grab items-center active:cursor-grabbing"
          >
            {/* Half-round silver mount in front (z-10) */}
            <div className="relative z-10 h-6 w-3 rounded-r-full border border-slate-500 bg-gradient-to-b from-slate-300 to-slate-500 shadow" />
            {/* Lever arm tucked behind the half-round mount (-z-10) — rapid jitter on jam */}
            <div
              className={`relative -z-10 -ml-2 origin-left transition-transform duration-75 ${
                spinning
                  ? "rotate-35"
                  : jammed
                    ? "-rotate-8 translate-x-1 -translate-y-0.5"
                    : "-rotate-25"
              }`}
            >
              <div className="relative h-2 w-10 rounded-r-full bg-gradient-to-b from-slate-200 to-slate-400 shadow">
                <div
                  className={`absolute -right-2 -top-1.5 h-5 w-5 rounded-full border border-red-800 bg-gradient-to-br from-red-400 to-red-700 shadow-md ${
                    jammed ? "ring-2 ring-yellow-300/80 shadow-[0_0_12px_#fde047]" : ""
                  }`}
                />
              </div>
            </div>
            {/* Jagged electric short-circuit arcs (not a star) */}
            {jammed && (
              <svg
                viewBox="0 0 64 64"
                fill="none"
                className="pointer-events-none absolute -left-3 -top-6 z-20 h-16 w-16 drop-shadow-[0_0_8px_#fde047]"
              >
                <path
                  d="M28 32 L22 20 L27 18 L20 6"
                  stroke="#fde047"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M32 30 L42 22 L39 18 L52 10"
                  stroke="#ffffff"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M30 35 L40 42 L36 46 L48 56"
                  stroke="#facc15"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M26 34 L16 40 L18 45 L10 52"
                  stroke="#fef08a"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Flying spark particles */}
                <circle cx="14" cy="14" r="1.8" fill="#fef08a" />
                <circle cx="48" cy="16" r="1.5" fill="#facc15" />
                <circle cx="52" cy="40" r="2" fill="#fde047" />
                <circle cx="18" cy="54" r="1.5" fill="#ffffff" />
                <circle cx="40" cy="8" r="1.3" fill="#fde047" />
              </svg>
            )}
          </div>
        </div>
        <div className="h-6 w-44 rounded-t-2xl rounded-b-lg border-t border-red-400/40 bg-gradient-to-r from-red-800 via-red-500 to-red-800 shadow-[0_10px_25px_rgba(0,0,0,0.6)]" />

        {/* Matter.js 2D Physics World covering full machine area for dropped balls */}
        <div
          ref={floorContainerRef}
          style={{ width: size + 200, height: size + 140 }}
          className="absolute bottom-0 z-10 cursor-grab overflow-hidden rounded-xl border border-white/10 p-1 shadow-[inset_0_0_24px_rgba(0,0,0,0.45)] active:cursor-grabbing"
        />
      </div>
    </div>
  );
}
