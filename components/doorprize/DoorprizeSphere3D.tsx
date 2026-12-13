"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

interface DoorprizeSphere3DProps {
  spinning: boolean;
  droppedCount?: number;
  isQuotaFull?: boolean;
  size?: number;
  onPullLever?: () => void;
  onJamLever?: () => void;
}

const BALL_TEXTURES = Array.from(
  { length: 14 },
  (_, i) => `/images/billiard/ball_${i + 1}.png`,
);

interface BallState {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
}

export function DoorprizeSphere3D({
  spinning,
  droppedCount = 0,
  isQuotaFull = false,
  size = 340,
  onPullLever,
  onJamLever,
}: DoorprizeSphere3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const spinningRef = useRef(spinning);
  const droppedCountRef = useRef(droppedCount);
  const isQuotaFullRef = useRef(isQuotaFull);
  const onPullLeverRef = useRef(onPullLever);
  const onJamLeverRef = useRef(onJamLever);

  useEffect(() => {
    spinningRef.current = spinning;
  }, [spinning]);

  useEffect(() => {
    droppedCountRef.current = droppedCount;
  }, [droppedCount]);

  useEffect(() => {
    isQuotaFullRef.current = isQuotaFull;
  }, [isQuotaFull]);

  useEffect(() => {
    onJamLeverRef.current = onJamLever;
  }, [onJamLever]);

  useEffect(() => {
    onPullLeverRef.current = onPullLever;
  }, [onPullLever]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 500;
    const height = 420;

    const scene = new THREE.Scene();
    const defaultCamPos = new THREE.Vector3(0, 1.0, 9.6);
    const defaultTarget = new THREE.Vector3(0, -0.25, 0);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
    camera.position.copy(defaultCamPos);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Procedural HDRI Environment for realistic glass & metal reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;

    // PTZ OrbitControls: cannot look from below, springs back to default on release
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(defaultTarget);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.minDistance = 5.2;
    controls.maxDistance = 12.5;
    controls.maxPolarAngle = Math.PI / 2 - 0.05; // Prevent looking from below
    controls.minPolarAngle = 0.25;

    let isInteracting = false;
    controls.addEventListener("start", () => {
      isInteracting = true;
    });
    controls.addEventListener("end", () => {
      isInteracting = false;
    });

    // Dramatic Stage Lighting (rich contrast + soft top diffused light)
    scene.environmentIntensity = 0.45;
    const ambient = new THREE.AmbientLight(0xffffff, 0.42);
    scene.add(ambient);

    const hemiLight = new THREE.HemisphereLight(0xfffbeb, 0x1e293b, 0.85);
    hemiLight.position.set(0, 6, 0);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff5e4, 1.8);
    keyLight.position.set(4, 7, 6);
    keyLight.castShadow = true;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.2);
    rimLight.position.set(-5, 3, -4);
    scene.add(rimLight);

    const warmFill = new THREE.PointLight(0xf59e0b, 1.1, 14);
    warmFill.position.set(2, -1.5, 3);
    scene.add(warmFill);

    // Moving Stage Lights for Videotron Atmosphere
    const stageLight1 = new THREE.PointLight(0x38bdf8, 3.5, 18);
    stageLight1.position.set(-4, 2.5, -2);
    scene.add(stageLight1);

    const stageLight2 = new THREE.PointLight(0xf59e0b, 3.2, 18);
    stageLight2.position.set(4, 2.5, -2);
    scene.add(stageLight2);

    const stageLight3 = new THREE.PointLight(0xa855f7, 2.8, 18);
    stageLight3.position.set(0, 4, -3);
    scene.add(stageLight3);

    // Wider Sci-Fi Glowing Grid Floor
    const floorY = -2.42;
    const gridHelper = new THREE.GridHelper(28, 44, 0x38bdf8, 0x1e3a5f);
    gridHelper.position.y = floorY;
    const gridMat = gridHelper.material as THREE.Material;
    gridMat.transparent = true;
    gridMat.opacity = 0.6;
    scene.add(gridHelper);

    const glowRing = new THREE.Mesh(
      new THREE.RingGeometry(1.38, 1.55, 64),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.7,
      }),
    );
    glowRing.rotation.x = -Math.PI / 2;
    glowRing.position.y = floorY + 0.01;
    scene.add(glowRing);

    // Machine Group
    const machine = new THREE.Group();
    scene.add(machine);

    const globeRadius = 1.65;
    const globeCenterY = 0.85;
    const ballRadius = 0.215;

    // 1. 70 Larger 3D Billiard Balls with crisp mipmapped textures & Ball-to-Ball Collisions
    const textureLoader = new THREE.TextureLoader();
    const ballGeo = new THREE.SphereGeometry(ballRadius, 32, 32);
    const loadedTextures = BALL_TEXTURES.map((url) => {
      const tex = textureLoader.load(url);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.ClampToEdgeWrapping;
      tex.wrapT = THREE.ClampToEdgeWrapping;
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.magFilter = THREE.LinearFilter;
      tex.generateMipmaps = true;
      tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      return tex;
    });
    const balls: BallState[] = [];

    for (let i = 0; i < 70; i++) {
      const tex = loadedTextures[i % loadedTextures.length];
      const mat = new THREE.MeshPhysicalMaterial({
        map: tex,
        roughness: 0.12,
        metalness: 0.05,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
      });
      const mesh = new THREE.Mesh(ballGeo, mat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      const angle = (i / 70) * Math.PI * 7;
      const layer = Math.floor(i / 18);
      const r = 0.2 + (i % 6) * 0.21;
      mesh.position.set(
        Math.cos(angle) * r,
        globeCenterY - 1.0 + layer * 0.32,
        Math.sin(angle) * r,
      );
      mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      machine.add(mesh);

      balls.push({
        mesh,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 0.02,
          (Math.random() - 0.5) * 0.02,
          (Math.random() - 0.5) * 0.02,
        ),
        rotVel: new THREE.Vector3(
          (Math.random() - 0.5) * 0.06,
          (Math.random() - 0.5) * 0.06,
          (Math.random() - 0.5) * 0.06,
        ),
      });
    }

    // 2. Realistic 3D Glass Globe
    const globeGeo = new THREE.SphereGeometry(globeRadius, 48, 48);
    const globeMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.2,
      roughness: 0.04,
      metalness: 0.05,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      reflectivity: 1.0,
      depthWrite: false,
    });
    const globe = new THREE.Mesh(globeGeo, globeMat);
    globe.position.y = globeCenterY;
    machine.add(globe);

    // 3. Red Pedestal Base
    const redMat = new THREE.MeshPhysicalMaterial({
      color: 0xdc2626,
      roughness: 0.25,
      metalness: 0.15,
      clearcoat: 0.6,
    });

    const collar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.92, 0.85, 0.22, 32),
      redMat,
    );
    collar.position.y = -0.68;
    machine.add(collar);

    // Rounded torus rim at top of red pedestal to cradle the glass globe
    const collarRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.9, 0.12, 16, 48),
      redMat,
    );
    collarRim.rotation.x = Math.PI / 2;
    collarRim.position.y = -0.58;
    machine.add(collarRim);

    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.82, 0.86, 1.35, 32),
      redMat,
    );
    body.position.y = -1.42;
    machine.add(body);

    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.88, 1.32, 0.36, 32),
      redMat,
    );
    base.position.y = -2.22;
    machine.add(base);

    // 4. Blue Dispenser Chute
    const blueMat = new THREE.MeshPhysicalMaterial({
      color: 0x2563eb,
      roughness: 0.3,
      metalness: 0.2,
      clearcoat: 0.5,
    });
    const chute = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.84, 0.35), blueMat);
    chute.position.set(0, -1.42, 0.78);
    machine.add(chute);

    // Recessed deep-blue U-shaped chute opening (larger than ball diameter 0.43)
    const holeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    const archShape = new THREE.Shape();
    const hw = 0.26;
    const hh = 0.22;
    archShape.moveTo(-hw, hh);
    archShape.lineTo(hw, hh);
    archShape.lineTo(hw, -0.02);
    archShape.absarc(0, -0.02, hw, 0, Math.PI, true);
    archShape.lineTo(-hw, hh);
    const chuteHole = new THREE.Mesh(
      new THREE.ExtrudeGeometry(archShape, { depth: 0.06, bevelEnabled: false }),
      holeMat,
    );
    chuteHole.position.set(0, -1.52, 0.91);
    machine.add(chuteHole);

    // 5. Right-side Lever
    const leverPivot = new THREE.Group();
    leverPivot.position.set(0.84, -1.3, 0);
    machine.add(leverPivot);

    const silverMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.18,
      metalness: 0.9,
    });

    const mount = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, 0.18, 16),
      silverMat,
    );
    mount.rotation.z = Math.PI / 2;
    leverPivot.add(mount);

    const arm = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 0.72, 12),
      silverMat,
    );
    arm.rotation.z = Math.PI / 2;
    arm.position.x = 0.36;
    leverPivot.add(arm);

    const knobMat = new THREE.MeshPhysicalMaterial({
      color: 0xdc2626,
      roughness: 0.2,
      metalness: 0.15,
      clearcoat: 0.8,
      emissive: 0x000000,
      emissiveIntensity: 0,
    });
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 20), knobMat);
    knob.position.x = 0.74;
    leverPivot.add(knob);

    // Electric short-circuit spark particles at lever mount
    const sparkCount = 28;
    const sparkPositions = new Float32Array(sparkCount * 3);
    const sparkGeo = new THREE.BufferGeometry();
    sparkGeo.setAttribute("position", new THREE.BufferAttribute(sparkPositions, 3));
    const sparkMat = new THREE.PointsMaterial({
      color: 0xfacc15,
      size: 0.16,
      transparent: true,
      opacity: 0,
    });
    const sparks = new THREE.Points(sparkGeo, sparkMat);
    sparks.position.set(0.84, -1.3, 0.1);
    machine.add(sparks);

    const sparkFlash = new THREE.PointLight(0xfacc15, 0, 6);
    sparkFlash.position.set(0.95, -1.3, 0.3);
    machine.add(sparkFlash);

    const sparkVelocities = Array.from({ length: sparkCount }, () => new THREE.Vector3());
    let sparkTimer = 0;

    const triggerSparks = () => {
      sparkTimer = 28;
      sparkMat.opacity = 1;
      sparkFlash.intensity = 6;
      for (let i = 0; i < sparkCount; i++) {
        sparkPositions[i * 3] = 0;
        sparkPositions[i * 3 + 1] = 0;
        sparkPositions[i * 3 + 2] = 0;
        sparkVelocities[i].set(
          (Math.random() - 0.2) * 0.12,
          (Math.random() - 0.5) * 0.14,
          (Math.random() - 0.3) * 0.12,
        );
      }
      sparkGeo.attributes.position.needsUpdate = true;
    };

    // Physics & Render Loop
    let animId = 0;
    const globeCenter = new THREE.Vector3(0, globeCenterY, 0);
    const maxR = globeRadius - ballRadius - 0.04;
    const minDist = ballRadius * 2;
    const diff = new THREE.Vector3();

    let draggingLever = false;
    let lastScramble = 0;
    let spinStartTime = 0;
    let stopTime = performance.now() - 2000;
    let wasSpinning = false;
    const releasedBalls = new Set<number>();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const isSpinning = spinningRef.current;
      const now = performance.now();

      if (isSpinning && !wasSpinning) {
        spinStartTime = now;
      } else if (!isSpinning && wasSpinning) {
        stopTime = now;
      }
      wasSpinning = isSpinning;
      const elapsedStop = !isSpinning ? now - stopTime : 0;
      const rawSettle = !isSpinning
        ? Math.min(1, Math.max(0, (elapsedStop - 1200) / 1800))
        : 0;
      const settleProgress = rawSettle * rawSettle;
      const isIdleSettled = !isSpinning && elapsedStop > 3000;

      // Keep physics scramble active & natural throughout spinning so ball drops immediately on stop
      const intensity = isSpinning ? 1.25 : 0;

      // Animate moving stage lights
      const t = now * 0.0012;
      stageLight1.position.set(Math.cos(t) * 5, 2.5 + Math.sin(t * 1.3) * 1.2, -2.5);
      stageLight2.position.set(Math.sin(t * 0.9) * 5, 2.2 + Math.cos(t * 1.1) * 1.2, -2.5);
      stageLight3.position.set(Math.cos(t * 0.7) * 3.5, 4.2, -3 + Math.sin(t) * 1.5);

      // Spring camera back to default when user releases PTZ (not while dragging lever)
      if (!isInteracting && !draggingLever) {
        camera.position.lerp(defaultCamPos, 0.06);
        controls.target.lerp(defaultTarget, 0.06);
      }
      controls.update();

      // Lever pulls down when spinning, or jitters if jammed with sparks
      if (sparkTimer > 0) {
        sparkTimer--;
        leverPivot.rotation.z = 0.45 + Math.sin(sparkTimer * 2.5) * 0.08;
        sparkMat.opacity = sparkTimer / 28;
        sparkFlash.intensity = (sparkTimer / 28) * 6;
        for (let i = 0; i < sparkCount; i++) {
          sparkPositions[i * 3] += sparkVelocities[i].x;
          sparkPositions[i * 3 + 1] += sparkVelocities[i].y;
          sparkPositions[i * 3 + 2] += sparkVelocities[i].z;
          sparkVelocities[i].y -= 0.005;
        }
        sparkGeo.attributes.position.needsUpdate = true;
      } else if (!draggingLever) {
        const targetLeverZ = isSpinning ? -0.65 : 0.45;
        leverPivot.rotation.z += (targetLeverZ - leverPivot.rotation.z) * 0.15;
      }

      // Bottom-up realistic bounce: balls at the bottom jump upward, gravity pulls them back down
      const shouldPop = isSpinning && now - lastScramble > 140;
      if (shouldPop) {
        lastScramble = now;
      }

      // Update velocities & positions
      for (let idx = 0; idx < balls.length; idx++) {
        const b = balls[idx];
        const isOutside = idx < droppedCountRef.current;
        if (!isOutside && isIdleSettled) {
          b.vel.set(0, 0, 0);
          continue;
        }
        b.vel.y -= 0.015; // Heavier natural gravity so balls have real mass

        if (!isOutside && isSpinning) {
          // Very gentle water-like tangential swirl
          b.vel.x += -b.mesh.position.z * 0.0012;
          b.vel.z += b.mesh.position.x * 0.0012;
        }

        if (!isOutside && shouldPop && b.mesh.position.y < globeCenterY - 0.55) {
          b.vel.x += (Math.random() - 0.5) * 0.1 * intensity;
          b.vel.y += (0.055 + Math.random() * 0.065) * intensity;
          b.vel.z += (Math.random() - 0.5) * 0.1 * intensity;
          b.vel.clampLength(0, 0.2 * Math.max(0.5, intensity));
        } else if (!isSpinning && !isOutside) {
          const damping = 0.96 - settleProgress * 0.16;
          b.vel.x *= damping;
          b.vel.z *= damping;
          if (settleProgress > 0.5) {
            b.vel.y *= 1 - settleProgress * 0.15;
          }
        } else if (isOutside) {
          b.vel.x *= 0.94;
          b.vel.z *= 0.94;
        }

        b.mesh.position.add(b.vel);
        if (!isOutside) {
          if (isSpinning) {
            b.mesh.rotation.x += b.rotVel.x * 2.0;
            b.mesh.rotation.y += b.rotVel.y * 2.0;
          } else {
            // Only rotate while still moving; stop completely when settled
            const speed = b.vel.length();
            if (speed > 0.004) {
              b.mesh.rotation.x += b.vel.z * 1.5;
              b.mesh.rotation.z -= b.vel.x * 1.5;
            }
            if (b.mesh.position.y < globeCenterY - 0.8 && speed < 0.015) {
              b.vel.multiplyScalar(0.85);
            }
          }
        } else {
          // True rolling rotation on floor perpendicular to horizontal velocity
          const horizSpeed = Math.hypot(b.vel.x, b.vel.z);
          if (horizSpeed > 0.003) {
            const rollAxis = new THREE.Vector3(b.vel.z, 0, -b.vel.x).normalize();
            b.mesh.rotateOnWorldAxis(rollAxis, horizSpeed / ballRadius);
          } else {
            b.vel.x = 0;
            b.vel.z = 0;
          }
          // Red pedestal physical collision (cylinder radius ~1.32 at flared base)
          const radialDist = Math.hypot(b.mesh.position.x, b.mesh.position.z);
          const minPedestalDist = 1.32 + ballRadius;
          if (radialDist > 0.001 && radialDist < minPedestalDist && b.mesh.position.y < -0.58) {
            const nx = b.mesh.position.x / radialDist;
            const nz = b.mesh.position.z / radialDist;
            b.mesh.position.x = nx * minPedestalDist;
            b.mesh.position.z = nz * minPedestalDist;
            const dot = b.vel.x * nx + b.vel.z * nz;
            if (dot < 0) {
              b.vel.x -= 1.5 * dot * nx;
              b.vel.z -= 1.5 * dot * nz;
            }
          }
        }
      }

      // Pairwise 3D ball-to-ball elastic collisions (skip settled idle balls inside globe)
      for (let i = 0; i < balls.length; i++) {
        const iOut = i < droppedCountRef.current;
        if (!iOut && isIdleSettled) continue;
        for (let j = i + 1; j < balls.length; j++) {
          const jOut = j < droppedCountRef.current;
          if (iOut !== jOut) continue;
          const a = balls[i];
          const b = balls[j];
          diff.subVectors(b.mesh.position, a.mesh.position);
          const dist = diff.length();
          const targetMin = iOut ? minDist * 1.35 : minDist;
          if (dist > 0 && dist < targetMin) {
            const normal = diff.divideScalar(dist);
            const overlap = (targetMin - dist) * 0.5;
            a.mesh.position.addScaledVector(normal, -overlap);
            b.mesh.position.addScaledVector(normal, overlap);

            const relVel = b.vel.clone().sub(a.vel);
            const velAlongNormal = relVel.dot(normal);
            if (velAlongNormal < 0) {
              const restitution = iOut ? 0.45 : isSpinning ? 0.75 : 0.3;
              const impulse = -(1 + restitution) * velAlongNormal * 0.5;
              a.vel.addScaledVector(normal, -impulse);
              b.vel.addScaledVector(normal, impulse);
            }
          }
        }
      }

      if (droppedCountRef.current === 0 && releasedBalls.size > 0) {
        releasedBalls.clear();
      }

      // Keep inside 3D glass sphere (except balls[0..droppedCount-1] which exit from blue chute & stay on floor!)
      for (let idx = 0; idx < balls.length; idx++) {
        const b = balls[idx];
        if (idx < droppedCountRef.current) {
          if (!releasedBalls.has(idx)) {
            releasedBalls.add(idx);
            const spreadX = ((idx % 5) - 2) * 0.42;
            b.mesh.position.set(0, -1.52, 0.98);
            b.vel.set(spreadX * 0.045, 0, 0.065 + (idx % 3) * 0.01);
          }
          b.vel.y -= 0.008;
          b.mesh.position.add(b.vel);
          b.mesh.rotation.x += b.vel.z * 0.8;
          b.mesh.scale.lerp(new THREE.Vector3(1.35, 1.35, 1.35), 0.1);

          // Bounce & rest on the sci-fi floor
          const minFloorY = floorY + ballRadius * 1.35;
          if (b.mesh.position.y < minFloorY) {
            b.mesh.position.y = minFloorY;
            b.vel.y = Math.abs(b.vel.y) * 0.5;
            b.vel.x *= 0.9;
            b.vel.z *= 0.9;
          }
          continue;
        }
        b.mesh.scale.lerp(new THREE.Vector3(1, 1, 1), 0.1);
        const offset = b.mesh.position.clone().sub(globeCenter);
        const dist = offset.length();
        if (dist > maxR) {
          offset.normalize();
          b.mesh.position.copy(globeCenter).addScaledVector(offset, maxR);
          const dot = b.vel.dot(offset);
          if (dot > 0) {
            b.vel.addScaledVector(offset, -1.75 * dot);
          }
        }
      }

      renderer.render(scene, camera);
    };

    animate();

    // Interactive Lever: hover highlight + grab on click + real-time drag down to draw
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let leverStartY = 0;

    const updatePointer = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (spinningRef.current) return;
      updatePointer(e);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObject(leverPivot, true);
      if (hits.length > 0) {
        e.stopPropagation();
        if (isQuotaFullRef.current) {
          triggerSparks();
          onJamLeverRef.current?.();
          return;
        }
        draggingLever = true;
        leverStartY = e.clientY;
        controls.enabled = false;
        renderer.domElement.style.cursor = "grabbing";
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (draggingLever) {
        const dy = e.clientY - leverStartY;
        leverPivot.rotation.z = Math.max(-0.7, Math.min(0.45, 0.45 - dy * 0.025));
        if (dy > 35) {
          draggingLever = false;
          controls.enabled = true;
          renderer.domElement.style.cursor = "grab";
          knobMat.emissive.setHex(0x000000);
          knobMat.emissiveIntensity = 0;
          onPullLeverRef.current?.();
        }
        return;
      }

      if (!spinningRef.current) {
        updatePointer(e);
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObject(leverPivot, true);
        if (hits.length > 0) {
          renderer.domElement.style.cursor = "grab";
          knobMat.emissive.setHex(0xf59e0b);
          knobMat.emissiveIntensity = 0.65;
        } else {
          renderer.domElement.style.cursor = "grab";
          knobMat.emissive.setHex(0x000000);
          knobMat.emissiveIntensity = 0;
        }
      }
    };

    const onPointerUp = () => {
      if (draggingLever) {
        draggingLever = false;
        controls.enabled = true;
        renderer.domElement.style.cursor = "grab";
      }
    };

    renderer.domElement.addEventListener("pointerdown", onPointerDown, { capture: true });
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);

    return () => {
      cancelAnimationFrame(animId);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown, { capture: true });
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      controls.dispose();
      envTexture.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [size]);

  return (
    <div className="relative flex w-full flex-col items-center">
      <div
        ref={containerRef}
        className="h-[420px] w-full cursor-grab overflow-hidden rounded-xl border border-white/10 bg-[radial-gradient(circle_at_50%_35%,rgba(56,189,248,0.16),rgba(168,85,247,0.08)_45%,rgba(7,11,20,0.85)_80%)] active:cursor-grabbing select-none"
      />
    </div>
  );
}
