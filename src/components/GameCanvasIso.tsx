import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import { drawIsoCharacter, drawIsoTrafficVehicle, drawKampungCat } from '../game/characterSpriteIso';
import {
  clampToScene,
  corridorPoint,
  corridorProgress,
  ISO_SCENES,
  type HotspotAction,
  type IsoHotspot,
  type Point2D,
} from '../game/scenesIso';
import { CharacterAppearance, InteractionSpot, PlayerSaveData, PresencePlayer, SceneId } from '../game/types';
import type { GamepadInput } from '../game/useGamepad';

interface GameCanvasIsoProps {
  save: PlayerSaveData;
  sceneId: SceneId;
  remotePlayers: PresencePlayer[];
  onNearbySpotChange: (spot: InteractionSpot | null) => void;
  onTriggerInteract: (spot: InteractionSpot) => void;
  onSceneSwitch: (targetScene: SceneId, spawn?: Point2D) => void;
  onPlayerMove: (x: number, y: number, facing: number) => void;
  pollGamepad: () => GamepadInput;
  joystickRef: React.MutableRefObject<{ x: number; y: number }>;
  interactSignalRef: React.MutableRefObject<number>;
  spawnSignalRef: React.MutableRefObject<{ sceneId: SceneId; spawn: Point2D } | null>;
  waveSignalRef: React.MutableRefObject<number>;
  controlsBlocked: boolean;
  focusPartnerId?: string | null;
}

const WORLD_W = 1280;
const WORLD_H = 720;

interface FloatingTag {
  id: string;
  label: string;
  sub?: string;
  leftPct: number;
  topPct: number;
  isActive: boolean;
  hotspot: IsoHotspot;
}

function hotspotToSpot(hs: IsoHotspot, sceneId: SceneId, overrideType?: HotspotAction['type']): InteractionSpot {
  return {
    id: hs.id,
    type: overrideType ?? hs.type,
    label: hs.label,
    hint: hs.hint,
    zone: sceneId === 'house' ? 'house' : 'outdoor',
    x: hs.x,
    z: hs.y,
    radius: hs.radius,
    partnerId: hs.partnerId,
  };
}

function partnerToAppearance(partnerId: string): CharacterAppearance {
  const isMale = partnerId === 'budi' || partnerId === 'raka';
  const shirtMap: Record<string, string> = {
    rina: '#d96b6b',
    dina: '#1b6b57',
    budi: '#2f5d8a',
    raka: '#8a5a2b',
  };
  return {
    gender: isMale ? 'male' : 'female',
    skinColor: partnerId === 'dina' ? '#c28860' : partnerId === 'budi' ? '#d9a47c' : '#e4b58e',
    hairStyle: partnerId === 'rina' ? 'long' : partnerId === 'dina' ? 'hijab' : partnerId === 'budi' ? 'short' : 'parted',
    hairColor: partnerId === 'raka' ? '#2c221e' : '#1b1918',
    outfitStyle: partnerId === 'raka' ? 'batik' : partnerId === 'budi' ? 'hoodie' : 'casual',
    shirtColor: shirtMap[partnerId] || '#2c6b4f',
    pantsColor: isMale ? '#2d3138' : '#3a4f66',
    pantsStyle: isMale ? 'slim' : 'skirt',
    shoeStyle: 'sneakers',
    shoeColor: '#2d2420',
    accessory: partnerId === 'raka' ? 'glasses' : 'none',
  };
}

export const GameCanvasIso: React.FC<GameCanvasIsoProps> = ({
  save,
  sceneId,
  remotePlayers,
  onNearbySpotChange,
  onTriggerInteract,
  onSceneSwitch,
  onPlayerMove,
  pollGamepad,
  joystickRef,
  interactSignalRef,
  spawnSignalRef,
  waveSignalRef,
  controlsBlocked,
  focusPartnerId = null,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [floatingTags, setFloatingTags] = useState<FloatingTag[]>([]);
  const [selectedHotspot, setSelectedHotspot] = useState<IsoHotspot | null>(null);

  const saveRef = useRef(save);
  saveRef.current = save;
  const sceneIdRef = useRef(sceneId);
  sceneIdRef.current = sceneId;
  const remoteRef = useRef(remotePlayers);
  remoteRef.current = remotePlayers;
  const blockedRef = useRef(controlsBlocked);
  blockedRef.current = controlsBlocked;
  const focusPartnerRef = useRef(focusPartnerId);
  focusPartnerRef.current = focusPartnerId;
  const selectedRef = useRef(selectedHotspot);
  selectedRef.current = selectedHotspot;

  const onNearbyRef = useRef(onNearbySpotChange);
  onNearbyRef.current = onNearbySpotChange;
  const onInteractRef = useRef(onTriggerInteract);
  onInteractRef.current = onTriggerInteract;
  const onSwitchRef = useRef(onSceneSwitch);
  onSwitchRef.current = onSceneSwitch;
  const onMoveRef = useRef(onPlayerMove);
  onMoveRef.current = onPlayerMove;
  const pollGamepadRef = useRef(pollGamepad);
  pollGamepadRef.current = pollGamepad;

  const initScene = ISO_SCENES[sceneId];
  const playerPosRef = useRef<Point2D>(
    save.posX >= 0.05 && save.posX <= 0.95 && save.posZ >= 0.1 && save.posZ <= 0.95
      ? clampToScene({ x: save.posX, y: save.posZ }, initScene)
      : { ...initScene.defaultSpawn }
  );
  const facingXRef = useRef<1 | -1>(1);
  const facingBackRef = useRef(false);
  const walkTargetRef = useRef<{ target: Point2D; openPopup?: IsoHotspot } | null>(null);
  const targetRippleRef = useRef<{ x: number; y: number; life: number } | null>(null);
  const edgeCooldownRef = useRef(1.0);
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const viewTransformRef = useRef({ scale: 1, offsetX: 0, offsetY: 0, vw: 1280, vh: 720 });

  // Clear action popup when changing scenes or opening a main modal
  useEffect(() => {
    setSelectedHotspot(null);
    edgeCooldownRef.current = 1.25;
  }, [sceneId]);

  useEffect(() => {
    if (controlsBlocked) setSelectedHotspot(null);
  }, [controlsBlocked]);

  // Preload all 5 isometric backgrounds
  useEffect(() => {
    (Object.keys(ISO_SCENES) as SceneId[]).forEach((sid) => {
      const src = ISO_SCENES[sid].bgImage;
      if (!imageCacheRef.current.has(src)) {
        const img = new Image();
        img.src = src;
        imageCacheRef.current.set(src, img);
      }
    });
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const keys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const k = e.key.toLowerCase();
      keys.add(k);
      if ((k === ' ' || k === 'f' || k === 'enter') && !blockedRef.current) {
        interactSignalRef.current += 1;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const ambientStates: Record<string, { t: number; dir: 1 | -1 }[]> = {};
    (Object.keys(ISO_SCENES) as SceneId[]).forEach((sid) => {
      ambientStates[sid] = ISO_SCENES[sid].ambientNpcs.map((n, i) => ({
        t: n.tStart,
        dir: i % 2 === 0 ? 1 : -1,
      }));
    });

    const dustMotes = Array.from({ length: 28 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.4 + Math.random() * 2.2,
      speed: 0.015 + Math.random() * 0.02,
      drift: Math.random() * Math.PI * 2,
    }));

    const rainDrops = Array.from({ length: 120 }, () => ({
      x: Math.random() * WORLD_W,
      y: Math.random() * WORLD_H,
      len: 18 + Math.random() * 14,
      speed: 640 + Math.random() * 260,
    }));

    let rafId = 0;
    let lastTs = performance.now();
    let elapsed = 0;
    let lastInteractVal = interactSignalRef.current;
    let lastWaveVal = waveSignalRef.current;
    let waveTimer = 0;
    let lastNearestId: string | null = null;
    let lastReportTime = 0;
    let lastTagTime = 0;
    let currentSpeedRatio = 0;
    let prevSceneKey = sceneIdRef.current;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      elapsed += dt;
      if (edgeCooldownRef.current > 0) edgeCooldownRef.current -= dt;

      if (spawnSignalRef.current) {
        const targetScene = ISO_SCENES[spawnSignalRef.current.sceneId];
        playerPosRef.current = clampToScene(spawnSignalRef.current.spawn, targetScene);
        walkTargetRef.current = null;
        edgeCooldownRef.current = 1.25;
        spawnSignalRef.current = null;
      }

      const curSceneId = sceneIdRef.current;
      if (curSceneId !== prevSceneKey) {
        prevSceneKey = curSceneId;
        walkTargetRef.current = null;
        edgeCooldownRef.current = 1.25;
      }
      const scene = ISO_SCENES[curSceneId];
      const curSave = saveRef.current;

      if (waveSignalRef.current !== lastWaveVal) {
        lastWaveVal = waveSignalRef.current;
        waveTimer = 2.0;
      }
      if (waveTimer > 0) waveTimer = Math.max(0, waveTimer - dt);

      const gp = pollGamepadRef.current();
      let dx = 0;
      let dy = 0;
      if (!blockedRef.current) {
        if (keys.has('a') || keys.has('arrowleft')) dx -= 1;
        if (keys.has('d') || keys.has('arrowright')) dx += 1;
        if (keys.has('w') || keys.has('arrowup')) dy -= 1;
        if (keys.has('s') || keys.has('arrowdown')) dy += 1;
        if (Math.abs(gp.moveX) > 0.1) dx += gp.moveX;
        if (Math.abs(gp.moveZ) > 0.1) dy += gp.moveZ;
        if (Math.abs(joystickRef.current.x) > 0.08) dx += joystickRef.current.x;
        if (Math.abs(joystickRef.current.y) > 0.08) dy += joystickRef.current.y;
      }

      const moveSpeed = scene.isInterior ? 0.24 : 0.22;
      if (Math.hypot(dx, dy) > 0.08) {
        walkTargetRef.current = null;
        if (selectedRef.current) setSelectedHotspot(null);
        const mag = Math.hypot(dx, dy);
        const nx = dx / mag;
        const ny = dy / mag;
        const nextPos = clampToScene(
          {
            x: playerPosRef.current.x + nx * moveSpeed * dt,
            y: playerPosRef.current.y + ny * moveSpeed * dt * 0.85,
          },
          scene
        );
        playerPosRef.current = nextPos;
        if (Math.abs(nx) > 0.12) facingXRef.current = nx >= 0 ? 1 : -1;
        facingBackRef.current = ny < -0.22;
        currentSpeedRatio = Math.min(1, mag);

        // Automatic seamless street-end transition (replaces arrow buttons!)
        if (!scene.isInterior && scene.walkMode === 'corridor' && edgeCooldownRef.current <= 0) {
          const t = corridorProgress(playerPosRef.current, scene);
          if (t <= 0.025 && nx < -0.2 && scene.leftPortal) {
            edgeCooldownRef.current = 1.6;
            onSwitchRef.current(scene.leftPortal.targetScene, scene.leftPortal.spawn);
          } else if (t >= 0.975 && nx > 0.2 && scene.rightPortal) {
            edgeCooldownRef.current = 1.6;
            onSwitchRef.current(scene.rightPortal.targetScene, scene.rightPortal.spawn);
          }
        }
        // Park / campus edge transition on left side to city
        if (curSceneId === 'kampus_taman' && edgeCooldownRef.current <= 0) {
          if (playerPosRef.current.x <= 0.18 && nx < -0.3 && scene.leftPortal) {
            edgeCooldownRef.current = 1.6;
            onSwitchRef.current(scene.leftPortal.targetScene, scene.leftPortal.spawn);
          } else if (playerPosRef.current.x >= 0.88 && nx > 0.3 && scene.rightPortal) {
            edgeCooldownRef.current = 1.6;
            onSwitchRef.current(scene.rightPortal.targetScene, scene.rightPortal.spawn);
          }
        }
      } else if (walkTargetRef.current && !blockedRef.current) {
        const tgt = walkTargetRef.current.target;
        const diffX = tgt.x - playerPosRef.current.x;
        const diffY = tgt.y - playerPosRef.current.y;
        const dist = Math.hypot(diffX, diffY);
        if (dist <= 0.02) {
          const openPopup = walkTargetRef.current.openPopup;
          walkTargetRef.current = null;
          currentSpeedRatio = 0;
          if (openPopup) setSelectedHotspot(openPopup);
        } else {
          const step = Math.min(dist, moveSpeed * dt);
          const nx = diffX / dist;
          const ny = diffY / dist;
          playerPosRef.current = clampToScene(
            {
              x: playerPosRef.current.x + nx * step,
              y: playerPosRef.current.y + ny * step,
            },
            scene
          );
          if (Math.abs(nx) > 0.12) facingXRef.current = nx >= 0 ? 1 : -1;
          facingBackRef.current = ny < -0.22;
          currentSpeedRatio = 0.9;
        }
      } else {
        currentSpeedRatio = 0;
      }

      if (now - lastReportTime > 380) {
        lastReportTime = now;
        onMoveRef.current(playerPosRef.current.x, playerPosRef.current.y, facingXRef.current);
      }

      // Nearest hotspot detection
      let nearest: IsoHotspot | null = null;
      let nearestDist = Infinity;
      for (const hs of scene.hotspots) {
        const d = Math.hypot(hs.x - playerPosRef.current.x, (hs.y - playerPosRef.current.y) * 1.1);
        if (d <= hs.radius && d < nearestDist) {
          nearestDist = d;
          nearest = hs;
        }
      }
      const nextId = nearest?.id ?? null;
      if (nextId !== lastNearestId) {
        lastNearestId = nextId;
        onNearbyRef.current(nearest ? hotspotToSpot(nearest, curSceneId) : null);
      }

      if (interactSignalRef.current !== lastInteractVal) {
        lastInteractVal = interactSignalRef.current;
        if (nearest && !blockedRef.current) {
          setSelectedHotspot(nearest);
        }
      }

      // Update ambient villagers
      const ambList = ambientStates[curSceneId] || [];
      scene.ambientNpcs.forEach((npc, idx) => {
        const st = ambList[idx];
        if (!st) return;
        st.t += st.dir * npc.speed * dt;
        if (st.t >= npc.tMax) {
          st.t = npc.tMax;
          st.dir = -1;
        } else if (st.t <= npc.tMin) {
          st.t = npc.tMin;
          st.dir = 1;
        }
      });

      const vw = container.clientWidth || window.innerWidth;
      const vh = container.clientHeight || window.innerHeight;
      const scale = Math.max(vw / WORLD_W, vh / WORLD_H);
      const drawW = WORLD_W * scale;
      const drawH = WORLD_H * scale;
      let offsetX = (vw - drawW) / 2;
      let offsetY = (vh - drawH) / 2;
      if (drawW > vw + 4) {
        const desired = vw / 2 - playerPosRef.current.x * WORLD_W * scale;
        offsetX = Math.min(0, Math.max(vw - drawW, desired));
      }
      if (drawH > vh + 4) {
        const desiredY = vh / 2 - playerPosRef.current.y * WORLD_H * scale;
        offsetY = Math.min(0, Math.max(vh - drawH, desiredY));
      }
      viewTransformRef.current = { scale, offsetX, offsetY, vw, vh };

      ctx.fillStyle = scene.isInterior ? '#3a2c22' : '#1b241d';
      ctx.fillRect(0, 0, vw, vh);

      ctx.save();
      ctx.translate(offsetX, offsetY);
      ctx.scale(scale, scale);

      const bgImg = imageCacheRef.current.get(scene.bgImage);
      if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
        ctx.drawImage(bgImg, 0, 0, WORLD_W, WORLD_H);
      }

      if (scene.sunbeamZone) {
        const sz = scene.sunbeamZone;
        ctx.save();
        dustMotes.forEach((m) => {
          const my = (m.y + elapsed * m.speed) % 1;
          const mx = (m.x + Math.sin(elapsed * 0.6 + m.drift) * 0.04 + 1) % 1;
          const px = (sz.x + mx * sz.w) * WORLD_W;
          const py = (sz.y + my * sz.h) * WORLD_H;
          const alpha = 0.25 + 0.35 * Math.sin(elapsed * 2 + m.drift);
          ctx.fillStyle = `rgba(255, 240, 178, ${alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(px, py, m.r, 0, Math.PI * 2);
          ctx.fill();
        });
        ctx.restore();
      }

      if (scene.fountainSpot) {
        const fx = scene.fountainSpot.x * WORLD_W;
        const fy = scene.fountainSpot.y * WORLD_H;
        const rip = (elapsed * 0.6) % 1;
        ctx.save();
        ctx.strokeStyle = `rgba(220, 248, 255, ${(1 - rip) * 0.62})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(fx, fy + 16, 22 + rip * 46, 11 + rip * 22, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      if (targetRippleRef.current && targetRippleRef.current.life > 0) {
        targetRippleRef.current.life = Math.max(0, targetRippleRef.current.life - dt * 1.5);
        const rp = targetRippleRef.current;
        const rx = rp.x * WORLD_W;
        const ry = rp.y * WORLD_H;
        const progress = 1 - rp.life;
        ctx.save();
        ctx.strokeStyle = `rgba(255, 220, 110, ${rp.life.toFixed(2)})`;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(rx, ry, 8 + progress * 22, 4 + progress * 10, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      const drawables: { y: number; draw: () => void }[] = [];

      if (scene.catSpot) {
        const cx = scene.catSpot.x * WORLD_W;
        const cy = scene.catSpot.y * WORLD_H;
        drawables.push({
          y: cy,
          draw: () => drawKampungCat(ctx, cx, cy, elapsed, 0.72),
        });
      }

      // Glossy realistic colorful passing Indonesian vehicles
      if (scene.trafficLanes) {
        scene.trafficLanes.forEach((lane) => {
          const p = (elapsed * lane.speed + lane.phaseOffset) % 1.38;
          if (p <= 1.08) {
            const vx = (lane.start.x + (lane.end.x - lane.start.x) * p) * WORLD_W;
            const vy = (lane.start.y + (lane.end.y - lane.start.y) * p) * WORLD_H;
            const angle = Math.atan2(
              (lane.end.y - lane.start.y) * WORLD_H,
              (lane.end.x - lane.start.x) * WORLD_W
            );
            drawables.push({
              y: vy + 18,
              draw: () =>
                drawIsoTrafficVehicle(
                  ctx,
                  vx,
                  vy,
                  angle,
                  lane.kind,
                  lane.color,
                  lane.accentColor || '#fef08a',
                  elapsed,
                  0.92
                ),
            });
          }
        });
      }

      scene.ambientNpcs.forEach((npc, idx) => {
        const st = ambList[idx];
        if (!st) return;
        const pt = corridorPoint(scene, st.t, npc.laneOffset);
        const nx = pt.x * WORLD_W;
        const ny = pt.y * WORLD_H;
        drawables.push({
          y: ny,
          draw: () =>
            drawIsoCharacter(ctx, {
              x: nx,
              y: ny,
              scale: scene.spriteScale * 0.96,
              facingX: st.dir,
              facingBack: st.dir < 0,
              speedRatio: 0.75,
              time: elapsed + idx * 1.4,
              appearance: {
                gender: npc.gender,
                skinColor: npc.skinColor,
                hairStyle: npc.hairStyle,
                hairColor: npc.hairColor,
                outfitStyle: npc.outfitStyle,
                shirtColor: npc.shirtColor,
                pantsColor: npc.pantsColor,
                pantsStyle: npc.gender === 'female' ? 'skirt' : 'slim',
                shoeStyle: 'sandals',
                shoeColor: '#3b2b23',
                accessory: 'none',
              },
            }),
        });
      });

      scene.hotspots
        .filter((h) => h.type === 'park_partner' && h.partnerId)
        .forEach((hs) => {
          const px = hs.x * WORLD_W;
          const py = hs.y * WORLD_H;
          const isFocus = focusPartnerRef.current === hs.partnerId;
          const faceLeft = playerPosRef.current.x < hs.x;
          drawables.push({
            y: py,
            draw: () =>
              drawIsoCharacter(ctx, {
                x: px,
                y: py,
                scale: scene.spriteScale * 1.0,
                facingX: faceLeft ? -1 : 1,
                facingBack: false,
                speedRatio: 0,
                time: elapsed + hs.x * 4,
                isTalking: isFocus,
                waveTimer: nearest?.id === hs.id ? 1 : 0,
                appearance: partnerToAppearance(hs.partnerId!),
              }),
          });
        });

      remoteRef.current.slice(0, 6).forEach((rp, idx) => {
        if (rp.x >= 0.05 && rp.x <= 0.95 && rp.z >= 0.1 && rp.z <= 0.95) {
          const rpx = rp.x * WORLD_W;
          const rpy = rp.z * WORLD_H;
          const rpApp: CharacterAppearance = {
            gender: rp.gender,
            skinColor: rp.skinColor,
            hairColor: rp.hairColor,
            hairStyle: rp.hairStyle,
            outfitStyle: rp.outfitStyle,
            shirtColor: rp.shirtColor,
            pantsColor: rp.pantsColor,
            pantsStyle: rp.gender === 'female' ? 'skirt' : 'slim',
            shoeStyle: 'sneakers',
            shoeColor: '#2d2420',
            accessory: 'none',
          };
          drawables.push({
            y: rpy,
            draw: () =>
              drawIsoCharacter(ctx, {
                x: rpx,
                y: rpy,
                scale: scene.spriteScale * 0.96,
                facingX: rp.rotY >= 0 ? 1 : -1,
                speedRatio: 0,
                time: elapsed + idx * 0.9,
                appearance: rpApp,
              }),
          });
        }
      });

      const px = playerPosRef.current.x * WORLD_W;
      const py = playerPosRef.current.y * WORLD_H;
      drawables.push({
        y: py,
        draw: () => {
          drawIsoCharacter(ctx, {
            x: px,
            y: py,
            scale: scene.spriteScale * (scene.isInterior ? 1.06 : 1.04),
            facingX: facingXRef.current,
            facingBack: facingBackRef.current,
            speedRatio: currentSpeedRatio,
            time: elapsed,
            waveTimer,
            appearance: curSave.appearance,
          });
        },
      });

      drawables.sort((a, b) => a.y - b.y);
      drawables.forEach((d) => d.draw());

      const hour = (((curSave.timeOfDay % 1) + 1) % 1) * 24;
      if (!scene.isInterior) {
        if (hour < 6.5 || hour >= 19) {
          ctx.fillStyle = 'rgba(18, 28, 56, 0.34)';
          ctx.fillRect(0, 0, WORLD_W, WORLD_H);
        } else if (hour >= 16.8 && hour < 19) {
          ctx.fillStyle = 'rgba(255, 145, 55, 0.12)';
          ctx.fillRect(0, 0, WORLD_W, WORLD_H);
        }
        if (curSave.weather === 'rain') {
          ctx.fillStyle = 'rgba(26, 44, 62, 0.24)';
          ctx.fillRect(0, 0, WORLD_W, WORLD_H);
          ctx.strokeStyle = 'rgba(218, 238, 255, 0.58)';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          rainDrops.forEach((d) => {
            d.y += d.speed * dt;
            d.x -= d.speed * 0.22 * dt;
            if (d.y > WORLD_H + 20) {
              d.y = -20;
              d.x = Math.random() * (WORLD_W + 180);
            }
            ctx.moveTo(d.x, d.y);
            ctx.lineTo(d.x - d.len * 0.22, d.y + d.len);
          });
          ctx.stroke();
        }
      }

      ctx.restore();

      if (now - lastTagTime > 50) {
        lastTagTime = now;
        const tags: FloatingTag[] = [];
        for (const hs of scene.hotspots) {
          const sx = offsetX + hs.labelX * WORLD_W * scale;
          const sy = offsetY + hs.labelY * WORLD_H * scale;
          tags.push({
            id: hs.id,
            label: hs.label,
            sub: hs.type === 'house_enter' ? `Lv.${curSave.houseLevel}` : undefined,
            leftPct: (sx / vw) * 100,
            topPct: (sy / vh) * 100,
            isActive: selectedRef.current?.id === hs.id || nearest?.id === hs.id,
            hotspot: hs,
          });
        }
        setFloatingTags(tags);
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const handleCanvasPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (controlsBlocked) return;
    if (selectedHotspot) {
      setSelectedHotspot(null);
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = e.clientX - rect.left;
    const cy = e.clientY - rect.top;
    const { scale, offsetX, offsetY } = viewTransformRef.current;
    const worldXNorm = (cx - offsetX) / (WORLD_W * scale);
    const worldYNorm = (cy - offsetY) / (WORLD_H * scale);
    const scene = ISO_SCENES[sceneId];
    const clamped = clampToScene({ x: worldXNorm, y: worldYNorm }, scene);
    walkTargetRef.current = { target: clamped };
    targetRippleRef.current = { x: clamped.x, y: clamped.y, life: 1 };
  };

  const handleTagClick = (hs: IsoHotspot, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedHotspot(hs);
    const d = Math.hypot(hs.x - playerPosRef.current.x, hs.y - playerPosRef.current.y);
    if (d > hs.radius * 1.1) {
      walkTargetRef.current = { target: { x: hs.x, y: hs.y } };
      targetRippleRef.current = { x: hs.x, y: hs.y, life: 1 };
    }
  };

  const popupActions: HotspotAction[] = selectedHotspot
    ? selectedHotspot.actions && selectedHotspot.actions.length > 0
      ? selectedHotspot.actions
      : [{ id: 'default', label: `Buka ${selectedHotspot.label}`, type: selectedHotspot.type }]
    : [];

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden bg-[#1a1c19] select-none">
      <canvas ref={canvasRef} onPointerDown={handleCanvasPointer} className="block h-full w-full cursor-pointer" />

      {/* Modern Minimal Nameplates Anchored Directly to Buildings & Furniture Items */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {floatingTags.map((tag) => (
          <button
            key={tag.id}
            type="button"
            onClick={(e) => handleTagClick(tag.hotspot, e)}
            style={{
              left: `${tag.leftPct}%`,
              top: `${tag.topPct}%`,
              transform: 'translate(-50%, -100%)',
            }}
            className={`pointer-events-auto absolute flex flex-col items-center cursor-pointer transition-transform duration-150 hover:scale-105 ${
              tag.isActive ? 'z-20' : 'z-10'
            }`}
          >
            <span
              className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-0.5 text-[10px] font-bold tracking-wide shadow-md transition sm:text-[11px] ${
                tag.isActive
                  ? 'border border-[#ffd65a] bg-[#14110c]/92 text-white shadow-[0_0_16px_rgba(255,214,90,0.4)]'
                  : 'border border-white/20 bg-[#14110c]/68 text-[#f4ecda]'
              }`}
            >
              <span>{tag.label}</span>
              {tag.sub ? <span className="text-[#ffd65a]">{tag.sub}</span> : null}
            </span>
            {/* Tiny anchored pin pointer tying the nameplate onto the roof/object */}
            <span
              className={`h-1.5 w-1.5 -mt-0.5 rotate-45 ${
                tag.isActive ? 'bg-[#ffd65a]' : 'bg-[#14110c]/70 border-r border-b border-white/20'
              }`}
            />
          </button>
        ))}
      </div>

      {/* Modern Click-to-Open Action Popup for Buildings & Household Items */}
      {selectedHotspot && !controlsBlocked && (
        <div
          className="fixed bottom-5 left-1/2 z-30 w-[90vw] max-w-sm -translate-x-1/2 rounded-2xl border border-[#ffd65a]/45 bg-[#15120d]/94 p-3.5 text-white shadow-[0_18px_48px_rgba(0,0,0,0.65)] animate-slide-up-phone"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-center gap-1.5 text-sm font-extrabold text-white">
                <Sparkles className="h-3.5 w-3.5 text-[#ffd65a]" />
                <span>{selectedHotspot.label}</span>
              </div>
              <p className="mt-0.5 text-[11px] text-white/70">{selectedHotspot.hint}</p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedHotspot(null)}
              aria-label="Tutup popup"
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-white/70 hover:bg-white/20 cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="mt-3 flex flex-col gap-2">
            {popupActions.map((act, idx) => (
              <button
                key={act.id}
                type="button"
                onClick={() => {
                  const spot = hotspotToSpot(selectedHotspot, sceneId, act.type);
                  setSelectedHotspot(null);
                  onInteractRef.current(spot);
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-xs font-extrabold transition active:scale-[0.98] cursor-pointer ${
                  idx === 0
                    ? 'bg-gradient-to-b from-[#ffe47c] to-[#f2b84b] text-[#1f1606] shadow'
                    : 'border border-white/15 bg-white/8 text-white hover:bg-white/16'
                }`}
              >
                <span>{act.label}</span>
                {act.sub ? (
                  <span className={`text-[10px] font-semibold ${idx === 0 ? 'text-[#4e3809]' : 'text-white/65'}`}>
                    {act.sub}
                  </span>
                ) : null}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
