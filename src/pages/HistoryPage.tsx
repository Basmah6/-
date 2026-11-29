import React from 'react';
import { History, Trash2, RotateCcw, CheckCircle2, XCircle } from 'lucide-react';
import { AppLanguage, NavigationHistoryItem } from '../types/navigationTypes';
import { t } from '../services/i18n';

interface HistoryPageProps {
  history: NavigationHistoryItem[];
  language: AppLanguage;
  onRepeatTrip: (item: NavigationHistoryItem) => void;
  onClearHistory: () => void;
  onGoToNavigation: () => void;
}

export const HistoryPage: React.FC<HistoryPageProps> = ({
  history,
  language,
  onRepeatTrip,
  onClearHistory,
  onGoToNavigation,
}) => {
  const isAr = language === 'ar';
  const labels = t(language);

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat(isAr ? 'ar-SA' : 'en-US', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-[#0B1F3A]">
            {isAr ? 'سجل رحلات التوجيه' : 'Navigation History'}
          </h1>
          <p className="text-sm text-slate-600">
            {isAr
              ? 'جميع المسارات المكتملة والملغاة المحفوظة محليًا على جهازك.'
              : 'All completed and cancelled routes stored locally in your browser.'}
          </p>
        </div>

        {history.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-lg border border-red-200 text-red-700 hover:bg-red-50 text-xs font-semibold transition-colors whitespace-nowrap"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>{labels.clearHistory}</span>
          </button>
        )}
      </div>

      {history.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center space-y-4">
          <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
            <History className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 className="font-display text-base font-bold text-[#0B1F3A]">
              {labels.noHistory}
            </h2>
            <p className="text-xs text-slate-500">
              {isAr
                ? 'ابدأ رحلة توجيه جديدة داخل أي مبنى ليتم حفظها هنا تلقائيًا.'
                : 'Start a navigation session in any building to record it here.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToNavigation}
            className="min-h-[42px] px-5 py-2 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-bold transition-colors"
          >
            {labels.startNavCta}
          </button>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100 overflow-hidden">
          {history.map((item) => {
            const completed = item.status === 'completed';
            return (
              <div
                key={item.id}
                className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-display text-sm sm:text-base font-bold text-[#0B1F3A]">
                      {item.startName} ← {item.endName}
                    </span>
                  </div>
                  <div className="flex items-center flex-wrap gap-2 text-xs text-slate-500 tabular-nums">
                    <span>{item.buildingName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatDate(item.timestamp)}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {item.distanceMeters} {isAr ? 'متر' : 'm'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={`inline-flex items-center gap-1 font-semibold ${
                        completed ? 'text-[#0F766E]' : 'text-slate-500'
                      }`}
                    >
                      {completed ? (
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>
                        {completed
                          ? isAr
                            ? 'مكتمل'
                            : 'Completed'
                          : isAr
                          ? 'ملغي'
                          : 'Cancelled'}
                      </span>
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onRepeatTrip(item)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-lg border border-slate-200 hover:border-[#0D9488] text-xs font-semibold text-[#0B1F3A] hover:text-[#0D9488] transition-colors whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isAr ? 'إعادة التوجيه' : 'Repeat Route'}</span>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
