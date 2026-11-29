import React from 'react';
import {
  Compass,
  WifiOff,
  Navigation,
  Building2,
  Layers,
  Accessibility,
  ArrowLeft,
  ArrowRight,
} from 'lucide-react';
import {
  AppLanguage,
  AppPage,
  AppSettings,
  BuildingData,
} from '../types/navigationTypes';
import {
  getFloorsForBuilding,
  getNodesForFloor,
} from '../services/navigationService';
import { IndoorMap } from '../components/IndoorMap';
import { t } from '../services/i18n';

interface HomePageProps {
  buildings: BuildingData[];
  selectedBuildingId: string;
  onSelectBuilding: (id: string) => void;
  onNavigatePage: (page: AppPage) => void;
  settings: AppSettings;
  closedNodeIds: Set<string>;
}

export const HomePage: React.FC<HomePageProps> = ({
  buildings,
  selectedBuildingId,
  onSelectBuilding,
  onNavigatePage,
  settings,
  closedNodeIds,
}) => {
  const language: AppLanguage = settings.language;
  const isAr = language === 'ar';
  const labels = t(language);

  const selectedBuilding =
    buildings.find((b) => b.id === selectedBuildingId) ?? buildings[0];
  const buildingFloors = getFloorsForBuilding(selectedBuilding.id);
  const previewFloor = buildingFloors[0];
  const previewNodes = previewFloor ? getNodesForFloor(previewFloor.id) : [];

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 space-y-8">
      {/* Hero Split Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
        {/* Welcome & Actions Column */}
        <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-[#0B1F3A] text-white flex items-center justify-center shrink-0">
                  <Compass className="w-6 h-6 text-[#2DD4BF]" aria-hidden="true" />
                </div>
                <div>
                  <span className="font-display text-xl font-extrabold text-[#0B1F3A]">
                    {isAr ? 'دُلني — DULLANI' : 'DULLANI — دُلني'}
                  </span>
                  <p className="text-xs text-slate-500">
                    {isAr
                      ? 'نموذج ملاحة داخلية للمباني الجامعية'
                      : 'University Indoor Wayfinding Prototype'}
                  </p>
                </div>
              </div>

              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E]">
                <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{labels.offlineReady}</span>
              </span>
            </div>

            <h1
              className="font-display text-2xl sm:text-3xl lg:text-4xl font-extrabold text-[#0B1F3A] leading-tight"
              style={{ textWrap: 'balance' }}
            >
              {labels.heroTitle}
            </h1>

            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
              {labels.heroSubtitle}
            </p>

            {/* Building Quick Selector */}
            <div className="pt-2 space-y-2">
              <label
                htmlFor="home-building-select"
                className="block text-xs font-semibold text-slate-700"
              >
                {labels.selectBuildingLabel}
              </label>
              <select
                id="home-building-select"
                value={selectedBuilding.id}
                onChange={(e) => onSelectBuilding(e.target.value)}
                className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
              >
                {buildings.map((b) => (
                  <option key={b.id} value={b.id}>
                    {isAr ? b.name : b.nameEn}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigatePage('navigation')}
                className="min-h-[46px] px-6 py-2.5 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <Navigation className="w-4 h-4" aria-hidden="true" />
                <span>{labels.startNavCta}</span>
              </button>

              <button
                type="button"
                onClick={() => onNavigatePage('buildings')}
                className="min-h-[46px] px-5 py-2.5 rounded-lg border border-slate-300 hover:border-[#0B1F3A] text-[#0B1F3A] text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
              >
                <Building2 className="w-4 h-4" aria-hidden="true" />
                <span>{isAr ? 'استعراض المباني' : 'Browse Buildings'}</span>
              </button>
            </div>

            <p className="text-[11px] text-slate-500 border-t border-slate-100 pt-3">
              {labels.heroDisclaimer}
            </p>
          </div>
        </div>

        {/* Interactive Floorplan Preview Column */}
        <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-5 sm:p-6 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-base font-bold text-[#0B1F3A]">
                {labels.mapPreviewTitle}
              </h2>
              <p className="text-xs text-slate-500">
                {isAr ? selectedBuilding.name : selectedBuilding.nameEn}
                {previewFloor
                  ? ` · ${isAr ? previewFloor.name : previewFloor.nameEn}`
                  : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigatePage('navigation')}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0D9488] hover:text-[#0F766E] whitespace-nowrap"
            >
              <span>{labels.openBuildingMap}</span>
              {isAr ? (
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              )}
            </button>
          </div>

          {previewFloor && (
            <IndoorMap
              floor={previewFloor}
              nodes={previewNodes}
              allBuildingNodes={previewNodes}
              startNodeId=""
              endNodeId=""
              route={null}
              currentStepIndex={0}
              closedNodeIds={closedNodeIds}
              settings={settings}
              isNavigating={false}
              onSetStartNode={() => {}}
              onSetEndNode={() => {}}
              previewOnly={true}
            />
          )}

          <div className="grid grid-cols-3 gap-3 pt-1 text-center border-t border-slate-100">
            <div className="pt-2">
              <span className="block font-display text-lg font-extrabold text-[#0B1F3A] tabular-nums">
                {buildingFloors.length}
              </span>
              <span className="text-xs text-slate-500">
                {isAr ? 'طوابق متصلة' : 'Connected Floors'}
              </span>
            </div>
            <div className="pt-2 border-x border-slate-100">
              <span className="block font-display text-lg font-extrabold text-[#0B1F3A] tabular-nums">
                {selectedBuilding.totalAreaSqm.toLocaleString(
                  isAr ? 'ar-SA' : 'en-US'
                )}
              </span>
              <span className="text-xs text-slate-500">
                {isAr ? 'م² مساحة تجريبية' : 'sqm Demo Area'}
              </span>
            </div>
            <div className="pt-2">
              <span className="block font-display text-lg font-extrabold text-[#0D9488]">
                A*
              </span>
              <span className="text-xs text-slate-500">
                {isAr ? 'محرك مسارات محلي' : 'Local Path Engine'}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Strip */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2">
          <div className="w-9 h-9 rounded-lg bg-[#0B1F3A]/5 text-[#0B1F3A] flex items-center justify-center">
            <Layers className="w-5 h-5" aria-hidden="true" />
          </div>
          <h3 className="font-display text-sm font-bold text-[#0B1F3A]">
            {isAr ? 'تنقل سلس بين الطوابق' : 'Multi-Floor Wayfinding'}
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            {isAr
              ? 'حساب مسارات متصل بين الطابق الأرضي والأول والثاني عبر المصاعد أو الدرج مع تحديث تلقائي للخريطة عند الانتقال.'
              : 'Connected multi-floor routing across Ground, First, and Second floors via elevators or stairs with automatic map switching.'}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2">
          <div className="w-9 h-9 rounded-lg bg-[#0D9488]/10 text-[#0D9488] flex items-center justify-center">
            <Accessibility className="w-5 h-5" aria-hidden="true" />
          </div>
          <h3 className="font-display text-sm font-bold text-[#0B1F3A]">
            {isAr ? 'خيارات الوصول الميسر' : 'Accessible Routing'}
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            {isAr
              ? 'إمكانية تفضيل المسارات عبر المصاعد وتجنب الدرج لتسهيل حركة ذوي الإعاقة الحركية والزوار.'
              : 'Optional elevator-prioritized routing avoiding stairs for wheelchair and mobility accessibility.'}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2">
          <div className="w-9 h-9 rounded-lg bg-[#0B1F3A]/5 text-[#0B1F3A] flex items-center justify-center">
            <WifiOff className="w-5 h-5" aria-hidden="true" />
          </div>
          <h3 className="font-display text-sm font-bold text-[#0B1F3A]">
            {isAr ? 'توجيه محلي بدون إنترنت' : '100% Local Offline Engine'}
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            {isAr
              ? 'يعمل محرك التوجيه والخرائط التفاعلية ومحاكاة الحركة محليًا بالكامل مع حفظ الإعدادات والسجل في المتصفح.'
              : 'All pathfinding, floorplans, and simulation run locally in the browser with LocalStorage persistence.'}
          </p>
        </div>
      </section>
    </div>
  );
};
