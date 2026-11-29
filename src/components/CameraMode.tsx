import React, { useEffect, useRef, useState } from 'react';
import { CameraOff, X, ArrowLeft, ArrowRight, AlertTriangle } from 'lucide-react';
import {
  AppLanguage,
  NavigationNode,
  NavigationStep,
} from '../types/navigationTypes';
import { renderDirectionIcon } from './NavigationInstructions';
import { t } from '../services/i18n';

interface CameraModeProps {
  currentStep: NavigationStep;
  destinationNode?: NavigationNode;
  remainingSteps: number;
  language: AppLanguage;
  onNextStep: () => void;
  onClose: () => void;
}

type CameraStatus = 'requesting' | 'active' | 'denied' | 'unsupported';

export const CameraMode: React.FC<CameraModeProps> = ({
  currentStep,
  destinationNode,
  remainingSteps,
  language,
  onNextStep,
  onClose,
}) => {
  const isAr = language === 'ar';
  const labels = t(language);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [status, setStatus] = useState<CameraStatus>('requesting');
  const [errorReason, setErrorReason] = useState<string>('');

  useEffect(() => {
    let mounted = true;

    async function initCamera() {
      if (
        typeof navigator === 'undefined' ||
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
      ) {
        if (mounted) {
          setStatus('unsupported');
          setErrorReason(
            isAr
              ? 'المتصفح أو الجهاز الحالي لا يدعم الوصول المباشر للكاميرا.'
              : 'Camera access is not supported on this browser or device.'
          );
        }
        return;
      }

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        });
        if (!mounted) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setStatus('active');
      } catch (err) {
        if (!mounted) return;
        const name = err instanceof Error ? err.name : '';
        if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
          setStatus('denied');
          setErrorReason(
            isAr
              ? 'تم رفض إذن الوصول إلى الكاميرا. يمكنك المتابعة باستخدام العرض التجريبي البديل أدناه.'
              : 'Camera permission was denied. You can continue using the simulated overlay below.'
          );
        } else {
          setStatus('unsupported');
          setErrorReason(
            isAr
              ? 'تعذر تشغيل الكاميرا على هذا الجهاز (لا توجد كاميرا متاحة أو تم حظرها).'
              : 'Unable to start camera on this device.'
          );
        }
      }
    }

    void initCamera();

    return () => {
      mounted = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, [isAr]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={labels.cameraModeBtn}
      className="fixed inset-0 z-50 bg-[#0B1F3A] text-white flex flex-col"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3 px-4 py-3 bg-[#0B1F3A]/95 border-b border-white/15">
        <div>
          <h2 className="font-display text-sm sm:text-base font-bold">
            {labels.cameraModeBtn}
          </h2>
          <p className="text-[11px] text-slate-300">
            {isAr
              ? 'وضع تجريبي للعرض المرئي فقط — مرتبط بحالة المحاكاة وليس تتبعًا مكانيًا حقيقيًا'
              : 'Experimental visual overlay only — connected to simulated state, not true AR tracking'}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg bg-white text-[#0B1F3A] text-xs font-bold hover:bg-slate-100 transition-colors whitespace-nowrap"
        >
          <X className="w-4 h-4" aria-hidden="true" />
          <span>{labels.exitCamera}</span>
        </button>
      </div>

      {/* Camera Viewport / Fallback */}
      <div className="relative flex-1 overflow-hidden bg-slate-950 flex items-center justify-center">
        {status === 'active' ? (
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="max-w-md mx-auto p-6 text-center space-y-3">
            <div className="w-14 h-14 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center mx-auto">
              {status === 'requesting' ? (
                <AlertTriangle className="w-7 h-7 text-[#2DD4BF]" aria-hidden="true" />
              ) : (
                <CameraOff className="w-7 h-7 text-amber-400" aria-hidden="true" />
              )}
            </div>
            <h3 className="font-display text-base font-bold">
              {status === 'requesting'
                ? isAr
                  ? 'جاري طلب إذن الكاميرا...'
                  : 'Requesting camera permission...'
                : isAr
                ? 'وضع المعاينة البديل (بدون كاميرا)'
                : 'Simulated Preview Fallback'}
            </h3>
            <p className="text-xs text-slate-300 leading-relaxed">
              {errorReason}
            </p>
          </div>
        )}

        {/* Contrast Scrim & HUD Overlay */}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#0B1F3A]/95 via-[#0B1F3A]/80 to-transparent p-4 sm:p-6">
          <div className="max-w-xl mx-auto space-y-4">
            {/* Big Directional Arrow Overlay */}
            <div className="flex items-center gap-4 bg-white/10 backdrop-blur-md border border-white/20 rounded-xl p-4">
              <div className="w-16 h-16 rounded-xl bg-[#0D9488] text-white flex items-center justify-center shrink-0">
                {renderDirectionIcon(currentStep.direction, 'w-10 h-10')}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-[#2DD4BF] font-semibold">
                  {isAr ? 'الوجهة: ' : 'Destination: '}
                  {destinationNode
                    ? isAr
                      ? destinationNode.name
                      : destinationNode.nameEn
                    : '—'}
                </p>
                <p className="font-display text-lg sm:text-xl font-bold text-white leading-snug mt-0.5">
                  {isAr ? currentStep.instructionAr : currentStep.instructionEn}
                </p>
                <p className="text-xs text-slate-300 tabular-nums mt-1">
                  {labels.stepsRemaining}: {remainingSteps}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3">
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
                onClick={onClose}
                className="min-h-[44px] px-4 rounded-lg border border-white/25 hover:bg-white/10 text-white text-sm font-semibold transition-colors whitespace-nowrap"
              >
                {labels.exitCamera}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
