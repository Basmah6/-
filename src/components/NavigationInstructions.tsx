import React from 'react';
import {
  ArrowUp,
  CornerUpRight,
  CornerUpLeft,
  RotateCcw,
  ArrowUpFromLine,
  ArrowDownFromLine,
  CheckCircle2,
  Camera,
} from 'lucide-react';
import {
  AppLanguage,
  DirectionType,
  FloorData,
  NavigationNode,
  RouteResult,
} from '../types/navigationTypes';
import { t } from '../services/i18n';

interface NavigationInstructionsProps {
  route: RouteResult;
  currentStepIndex: number;
  floors: FloorData[];
  nodeMap: Map<string, NavigationNode>;
  language: AppLanguage;
  onSelectStep: (stepIdx: number) => void;
  onOpenCameraMode: () => void;
}

export function renderDirectionIcon(
  direction: DirectionType,
  className = 'w-6 h-6'
) {
  switch (direction) {
    case 'right':
    case 'slight-right':
      return <CornerUpRight className={className} aria-hidden="true" />;
    case 'left':
    case 'slight-left':
      return <CornerUpLeft className={className} aria-hidden="true" />;
    case 'u-turn':
      return <RotateCcw className={className} aria-hidden="true" />;
    case 'elevator-up':
    case 'stairs-up':
      return <ArrowUpFromLine className={className} aria-hidden="true" />;
    case 'elevator-down':
    case 'stairs-down':
      return <ArrowDownFromLine className={className} aria-hidden="true" />;
    case 'arrive':
      return <CheckCircle2 className={className} aria-hidden="true" />;
    default:
      return <ArrowUp className={className} aria-hidden="true" />;
  }
}

export const NavigationInstructions: React.FC<NavigationInstructionsProps> = ({
  route,
  currentStepIndex,
  floors,
  nodeMap,
  language,
  onSelectStep,
  onOpenCameraMode,
}) => {
  const isAr = language === 'ar';
  const labels = t(language);
  const floorMap = new Map(floors.map((f) => [f.id, f]));

  const currentStep = route.steps[currentStepIndex] ?? route.steps[0];
  const totalSteps = route.steps.length;
  const remainingSteps = Math.max(0, totalSteps - 1 - currentStepIndex);
  const progressPercent =
    totalSteps > 1
      ? Math.round((currentStepIndex / (totalSteps - 1)) * 100)
      : 100;

  const startNode = nodeMap.get(route.nodeIds[0]);
  const currentNode = nodeMap.get(currentStep.nodeId);
  const endNode = nodeMap.get(route.nodeIds[route.nodeIds.length - 1]);

  const currentFloor = currentNode ? floorMap.get(currentNode.floorId) : undefined;
  const destFloor = endNode ? floorMap.get(endNode.floorId) : undefined;

  return (
    <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
      {/* Active Next Instruction Banner */}
      <div className="bg-[#0B1F3A] text-white p-4 sm:p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-[#0D9488] text-white flex items-center justify-center shrink-0">
              {renderDirectionIcon(currentStep.direction, 'w-7 h-7')}
            </div>
            <div>
              <span className="block text-[11px] font-medium text-[#2DD4BF] mb-0.5">
                {isAr ? 'التوجيه الحالي' : 'Next Instruction'}
              </span>
              <p className="font-display text-base sm:text-lg font-bold leading-snug">
                {isAr ? currentStep.instructionAr : currentStep.instructionEn}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenCameraMode}
            className="inline-flex items-center gap-1.5 px-3 py-2 min-h-[38px] rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Camera className="w-4 h-4 text-[#2DD4BF]" aria-hidden="true" />
            <span className="hidden sm:inline">{labels.cameraModeBtn}</span>
            <span className="sm:hidden">{isAr ? 'الكاميرا' : 'Camera'}</span>
          </button>
        </div>

        {/* Route Meta & Floor Summary */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-3 border-t border-white/10 text-xs">
          <div>
            <span className="block text-slate-300 text-[11px]">
              {isAr ? 'الطابق الحالي' : 'Current Floor'}
            </span>
            <span className="font-semibold text-white">
              {currentFloor
                ? isAr
                  ? currentFloor.name
                  : currentFloor.nameEn
                : '—'}
            </span>
          </div>
          <div>
            <span className="block text-slate-300 text-[11px]">
              {isAr ? 'طابق الوجهة' : 'Destination Floor'}
            </span>
            <span className="font-semibold text-white">
              {destFloor ? (isAr ? destFloor.name : destFloor.nameEn) : '—'}
            </span>
          </div>
          <div>
            <span className="block text-slate-300 text-[11px]">
              {labels.stepsRemaining}
            </span>
            <span className="font-semibold tabular-nums text-[#2DD4BF]">
              {remainingSteps} {isAr ? 'من' : 'of'} {totalSteps - 1}
            </span>
          </div>
          <div>
            <span className="block text-slate-300 text-[11px]">
              {isAr ? 'المسافة الكلية' : 'Total Distance'}
            </span>
            <span className="font-semibold tabular-nums text-white">
              {route.totalDistanceMeters} {isAr ? 'متر' : 'm'} · ~
              {route.estimatedSeconds} {isAr ? 'ث' : 's'}
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] text-slate-300 tabular-nums">
            <span>
              {startNode ? (isAr ? startNode.name : startNode.nameEn) : ''} →{' '}
              {endNode ? (isAr ? endNode.name : endNode.nameEn) : ''}
            </span>
            <span>{progressPercent}%</span>
          </div>
          <div
            className="w-full h-2 bg-white/15 rounded-full overflow-hidden"
            role="progressbar"
            aria-valuenow={progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full bg-[#2DD4BF] transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Step-by-Step List */}
      <div className="p-4 max-h-64 overflow-y-auto divide-y divide-slate-100">
        {route.steps.map((step, idx) => {
          const isCurrent = idx === currentStepIndex;
          const isDone = idx < currentStepIndex;
          const stepFloor = floorMap.get(step.floorId);

          return (
            <button
              key={`${step.nodeId}-${idx}`}
              type="button"
              onClick={() => onSelectStep(idx)}
              className={`w-full text-start py-2.5 px-2.5 rounded-lg flex items-center gap-3 transition-colors ${
                isCurrent
                  ? 'bg-[#0D9488]/10 text-[#0B1F3A]'
                  : isDone
                  ? 'text-slate-400 hover:bg-slate-50'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span
                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-xs font-bold tabular-nums ${
                  isCurrent
                    ? 'bg-[#0D9488] text-white'
                    : isDone
                    ? 'bg-slate-200 text-slate-600'
                    : 'bg-slate-100 text-[#0B1F3A]'
                }`}
              >
                {idx + 1}
              </span>
              <span className="flex-1 min-w-0">
                <span
                  className={`block text-xs sm:text-sm ${
                    isCurrent ? 'font-bold' : 'font-medium'
                  }`}
                >
                  {isAr ? step.instructionAr : step.instructionEn}
                </span>
                <span className="block text-[11px] text-slate-400">
                  {stepFloor ? (isAr ? stepFloor.name : stepFloor.nameEn) : ''}
                  {step.distanceMeters > 0
                    ? ` · ${step.distanceMeters} ${isAr ? 'م' : 'm'}`
                    : ''}
                </span>
              </span>
              <span className="shrink-0 text-slate-400">
                {renderDirectionIcon(step.direction, 'w-4 h-4')}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
