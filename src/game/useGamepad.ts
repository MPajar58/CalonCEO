import { useEffect, useRef, useState } from 'react';

export interface GamepadInput {
  moveX: number;
  moveZ: number;
  camX: number;
  interactPressed: boolean;
  backPressed: boolean;
  vehiclePressed: boolean;
  mapPressed: boolean;
  menuPressed: boolean;
}

const DEADZONE = 0.18;

function applyDeadzone(val: number): number {
  if (Math.abs(val) < DEADZONE) return 0;
  return (val - Math.sign(val) * DEADZONE) / (1 - DEADZONE);
}

export function useGamepadConnection() {
  const [connectedName, setConnectedName] = useState<string | null>(null);
  const prevButtonsRef = useRef<boolean[]>([]);

  useEffect(() => {
    const onConnect = (e: GamepadEvent) => setConnectedName(e.gamepad.id);
    const onDisconnect = () => setConnectedName(null);
    window.addEventListener('gamepadconnected', onConnect);
    window.addEventListener('gamepaddisconnected', onDisconnect);

    const pads = navigator.getGamepads?.() || [];
    const active = Array.from(pads).find(Boolean);
    if (active) setConnectedName(active.id);

    return () => {
      window.removeEventListener('gamepadconnected', onConnect);
      window.removeEventListener('gamepaddisconnected', onDisconnect);
    };
  }, []);

  const pollGamepad = (): GamepadInput => {
    const empty: GamepadInput = {
      moveX: 0,
      moveZ: 0,
      camX: 0,
      interactPressed: false,
      backPressed: false,
      vehiclePressed: false,
      mapPressed: false,
      menuPressed: false,
    };
    const pads = navigator.getGamepads?.();
    if (!pads) return empty;
    const pad = Array.from(pads).find(Boolean);
    if (!pad) return empty;

    const moveX = applyDeadzone(pad.axes[0] ?? 0);
    const moveZ = applyDeadzone(pad.axes[1] ?? 0);
    const camX = applyDeadzone(pad.axes[2] ?? 0);

    const dpadX = (pad.buttons[15]?.pressed ? 1 : 0) - (pad.buttons[14]?.pressed ? 1 : 0);
    const dpadZ = (pad.buttons[13]?.pressed ? 1 : 0) - (pad.buttons[12]?.pressed ? 1 : 0);

    const pressed = (idx: number) => {
      const curr = Boolean(pad.buttons[idx]?.pressed);
      const prev = Boolean(prevButtonsRef.current[idx]);
      prevButtonsRef.current[idx] = curr;
      return curr && !prev;
    };

    const interactPressed = pressed(0); // A / Cross
    const backPressed = pressed(1);     // B / Circle
    const vehiclePressed = pressed(2);  // X / Square
    const mapPressed = pressed(3);      // Y / Triangle
    const menuPressed = pressed(9);     // Start / Options

    return {
      moveX: moveX !== 0 ? moveX : dpadX,
      moveZ: moveZ !== 0 ? moveZ : dpadZ,
      camX,
      interactPressed,
      backPressed,
      vehiclePressed,
      mapPressed,
      menuPressed,
    };
  };

  return { connectedName, pollGamepad };
}
