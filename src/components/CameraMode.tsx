import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CameraOff,
  Compass,
  RefreshCw,
  X,
  ArrowLeft,
  ArrowRight,
  ChevronRight,
  ChevronLeft,
  Map as MapIcon,
  Sparkles,
} from 'lucide-react';
import {
  AppLanguage,
  FloorData,
  NavigationNode,
  NavigationStep,
} from '../types/navigationTypes';
import { ARArrowCanvas, ARArrowHandle } from './ARArrowCanvas';
import {
  ARTrackingMode,
  checkImmersiveARSupport,
  getDeviceOrientationCapability,
  requestDeviceOrientationAccess,
} from '../services/webxrService';
import { t } from '../services/i18n';

interface CameraModeProps {
  currentStep: NavigationStep;
  currentNode?: NavigationNode;
  nextNode?: NavigationNode;
  destinationNode?: NavigationNode;
  currentFloor?: FloorData;
  remainingSteps: number;
  hasArrived: boolean;
  language: AppLanguage;
  onNextStep: () => void;
  onPrevStep?: () => void;
  onClose: () => void;
}

type CameraStatus =
  | 'initializing'
  | 'streaming'
  | 'blocked-autoplay'
  | 'error';

export const CameraMode: React.FC<CameraModeProps> = ({
  currentStep,
  currentNode,
  nextNode,
  destinationNode,
  currentFloor,
  remainingSteps,
  hasArrived,
  language,
  onNextStep,
  onPrevStep,
  onClose,
}) => {
  const isAr = language === 'ar';
  const labels = t(language);

  const overlayRootRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const requestSeqRef = useRef<number>(0);
  const arCanvasRef = useRef<ARArrowHandle | null>(null);

  const [cameraStatus, setCameraStatus] = useState<CameraStatus>('initializing');
  const [errorDetails, setErrorDetails] = useState<string>('');
  const [arMode, setArMode] = useState<ARTrackingMode>('camera-simulation');
  const [xrSupported, setXrSupported] = useState<boolean>(false);
  const [xrSurfaceDetected, setXrSurfaceDetected] = useState<boolean>(false);
  const [xrErrorNote, setXrErrorNote] = useState<string | null>(null);

  const [deviceAlphaDeg, setDeviceAlphaDeg] = useState<number | null>(null);
  const [deviceBetaDeg, setDeviceBetaDeg] = useState<number | null>(null);
  const [orientationNeedsPrompt, setOrientationNeedsPrompt] =
    useState<boolean>(false);
  const [orientationActive, setOrientationActive] = useState<boolean>(false);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore
        }
      });
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.srcObject = null;
    }
  }, []);

  const attachAndPlayStream = useCallback(
    async (stream: MediaStream, seq: number): Promise<boolean> => {
      const video = videoRef.current;
      if (!video || requestSeqRef.current !== seq) {
        stream.getTracks().forEach((track) => track.stop());
        return false;
      }

      // Ensure required inline attributes before assigning stream
      video.muted = true;
      video.playsInline = true;
      video.autoplay = true;
      video.setAttribute('playsinline', 'true');
      video.setAttribute('muted', 'true');
      video.setAttribute('autoplay', 'true');

      video.srcObject = stream;

      // Wait for metadata if dimensions are not ready yet
      if (video.readyState < 1) {
        await new Promise<void>((resolve) => {
          const onLoaded = () => {
            video.removeEventListener('loadedmetadata', onLoaded);
            resolve();
          };
          video.addEventListener('loadedmetadata', onLoaded, { once: true });
          window.setTimeout(resolve, 1500);
        });
      }

      if (requestSeqRef.current !== seq) {
        stream.getTracks().forEach((track) => track.stop());
        return false;
      }

      try {
        await video.play();
        setCameraStatus('streaming');
        setErrorDetails('');
        return true;
      } catch (playErr) {
        // Autoplay policy blocked playback — keep stream attached and let user tap Play
        const msg =
          playErr instanceof Error ? playErr.message : 'Playback blocked';
        setCameraStatus('blocked-autoplay');
        setErrorDetails(
          isAr
            ? `تم الوصول إلى الكاميرا لكن المتصفح يتطلب نقرة لتشغيل البث (${msg}).`
            : `Camera stream acquired, tap to start video playback (${msg}).`
        );
        return false;
      }
    },
    [isAr]
  );

  const startCamera = useCallback(async () => {
    const seq = ++requestSeqRef.current;
    stopCameraStream();
    setCameraStatus('initializing');
    setErrorDetails('');

    if (typeof window !== 'undefined' && !window.isSecureContext) {
      setCameraStatus('error');
      setErrorDetails(
        isAr
          ? 'يتطلب تشغيل الكاميرا اتصالاً آمنًا (HTTPS أو localhost). يرجى فتح التطبيق عبر HTTPS.'
          : 'Camera access requires a secure HTTPS context (or localhost).'
      );
      return;
    }

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      setCameraStatus('error');
      setErrorDetails(
        isAr
          ? 'المتصفح الحالي لا يدعم واجهة الكاميرا (navigator.mediaDevices.getUserMedia).'
          : 'This browser does not support navigator.mediaDevices.getUserMedia.'
      );
      return;
    }

    try {
      let stream: MediaStream;
      try {
        // Prefer rear environment camera on mobile devices
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: 'environment' },
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: false,
        });
      } catch (constraintErr) {
        const errName =
          constraintErr instanceof Error ? constraintErr.name : '';
        if (errName === 'OverconstrainedError' || errName === 'ConstraintNotSatisfiedError') {
          // Retry with generic video constraint
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        } else {
          throw constraintErr;
        }
      }

      if (requestSeqRef.current !== seq) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      streamRef.current = stream;
      await attachAndPlayStream(stream, seq);
    } catch (err) {
      if (requestSeqRef.current !== seq) return;
      const errName = err instanceof Error ? err.name : 'UnknownError';
      const rawMsg = err instanceof Error ? err.message : '';

      let reason = '';
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        reason = isAr
          ? 'تم رفض إذن الوصول إلى الكاميرا. اسمح بالوصول من إعدادات المتصفح ثم اضغط إعادة المحاولة.'
          : 'Camera permission was denied. Allow camera access in browser settings and tap Retry.';
      } else if (errName === 'NotFoundError' || errName === 'DevicesNotFoundError') {
        reason = isAr
          ? 'لم يتم العثور على أي كاميرا متصلة بهذا الجهاز.'
          : 'No camera hardware was found on this device.';
      } else if (errName === 'NotReadableError' || errName === 'TrackStartError') {
        reason = isAr
          ? 'الكاميرا مستخدمة حاليًا من تطبيق أو تبويب آخر. أغلق التطبيق الآخر ثم أعد المحاولة.'
          : 'The camera is currently in use by another application or tab.';
      } else if (errName === 'SecurityError') {
        reason = isAr
          ? 'تم حظر الكاميرا بسبب قيود الأمان أو سياسة الإطار (iframe / HTTPS).'
          : 'Camera access was blocked by browser security policy (HTTPS/iframe permissions).';
      } else {
        reason = isAr
          ? `فشل تهيئة الكاميرا (${errName}${rawMsg ? `: ${rawMsg}` : ''}).`
          : `Camera initialization failed (${errName}${rawMsg ? `: ${rawMsg}` : ''}).`;
      }

      setCameraStatus('error');
      setErrorDetails(reason);
    }
  }, [attachAndPlayStream, isAr, stopCameraStream]);

  // Initialize camera & probe WebXR + DeviceOrientation on mount
  useEffect(() => {
    void startCamera();

    let active = true;
    void checkImmersiveARSupport().then((res) => {
      if (active) {
        setXrSupported(res.supported);
      }
    });

    const orientCap = getDeviceOrientationCapability();
    if (orientCap.supported) {
      setOrientationNeedsPrompt(orientCap.needsPermissionPrompt);
    }

    return () => {
      active = false;
      requestSeqRef.current += 1;
      stopCameraStream();
    };
  }, [startCamera, stopCameraStream]);

  // DeviceOrientation listener for real-time phone heading tracking
  useEffect(() => {
    const orientCap = getDeviceOrientationCapability();
    if (!orientCap.supported || orientCap.needsPermissionPrompt) {
      return;
    }

    const handleOrientation = (event: DeviceOrientationEvent) => {
      if (typeof event.alpha === 'number') {
        setDeviceAlphaDeg(event.alpha);
        setOrientationActive(true);
      }
      if (typeof event.beta === 'number') {
        setDeviceBetaDeg(event.beta);
      }
    };

    window.addEventListener('deviceorientation', handleOrientation);
    return () => {
      window.removeEventListener('deviceorientation', handleOrientation);
    };
  }, []);

  const handleEnableOrientationIOS = async () => {
    const granted = await requestDeviceOrientationAccess();
    if (granted) {
      setOrientationNeedsPrompt(false);
      const handleOrientation = (event: DeviceOrientationEvent) => {
        if (typeof event.alpha === 'number') {
          setDeviceAlphaDeg(event.alpha);
          setOrientationActive(true);
        }
        if (typeof event.beta === 'number') {
          setDeviceBetaDeg(event.beta);
        }
      };
      window.addEventListener('deviceorientation', handleOrientation);
    }
  };

  const handleResumeVideoPlayback = async () => {
    const video = videoRef.current;
    if (!video) return;
    try {
      await video.play();
      setCameraStatus('streaming');
      setErrorDetails('');
    } catch {
      void startCamera();
    }
  };

  const handleToggleWebXR = async () => {
    setXrErrorNote(null);
    if (arMode === 'webxr-ar') {
      await arCanvasRef.current?.stopWebXR();
      void startCamera();
      return;
    }
    // Release standard getUserMedia camera lock so WebXR immersive-ar can claim the camera cleanly
    stopCameraStream();
    const ok = await arCanvasRef.current?.startWebXR(overlayRootRef.current);
    if (!ok) {
      setXrErrorNote(
        isAr
          ? 'تعذر بدء جلسة WebXR AR على هذا الجهاز؛ تم الإبقاء على وضع محاكاة الكاميرا.'
          : 'Unable to start WebXR AR session; staying in Camera Simulation mode.'
      );
      void startCamera();
    }
  };

  const handleExit = async () => {
    requestSeqRef.current += 1;
    await arCanvasRef.current?.stopWebXR();
    stopCameraStream();
    onClose();
  };

  const currentInstructionText = isAr
    ? currentStep.instructionAr
    : currentStep.instructionEn;

  const destinationName = destinationNode
    ? isAr
      ? destinationNode.name
      : destinationNode.nameEn
    : '—';

  const floorName = currentFloor
    ? isAr
      ? currentFloor.name
      : currentFloor.nameEn
    : '—';

  const nextNodeName = nextNode
    ? isAr
      ? nextNode.name
      : nextNode.nameEn
    : currentNode
    ? isAr
      ? currentNode.name
      : currentNode.nameEn
    : '—';

  const hasReliableDistance = currentStep.distanceMeters > 0;

  return (
    <div
      ref={overlayRootRef}
      role="dialog"
      aria-modal="true"
      aria-label={labels.cameraModeBtn}
      className="fixed inset-0 z-50 bg-[#071324] text-white flex flex-col"
    >
      {/* Top HUD Bar (Solid/RGBA background — no backdrop-filter over WebGL) */}
      <div className="relative z-20 flex items-center justify-between gap-3 px-4 py-3 bg-[#0B1F3A]/95 border-b border-white/15">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h2 className="font-display text-sm sm:text-base font-bold truncate">
              {arMode === 'webxr-ar'
                ? isAr
                  ? 'الملاحة بالواقع المعزز (Real AR)'
                  : 'Real AR Navigation (WebXR)'
                : isAr
                ? 'وضع محاكاة الكاميرا (Camera Simulation)'
                : 'Camera Simulation Mode'}
            </h2>
            <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-[#0D9488] text-white whitespace-nowrap">
              {arMode === 'webxr-ar'
                ? 'WebXR AR'
                : isAr
                ? 'محاكاة الكاميرا'
                : 'Camera Simulation'}
            </span>
          </div>
          <p className="text-[11px] text-slate-300 truncate mt-0.5">
            {arMode === 'webxr-ar'
              ? isAr
                ? xrSurfaceDetected
                  ? 'تتبع WebXR نشط · تم رصد السطح ومزامنة السهم مع خطوات المسار'
                  : 'تتبع WebXR نشط · وجّه الكاميرا نحو الأرضية لمعايرة السطح'
                : isAr
                ? 'عرض كاميرا حي مع سهم ثلاثي الأبعاد مرتبط بمسار دُلني (بدون تموضع داخلي آلي)'
                : 'Live camera feed with 3D directional arrow driven by DULLANI route state'
              : isAr
              ? 'بث كاميرا مباشر + سهم توجيه ثلاثي الأبعاد مرتبط بمحرك المسار (وضع محاكاة الكاميرا)'
              : 'Live camera feed + 3D directional arrow linked to DULLANI route (Camera Simulation)'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleExit()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg bg-white text-[#0B1F3A] text-xs font-bold hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
        >
          <X className="w-4 h-4" aria-hidden="true" />
          <span>{labels.exitCamera}</span>
        </button>
      </div>

      {/* Main Live Camera + Three.js 3D Arrow Viewport */}
      <div className="relative flex-1 overflow-hidden bg-black">
        {/* Video element is ALWAYS mounted so videoRef.current is never null when stream resolves */}
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-200 ${
            cameraStatus === 'streaming' ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Three.js WebGL 3D Green Directional Arrow Overlay */}
        {(cameraStatus === 'streaming' || arMode === 'webxr-ar') && (
          <ARArrowCanvas
            ref={arCanvasRef}
            direction={currentStep.direction}
            hasArrived={hasArrived}
            deviceAlphaDeg={deviceAlphaDeg}
            deviceBetaDeg={deviceBetaDeg}
            onModeChange={(mode, detail) => {
              setArMode(mode);
              if (detail) {
                setXrErrorNote(detail);
              }
            }}
            onWebXRSurfaceHit={setXrSurfaceDetected}
          />
        )}

        {/* Top Secondary Controls Row inside viewport */}
        <div className="relative z-20 p-3 sm:p-4 flex items-center justify-between gap-2 flex-wrap pointer-events-none">
          <div className="bg-[#0B1F3A]/88 border border-white/15 rounded-lg px-3 py-1.5 text-xs pointer-events-auto">
            <span className="text-slate-300">
              {isAr ? 'الطابق: ' : 'Floor: '}
            </span>
            <span className="font-bold text-white">{floorName}</span>
            <span className="mx-1.5 text-slate-400">·</span>
            <span className="text-slate-300">
              {isAr ? 'النقطة التالية: ' : 'Next: '}
            </span>
            <span className="font-bold text-[#6EE7B7]">{nextNodeName}</span>
          </div>

          <div className="flex items-center gap-2 pointer-events-auto">
            {orientationActive && (
              <button
                type="button"
                onClick={() => arCanvasRef.current?.calibrateHeading()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg bg-[#0B1F3A]/90 border border-white/25 hover:bg-[#132F54] text-white text-xs font-semibold"
              >
                <Compass className="w-3.5 h-3.5 text-[#34D399]" aria-hidden="true" />
                <span>{isAr ? 'معايرة الاتجاه' : 'Calibrate Heading'}</span>
              </button>
            )}

            {orientationNeedsPrompt && (
              <button
                type="button"
                onClick={() => void handleEnableOrientationIOS()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-semibold"
              >
                <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isAr ? 'تفعيل البوصلة' : 'Enable Compass'}</span>
              </button>
            )}

            {xrSupported && (
              <button
                type="button"
                onClick={() => void handleToggleWebXR()}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-xs font-bold border transition-colors ${
                  arMode === 'webxr-ar'
                    ? 'bg-emerald-600 border-emerald-400 text-white'
                    : 'bg-[#0B1F3A]/90 border-[#34D399] text-[#6EE7B7] hover:bg-[#132F54]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {arMode === 'webxr-ar'
                    ? isAr
                      ? 'إيقاف WebXR'
                      : 'Exit WebXR'
                    : isAr
                    ? 'تشغيل WebXR AR'
                    : 'Launch WebXR AR'}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Camera Initialization / Error / Autoplay Blocked Overlay (NO fake camera!) */}
        {cameraStatus !== 'streaming' && arMode !== 'webxr-ar' && (
          <div className="absolute inset-0 z-20 bg-[#071324] flex items-center justify-center p-5">
            <div className="max-w-md w-full bg-[#0B1F3A] border border-white/15 rounded-xl p-6 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center mx-auto">
                {cameraStatus === 'initializing' ? (
                  <RefreshCw
                    className="w-7 h-7 text-[#34D399] animate-spin"
                    aria-hidden="true"
                  />
                ) : (
                  <CameraOff className="w-7 h-7 text-amber-400" aria-hidden="true" />
                )}
              </div>

              <div className="space-y-1.5">
                <h3 className="font-display text-base font-bold text-white">
                  {cameraStatus === 'initializing'
                    ? isAr
                      ? 'جاري تشغيل الكاميرا وطلب الإذن...'
                      : 'Starting camera & requesting permission...'
                    : cameraStatus === 'blocked-autoplay'
                    ? isAr
                      ? 'اضغط لتشغيل بث الكاميرا'
                      : 'Tap to Start Camera Video'
                    : isAr
                    ? 'تعذر تشغيل الكاميرا'
                    : 'Camera Unavailable'}
                </h3>
                {errorDetails && (
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {errorDetails}
                  </p>
                )}
              </div>

              {cameraStatus !== 'initializing' && (
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      if (cameraStatus === 'blocked-autoplay') {
                        void handleResumeVideoPlayback();
                      } else {
                        void startCamera();
                      }
                    }}
                    className="min-h-[42px] px-4 py-2 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <RefreshCw className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {cameraStatus === 'blocked-autoplay'
                        ? isAr
                          ? 'تشغيل الفيديو'
                          : 'Play Video'
                        : isAr
                        ? 'إعادة محاولة الكاميرا'
                        : 'Retry Camera'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleExit()}
                    className="min-h-[42px] px-4 py-2 rounded-lg border border-white/25 hover:bg-white/10 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <MapIcon className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {isAr
                        ? 'العودة للخريطة ثنائية الأبعاد'
                        : 'Return to 2D Map'}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Bottom Navigation HUD */}
        <div className="absolute inset-x-0 bottom-0 z-20 bg-gradient-to-t from-[#071324]/95 via-[#071324]/85 to-transparent p-4 sm:p-5">
          <div className="max-w-xl mx-auto space-y-3">
            {xrErrorNote && (
              <p className="text-[11px] text-amber-300 text-center">
                {xrErrorNote}
              </p>
            )}

            <div className="bg-[#0B1F3A]/92 border border-white/20 rounded-xl p-3.5 sm:p-4 space-y-2">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="text-[#6EE7B7] font-semibold truncate">
                  {isAr ? 'الوجهة: ' : 'Destination: '}
                  {destinationName}
                </span>
                {hasReliableDistance && (
                  <span className="font-mono tabular-nums text-white font-bold shrink-0">
                    {currentStep.distanceMeters} {isAr ? 'متر' : 'm'}
                  </span>
                )}
              </div>

              <p className="font-display text-base sm:text-lg font-bold text-white leading-snug">
                {currentInstructionText}
              </p>

              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-300 tabular-nums pt-1 border-t border-white/10">
                <span>
                  {labels.stepsRemaining}: {remainingSteps}
                </span>
                <span>
                  {isAr
                    ? 'إحداثيات المبنى مرتبطة بنقطة المسار المختارة'
                    : 'Building position linked to active route step'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              {onPrevStep && (
                <button
                  type="button"
                  onClick={onPrevStep}
                  disabled={currentStep.index === 0}
                  className="min-h-[44px] px-3.5 rounded-lg bg-[#0B1F3A]/90 border border-white/25 hover:bg-white/10 text-white text-xs font-semibold inline-flex items-center justify-center gap-1 disabled:opacity-40 whitespace-nowrap"
                >
                  {isAr ? (
                    <ChevronRight className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                  )}
                  <span>{labels.prevStep}</span>
                </button>
              )}

              <button
                type="button"
                onClick={onNextStep}
                disabled={remainingSteps === 0}
                className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-bold disabled:opacity-40 transition-colors"
              >
                <span>{labels.nextStep}</span>
                {isAr ? (
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={() => void handleExit()}
                className="min-h-[44px] px-3.5 rounded-lg border border-white/25 hover:bg-white/10 text-white text-xs font-semibold transition-colors whitespace-nowrap"
              >
                {isAr ? 'إنهاء' : 'Exit'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
