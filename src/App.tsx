import { useCallback, useEffect, useRef, useState } from 'react';
import { type User } from 'firebase/auth';
import { CharacterCreator } from './components/CharacterCreator';
import { ErrorBoundary } from './components/ErrorBoundary';
import { GameCanvasIso } from './components/GameCanvasIso';
import { GameHUD } from './components/GameHUD';
import { GameModals } from './components/GameModals';
import { HomeScreen } from './components/HomeScreen';
import { OfflineIndicator } from './components/PWAInstallButton';
import { SleepModal } from './components/SleepModal';
import { WorkMiniGame } from './components/WorkMiniGame';
import { gameAudio } from './game/audio';
import {
  ASSETS_CATALOG,
  BUSINESSES,
  calculateDailyPassiveIncome,
  calculateNetWorth,
  createNewPlayerSave,
  educationRank,
  formatRupiah,
  GAME_DAY_DURATION_SECONDS,
  getAssetById,
  getEffectiveWorkSchedule,
  getHouseTier,
  getJobById,
  getWeekdayName,
  HOUSE_TIERS,
  JOBS,
  PARTNERS,
  STORY_MISSIONS,
  type DialogueChoice,
  type TeleportLocation,
} from './game/data';
import { ISO_SCENES, mapTeleportIdToScene, resolveSceneId, type Point2D } from './game/scenesIso';
import {
  fetchLeaderboard,
  loadPlayerSave,
  loginWithGoogle,
  logoutGoogle,
  pushPresence,
  savePlayerData,
  subscribeAuth,
  subscribePresence,
  testConnection,
} from './game/firebase';
import {
  ActiveModal,
  CharacterAppearance,
  EducationLevel,
  InteractionSpot,
  LeaderboardEntry,
  PlayerSaveData,
  PresencePlayer,
  SceneId,
  ShiftPreset,
} from './game/types';
import { useGamepadConnection } from './game/useGamepad';

type ScreenState = 'booting' | 'home' | 'character_create' | 'playing';

function GameApp() {
  const [screen, setScreen] = useState<ScreenState>('booting');
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [save, setSave] = useState<PlayerSaveData | null>(null);
  const saveRef = useRef<PlayerSaveData | null>(null);
  saveRef.current = save;

  const [activeScene, setActiveScene] = useState<SceneId>('desa');
  const activeSceneRef = useRef<SceneId>('desa');
  activeSceneRef.current = activeScene;

  const [modal, setModal] = useState<ActiveModal>(null);
  const [miniGameWeekend, setMiniGameWeekend] = useState(false);
  const [activePartnerId, setActivePartnerId] = useState<string | null>(null);
  const [foodVenue, setFoodVenue] = useState<'warteg' | 'cafe'>('warteg');
  const [nearbySpot, setNearbySpot] = useState<InteractionSpot | null>(null);
  const [muted, setMuted] = useState(false);
  const [sleepOpen, setSleepOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [transitionInfo, setTransitionInfo] = useState<{ label: string; active: boolean; isInterior: boolean } | null>(null);

  const [remotePlayers, setRemotePlayers] = useState<PresencePlayer[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);

  const joystickRef = useRef({ x: 0, y: 0 });
  const interactSignalRef = useRef(0);
  const waveSignalRef = useRef(0);
  const spawnSignalRef = useRef<{ sceneId: SceneId; spawn: Point2D } | null>(null);
  const lastPosRef = useRef({ x: 0.5, z: 0.53, rotY: 1 });
  const lastPresenceSentRef = useRef({ time: 0, x: -999, z: -999 });
  const saveDebounceRef = useRef<number | null>(null);
  const greetingRef = useRef({ text: '', at: 0 });
  const toastTimerRef = useRef<number | null>(null);
  const transitionTimersRef = useRef<number[]>([]);

  const { connectedName, pollGamepad } = useGamepadConnection();

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3800);
  }, []);

  const persistSceneLocal = useCallback((uid: string, sceneId: SceneId) => {
    try {
      window.localStorage.setItem(`calon_ceo_scene_${uid}`, sceneId);
    } catch {
      // Ignore storage quota issues
    }
  }, []);

  const readSceneLocal = useCallback((uid: string): SceneId | undefined => {
    try {
      const val = window.localStorage.getItem(`calon_ceo_scene_${uid}`) as SceneId | null;
      if (val && ISO_SCENES[val]) return val;
    } catch {
      // Ignore storage issues
    }
    return undefined;
  }, []);

  const scheduleCloudSave = useCallback((data: PlayerSaveData, immediate = false) => {
    if (saveDebounceRef.current) clearTimeout(saveDebounceRef.current);
    const run = () => {
      void savePlayerData(data, false);
    };
    if (immediate) run();
    else saveDebounceRef.current = window.setTimeout(run, 1800);
  }, []);

  const commitSave = useCallback(
    (updater: (prev: PlayerSaveData) => PlayerSaveData, immediateCloud = false) => {
      setSave((prev) => {
        if (!prev) return prev;
        const next = updater(prev);
        scheduleCloudSave(next, immediateCloud);
        return next;
      });
    },
    [scheduleCloudSave]
  );

  const handleSwitchScene = useCallback(
    (targetScene: SceneId, spawnPt?: Point2D) => {
      const cur = saveRef.current;
      const meta = ISO_SCENES[targetScene];
      const nextSpawn = spawnPt ? { ...spawnPt } : { ...meta.defaultSpawn };
      const enteringInterior = true;
      transitionTimersRef.current.forEach((id) => clearTimeout(id));
      transitionTimersRef.current = [];

      gameAudio.playDoor();
      setTransitionInfo({ label: meta.label, active: true, isInterior: enteringInterior });

      const applySwitch = () => {
        setActiveScene(targetScene);
        spawnSignalRef.current = { sceneId: targetScene, spawn: nextSpawn };
        lastPosRef.current = { x: nextSpawn.x, z: nextSpawn.y, rotY: 1 };
        if (cur) {
          persistSceneLocal(cur.uid, targetScene);
          commitSave(
            (p) => ({
              ...p,
              inHouse: targetScene === 'house',
              posX: nextSpawn.x,
              posZ: nextSpawn.y,
            }),
            targetScene === 'house'
          );
        }
      };

      const t1 = window.setTimeout(applySwitch, 180);
      const t2 = window.setTimeout(() => {
        setTransitionInfo((prev) => (prev ? { ...prev, active: false } : null));
      }, 420);
      const t3 = window.setTimeout(() => {
        setTransitionInfo(null);
      }, 720);
      transitionTimersRef.current = [t1, t2, t3];
    },
    [commitSave, persistSceneLocal]
  );

  // Startup connection check & auth listener
  useEffect(() => {
    void testConnection();
    const unsub = subscribeAuth(async (u) => {
      setUser(u);
      if (!u) {
        setSave(null);
        setScreen('home');
        return;
      }
      try {
        const existing = await loadPlayerSave(u.uid);
        if (existing) {
          const savedScene = readSceneLocal(u.uid);
          const resolved = resolveSceneId(existing.inHouse, savedScene);
          const initSpawn =
            existing.posX >= 0.05 && existing.posX <= 0.95 && existing.posZ >= 0.1 && existing.posZ <= 0.95
              ? { x: existing.posX, y: existing.posZ }
              : { ...ISO_SCENES[resolved].defaultSpawn };
          setSave(existing);
          setActiveScene(resolved);
          spawnSignalRef.current = { sceneId: resolved, spawn: initSpawn };
          lastPosRef.current = { x: initSpawn.x, z: initSpawn.y, rotY: 1 };
          gameAudio.setWeatherRain(existing.weather === 'rain');
          setScreen('playing');
          if (existing.lifePath === 'undecided') {
            setModal('choice_path');
          }
        } else {
          setScreen('character_create');
        }
      } catch (err) {
        console.warn('Failed to load save, opening creator:', err);
        setScreen('character_create');
      }
    });
    return () => {
      unsub();
      if (saveDebounceRef.current) clearTimeout(saveDebounceRef.current);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      transitionTimersRef.current.forEach((id) => clearTimeout(id));
      gameAudio.dispose();
    };
  }, []);

  // Subscribe multiplayer presence while playing
  useEffect(() => {
    if (screen !== 'playing' || !user) return;
    const unsub = subscribePresence(user.uid, (players) => {
      setRemotePlayers(players);
    });
    return unsub;
  }, [screen, user]);

  // Global keyboard shortcuts (H toggle HUD, M map, I inventory, L ranking, Escape menu/close)
  useEffect(() => {
    if (screen !== 'playing') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const k = e.key.toLowerCase();
      if (k === 'escape') {
        setModal((m) => (m === null ? 'game_menu' : null));
      } else if (k === 'm') setModal((m) => (m === 'map' ? null : 'map'));
      else if (k === 'i') setModal((m) => (m === 'inventory' ? null : 'inventory'));
      else if (k === 'l') {
        setModal((m) => {
          if (m === 'leaderboard') return null;
          void refreshLeaderboard();
          return 'leaderboard';
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen]);

  // In-game time clock (1 game day = 720 real seconds / 12 minutes), weather cycle, needs decay, work reminder/late check, daily income
  useEffect(() => {
    if (screen !== 'playing' || modal === 'game_menu' || modal === 'settings') return;
    const interval = window.setInterval(() => {
      setSave((prev) => {
        if (!prev) return prev;
        const deltaDays = 1 / GAME_DAY_DURATION_SECONDS;
        let nextTime = prev.timeOfDay + deltaDays;
        let nextDay = prev.day;
        let nextWeather = prev.weather;
        let nextCash = prev.cash;
        let nextTotalEarned = prev.totalEarned;
        let nextAttendance = prev.attendanceStatus || 'pending';
        let nextRemindedDay = prev.remindedDay || 0;
        let alertToast: string | null = null;
        let playChime = false;
        let playLateWarn = false;

        // Slight chance to shift weather between Cerah & Hujan
        if (Math.random() < 0.003) {
          nextWeather = prev.weather === 'sunny' ? 'rain' : 'sunny';
          gameAudio.setWeatherRain(nextWeather === 'rain');
          alertToast = nextWeather === 'rain' ? 'Cuaca berubah menjadi Hujan.' : 'Cuaca kembali Cerah!';
        }

        const job = getJobById(prev.currentJobId);

        // Day rollover -> passive income, family upkeep & reset daily attendance!
        if (nextTime >= 1) {
          nextTime -= 1;
          nextDay += 1;
          const nextSched = getEffectiveWorkSchedule(job, prev.shiftPreset || 'pagi', nextDay);
          nextAttendance = nextSched.isWorkDay ? 'pending' : 'holiday';
          nextRemindedDay = 0;

          const income = calculateDailyPassiveIncome(prev);
          const familyCost = prev.family.isMarried ? 180_000 + prev.family.childrenCount * 150_000 : 0;
          const net = income - familyCost;
          nextCash = Math.max(0, prev.cash + net);
          if (income > 0) nextTotalEarned += income;

          const wd = getWeekdayName(nextDay);
          if (income > 0 || familyCost > 0) {
            alertToast = `${wd}, Hari ${nextDay}: Usaha +${formatRupiah(income)}${familyCost > 0 ? ` · Keluarga -${formatRupiah(familyCost)}` : ''}`;
          } else {
            alertToast = !nextSched.isWorkDay
              ? `Selamat pagi! ${wd} libur — kerja sampingan dibuka!`
              : `Selamat pagi! ${wd}, Hari ke-${nextDay} dimulai.`;
          }
          scheduleCloudSave(
            {
              ...prev,
              day: nextDay,
              timeOfDay: nextTime,
              weather: nextWeather,
              cash: nextCash,
              totalEarned: nextTotalEarned,
              attendanceStatus: nextAttendance,
              remindedDay: nextRemindedDay,
            },
            true
          );
        }

        // Work reminder (1 hour before shift) & 15-minute late cutoff
        const curSched = getEffectiveWorkSchedule(job, prev.shiftPreset || 'pagi', nextDay);
        const curHour = nextTime * 24;
        if (curSched.isWorkDay && nextAttendance === 'pending') {
          if (curHour >= curSched.startHour - 1 && curHour < curSched.startHour + 0.25 && nextRemindedDay !== nextDay) {
            nextRemindedDay = nextDay;
            playChime = true;
            alertToast = `Pengingat! Jam kerja ${job.title} mulai pukul ${String(curSched.startHour).padStart(2, '0')}:00. Segera ke kantor!`;
          } else if (curHour > curSched.startHour + 0.25) {
            nextAttendance = 'absent';
            playLateWarn = true;
            alertToast = `Terlambat lewat 15 menit! Kamu dianggap bolos kerja hari ini.`;
          }
        }

        // Much slower, relaxed needs decay so players enjoy exploring & working
        const rainMoodPenalty = nextWeather === 'rain' && !prev.inHouse && !prev.equippedVehicleId ? 0.025 : 0;
        const needs = {
          energy: Math.max(5, prev.needs.energy - 0.022),
          hunger: Math.max(5, prev.needs.hunger - 0.026),
          thirst: Math.max(5, prev.needs.thirst - 0.032),
          hygiene: Math.max(5, prev.needs.hygiene - 0.018),
          mood: Math.max(5, prev.needs.mood - (0.015 + rainMoodPenalty)),
        };

        if (playChime) gameAudio.playLevelUp();
        if (playLateWarn) gameAudio.playError();
        if (alertToast) {
          window.setTimeout(() => showToast(alertToast!), 0);
        }

        return {
          ...prev,
          day: nextDay,
          timeOfDay: nextTime,
          weather: nextWeather,
          cash: nextCash,
          totalEarned: nextTotalEarned,
          attendanceStatus: nextAttendance,
          remindedDay: nextRemindedDay,
          needs,
        };
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [screen, modal, scheduleCloudSave, showToast]);

  const handleLoginGoogle = async () => {
    gameAudio.unlock();
    setAuthLoading(true);
    setAuthError(null);
    try {
      await loginWithGoogle();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal masuk dengan Google.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('Login Google dibatalkan atau gagal. Silakan coba lagi.');
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleCreateCharacter = async (name: string, appearance: CharacterAppearance) => {
    if (!user) return;
    gameAudio.unlock();
    gameAudio.playLevelUp();
    const initSpawn = { ...ISO_SCENES.desa.defaultSpawn };
    const newSave = {
      ...createNewPlayerSave(user.uid, name, appearance),
      inHouse: false,
      posX: initSpawn.x,
      posZ: initSpawn.y,
    };
    setSave(newSave);
    setActiveScene('desa');
    persistSceneLocal(user.uid, 'desa');
    spawnSignalRef.current = { sceneId: 'desa', spawn: initSpawn };
    lastPosRef.current = { x: initSpawn.x, z: initSpawn.y, rotY: 1 };
    setScreen('playing');
    setModal('choice_path');
    await savePlayerData(newSave, true);
    void pushPresence(newSave, initSpawn.x, 0, initSpawn.y, 1, 'Halo semua!', Date.now());
  };

  const refreshLeaderboard = useCallback(async () => {
    setLeaderboardLoading(true);
    try {
      if (saveRef.current) {
        await savePlayerData(saveRef.current, false);
      }
      const rows = await fetchLeaderboard(25);
      setLeaderboard(rows);
    } catch (err) {
      console.warn('Leaderboard load error:', err);
    } finally {
      setLeaderboardLoading(false);
    }
  }, []);

  const handleToggleMute = () => {
    gameAudio.unlock();
    setMuted((m) => {
      const next = !m;
      gameAudio.setMuted(next);
      return next;
    });
  };

  const handlePlayerMove = useCallback((x: number, y: number, facing: number) => {
    lastPosRef.current = { x, z: y, rotY: facing };
    const cur = saveRef.current;
    if (!cur || document.hidden) return;
    const now = Date.now();
    const moved = Math.hypot(x - lastPresenceSentRef.current.x, y - lastPresenceSentRef.current.z);
    if (now - lastPresenceSentRef.current.time > 3000 && moved > 0.04) {
      lastPresenceSentRef.current = { time: now, x, z: y };
      void pushPresence(cur, x, 0, y, facing, greetingRef.current.text, greetingRef.current.at);
    }
  }, []);

  const handleTriggerInteract = useCallback(
    (spot: InteractionSpot) => {
      const cur = saveRef.current;
      if (!cur) return;
      gameAudio.unlock();
      gameAudio.playClick();

      switch (spot.type) {
        case 'house_enter':
          handleSwitchScene('house', { x: 0.23, y: 0.61 });
          break;
        case 'house_exit':
          handleSwitchScene('desa', { x: 0.52, y: 0.54 });
          break;
        case 'house_bed':
          setSleepOpen(true);
          break;
        case 'house_eat':
          gameAudio.playEat();
          commitSave((p) => ({
            ...p,
            needs: {
              ...p.needs,
              hunger: Math.min(100, p.needs.hunger + 48),
              energy: Math.min(100, p.needs.energy + 12),
              mood: Math.min(100, p.needs.mood + 8),
            },
          }));
          showToast('Makan nasi goreng rumahan! Lapar berkurang.');
          break;
        case 'house_drink':
          gameAudio.playEat();
          commitSave((p) => ({
            ...p,
            needs: {
              ...p.needs,
              thirst: Math.min(100, p.needs.thirst + 58),
              energy: Math.min(100, p.needs.energy + 6),
            },
          }));
          showToast('Minum air segar dari dispenser.');
          break;
        case 'house_shower':
          gameAudio.playShower();
          commitSave((p) => ({
            ...p,
            needs: {
              ...p.needs,
              hygiene: 100,
              mood: Math.min(100, p.needs.mood + 12),
              energy: Math.min(100, p.needs.energy + 8),
            },
          }));
          showToast('Mandi selesai! Badan kembali segar.');
          break;
        case 'house_tv': {
          const bonus = cur.ownedAssets.includes('home_theater') ? 32 : cur.ownedAssets.includes('konsol_game') ? 26 : 16;
          commitSave((p) => ({
            ...p,
            needs: { ...p.needs, mood: Math.min(100, p.needs.mood + bonus) },
          }));
          showToast(`Santai di ruang tamu! +${bonus} Mood.`);
          break;
        }
        case 'house_wardrobe':
        case 'boutique':
          setModal('wardrobe');
          break;
        case 'house_upgrade':
          setModal('house_upgrade');
          break;
        case 'campus':
          setModal('campus');
          break;
        case 'office':
          setModal('office');
          break;
        case 'business_hub':
          setModal('business');
          break;
        case 'dealer':
          setModal('shop');
          break;
        case 'warteg':
          setFoodVenue('warteg');
          setModal('food_store');
          break;
        case 'cafe':
          setFoodVenue('cafe');
          setModal('food_store');
          break;
        case 'park_partner':
          if (spot.partnerId) setActivePartnerId(spot.partnerId);
          setModal('partner');
          break;
        case 'mosque':
          commitSave((p) => ({
            ...p,
            needs: { ...p.needs, mood: Math.min(100, p.needs.mood + 28) },
          }));
          gameAudio.playLevelUp();
          showToast('Hati lebih tenang dan semangat baru! +28 Mood.');
          break;
        default:
          break;
      }
    },
    [commitSave, handleSwitchScene, showToast]
  );

  // Actions from Modals
  const handleChoosePath = (path: 'kuliah' | 'kerja') => {
    gameAudio.playLevelUp();
    commitSave((p) => ({ ...p, lifePath: path }), true);
    setModal(null);
    if (path === 'kuliah') {
      handleSwitchScene('kampus_taman', { x: 0.29, y: 0.34 });
      showToast('Menuju Universitas Nusantara untuk memulai kuliah!');
    } else {
      handleSwitchScene('kota', { x: 0.26, y: 0.34 });
      showToast('Menuju Menara CEO untuk mulai bekerja!');
    }
  };

  const handleStudyClass = (cost: number, progressGain: number) => {
    if (!save) return;
    if (save.cash < cost) {
      gameAudio.playError();
      showToast('Saldo Rupiah belum cukup untuk biaya kelas.');
      return;
    }
    if (save.needs.energy < 20) {
      gameAudio.playError();
      showToast('Energi terlalu rendah! Istirahat dulu di rumah.');
      return;
    }
    const nextProg = save.studyProgress + progressGain;
    let nextEdu: EducationLevel = save.education;
    let finalProg = nextProg;
    let graduated = false;
    if (nextProg >= 100) {
      graduated = true;
      finalProg = 0;
      if (save.education === 'SMA/SMK') nextEdu = 'D3';
      else if (save.education === 'D3') nextEdu = 'S1';
      else if (save.education === 'S1') nextEdu = 'S2';
    }
    if (graduated) gameAudio.playLevelUp();
    else gameAudio.playClick();

    commitSave(
      (p) => ({
        ...p,
        cash: p.cash - cost,
        education: nextEdu,
        studyProgress: nextEdu === 'S2' ? 100 : finalProg,
        needs: {
          ...p.needs,
          energy: Math.max(5, p.needs.energy - (progressGain > 25 ? 28 : 18)),
          hunger: Math.max(5, p.needs.hunger - 12),
          thirst: Math.max(5, p.needs.thirst - 12),
        },
      }),
      true
    );
    showToast(graduated ? `Selamat! Kamu lulus dengan gelar ${nextEdu}!` : `Kelas selesai! +${progressGain}% progres SKS.`);
  };

  const handleStartWorkMiniGame = (isWeekendSideJob: boolean) => {
    if (!save) return;
    const job = getJobById(save.currentJobId);
    const sched = getEffectiveWorkSchedule(job, save.shiftPreset || 'pagi', save.day);
    if (save.needs.energy < job.energyCost) {
      gameAudio.playError();
      showToast('Energi tidak cukup untuk bekerja. Tidur atau minum kopi dulu!');
      return;
    }
    if (!isWeekendSideJob && sched.isWorkDay && save.attendanceStatus === 'absent') {
      gameAudio.playError();
      showToast('Kamu sudah dianggap bolos hari ini (telat lewat 15 menit).');
      return;
    }
    setMiniGameWeekend(isWeekendSideJob);
    setModal('work_minigame');
  };

  const handleCompleteWorkMiniGame = (scoreRatio: number, label: string) => {
    if (!save) return;
    const job = getJobById(save.currentJobId);
    const sched = getEffectiveWorkSchedule(job, save.shiftPreset || 'pagi', save.day);
    const spouseBonus = save.family.isMarried ? 1.15 : 1;
    const assetBonus = save.ownedAssets.includes('laptop_kerja') ? 1.1 : 1;
    const perfBonus = 1 + Math.max(0, Math.min(1, scoreRatio)) * 0.35;
    const basePay = miniGameWeekend ? Math.round(job.payPerShift * 0.65) : job.payPerShift;
    const payout = Math.round(basePay * spouseBonus * assetBonus * perfBonus);

    const curHour = Math.floor((((save.timeOfDay % 1) + 1) % 1) * 24);
    const endHour = miniGameWeekend
      ? Math.min(20, Math.max(12, curHour + 3))
      : sched.endHour;
    const endTimeOfDay = ((endHour % 24) + 24) % 24 / 24;
    const endClockStr = `${String(endHour % 24).padStart(2, '0')}:00`;

    gameAudio.playCash();
    commitSave(
      (p) => ({
        ...p,
        cash: p.cash + payout,
        totalEarned: p.totalEarned + payout,
        shiftsCompleted: p.shiftsCompleted + 1,
        attendanceStatus: 'present',
        timeOfDay: endTimeOfDay,
        needs: {
          ...p.needs,
          energy: Math.max(5, p.needs.energy - job.energyCost),
          hunger: Math.max(5, p.needs.hunger - job.hungerCost),
          thirst: Math.max(5, p.needs.thirst - job.thirstCost),
          hygiene: Math.max(5, p.needs.hygiene - job.hygieneCost),
        },
      }),
      true
    );
    setModal(null);
    showToast(`${label} (selesai ${endClockStr})! Upah +${formatRupiah(payout)}`);
  };

  const handleChangeShiftPreset = (preset: ShiftPreset) => {
    gameAudio.playClick();
    commitSave((p) => {
      const job = getJobById(p.currentJobId);
      const sched = getEffectiveWorkSchedule(job, preset, p.day);
      return {
        ...p,
        shiftPreset: preset,
        attendanceStatus: p.attendanceStatus === 'present' ? 'present' : sched.isWorkDay ? 'pending' : 'holiday',
        remindedDay: 0,
      };
    }, true);
    showToast(`Jadwal shift diperbarui ke mode ${preset === 'pagi' ? 'Pagi' : preset === 'siang' ? 'Siang' : 'Akhir Pekan'}.`);
  };

  const handleApplyJob = (jobId: string) => {
    if (!save) return;
    const job = JOBS.find((j) => j.id === jobId);
    if (!job) return;
    if (educationRank(save.education) < educationRank(job.educationReq) || save.shiftsCompleted < job.minShiftsCompleted) {
      gameAudio.playError();
      showToast('Belum memenuhi syarat pendidikan atau pengalaman.');
      return;
    }
    gameAudio.playLevelUp();
    commitSave((p) => ({ ...p, currentJobId: job.id }), true);
    showToast(`Selamat! Jabatan baru: ${job.title}`);
  };

  const handleUpgradeHouse = () => {
    if (!save) return;
    const next = HOUSE_TIERS.find((h) => h.level === save.houseLevel + 1);
    if (!next) return;
    if (save.cash < next.upgradeCost) {
      gameAudio.playError();
      showToast(`Butuh ${formatRupiah(next.upgradeCost)} untuk upgrade.`);
      return;
    }
    gameAudio.playLevelUp();
    commitSave(
      (p) => ({
        ...p,
        cash: p.cash - next.upgradeCost,
        houseLevel: next.level,
        needs: { ...p.needs, mood: Math.min(100, p.needs.mood + 25) },
      }),
      true
    );
    showToast(`Rumah berhasil di-upgrade ke ${next.name}!`);
  };

  const handleBuyAsset = (assetId: string) => {
    if (!save) return;
    const item = ASSETS_CATALOG.find((a) => a.id === assetId);
    if (!item || save.ownedAssets.includes(assetId)) return;
    if (save.cash < item.price) {
      gameAudio.playError();
      showToast('Saldo Rupiah tidak cukup.');
      return;
    }
    gameAudio.playCash();
    commitSave(
      (p) => ({
        ...p,
        cash: p.cash - item.price,
        ownedAssets: [...p.ownedAssets, item.id],
        equippedVehicleId: item.category === 'kendaraan' ? item.id : p.equippedVehicleId,
        needs: { ...p.needs, mood: Math.min(100, p.needs.mood + item.moodBonus) },
      }),
      true
    );
    showToast(`${item.name} berhasil dibeli & disimpan!`);
  };

  const handleBuyBusiness = (bizId: string) => {
    if (!save) return;
    const biz = BUSINESSES.find((b) => b.id === bizId);
    if (!biz || save.ownedBusinesses.includes(bizId)) return;
    if (save.cash < biz.price) {
      gameAudio.playError();
      showToast('Modal Rupiah belum mencukupi.');
      return;
    }
    gameAudio.playLevelUp();
    commitSave(
      (p) => ({
        ...p,
        cash: p.cash - biz.price,
        ownedBusinesses: [...p.ownedBusinesses, biz.id],
      }),
      true
    );
    showToast(`Usaha ${biz.name} resmi beroperasi! +${formatRupiah(biz.dailyIncome)}/hari`);
  };

  const handleBuyFood = (name: string, cost: number, hunger: number, thirst: number, energy: number, mood: number) => {
    if (!save) return;
    if (save.cash < cost) {
      gameAudio.playError();
      showToast('Uang tunai tidak cukup.');
      return;
    }
    gameAudio.playEat();
    commitSave((p) => ({
      ...p,
      cash: p.cash - cost,
      needs: {
        ...p.needs,
        hunger: Math.min(100, p.needs.hunger + hunger),
        thirst: Math.min(100, p.needs.thirst + thirst),
        energy: Math.min(100, p.needs.energy + energy),
        mood: Math.min(100, p.needs.mood + mood),
      },
    }));
    showToast(`Menikmati ${name}!`);
  };

  const handlePartnerAction = (
    partnerId: string,
    action: 'select' | 'talk' | 'gift' | 'marry' | 'child' | 'family_dinner'
  ) => {
    if (!save) return;
    const partner = PARTNERS.find((p) => p.id === partnerId);
    if (!partner) return;
    setActivePartnerId(partnerId);

    if (action === 'select') {
      gameAudio.playClick();
      return;
    }

    if (action === 'talk') {
      gameAudio.playClick();
      commitSave((p) => {
        const same = p.family.partnerId === partner.id;
        return {
          ...p,
          family: {
            ...p.family,
            partnerId: partner.id,
            partnerName: partner.name,
            affection: Math.min(100, (same ? p.family.affection : 0) + 12),
            familyMood: Math.min(100, p.family.familyMood + 8),
          },
          needs: { ...p.needs, mood: Math.min(100, p.needs.mood + 10) },
        };
      });
      showToast(`Obrolan hangat bersama ${partner.name}!`);
    } else if (action === 'gift') {
      if (save.cash < partner.giftCost) {
        gameAudio.playError();
        showToast('Saldo belum cukup untuk membeli hadiah.');
        return;
      }
      gameAudio.playCash();
      commitSave((p) => {
        const same = p.family.partnerId === partner.id;
        return {
          ...p,
          cash: p.cash - partner.giftCost,
          family: {
            ...p.family,
            partnerId: partner.id,
            partnerName: partner.name,
            affection: Math.min(100, (same ? p.family.affection : 0) + 25),
            familyMood: Math.min(100, p.family.familyMood + 12),
          },
        };
      });
      showToast(`${partner.name} sangat menyukai hadiahmu!`);
    } else if (action === 'marry') {
      if (save.cash < 10_000_000) {
        gameAudio.playError();
        showToast('Biaya pernikahan membutuhkan Rp 10.000.000.');
        return;
      }
      gameAudio.playLevelUp();
      commitSave(
        (p) => ({
          ...p,
          cash: p.cash - 10_000_000,
          family: {
            ...p.family,
            partnerId: partner.id,
            partnerName: partner.name,
            affection: 100,
            isMarried: true,
            familyMood: 100,
          },
          needs: { ...p.needs, mood: 100 },
        }),
        true
      );
      showToast(`Selamat menempuh hidup baru bersama ${partner.name}!`);
    } else if (action === 'family_dinner') {
      if (save.cash < 250_000) {
        gameAudio.playError();
        showToast('Butuh Rp 250.000 untuk makan bersama keluarga.');
        return;
      }
      gameAudio.playEat();
      commitSave((p) => ({
        ...p,
        cash: p.cash - 250_000,
        family: { ...p.family, familyMood: 100 },
        needs: { ...p.needs, hunger: 100, mood: 100 },
      }));
      showToast('Keluarga bahagia! Bonus semangat kerja aktif.');
    } else if (action === 'child') {
      if (save.family.childrenCount >= 4) return;
      gameAudio.playLevelUp();
      commitSave(
        (p) => ({
          ...p,
          family: {
            ...p.family,
            childrenCount: p.family.childrenCount + 1,
            familyMood: 100,
          },
        }),
        true
      );
      showToast('Selamat! Keluarga kecilmu bertambah anggota baru.');
    }
  };

  const handlePartnerDialogueChoice = (partnerId: string, choice: DialogueChoice): boolean => {
    if (!save) return false;
    const partner = PARTNERS.find((p) => p.id === partnerId);
    if (!partner) return false;
    if (choice.cashCost && save.cash < choice.cashCost) {
      gameAudio.playError();
      showToast(`Saldo butuh ${formatRupiah(choice.cashCost)} untuk pilihan ini.`);
      return false;
    }
    setActivePartnerId(partnerId);
    if (choice.affectionDelta >= 0) gameAudio.playClick();
    else gameAudio.playError();

    commitSave((p) => {
      const same = p.family.partnerId === partner.id;
      const baseAff = same ? p.family.affection : 0;
      const nextAff = Math.max(0, Math.min(100, baseAff + choice.affectionDelta));
      const nextFamMood = Math.max(10, Math.min(100, p.family.familyMood + (choice.familyMoodDelta ?? (choice.affectionDelta > 0 ? 5 : -4))));
      return {
        ...p,
        cash: choice.cashCost ? p.cash - choice.cashCost : p.cash,
        family: {
          ...p.family,
          partnerId: partner.id,
          partnerName: partner.name,
          affection: nextAff,
          familyMood: nextFamMood,
        },
        needs: {
          ...p.needs,
          mood: Math.max(5, Math.min(100, p.needs.mood + choice.moodDelta)),
        },
      };
    });
    return true;
  };

  const handleClaimMission = (missionId: string) => {
    if (!save || save.claimedMissions.includes(missionId)) return;
    const m = STORY_MISSIONS.find((x) => x.id === missionId);
    if (!m || !m.isComplete(save, calculateNetWorth(save))) return;
    gameAudio.playLevelUp();
    commitSave(
      (p) => ({
        ...p,
        cash: p.cash + m.rewardCash,
        totalEarned: p.totalEarned + m.rewardCash,
        claimedMissions: [...p.claimedMissions, m.id],
      }),
      true
    );
    showToast(`Misi selesai! Hadiah +${formatRupiah(m.rewardCash)}`);
  };

  const handleTeleport = (loc: TeleportLocation) => {
    const mapped = mapTeleportIdToScene(loc.id);
    handleSwitchScene(mapped.scene, mapped.spawn);
  };

  const handleQuickGoOffice = () => {
    handleSwitchScene('kota', { x: 0.26, y: 0.34 });
    window.setTimeout(() => setModal('office'), 380);
  };

  const handleSendGreeting = (msg: string) => {
    if (!save) return;
    const now = Date.now();
    greetingRef.current = { text: msg, at: now };
    waveSignalRef.current += 1;
    void pushPresence(save, lastPosRef.current.x, 0, lastPosRef.current.z, lastPosRef.current.rotY, msg, now);
    showToast(`Salam terkirim: "${msg}"`);
  };

  const handleSaveNow = async () => {
    if (!save) return;
    gameAudio.playClick();
    await savePlayerData({ ...save, posX: lastPosRef.current.x, posZ: lastPosRef.current.z }, false);
    showToast('Permainan berhasil disimpan ke cloud!');
  };

  const handleSaveAndExitToMenu = async () => {
    if (save) {
      await savePlayerData({ ...save, posX: lastPosRef.current.x, posZ: lastPosRef.current.z }, false);
    }
    setModal(null);
    setScreen('home');
    showToast('Progres tersimpan. Kamu kembali ke Menu Utama.');
  };

  const handleLogout = async () => {
    if (save) {
      await savePlayerData(save, false);
    }
    setModal(null);
    await logoutGoogle();
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#081d1a]">
      {screen === 'booting' && (
        <div className="flex h-full w-full items-center justify-center bg-[#081d1a] text-sm text-[#c5d6d1]">
          Memuat Calon CEO...
        </div>
      )}

      {screen === 'home' && (
        <HomeScreen
          onLoginGoogle={handleLoginGoogle}
          isSignedIn={Boolean(user && save)}
          playerName={save?.playerName}
          onResumeGame={() => {
            gameAudio.unlock();
            setScreen('playing');
          }}
          onLogout={() => void handleLogout()}
          isLoading={authLoading}
          errorMsg={authError}
          muted={muted}
          onToggleMute={handleToggleMute}
        />
      )}

      {screen === 'character_create' && (
        <CharacterCreator mode="create" onConfirm={(n, app) => void handleCreateCharacter(n, app)} />
      )}

      {screen === 'playing' && save && (
        <>
          <GameCanvasIso
            save={save}
            sceneId={activeScene}
            remotePlayers={remotePlayers}
            onNearbySpotChange={setNearbySpot}
            onTriggerInteract={handleTriggerInteract}
            onSceneSwitch={handleSwitchScene}
            onPlayerMove={handlePlayerMove}
            pollGamepad={pollGamepad}
            joystickRef={joystickRef}
            interactSignalRef={interactSignalRef}
            spawnSignalRef={spawnSignalRef}
            waveSignalRef={waveSignalRef}
            controlsBlocked={modal !== null}
            focusPartnerId={modal === 'partner' ? (activePartnerId || save.family.partnerId || PARTNERS[0].id) : null}
          />

          <GameHUD
            save={save}
            activeScene={activeScene}
            nearbySpot={nearbySpot}
            remoteCount={remotePlayers.length}
            muted={muted}
            toast={toast}
            joystickRef={joystickRef}
            onToggleMute={handleToggleMute}
            onOpenModal={(m) => {
              gameAudio.unlock();
              gameAudio.playClick();
              setModal(m);
              if (m === 'leaderboard') void refreshLeaderboard();
            }}
            onInteract={handleTriggerInteract}
            onQuickGoOffice={handleQuickGoOffice}
            onSwitchScene={handleSwitchScene}
          />

          {modal === 'work_minigame' ? (
            <WorkMiniGame
              job={getJobById(save.currentJobId)}
              isWeekendSideJob={miniGameWeekend}
              shiftEndHour={
                miniGameWeekend
                  ? Math.min(20, Math.max(12, Math.floor((((save.timeOfDay % 1) + 1) % 1) * 24) + 3))
                  : getEffectiveWorkSchedule(getJobById(save.currentJobId), save.shiftPreset || 'pagi', save.day).endHour
              }
              onComplete={handleCompleteWorkMiniGame}
              onCancel={() => setModal('office')}
            />
          ) : (
            <GameModals
              modal={modal}
              save={save}
              activePartnerId={activePartnerId}
              foodVenue={foodVenue}
              remotePlayers={remotePlayers}
              leaderboard={leaderboard}
              leaderboardLoading={leaderboardLoading}
              muted={muted}
              controllerName={connectedName}
              onClose={() => setModal(null)}
              onChoosePath={handleChoosePath}
              onStudyClass={handleStudyClass}
              onStartWorkMiniGame={handleStartWorkMiniGame}
              onChangeShiftPreset={handleChangeShiftPreset}
              onApplyJob={handleApplyJob}
              onUpgradeHouse={handleUpgradeHouse}
              onBuyAsset={handleBuyAsset}
              onEquipVehicle={(id) => {
                commitSave((p) => ({ ...p, equippedVehicleId: id }), true);
                showToast(id ? `Kendaraan siap digunakan!` : 'Kendaraan disimpan.');
              }}
              onBuyBusiness={handleBuyBusiness}
              onSaveWardrobe={(appearance) => {
                commitSave((p) => ({ ...p, appearance }), true);
                gameAudio.playLevelUp();
                showToast('Penampilan baru tersimpan!');
              }}
              onBuyFood={handleBuyFood}
              onPartnerAction={handlePartnerAction}
              onPartnerDialogueChoice={handlePartnerDialogueChoice}
              onClaimMission={handleClaimMission}
              onTeleport={handleTeleport}
              onRefreshLeaderboard={() => void refreshLeaderboard()}
              onSendGreeting={handleSendGreeting}
              onToggleMute={handleToggleMute}
              onToggleWeather={() => {
                commitSave((p) => {
                  const next = p.weather === 'rain' ? 'sunny' : 'rain';
                  gameAudio.setWeatherRain(next === 'rain');
                  return { ...p, weather: next };
                });
              }}
              onSaveNow={() => void handleSaveNow()}
              onSaveAndExitToMenu={() => void handleSaveAndExitToMenu()}
              onOpenSettings={() => setModal('settings')}
              onLogout={() => void handleLogout()}
            />
          )}

          <SleepModal
            open={sleepOpen}
            save={save}
            onClose={() => setSleepOpen(false)}
            onConfirm={(hours) => {
              setSleepOpen(false);
              const tier = getHouseTier(save.houseLevel);
              const energyGain = Math.round(hours * 13.5 * tier.restBonus);
              const moodGain = Math.round(hours * 3.2 + tier.moodBonus * 0.15);
              setTransitionInfo({ label: `Tidur ${hours} jam...`, active: true, isInterior: true });
              window.setTimeout(() => {
                commitSave(
                  (p) => ({
                    ...p,
                    day: p.day + (p.timeOfDay + hours / 24 >= 1 ? 1 : 0),
                    timeOfDay: (p.timeOfDay + hours / 24) % 1,
                    needs: {
                      ...p.needs,
                      energy: Math.min(100, p.needs.energy + energyGain),
                      mood: Math.min(100, p.needs.mood + moodGain),
                      hunger: Math.max(5, p.needs.hunger - hours * 1.2),
                      thirst: Math.max(5, p.needs.thirst - hours * 1.4),
                    },
                  }),
                  true
                );
                gameAudio.playLevelUp();
              }, 260);
              window.setTimeout(() => {
                setTransitionInfo((prev) => (prev ? { ...prev, active: false } : null));
              }, 680);
              window.setTimeout(() => {
                setTransitionInfo(null);
                showToast(`Tidur ${hours} jam selesai! Energi & Mood pulih.`);
              }, 960);
            }}
          />

          {/* Smooth transition animation (fade overlay for doors/sleep & quick smooth banner on street ends) */}
          {transitionInfo &&
            (transitionInfo.isInterior ? (
              <div
                className={`pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#14110c] transition-opacity duration-250 ${
                  transitionInfo.active ? 'opacity-100' : 'opacity-0'
                }`}
              >
                <div className="text-[11px] font-bold tracking-widest text-[#ffd65a] uppercase">Memasuki Lokasi</div>
                <div className="mt-1 font-display text-3xl font-extrabold text-white">{transitionInfo.label}</div>
              </div>
            ) : (
              <div
                className={`pointer-events-none fixed left-1/2 top-16 z-30 -translate-x-1/2 rounded-xl border border-[#ffd65a]/40 bg-[#14110c]/86 px-6 py-2 text-center shadow-2xl transition-all duration-300 ${
                  transitionInfo.active ? 'translate-y-0 opacity-100' : '-translate-y-2 opacity-0'
                }`}
              >
                <div className="text-xs font-semibold text-[#ffe27c]">Menuju {transitionInfo.label}...</div>
              </div>
            ))}
        </>
      )}

      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <GameApp />
    </ErrorBoundary>
  );
}
