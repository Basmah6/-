import React from 'react';
import { CheckCircle2, RotateCcw, Home } from 'lucide-react';
import {
  AppLanguage,
  FloorData,
  NavigationNode,
} from '../types/navigationTypes';
import { t } from '../services/i18n';

interface ArrivalScreenProps {
  destinationNode: NavigationNode;
  destinationFloor?: FloorData;
  totalDistanceMeters: number;
  stepsCount: number;
  language: AppLanguage;
  onStartNewNavigation: () => void;
  onReturnHome: () => void;
}

export const ArrivalScreen: React.FC<ArrivalScreenProps> = ({
  destinationNode,
  destinationFloor,
  totalDistanceMeters,
  stepsCount,
  language,
  onStartNewNavigation,
  onReturnHome,
}) => {
  const isAr = language === 'ar';
  const labels = t(language);

  return (
    <div
      role="status"
      aria-live="polite"
      className="bg-white rounded-xl border border-[#0D9488] p-6 sm:p-8 text-center space-y-5"
    >
      <div className="w-16 h-16 rounded-2xl bg-[#0D9488]/10 text-[#0D9488] flex items-center justify-center mx-auto">
        <CheckCircle2 className="w-9 h-9" aria-hidden="true" />
      </div>

      <div className="space-y-2 max-w-md mx-auto">
        <span className="inline-block text-xs font-semibold text-[#0D9488]">
          {isAr ? 'اكتملت رحلة التوجيه' : 'Navigation Complete'}
        </span>
        <h2 className="font-display text-2xl font-extrabold text-[#0B1F3A]">
          {labels.arrivalTitle}
        </h2>
        <p className="text-base font-bold text-[#0B1F3A]">
          {isAr ? destinationNode.name : destinationNode.nameEn}
        </p>
        <p className="text-xs text-slate-500 tabular-nums">
          {destinationFloor
            ? isAr
              ? destinationFloor.name
              : destinationFloor.nameEn
            : ''}
          {' · '}
          {totalDistanceMeters} {isAr ? 'متر' : 'm'}
          {' · '}
          {stepsCount} {isAr ? 'خطوات' : 'steps'}
        </p>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
        <button
          type="button"
          onClick={onStartNewNavigation}
          className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          <span>{labels.startNewNav}</span>
        </button>
        <button
          type="button"
          onClick={onReturnHome}
          className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-lg border border-slate-300 hover:bg-slate-50 text-[#0B1F3A] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
        >
          <Home className="w-4 h-4" aria-hidden="true" />
          <span>{labels.returnHome}</span>
        </button>
      </div>
    </div>
  );
};
