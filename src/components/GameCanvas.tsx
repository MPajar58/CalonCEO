import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { animateCharacterRig, buildCharacterRig, CharacterRig } from '../game/characterMesh';
import { getAssetById, PARTNERS, WORLD_SPOTS } from '../game/data';
import { buildVehicleMesh, VehicleMeshResult } from '../game/vehicleMesh';
import {
  InteractionSpot,
  PlayerSaveData,
  PresencePlayer,
  ZoneMode,
} from '../game/types';
import { buildGameWorld, WorldHandles } from '../game/worldBuilder';
import type { GamepadInput } from '../game/useGamepad';

interface NameTag {
  id: string;
  label: string;
  sub?: string;
  greeting?: string;
  x: number;
  y: number;
  visible: boolean;
  isPartner?: boolean;
}

interface GameCanvasProps {
  save: PlayerSaveData;
  remotePlayers: PresencePlayer[];
  isRiding: boolean;
  onToggleRide: () => void;
  onNearbySpotChange: (spot: InteractionSpot | null) => void;
  onTriggerInteract: (spot: InteractionSpot) => void;
  onPlayerMove: (x: number, z: number, rotY: number) => void;
  pollGamepad: () => GamepadInput;
  joystickRef: React.MutableRefObject<{ x: number; y: number }>;
  interactSignalRef: React.MutableRefObject<number>;
  teleportTargetRef: React.MutableRefObject<{
    x: number;
    z: number;
    zone: ZoneMode;
    camYaw?: number;
    camPitch?: number;
    camDist?: number;
  } | null>;
  waveSignalRef: React.MutableRefObject<number>;
  controlsBlocked: boolean;
  focusPartnerId?: string | null;
}

// Pre-allocated math helpers (zero GC inside animation loop)
const _v3 = new THREE.Vector3();
const _zenithDay = new THREE.Color('#2d78c4');
const _horizonDay = new THREE.Color('#cfe9f7');
const _zenithSunset = new THREE.Color('#474c7d');
const _horizonSunset = new THREE.Color('#f4a261');
const _zenithNight = new THREE.Color('#091322');
const _horizonNight = new THREE.Color('#1c3347');
const _skyRain = new THREE.Color('#5a6d7a');
const _tmpZenith = new THREE.Color();
const _tmpHorizon = new THREE.Color();
const _tmpGround = new THREE.Color();

export const GameCanvas: React.FC<GameCanvasProps> = ({
  save,
  remotePlayers,
  isRiding,
  onToggleRide,
  onNearbySpotChange,
  onTriggerInteract,
  onPlayerMove,
  pollGamepad,
  joystickRef,
  interactSignalRef,
  teleportTargetRef,
  waveSignalRef,
  controlsBlocked,
  focusPartnerId = null,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [nameTags, setNameTags] = useState<NameTag[]>([]);
  const [webglLost, setWebglLost] = useState(false);

  // Refs synced so React updates never tear down WebGL canvas
  const saveRef = useRef(save);
  saveRef.current = save;
  const remoteRef = useRef(remotePlayers);
  remoteRef.current = remotePlayers;
  const isRidingRef = useRef(isRiding);
  isRidingRef.current = isRiding;
  const blockedRef = useRef(controlsBlocked);
  blockedRef.current = controlsBlocked;
  const focusPartnerRef = useRef<string | null>(focusPartnerId);
  focusPartnerRef.current = focusPartnerId;
  const onNearbyRef = useRef(onNearbySpotChange);
  onNearbyRef.current = onNearbySpotChange;
  const onInteractRef = useRef(onTriggerInteract);
  onInteractRef.current = onTriggerInteract;
  const onMoveRef = useRef(onPlayerMove);
  onMoveRef.current = onPlayerMove;
  const onToggleRideRef = useRef(onToggleRide);
  onToggleRideRef.current = onToggleRide;
  const pollGamepadRef = useRef(pollGamepad);
  pollGamepadRef.current = pollGamepad;

  const worldRef = useRef<WorldHandles | null>(null);
  const playerRootRef = useRef<THREE.Group | null>(null);
  const playerRigRef = useRef<CharacterRig | null>(null);
  const vehicleRef = useRef<VehicleMeshResult | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const prevHouseKeyRef = useRef('');
  const prevAppearanceKeyRef = useRef('');
  const prevVehicleKeyRef = useRef('');

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const gpu = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#8ecae6');
    scene.fog = new THREE.FogExp2('#8ecae6', 0.009);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(41, width / height, 0.2, 320);
    camera.position.set(saveRef.current.posX + 1.5, 5.6, saveRef.current.posZ + 10.2);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglLost(true);
    };
    const handleContextRestored = () => setWebglLost(false);
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', handleContextRestored);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Lighting rig: warm key + cool hemisphere fill
    const hemi = new THREE.HemisphereLight('#c4ecff', '#5d533f', 0.95);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight('#fff2d6', 1.9);
    sun.position.set(28, 46, 24);
    sun.castShadow = !isSoftwareGl;
    sun.shadow.mapSize.width = 1024;
    sun.shadow.mapSize.height = 1024;
    const d = 52;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 140;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.025;
    scene.add(sun);

    // Subtle cool rim light for realistic character & roof separation
    const rim = new THREE.DirectionalLight('#cbe5ff', 0.55);
    rim.position.set(-28, 22, -26);
    scene.add(rim);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const world = buildGameWorld(maxAniso);
    scene.add(world.outdoorGroup);
    scene.add(world.houseInteriorGroup);
    worldRef.current = world;

    // Player root
    const playerRoot = new THREE.Group();
    playerRoot.position.set(saveRef.current.posX, 0, saveRef.current.posZ);
    scene.add(playerRoot);
    playerRootRef.current = playerRoot;

    // Partner NPCs in Taman Kota
    const npcRigs: { id: string; name: string; role: string; rig: CharacterRig; baseX: number; baseZ: number }[] = [];
    PARTNERS.forEach((p, idx) => {
      const rig = buildCharacterRig(p.appearance);
      rig.group.position.set(p.position.x, 0, p.position.z);
      rig.group.rotation.y = Math.PI * (0.25 * idx);
      world.outdoorGroup.add(rig.group);
      npcRigs.push({ id: p.id, name: p.name, role: p.role, rig, baseX: p.position.x, baseZ: p.position.z });
    });

    // Dynamic remote multiplayer players map
    const remoteRigs = new Map<string, { rig: CharacterRig; key: string; targetX: number; targetZ: number; targetRotY: number; player: PresencePlayer }>();

    // Input state
    const keys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const k = e.key.toLowerCase();
      keys.add(k);
      if ((k === ' ' || k === 'f' || k === 'enter') && !blockedRef.current) {
        interactSignalRef.current += 1;
      }
      if (k === 'v' && !blockedRef.current) {
        onToggleRideRef.current();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // Camera orbit via mouse/pointer drag (lower street-level Warung Life Sim 3/4 framing!)
    let camYaw = 0.14;
    let camPitch = 0.34;
    let camDist = 10.6;
    let targetCamYaw = camYaw;
    let targetCamPitch = camPitch;
    let targetCamDist = camDist;
    let glideBoost = 0;
    let isDraggingCam = false;
    let lastPtrX = 0;
    const onPtrDown = (e: PointerEvent) => {
      if (e.target !== renderer.domElement) return;
      isDraggingCam = true;
      lastPtrX = e.clientX;
    };
    const onPtrMove = (e: PointerEvent) => {
      if (!isDraggingCam) return;
      const dx = e.clientX - lastPtrX;
      lastPtrX = e.clientX;
      targetCamYaw -= dx * 0.0065;
      camYaw = targetCamYaw;
    };
    const onPtrUp = () => {
      isDraggingCam = false;
    };
    const onWheel = (e: WheelEvent) => {
      targetCamDist = Math.max(6.8, Math.min(24, targetCamDist + e.deltaY * 0.01));
    };
    renderer.domElement.addEventListener('pointerdown', onPtrDown);
    window.addEventListener('pointermove', onPtrMove);
    window.addEventListener('pointerup', onPtrUp);
    renderer.domElement.addEventListener('wheel', onWheel, { passive: true });

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;
    let playerRotY = 0;
    let lastInteractCounter = interactSignalRef.current;
    let lastWaveCounter = waveSignalRef.current;
    let waveTimer = 0;
    let lastNearestId: string | null = null;
    let lastReportTime = 0;
    let lastTagUpdateTime = 0;
    const camPos = new THREE.Vector3().copy(camera.position);
    const camLook = new THREE.Vector3();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) frameId = window.setTimeout(poll, 5);
        else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      if (disposed) return;
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.elapsedTime;
      const curSave = saveRef.current;

      // Apply pending teleport with silky Warung Life Sim sweeping camera glide
      if (teleportTargetRef.current) {
        const tp = teleportTargetRef.current;
        playerRoot.position.set(tp.x, 0, tp.z);
        if (tp.camYaw !== undefined) {
          targetCamYaw = tp.camYaw;
          camYaw = tp.camYaw + 0.55;
        }
        if (tp.camPitch !== undefined) targetCamPitch = tp.camPitch;
        if (tp.camDist !== undefined) targetCamDist = tp.camDist;
        // Start camera slightly higher & wider so it gracefully sweeps into street view!
        if (!tp.zone || tp.zone === 'outdoor') {
          const wideD = (tp.camDist ?? 10.8) + 7.5;
          camPos.set(
            tp.x + Math.sin(camYaw) * Math.cos(0.45) * wideD,
            Math.sin(0.45) * wideD + 3.2,
            tp.z + Math.cos(camYaw) * Math.cos(0.45) * wideD
          );
          glideBoost = 1.0;
        }
        teleportTargetRef.current = null;
        lastReportTime = 0;
      }
      if (glideBoost > 0) glideBoost = Math.max(0, glideBoost - dt * 1.4);

      if (waveSignalRef.current !== lastWaveCounter) {
        lastWaveCounter = waveSignalRef.current;
        waveTimer = 2.0;
      }
      if (waveTimer > 0) waveTimer = Math.max(0, waveTimer - dt);

      // Toggle outdoor vs house interior visibility
      const inHouse = Boolean(curSave.inHouse);
      world.outdoorGroup.visible = !inHouse;
      world.houseInteriorGroup.visible = inHouse;

      // Poll Gamepad controller
      const gp = pollGamepadRef.current();
      if (gp.vehiclePressed && !blockedRef.current) onToggleRideRef.current();

      // Movement input
      let inX = 0;
      let inZ = 0;
      if (!blockedRef.current) {
        if (keys.has('w') || keys.has('arrowup')) inZ -= 1;
        if (keys.has('s') || keys.has('arrowdown')) inZ += 1;
        if (keys.has('a') || keys.has('arrowleft')) inX -= 1;
        if (keys.has('d') || keys.has('arrowright')) inX += 1;
        if (keys.has('q')) {
          targetCamYaw += dt * 1.65;
          camYaw = targetCamYaw;
        }
        if (keys.has('e')) {
          targetCamYaw -= dt * 1.65;
          camYaw = targetCamYaw;
        }

        if (Math.abs(gp.moveX) > 0.05) inX += gp.moveX;
        if (Math.abs(gp.moveZ) > 0.05) inZ += gp.moveZ;
        if (Math.abs(gp.camX) > 0.05) {
          targetCamYaw -= gp.camX * dt * 2.1;
          camYaw = targetCamYaw;
        }

        if (Math.abs(joystickRef.current.x) > 0.05 || Math.abs(joystickRef.current.y) > 0.05) {
          inX += joystickRef.current.x;
          inZ += joystickRef.current.y;
        }
      }

      const mag = Math.hypot(inX, inZ);
      const isVehicleActive = !inHouse && isRidingRef.current && Boolean(curSave.equippedVehicleId) && Boolean(vehicleRef.current);
      const equippedAsset = curSave.equippedVehicleId ? getAssetById(curSave.equippedVehicleId) : undefined;
      const moveSpeed = isVehicleActive ? 8.2 * (equippedAsset?.speedBonus ?? 1.5) : 7.6;

      if (mag > 0.06) {
        const nx = inX / Math.max(1, mag);
        const nz = inZ / Math.max(1, mag);
        // Move relative to camera yaw
        const sinY = Math.sin(camYaw);
        const cosY = Math.cos(camYaw);
        const worldDX = nx * cosY + nz * sinY;
        const worldDZ = -nx * sinY + nz * cosY;

        const nextX = playerRoot.position.x + worldDX * moveSpeed * dt;
        const nextZ = playerRoot.position.z + worldDZ * moveSpeed * dt;

        if (inHouse) {
          playerRoot.position.x = THREE.MathUtils.clamp(nextX, -7.4, 7.4);
          playerRoot.position.z = THREE.MathUtils.clamp(nextZ, -3.9, 4.7);
        } else {
          let blocked = false;
          for (let i = 0; i < world.colliders.length; i++) {
            const c = world.colliders[i];
            if (nextX > c.minX && nextX < c.maxX && nextZ > c.minZ && nextZ < c.maxZ) {
              blocked = true;
              break;
            }
          }
          if (!blocked) {
            playerRoot.position.x = THREE.MathUtils.clamp(nextX, -56, 56);
            playerRoot.position.z = THREE.MathUtils.clamp(nextZ, -46, 46);
          }
        }

        const targetRot = Math.atan2(worldDX, worldDZ);
        let diff = targetRot - playerRotY;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        playerRotY += diff * Math.min(1, dt * 12);
        playerRoot.rotation.y = playerRotY;
      }

      // Animate player character & vehicle wheels
      if (playerRigRef.current) {
        const v = vehicleRef.current;
        if (isVehicleActive && v) {
          v.group.visible = true;
          playerRigRef.current.group.visible = !v.hideRider;
          playerRigRef.current.group.position.y = v.seatOffsetY;
          animateCharacterRig(playerRigRef.current, mag, elapsed, true, 0);
          if (mag > 0.06) {
            for (let i = 0; i < v.wheels.length; i++) {
              v.wheels[i].rotation.x += dt * 12;
            }
          }
        } else {
          if (v) v.group.visible = false;
          playerRigRef.current.group.visible = true;
          playerRigRef.current.group.position.y = 0;
          animateCharacterRig(playerRigRef.current, Math.min(1, mag), elapsed, false, waveTimer);
        }
      }

      // Animate Indonesian flag breeze
      world.flagMesh.rotation.y = Math.sin(elapsed * 2.8) * 0.14;

      // Animate partner NPCs subtly
      for (let i = 0; i < npcRigs.length; i++) {
        animateCharacterRig(npcRigs[i].rig, 0, elapsed + i * 1.3, false, 0);
      }

      // Sync remote multiplayer avatars smoothly
      const activeIds = new Set<string>();
      const remotes = remoteRef.current;
      for (let i = 0; i < remotes.length; i++) {
        const p = remotes[i];
        activeIds.add(p.uid);
        const rigKey = `${p.gender}-${p.skinColor}-${p.hairStyle}-${p.shirtColor}-${p.pantsColor}`;
        let entry = remoteRigs.get(p.uid);
        if (!entry || entry.key !== rigKey) {
          if (entry) {
            world.outdoorGroup.remove(entry.rig.group);
            entry.rig.dispose();
          }
          const rig = buildCharacterRig({
            gender: p.gender,
            skinColor: p.skinColor || '#c0875f',
            hairStyle: p.hairStyle || 'short',
            hairColor: p.hairColor || '#1d1b1b',
            outfitStyle: p.outfitStyle || 'batik',
            shirtColor: p.shirtColor || '#146b5c',
            pantsColor: p.pantsColor || '#272a2e',
            shoeColor: '#1b1d20',
          });
          rig.group.position.set(p.x, 0, p.z);
          world.outdoorGroup.add(rig.group);
          entry = { rig, key: rigKey, targetX: p.x, targetZ: p.z, targetRotY: p.rotY, player: p };
          remoteRigs.set(p.uid, entry);
        } else {
          entry.targetX = p.x;
          entry.targetZ = p.z;
          entry.targetRotY = p.rotY;
          entry.player = p;
        }
        entry.rig.group.visible = !p.inHouse;
        const dx = entry.targetX - entry.rig.group.position.x;
        const dz = entry.targetZ - entry.rig.group.position.z;
        const dist = Math.hypot(dx, dz);
        entry.rig.group.position.x = THREE.MathUtils.damp(entry.rig.group.position.x, entry.targetX, 6, dt);
        entry.rig.group.position.z = THREE.MathUtils.damp(entry.rig.group.position.z, entry.targetZ, 6, dt);
        entry.rig.group.rotation.y = entry.targetRotY;
        const greetActive = p.greeting && Date.now() - (p.greetingAt || 0) < 7000;
        animateCharacterRig(entry.rig, dist > 0.2 ? 0.8 : 0, elapsed + i, false, greetActive ? 1 : 0);
      }
      remoteRigs.forEach((val, uid) => {
        if (!activeIds.has(uid)) {
          world.outdoorGroup.remove(val.rig.group);
          val.rig.dispose();
          remoteRigs.delete(uid);
        }
      });

      // Dynamic Day/Night & Weather Lighting
      const t = curSave.timeOfDay; // 0..1
      const sunAngle = (t - 0.25) * Math.PI * 2;
      const elevation = Math.sin(sunAngle); // -1 night .. +1 noon
      const isRaining = curSave.weather === 'rain' && !inHouse;

      if (inHouse) {
        _tmpHorizon.set('#142522');
        scene.background = _tmpHorizon;
        (scene.fog as THREE.FogExp2).color.copy(_tmpHorizon);
        (scene.fog as THREE.FogExp2).density = 0.011;
        sun.intensity = 1.65;
        sun.color.set('#fff3db');
        sun.position.set(12, 22, 16);
        hemi.intensity = 1.2;
      } else {
        const dayFactor = THREE.MathUtils.smoothstep(elevation, -0.22, 0.28);
        const sunsetFactor = Math.max(0, 1 - Math.abs(elevation) * 4.2) * 0.78;
        _tmpZenith.copy(_zenithNight).lerp(_zenithDay, dayFactor).lerp(_zenithSunset, sunsetFactor);
        _tmpHorizon.copy(_horizonNight).lerp(_horizonDay, dayFactor).lerp(_horizonSunset, sunsetFactor);
        _tmpGround.set('#6d8c6a').multiplyScalar(0.3 + dayFactor * 0.7);
        if (isRaining) {
          _tmpZenith.lerp(_skyRain, 0.68);
          _tmpHorizon.lerp(_skyRain, 0.68);
        }

        world.skyUniforms.uZenith.value.copy(_tmpZenith);
        world.skyUniforms.uHorizon.value.copy(_tmpHorizon);
        world.skyUniforms.uGround.value.copy(_tmpGround);
        world.skyUniforms.uSunDir.value.set(Math.cos(sunAngle), Math.max(0.06, elevation), 0.35).normalize();
        world.skyUniforms.uSunGlow.value = isRaining ? 0.15 : Math.max(0.15, dayFactor + sunsetFactor * 0.6);

        scene.background = _tmpHorizon;
        (scene.fog as THREE.FogExp2).color.copy(_tmpHorizon);
        (scene.fog as THREE.FogExp2).density = isRaining ? 0.016 : 0.0068;

        sun.position.set(Math.cos(sunAngle) * 48, Math.max(10, Math.abs(elevation) * 52 + 8), 26);
        sun.intensity = (0.45 + dayFactor * 1.6) * (isRaining ? 0.52 : 1);
        sun.color.set(sunsetFactor > 0.28 ? '#ffc990' : dayFactor < 0.3 ? '#8aa9cc' : '#fff4d9');
        hemi.intensity = (0.48 + dayFactor * 0.62) * (isRaining ? 0.85 : 1);

        const nightGlow = 1 - dayFactor;
        for (let i = 0; i < world.streetLights.length; i++) {
          world.streetLights[i].intensity = nightGlow > 0.25 ? nightGlow * 18 : 0;
        }
        for (let i = 0; i < world.lampBulbMats.length; i++) {
          world.lampBulbMats[i].emissiveIntensity = nightGlow > 0.2 ? 1.5 : 0.16;
        }
      }

      // Rain animation
      world.rainSystem.visible = isRaining;
      if (isRaining) {
        const pos = world.rainPositions;
        for (let i = 0; i < pos.length; i += 6) {
          pos[i + 1] -= dt * 26;
          pos[i + 4] -= dt * 26;
          if (pos[i + 1] < 0) {
            const ry = 24 + Math.random() * 6;
            pos[i + 1] = ry;
            pos[i + 4] = ry - 1.15;
          }
        }
        world.rainSystem.geometry.attributes.position.needsUpdate = true;
      }

      // Animate clouds drift softly
      for (let i = 0; i < world.clouds.length; i++) {
        const c = world.clouds[i];
        c.position.x += dt * (0.45 + (i % 3) * 0.14);
        if (c.position.x > 70) c.position.x = -70;
      }

      // Camera smooth follow, Warung Life Sim sweeping transitions & cozy two-shot dialogue framing!
      const fPartner = focusPartnerRef.current && !inHouse ? npcRigs.find((n) => n.id === focusPartnerRef.current) : null;
      if (fPartner) {
        // Close romantic two-shot framing facing the selected partner in Taman Kota
        const midX = (playerRoot.position.x + fPartner.baseX) * 0.5;
        const midZ = (playerRoot.position.z + fPartner.baseZ) * 0.5;
        const pAngle = Math.atan2(fPartner.baseX - playerRoot.position.x, fPartner.baseZ - playerRoot.position.z) + Math.PI * 0.42;
        const dGoalX = midX + Math.sin(pAngle) * 4.4;
        const dGoalZ = midZ + Math.cos(pAngle) * 4.4;
        camPos.x = THREE.MathUtils.damp(camPos.x, dGoalX, 5.2, dt);
        camPos.y = THREE.MathUtils.damp(camPos.y, 1.95, 5.2, dt);
        camPos.z = THREE.MathUtils.damp(camPos.z, dGoalZ, 5.2, dt);
        camera.position.copy(camPos);
        camLook.set(midX, 1.48, midZ);
        camera.lookAt(camLook);
        // Make partner gently face the player during conversation
        fPartner.rig.group.rotation.y = Math.atan2(playerRoot.position.x - fPartner.baseX, playerRoot.position.z - fPartner.baseZ);
      } else {
        const dampRate = glideBoost > 0 ? 3.2 : 5.2;
        camYaw = THREE.MathUtils.damp(camYaw, targetCamYaw, dampRate, dt);
        camPitch = THREE.MathUtils.damp(camPitch, inHouse ? 0.62 : targetCamPitch, dampRate, dt);
        camDist = THREE.MathUtils.damp(camDist, inHouse ? 11.4 : isVehicleActive ? targetCamDist * 1.2 : targetCamDist, dampRate, dt);

        const goalX = playerRoot.position.x + Math.sin(camYaw) * Math.cos(camPitch) * camDist;
        const goalY = playerRoot.position.y + Math.sin(camPitch) * camDist + (inHouse ? 2.1 : 1.75);
        const goalZ = playerRoot.position.z + Math.cos(camYaw) * Math.cos(camPitch) * camDist;

        camPos.x = THREE.MathUtils.damp(camPos.x, goalX, dampRate + 1.2, dt);
        camPos.y = THREE.MathUtils.damp(camPos.y, goalY, dampRate + 1.2, dt);
        camPos.z = THREE.MathUtils.damp(camPos.z, goalZ, dampRate + 1.2, dt);
        camera.position.copy(camPos);

        // Slight look-ahead opposite camera gives natural street-level perspective of buildings ahead
        const lookAhead = inHouse ? 0 : 1.15;
        camLook.set(
          playerRoot.position.x - Math.sin(camYaw) * lookAhead,
          playerRoot.position.y + (inHouse ? 1.1 : 1.6),
          playerRoot.position.z - Math.cos(camYaw) * lookAhead
        );
        camera.lookAt(camLook);
      }

      // Proximity interaction detection
      const zone: ZoneMode = inHouse ? 'house' : 'outdoor';
      let nearest: InteractionSpot | null = null;
      let bestDist = Infinity;
      for (let i = 0; i < WORLD_SPOTS.length; i++) {
        const s = WORLD_SPOTS[i];
        if (s.zone !== zone) continue;
        const dd = Math.hypot(playerRoot.position.x - s.x, playerRoot.position.z - s.z);
        if (dd <= s.radius && dd < bestDist) {
          bestDist = dd;
          nearest = s;
        }
      }
      if ((nearest?.id ?? null) !== lastNearestId) {
        lastNearestId = nearest?.id ?? null;
        onNearbyRef.current(nearest);
      }

      // Check interact trigger (keyboard / touch / gamepad A)
      if (interactSignalRef.current !== lastInteractCounter || gp.interactPressed) {
        lastInteractCounter = interactSignalRef.current;
        if (nearest && !blockedRef.current) {
          onInteractRef.current(nearest);
        }
      }

      // Throttled position report (~5x/sec max)
      if (elapsed - lastReportTime > 0.2) {
        lastReportTime = elapsed;
        onMoveRef.current(playerRoot.position.x, playerRoot.position.z, playerRotY);
      }

      // Project crisp DOM name tags (~15 Hz to keep React ultra light)
      if (elapsed - lastTagUpdateTime > 0.08) {
        lastTagUpdateTime = elapsed;
        const w = renderer.domElement.clientWidth;
        const h = renderer.domElement.clientHeight;
        const tags: NameTag[] = [];

        const pushTag = (id: string, label: string, wx: number, wy: number, wz: number, sub?: string, greeting?: string, isPartner?: boolean) => {
          _v3.set(wx, wy, wz).project(camera);
          const visible = _v3.z < 1 && _v3.x > -1.05 && _v3.x < 1.05 && _v3.y > -1.05 && _v3.y < 1.05;
          if (!visible) return;
          tags.push({
            id,
            label,
            sub,
            greeting,
            x: (_v3.x * 0.5 + 0.5) * w,
            y: (-_v3.y * 0.5 + 0.5) * h,
            visible,
            isPartner,
          });
        };

        if (!inHouse) {
          npcRigs.forEach((n) => {
            if (Math.hypot(n.baseX - playerRoot.position.x, n.baseZ - playerRoot.position.z) < 26) {
              pushTag(n.id, n.name, n.baseX, 2.5, n.baseZ, 'Taman Kota', undefined, true);
            }
          });
          remoteRigs.forEach((entry) => {
            if (!entry.player.inHouse) {
              const greet = entry.player.greeting && Date.now() - (entry.player.greetingAt || 0) < 7000 ? entry.player.greeting : undefined;
              pushTag(entry.player.uid, entry.player.playerName, entry.rig.group.position.x, 2.55, entry.rig.group.position.z, entry.player.jobTitle, greet);
            }
          });
        }
        setNameTags(tags);
      }

      renderer.render(scene, camera);
      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      renderer.domElement.removeEventListener('pointerdown', onPtrDown);
      window.removeEventListener('pointermove', onPtrMove);
      window.removeEventListener('pointerup', onPtrUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', handleContextRestored);
      npcRigs.forEach((n) => n.rig.dispose());
      remoteRigs.forEach((r) => r.rig.dispose());
      playerRigRef.current?.dispose();
      vehicleRef.current?.dispose();
      world.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
    };
  }, []);

  // Rebuild player house whenever houseLevel or ownedAssets changes
  const houseKey = `${save.houseLevel}-${save.ownedAssets.join(',')}`;
  useEffect(() => {
    if (!worldRef.current || prevHouseKeyRef.current === houseKey) return;
    prevHouseKeyRef.current = houseKey;
    worldRef.current.rebuildPlayerHouse(save.houseLevel, save.ownedAssets);
  }, [houseKey, save.houseLevel, save.ownedAssets]);

  // Rebuild player character mesh whenever appearance changes
  const appKey = JSON.stringify(save.appearance);
  useEffect(() => {
    if (!playerRootRef.current || prevAppearanceKeyRef.current === appKey) return;
    prevAppearanceKeyRef.current = appKey;
    if (playerRigRef.current) {
      playerRootRef.current.remove(playerRigRef.current.group);
      playerRigRef.current.dispose();
    }
    const rig = buildCharacterRig(save.appearance);
    playerRootRef.current.add(rig.group);
    playerRigRef.current = rig;
  }, [appKey, save.appearance]);

  // Rebuild equipped vehicle mesh when vehicle changes
  const vehKey = save.equippedVehicleId || '';
  useEffect(() => {
    if (!playerRootRef.current || prevVehicleKeyRef.current === vehKey) return;
    prevVehicleKeyRef.current = vehKey;
    if (vehicleRef.current) {
      playerRootRef.current.remove(vehicleRef.current.group);
      vehicleRef.current.dispose();
      vehicleRef.current = null;
    }
    if (vehKey) {
      const v = buildVehicleMesh(vehKey);
      v.group.visible = isRidingRef.current && !saveRef.current.inHouse;
      playerRootRef.current.add(v.group);
      vehicleRef.current = v;
    }
  }, [vehKey]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#0a221e]">
      <div ref={mountRef} className="h-full w-full" />

      {/* Crisp DOM projected name tags & greetings */}
      <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden">
        {nameTags.map((t) => (
          <div
            key={t.id}
            style={{ transform: `translate(${t.x}px, ${t.y}px) translate(-50%, -100%)` }}
            className="absolute left-0 top-0 flex flex-col items-center gap-0.5 text-center"
          >
            {t.greeting && (
              <div className="mb-1 max-w-[160px] rounded-xl border border-[#f2b84b]/60 bg-[#092420]/95 px-2.5 py-1 text-[11px] font-medium text-[#f7f4ec] shadow">
                {t.greeting}
              </div>
            )}
            <div
              className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold shadow whitespace-nowrap ${
                t.isPartner
                  ? 'border border-rose-300/40 bg-[#401523]/88 text-rose-100'
                  : 'border border-[#f2b84b]/35 bg-[#092420]/88 text-[#f7f4ec]'
              }`}
            >
              {t.label}
            </div>
            {t.sub && <span className="text-[10px] font-medium text-[#e9f0ee] drop-shadow">{t.sub}</span>}
          </div>
        ))}
      </div>

      {webglLost && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#081d1a]/95 p-6 text-center">
          <div className="hud-surface max-w-sm rounded-2xl p-6">
            <h3 className="font-display text-lg font-bold text-[#f2b84b]">Koneksi Grafis 3D Terputus</h3>
            <p className="mt-2 text-xs text-[#cbd6d3]">Memulihkan tampilan WebGL. Jika tidak kembali, muat ulang halaman.</p>
          </div>
        </div>
      )}
    </div>
  );
};
