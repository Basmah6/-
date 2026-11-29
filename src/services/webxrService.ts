import { DirectionType } from '../types/navigationTypes';

export type ARTrackingMode = 'webxr-ar' | 'camera-simulation';

export interface XRNavigator {
  xr?: {
    isSessionSupported: (mode: 'immersive-ar' | 'immersive-vr' | 'inline') => Promise<boolean>;
    requestSession: (
      mode: 'immersive-ar',
      options?: Record<string, unknown>
    ) => Promise<XRSession>;
  };
}

export async function checkImmersiveARSupport(): Promise<{
  supported: boolean;
  reason: string;
}> {
  if (typeof window === 'undefined' || !window.isSecureContext) {
    return {
      supported: false,
      reason: 'insecure-context',
    };
  }

  const nav = navigator as unknown as XRNavigator;
  if (!nav.xr || typeof nav.xr.isSessionSupported !== 'function') {
    return {
      supported: false,
      reason: 'no-webxr-api',
    };
  }

  try {
    const ok = await nav.xr.isSessionSupported('immersive-ar');
    return {
      supported: ok,
      reason: ok ? 'supported' : 'immersive-ar-unsupported',
    };
  } catch {
    return {
      supported: false,
      reason: 'webxr-check-failed',
    };
  }
}

export interface ArrowTargetPose {
  /** Yaw angle in radians around Y axis (0 = straight ahead, -PI/2 = right, +PI/2 = left) */
  yawRad: number;
  /** Pitch angle in radians around X axis (+ upward for stairs/elevator up, - downward) */
  pitchRad: number;
  /** Whether the user has reached the destination */
  isArrival: boolean;
}

/**
 * Maps DULLANI's geometric route DirectionType to 3D arrow orientation angles.
 * In Three.js camera-facing coordinates (arrow pointing toward -Z):
 * - rotation.y = 0 points straight ahead (-Z)
 * - rotation.y = -Math.PI / 2 points right (+X)
 * - rotation.y = +Math.PI / 2 points left (-X)
 * - rotation.y = Math.PI points behind (+Z)
 */
export function getArrowPoseForDirection(direction: DirectionType): ArrowTargetPose {
  switch (direction) {
    case 'right':
      return { yawRad: -Math.PI / 2, pitchRad: 0, isArrival: false };
    case 'slight-right':
      return { yawRad: -Math.PI / 4, pitchRad: 0, isArrival: false };
    case 'left':
      return { yawRad: Math.PI / 2, pitchRad: 0, isArrival: false };
    case 'slight-left':
      return { yawRad: Math.PI / 4, pitchRad: 0, isArrival: false };
    case 'u-turn':
      return { yawRad: Math.PI, pitchRad: 0, isArrival: false };
    case 'elevator-up':
    case 'stairs-up':
      return { yawRad: 0, pitchRad: Math.PI / 4.5, isArrival: false };
    case 'elevator-down':
    case 'stairs-down':
      return { yawRad: 0, pitchRad: -Math.PI / 4.5, isArrival: false };
    case 'arrive':
      return { yawRad: 0, pitchRad: 0, isArrival: true };
    case 'start':
    case 'straight':
    default:
      return { yawRad: 0, pitchRad: 0, isArrival: false };
  }
}

export interface DeviceOrientationCapability {
  supported: boolean;
  needsPermissionPrompt: boolean;
}

export function getDeviceOrientationCapability(): DeviceOrientationCapability {
  if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
    return { supported: false, needsPermissionPrompt: false };
  }
  const DOE = window.DeviceOrientationEvent as unknown as {
    requestPermission?: () => Promise<'granted' | 'denied'>;
  };
  return {
    supported: true,
    needsPermissionPrompt: typeof DOE?.requestPermission === 'function',
  };
}

export async function requestDeviceOrientationAccess(): Promise<boolean> {
  if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
    return false;
  }
  const DOE = window.DeviceOrientationEvent as unknown as {
    requestPermission?: () => Promise<'granted' | 'denied'>;
  };
  if (typeof DOE?.requestPermission === 'function') {
    try {
      const result = await DOE.requestPermission();
      return result === 'granted';
    } catch {
      return false;
    }
  }
  return true;
}

/**
 * Shortest angular difference in radians within [-PI, PI].
 */
export function normalizeAngleDelta(fromRad: number, toRad: number): number {
  let diff = (toRad - fromRad) % (Math.PI * 2);
  if (diff > Math.PI) diff -= Math.PI * 2;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}
