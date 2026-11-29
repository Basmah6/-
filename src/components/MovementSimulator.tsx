import React from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  ChevronRight,
  ChevronLeft,
} from 'lucide-react';
import { AppLanguage } from '../types/navigationTypes';
import { t } from '../services/i18n';

interface MovementSimulatorProps {
  isPlaying: boolean;
  isPaused: boolean;
  currentStepIndex: number;
  totalSteps: number;
  language: AppLanguage;
  onStartSimulation: () => void;
  onPauseSimulation: () => void;
  onResumeSimulation: () => void;
  onResetSimulation: () => void;
  onNextStep: () => void;
  onPrevStep: () => void;
}

export const MovementSimulator: React.FC<MovementSimulatorProps> = ({
  isPlaying,
  isPaused,
  currentStepIndex,
  totalSteps,
  language,
  onStartSimulation,
  onPauseSimulation,
  onResumeSimulation,
  onResetSimulation,
  onNextStep,
  onPrevStep,
}) => {
  const isAr = language === 'ar';
  const labels = t(language);
  const atStart = currentStepIndex === 0;
  const atEnd = currentStepIndex >= totalSteps - 1;

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-4 flex flex-wrap items-center justify-between gap-3">
      <div className="space-y-0.5">
        <h3 className="font-display text-sm font-bold text-[#0B1F3A]">
          {isAr ? 'التحكم في محاكاة الحركة' : 'Movement Simulation Controls'}
        </h3>
        <p className="text-[11px] text-slate-500">
          {isAr
            ? 'محاكاة تفاعلية للسير على المسار وتحديث الطابق والتعليمات تلقائيًا'
            : 'Simulated walking progression along the calculated indoor route'}
        </p>
      </div>

      <div className="flex items-center flex-wrap gap-2">
        {/* Primary Simulate / Pause / Resume Button */}
        {!isPlaying && !isPaused && (
          <button
            type="button"
            onClick={onStartSimulation}
            disabled={atEnd}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-bold transition-colors disabled:opacity-40 whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{labels.simulateMovement}</span>
          </button>
        )}

        {isPlaying && (
          <button
            type="button"
            onClick={onPauseSimulation}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-colors whitespace-nowrap"
          >
            <Pause className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{labels.pauseSimulation}</span>
          </button>
        )}

        {!isPlaying && isPaused && (
          <button
            type="button"
            onClick={onResumeSimulation}
            disabled={atEnd}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-bold transition-colors disabled:opacity-40 whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{labels.resumeSimulation}</span>
          </button>
        )}

        {/* Step Controls */}
        <button
          type="button"
          onClick={onPrevStep}
          disabled={atStart}
          className="inline-flex items-center gap-1 px-3 py-2 min-h-[40px] rounded-lg border border-slate-200 hover:border-slate-300 bg-white text-xs font-semibold text-[#0B1F3A] disabled:opacity-40 transition-colors whitespace-nowrap"
        >
          {isAr ? (
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          ) : (
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          )}
          <span>{labels.prevStep}</span>
        </button>

        <button
          type="button"
          onClick={onNextStep}
          disabled={atEnd}
          className="inline-flex items-center gap-1 px-3 py-2 min-h-[40px] rounded-lg border border-slate-200 hover:border-slate-300 bg-white text-xs font-semibold text-[#0B1F3A] disabled:opacity-40 transition-colors whitespace-nowrap"
        >
          <span>{labels.nextStep}</span>
          {isAr ? (
            <ChevronLeft className="w-4 h-4" aria-hidden="true" />
          ) : (
            <ChevronRight className="w-4 h-4" aria-hidden="true" />
          )}
        </button>

        <button
          type="button"
          onClick={onResetSimulation}
          disabled={atStart && !isPlaying && !isPaused}
          className="inline-flex items-center gap-1 px-3 py-2 min-h-[40px] rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-600 disabled:opacity-40 transition-colors whitespace-nowrap"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{labels.resetSimulation}</span>
        </button>
      </div>
    </div>
  );
};
