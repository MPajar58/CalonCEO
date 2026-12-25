import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { drawComicCharacter, drawComicVehicle } from '../game/characterSprite2D';
import { getAssetById, PARTNERS } from '../game/data';
import { drawOwnedInteriorAssets2D, drawPlayerHouse2D } from '../game/houseArt2D';
import { SCENES_2D, type SceneHotspot } from '../game/scenes2D';
import {
  InteractionSpot,
  PlayerSaveData,
  PresencePlayer,
  SceneId,
} from '../game/types';
import type { GamepadInput } from '../game/useGamepad';

interface GameCanvas2DProps {
  save: PlayerSaveData;
  sceneId: SceneId;
  remotePlayers: PresencePlayer[];
  isRiding: boolean;
  onToggleRide: () => void;
  onNearbySpotChange: (spot: InteractionSpot | null) => void;
  onTriggerInteract: (spot: InteractionSpot) => void;
  onSceneSwitch: (targetScene: SceneId, spawnXNorm: number) => void;
  onPlayerMove: (xNorm: number, facing: number) => void;
  pollGamepad: () => GamepadInput;
  joystickRef: React.MutableRefObject<{ x: number; y: number }>;
  interactSignalRef: React.MutableRefObject<number>;
  spawnSignalRef: React.MutableRefObject<{ sceneId: SceneId; xNorm: number } | null>;
  waveSignalRef: React.MutableRefObject<number>;
  controlsBlocked: boolean;
  focusPartnerId?: string | null;
}

const WORLD_W = 1280;
const WORLD_H = 720;

interface AmbientState {
  x: number;
  dir: 1 | -1;
}

interface FloatingTag {
  id: string;
  label: string;
  sub?: string;
  greeting?: string;
  leftPct: number;
  topPct: number;
  isActive: boolean;
  isPartner: boolean;
  hotspot?: SceneHotspot;
}

function hotspotToSpot(hs: SceneHotspot, sceneId: SceneId): InteractionSpot {
  return {
    id: hs.id,
    type: hs.type,
    label: hs.label,
    hint: hs.hint,
    zone: sceneId === 'house' ? 'house' : 'outdoor',
    x: hs.xNorm,
    z: 0,
    radius: hs.radiusNorm,
    partnerId: hs.partnerId,
  };
}

export const GameCanvas2D: React.FC<GameCanvas2DProps> = ({
  save,
  sceneId,
  remotePlayers,
  isRiding,
  onToggleRide,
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

  // Live refs so animation loop never restarts on state ticks
  const saveRef = useRef(save);
  saveRef.current = save;
  const sceneIdRef = useRef(sceneId);
  sceneIdRef.current = sceneId;
  const remoteRef = useRef(remotePlayers);
  remoteRef.current = remotePlayers;
  const isRidingRef = useRef(isRiding);
  isRidingRef.current = isRiding;
  const blockedRef = useRef(controlsBlocked);
  blockedRef.current = controlsBlocked;
  const focusPartnerRef = useRef(focusPartnerId);
  focusPartnerRef.current = focusPartnerId;
  const onNearbyRef = useRef(onNearbySpotChange);
  onNearbyRef.current = onNearbySpotChange;
  const onInteractRef = useRef(onTriggerInteract);
  onInteractRef.current = onTriggerInteract;
  const onSwitchRef = useRef(onSceneSwitch);
  onSwitchRef.current = onSceneSwitch;
  const onMoveRef = useRef(onPlayerMove);
  onMoveRef.current = onPlayerMove;
  const onToggleRideRef = useRef(onToggleRide);
  onToggleRideRef.current = onToggleRide;
  const pollGamepadRef = useRef(pollGamepad);
  pollGamepadRef.current = pollGamepad;

  // Player motion refs
  const playerXRef = useRef(
    save.posX >= 0.04 && save.posX <= 0.96 ? save.posX : SCENES_2D[sceneId].defaultSpawnX
  );
  const facingRef = useRef<1 | -1>(1);
  const walkTargetRef = useRef<{ x: number; autoInteract?: SceneHotspot } | null>(null);
  const portalCooldownRef = useRef(0);

  // Preload all 5 illustrated 2D comic backgrounds once
  const bgImagesRef = useRef<Record<string, HTMLImageElement>>({});
  useEffect(() => {
    (Object.keys(SCENES_2D) as SceneId[]).forEach((sid) => {
      if (bgImagesRef.current[sid]) return;
      const img = new Image();
      img.src = SCENES_2D[sid].bgImage;
      bgImagesRef.current[sid] = img;
    });
  }, []);

  // Coordinate mapper ref for click-to-walk on the canvas
  const viewRectRef = useRef({ drawX: 0, drawY: 0, drawW: WORLD_W, drawH: WORLD_H });

  // Main 2D comic game loop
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
      if ((k === ' ' || k === 'f' || k === 'enter' || k === 'w' || k === 'arrowup') && !blockedRef.current) {
        interactSignalRef.current += 1;
      }
      if (k === 'v' && !blockedRef.current) {
        onToggleRideRef.current();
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

    // Ambient villagers per scene
    const ambientStates: Record<string, AmbientState[]> = {};
    (Object.keys(SCENES_2D) as SceneId[]).forEach((sid) => {
      ambientStates[sid] = SCENES_2D[sid].ambientNpcs.map((n, i) => ({
        x: n.startNorm,
        dir: i % 2 === 0 ? 1 : -1,
      }));
    });

    // Comic rain streaks pool
    const rainDrops = Array.from({ length: 110 }, () => ({
      x: Math.random() * WORLD_W,
      y: Math.random() * WORLD_H,
      len: 18 + Math.random() * 14,
      speed: 620 + Math.random() * 260,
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
      if (portalCooldownRef.current > 0) portalCooldownRef.current -= dt;

      // Apply pending spawn/teleport into a scene
      if (spawnSignalRef.current) {
        playerXRef.current = spawnSignalRef.current.xNorm;
        walkTargetRef.current = null;
        portalCooldownRef.current = 0.65;
        spawnSignalRef.current = null;
      }

      const curSceneId = sceneIdRef.current;
      if (curSceneId !== prevSceneKey) {
        prevSceneKey = curSceneId;
        walkTargetRef.current = null;
      }
      const scene = SCENES_2D[curSceneId];
      const curSave = saveRef.current;

      if (waveSignalRef.current !== lastWaveVal) {
        lastWaveVal = waveSignalRef.current;
        waveTimer = 2.1;
      }
      if (waveTimer > 0) waveTimer = Math.max(0, waveTimer - dt);

      // Horizontal Input (keyboard + gamepad + mobile joystick + click-to-walk)
      const gp = pollGamepadRef.current();
      if (gp.vehiclePressed && !blockedRef.current) onToggleRideRef.current();

      let moveDir = 0;
      if (!blockedRef.current) {
        if (keys.has('a') || keys.has('arrowleft')) moveDir -= 1;
        if (keys.has('d') || keys.has('arrowright')) moveDir += 1;
        if (Math.abs(gp.moveX) > 0.08) moveDir += gp.moveX;
        if (Math.abs(joystickRef.current.x) > 0.08) moveDir += joystickRef.current.x;
      }

      const isVehicleActive =
        !scene.isInterior && isRidingRef.current && Boolean(curSave.equippedVehicleId);
      const vehAsset = curSave.equippedVehicleId ? getAssetById(curSave.equippedVehicleId) : undefined;
      const baseSpeed = isVehicleActive ? 0.28 * (vehAsset?.speedBonus ?? 1.45) : 0.23;

      if (Math.abs(moveDir) > 0.06) {
        // Manual control cancels click-to-walk target
        walkTargetRef.current = null;
        const clamped = Math.max(-1, Math.min(1, moveDir));
        playerXRef.current += clamped * baseSpeed * dt;
        facingRef.current = clamped >= 0 ? 1 : -1;
        currentSpeedRatio = Math.min(1, Math.abs(clamped));
      } else if (walkTargetRef.current && !blockedRef.current) {
        const diff = walkTargetRef.current.x - playerXRef.current;
        if (Math.abs(diff) <= 0.015) {
          const auto = walkTargetRef.current.autoInteract;
          walkTargetRef.current = null;
          currentSpeedRatio = 0;
          if (auto) {
            onInteractRef.current(hotspotToSpot(auto, curSceneId));
          }
        } else {
          const step = Math.sign(diff) * Math.min(Math.abs(diff), baseSpeed * dt);
          playerXRef.current += step;
          facingRef.current = diff >= 0 ? 1 : -1;
          currentSpeedRatio = 1;
        }
      } else {
        currentSpeedRatio = 0;
      }

      // Check seamless side-edge portal walking!
      if (portalCooldownRef.current <= 0 && !blockedRef.current) {
        if (playerXRef.current <= scene.minXNorm - 0.01 && scene.leftPortal) {
          portalCooldownRef.current = 0.8;
          onSwitchRef.current(scene.leftPortal.targetScene, scene.leftPortal.spawnX);
        } else if (playerXRef.current >= scene.maxXNorm + 0.01 && scene.rightPortal) {
          portalCooldownRef.current = 0.8;
          onSwitchRef.current(scene.rightPortal.targetScene, scene.rightPortal.spawnX);
        }
      }
      playerXRef.current = Math.max(scene.minXNorm - 0.012, Math.min(scene.maxXNorm + 0.012, playerXRef.current));

      // Turn player toward partner when chatting in Taman Kota
      if (focusPartnerRef.current && curSceneId === 'kampus_taman') {
        const pHs = scene.hotspots.find((h) => h.partnerId === focusPartnerRef.current);
        if (pHs) {
          facingRef.current = pHs.xNorm >= playerXRef.current ? 1 : -1;
        }
      }

      // Nearest hotspot detection
      let nearestHs: SceneHotspot | null = null;
      let bestDist = Infinity;
      for (const hs of scene.hotspots) {
        const d = Math.abs(playerXRef.current - hs.xNorm);
        if (d <= hs.radiusNorm && d < bestDist) {
          bestDist = d;
          nearestHs = hs;
        }
      }
      const nearestSpot = nearestHs ? hotspotToSpot(nearestHs, curSceneId) : null;
      if ((nearestSpot?.id ?? null) !== lastNearestId) {
        lastNearestId = nearestSpot?.id ?? null;
        onNearbyRef.current(nearestSpot);
      }

      // Trigger interact from keyboard / gamepad A
      if (interactSignalRef.current !== lastInteractVal || gp.interactPressed) {
        lastInteractVal = interactSignalRef.current;
        if (nearestSpot && !blockedRef.current) {
          onInteractRef.current(nearestSpot);
        }
      }

      // Throttled position report
      if (elapsed - lastReportTime > 0.25) {
        lastReportTime = elapsed;
        onMoveRef.current(playerXRef.current, facingRef.current);
      }

      // --- RENDER 2D COMIC STAGE ---
      const cw = container.clientWidth || window.innerWidth;
      const ch = container.clientHeight || window.innerHeight;
      ctx.clearRect(0, 0, cw, ch);
      ctx.fillStyle = '#182b27';
      ctx.fillRect(0, 0, cw, ch);

      // Cover-fit 16:9 landscape smoothly with gentle player pan when viewport is taller/narrower
      const worldAspect = WORLD_W / WORLD_H;
      const viewAspect = cw / ch;
      let drawW: number;
      let drawH: number;
      if (viewAspect >= worldAspect) {
        // Wide landscape: fill width & center vertically slightly lower so walkway stays visible
        drawW = cw;
        drawH = cw / worldAspect;
      } else {
        // Tall/mobile screen: fill height & smoothly pan horizontally to follow player!
        drawH = ch;
        drawW = ch * worldAspect;
      }
      const targetDrawX =
        drawW > cw
          ? Math.max(cw - drawW, Math.min(0, cw * 0.5 - playerXRef.current * drawW))
          : (cw - drawW) * 0.5;
      const drawY = drawH > ch ? Math.max(ch - drawH, (ch - drawH) * 0.68) : (ch - drawH) * 0.5;

      viewRectRef.current = { drawX: targetDrawX, drawY, drawW, drawH };
      const unitScale = drawW / WORLD_W;

      ctx.save();
      ctx.translate(targetDrawX, drawY);
      ctx.scale(unitScale, unitScale);

      // 1. Hand-illustrated comic background
      const bgImg = bgImagesRef.current[curSceneId];
      if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
        ctx.drawImage(bgImg, 0, 0, WORLD_W, WORLD_H);
      } else {
        const grad = ctx.createLinearGradient(0, 0, 0, WORLD_H);
        grad.addColorStop(0, '#78c9ef');
        grad.addColorStop(0.7, '#d8f1ff');
        grad.addColorStop(1, '#7ab857');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, WORLD_W, WORLD_H);
      }

      // Dynamic Time of Day factors
      const tod = ((curSave.timeOfDay % 1) + 1) % 1;
      const hour = tod * 24;
      const isNight = hour < 5.5 || hour >= 19;
      const isSunset = hour >= 16.8 && hour < 19;
      const isDawn = hour >= 5.5 && hour < 7.2;
      const isRaining = curSave.weather === 'rain' && !scene.isInterior;

      // 2. Dynamic Upgraded Player House (Desa Sukamaju center lawn slot)
      if (curSceneId === 'desa') {
        drawPlayerHouse2D(ctx, WORLD_W * 0.485, WORLD_H * 0.805, 0.96, curSave.houseLevel, isNight);
      }

      // 3. Owned electronic & luxury goods inside House interior
      if (curSceneId === 'house') {
        drawOwnedInteriorAssets2D(ctx, WORLD_W, WORLD_H, curSave.ownedAssets);
      }

      const walkY = WORLD_H * scene.walkYNorm;
      const sScale = scene.spriteScale;

      // 4. Ambient comic villagers strolling peacefully
      const ambArr = ambientStates[curSceneId] || [];
      scene.ambientNpcs.forEach((def, idx) => {
        const st = ambArr[idx];
        if (!st) return;
        st.x += st.dir * def.speed * dt;
        if (st.x >= def.maxNorm) st.dir = -1;
        if (st.x <= def.minNorm) st.dir = 1;
        drawComicCharacter(ctx, {
          x: st.x * WORLD_W,
          y: walkY - 12,
          scale: sScale * 0.88,
          facing: st.dir,
          speedRatio: 0.65,
          time: elapsed,
          seedOffset: idx * 2.1,
          appearance: {
            gender: def.gender,
            skinColor: def.skinColor,
            hairStyle: def.hairStyle,
            hairColor: def.hairColor,
            outfitStyle: def.outfitStyle,
            shirtColor: def.shirtColor,
            pantsColor: def.pantsColor,
            shoeColor: '#2d2926',
          },
        });
      });

      // 5. Partner NPCs in Taman Kota (Kampus & Taman scene)
      if (curSceneId === 'kampus_taman') {
        scene.hotspots.forEach((hs, idx) => {
          if (!hs.partnerId) return;
          const partner = PARTNERS.find((p) => p.id === hs.partnerId);
          if (!partner) return;
          const pX = hs.xNorm * WORLD_W;
          const isFocus = focusPartnerRef.current === partner.id;
          const pFacing: 1 | -1 =
            playerXRef.current < hs.xNorm ? -1 : 1;
          drawComicCharacter(ctx, {
            x: pX,
            y: walkY - 6,
            scale: sScale * (isFocus ? 1.04 : 0.96),
            facing: pFacing,
            speedRatio: 0,
            time: elapsed,
            isTalking: isFocus,
            waveTimer: nearestHs?.id === hs.id && !isFocus ? 0.8 : 0,
            seedOffset: idx * 1.7,
            appearance: partner.appearance,
          });
        });
      }

      // 6. Click-to-walk target ripple
      if (walkTargetRef.current && !blockedRef.current) {
        const tx = walkTargetRef.current.x * WORLD_W;
        const pulse = (Math.sin(elapsed * 10) * 0.5 + 0.5) * 8;
        ctx.save();
        ctx.strokeStyle = '#f2b84b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(tx, walkY + 2, 16 + pulse, 5 + pulse * 0.3, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 7. Remote multiplayer players in the same scene
      remoteRef.current.forEach((rp, idx) => {
        const rpScene: SceneId = rp.inHouse ? 'house' : rp.sceneId || 'desa';
        if (rpScene !== curSceneId) return;
        const rx = rp.x >= 0 && rp.x <= 1 ? rp.x * WORLD_W : WORLD_W * 0.5;
        const greetActive = rp.greeting && Date.now() - (rp.greetingAt || 0) < 7000;
        drawComicCharacter(ctx, {
          x: rx,
          y: walkY - 2,
          scale: sScale * 0.94,
          facing: rp.rotY < 0 ? -1 : 1,
          speedRatio: 0,
          time: elapsed,
          waveTimer: greetActive ? 1 : 0,
          seedOffset: idx * 1.3,
          appearance: {
            gender: rp.gender,
            skinColor: rp.skinColor || '#c28860',
            hairStyle: rp.hairStyle || 'short',
            hairColor: rp.hairColor || '#1d1b1b',
            outfitStyle: rp.outfitStyle || 'batik',
            shirtColor: rp.shirtColor || '#146b5c',
            pantsColor: rp.pantsColor || '#272a2e',
            shoeColor: '#1b1d20',
          },
        });
      });

      // 8. Local Player Character (or 2D Comic Vehicle + Rider!)
      const pX = playerXRef.current * WORLD_W;
      if (isVehicleActive && curSave.equippedVehicleId) {
        drawComicVehicle(
          ctx,
          curSave.equippedVehicleId,
          pX,
          walkY + 4,
          sScale * 0.95,
          facingRef.current,
          currentSpeedRatio,
          elapsed,
          curSave.appearance
        );
      } else {
        drawComicCharacter(ctx, {
          x: pX,
          y: walkY + 2,
          scale: sScale,
          facing: facingRef.current,
          speedRatio: currentSpeedRatio,
          time: elapsed,
          waveTimer,
          isTalking: Boolean(focusPartnerRef.current),
          appearance: curSave.appearance,
        });
      }

      // 9. Atmospheric Comic Time-of-Day & Rain Overlay
      if (!scene.isInterior) {
        if (isSunset || isDawn) {
          ctx.fillStyle = isSunset ? 'rgba(242, 140, 62, 0.22)' : 'rgba(255, 200, 140, 0.16)';
          ctx.fillRect(0, 0, WORLD_W, WORLD_H);
        } else if (isNight) {
          ctx.fillStyle = 'rgba(12, 24, 52, 0.42)';
          ctx.fillRect(0, 0, WORLD_W, WORLD_H);
        }
        if (isRaining) {
          ctx.fillStyle = 'rgba(46, 68, 84, 0.26)';
          ctx.fillRect(0, 0, WORLD_W, WORLD_H);
          ctx.strokeStyle = 'rgba(220, 242, 255, 0.68)';
          ctx.lineWidth = 2;
          ctx.lineCap = 'round';
          for (const drop of rainDrops) {
            drop.y += drop.speed * dt;
            drop.x -= drop.speed * 0.18 * dt;
            if (drop.y > WORLD_H) {
              drop.y = -20;
              drop.x = Math.random() * (WORLD_W + 160);
            }
            ctx.beginPath();
            ctx.moveTo(drop.x, drop.y);
            ctx.lineTo(drop.x - 4, drop.y + drop.len);
            ctx.stroke();
          }
        }
      }

      ctx.restore();

      // Update crisp clickable DOM floating comic sign bubbles (~12 Hz)
      if (elapsed - lastTagTime > 0.085) {
        lastTagTime = elapsed;
        const tags: FloatingTag[] = [];

        scene.hotspots.forEach((hs) => {
          const sx = targetDrawX + hs.xNorm * drawW;
          const sy = drawY + hs.labelYNorm * drawH;
          if (sx < -60 || sx > cw + 60) return;
          tags.push({
            id: hs.id,
            label: hs.label,
            sub: hs.partnerId ? 'Ajak Ngobrol' : undefined,
            leftPct: (sx / cw) * 100,
            topPct: (sy / ch) * 100,
            isActive: nearestHs?.id === hs.id,
            isPartner: Boolean(hs.partnerId),
            hotspot: hs,
          });
        });

        // Remote player tags
        remoteRef.current.forEach((rp) => {
          const rpScene: SceneId = rp.inHouse ? 'house' : rp.sceneId || 'desa';
          if (rpScene !== curSceneId) return;
          const rxNorm = rp.x >= 0 && rp.x <= 1 ? rp.x : 0.5;
          const sx = targetDrawX + rxNorm * drawW;
          const sy = drawY + (scene.walkYNorm - 0.19) * drawH;
          const greet = rp.greeting && Date.now() - (rp.greetingAt || 0) < 7000 ? rp.greeting : undefined;
          tags.push({
            id: `remote_${rp.uid}`,
            label: rp.playerName,
            sub: rp.jobTitle,
            greeting: greet,
            leftPct: (sx / cw) * 100,
            topPct: (sy / ch) * 100,
            isActive: false,
            isPartner: false,
          });
        });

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

  // Click / tap anywhere on the street to walk smoothly there
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (blockedRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const { drawX, drawW } = viewRectRef.current;
    const normX = (clickX - drawX) / Math.max(1, drawW);
    const scene = SCENES_2D[sceneIdRef.current];
    walkTargetRef.current = {
      x: Math.max(scene.minXNorm, Math.min(scene.maxXNorm, normX)),
    };
  };

  const handleTagClick = (hs: SceneHotspot) => {
    if (blockedRef.current) return;
    const dist = Math.abs(playerXRef.current - hs.xNorm);
    if (dist <= hs.radiusNorm) {
      onInteractRef.current(hotspotToSpot(hs, sceneIdRef.current));
    } else {
      walkTargetRef.current = { x: hs.xNorm, autoInteract: hs };
    }
  };

  const curScene = SCENES_2D[sceneId];

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden bg-[#182b27] select-none">
      <canvas
        ref={canvasRef}
        onClick={handleCanvasClick}
        className="block h-full w-full cursor-pointer"
      />

      {/* Clickable comic sign bubbles positioned cleanly above buildings & NPCs */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
        {floatingTags.map((t) => {
          const isHot = Boolean(t.hotspot);
          return (
            <div
              key={t.id}
              style={{ left: `${t.leftPct}%`, top: `${t.topPct}%` }}
              className="absolute -translate-x-1/2 -translate-y-full flex flex-col items-center"
            >
              {t.greeting && (
                <div className="mb-1 max-w-[160px] rounded-xl border-2 border-[#2b1c15] bg-[#fff9eb] px-2.5 py-1 text-[11px] font-bold text-[#2b1c15] shadow-[0_3px_0_#2b1c15]">
                  {t.greeting}
                </div>
              )}
              {isHot && t.hotspot ? (
                <button
                  type="button"
                  onClick={() => handleTagClick(t.hotspot!)}
                  className={`pointer-events-auto flex items-center gap-1 rounded-xl border-2 border-[#2b1c15] px-2.5 py-1 text-[11px] font-bold whitespace-nowrap transition-transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer shadow-[0_3px_0_#2b1c15] ${
                    t.isActive
                      ? 'bg-[#f2b84b] text-[#2b1c15]'
                      : t.isPartner
                        ? 'bg-[#ffedf0] text-[#781f38]'
                        : 'bg-[#fff9eb] text-[#2b1c15] hover:bg-[#ffe8b3]'
                  }`}
                >
                  <span>{t.label}</span>
                  {t.isActive && (
                    <span className="ml-0.5 rounded bg-[#2b1c15] px-1 text-[9px] font-extrabold text-[#f2b84b]">
                      F
                    </span>
                  )}
                </button>
              ) : (
                <div className="rounded-lg border-2 border-[#2b1c15] bg-[#143d35]/95 px-2 py-0.5 text-[11px] font-bold text-[#f7f4ec] whitespace-nowrap shadow-[0_2px_0_#2b1c15]">
                  {t.label}
                </div>
              )}
              {t.sub && !isHot && (
                <span className="mt-0.5 rounded bg-[#2b1c15]/80 px-1.5 text-[9px] font-semibold text-[#f7f4ec]">
                  {t.sub}
                </span>
              )}
            </div>
          );
        })}
      </div>

      {/* Left / Right comic street portal buttons for effortless side-to-side travel */}
      {!controlsBlocked && curScene.leftPortal && (
        <button
          type="button"
          onClick={() => onSceneSwitch(curScene.leftPortal!.targetScene, curScene.leftPortal!.spawnX)}
          className="absolute left-3 top-1/2 z-20 -translate-y-1/2 flex items-center gap-1 rounded-2xl border-2 border-[#2b1c15] bg-[#fff9eb]/95 px-2.5 py-2 text-[11px] font-bold text-[#2b1c15] shadow-[0_3px_0_#2b1c15] transition hover:bg-[#f2b84b] active:translate-y-[calc(-50%+2px)] cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" />
          <span className="hidden sm:inline">{curScene.leftPortal.label}</span>
        </button>
      )}
      {!controlsBlocked && curScene.rightPortal && (
        <button
          type="button"
          onClick={() => onSceneSwitch(curScene.rightPortal!.targetScene, curScene.rightPortal!.spawnX)}
          className="absolute right-3 top-1/2 z-20 -translate-y-1/2 flex items-center gap-1 rounded-2xl border-2 border-[#2b1c15] bg-[#fff9eb]/95 px-2.5 py-2 text-[11px] font-bold text-[#2b1c15] shadow-[0_3px_0_#2b1c15] transition hover:bg-[#f2b84b] active:translate-y-[calc(-50%+2px)] cursor-pointer"
        >
          <span className="hidden sm:inline">{curScene.rightPortal.label}</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      )}
    </div>
  );
};
