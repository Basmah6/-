import React from 'react';
import { RotateCcw, Lock, Unlock } from 'lucide-react';
import { AppSettings, NavigationNode } from '../types/navigationTypes';
import { t } from '../services/i18n';

interface SettingsPageProps {
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  buildingNodes: NavigationNode[];
  closedNodeIds: Set<string>;
  onToggleNodeClosed: (nodeId: string) => void;
  onResetAllData: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  onUpdateSettings,
  buildingNodes,
  closedNodeIds,
  onToggleNodeClosed,
  onResetAllData,
}) => {
  const isAr = settings.language === 'ar';
  const labels = t(settings.language);

  const editableRooms = buildingNodes.filter(
    (n) => n.type === 'room' || n.type === 'elevator' || n.type === 'stairs'
  );

  return (
    <div className="max-w-[1000px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="space-y-1">
        <h1 className="font-display text-2xl font-extrabold text-[#0B1F3A]">
          {isAr ? 'الإعدادات وتفضيلات الخريطة' : 'Settings & Map Preferences'}
        </h1>
        <p className="text-sm text-slate-600">{labels.saveSettingsNote}</p>
      </div>

      {/* General & Navigation Preferences */}
      <section className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
        <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-sm font-bold text-[#0B1F3A]">
              {isAr ? 'لغة الواجهة' : 'Interface Language'}
            </h2>
            <p className="text-xs text-slate-500">
              {isAr
                ? 'اللغة العربية هي اللغة الافتراضية للنظام'
                : 'Arabic is the default system language'}
            </p>
          </div>
          <div className="inline-flex p-1 bg-slate-100 rounded-lg border border-slate-200 self-start">
            <button
              type="button"
              onClick={() => onUpdateSettings({ language: 'ar' })}
              className={`px-3.5 py-1.5 min-h-[36px] rounded-md text-xs font-semibold transition-colors ${
                settings.language === 'ar'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              العربية
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ language: 'en' })}
              className={`px-3.5 py-1.5 min-h-[36px] rounded-md text-xs font-semibold transition-colors ${
                settings.language === 'en'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'text-slate-600 hover:text-[#0B1F3A]'
              }`}
            >
              English
            </button>
          </div>
        </div>

        <label className="p-5 flex items-center justify-between gap-4 cursor-pointer">
          <div>
            <span className="block font-display text-sm font-bold text-[#0B1F3A]">
              {isAr ? 'التنبيهات الصوتية للخطوات' : 'Navigation Audio Cues'}
            </span>
            <span className="block text-xs text-slate-500">
              {isAr
                ? 'إصدار نغمة خفيفة عند الانتقال بين الخطوات أو عند الوصول'
                : 'Play a subtle offline chime on step progress and arrival'}
            </span>
          </div>
          <input
            type="checkbox"
            checked={settings.soundEnabled}
            onChange={(e) => onUpdateSettings({ soundEnabled: e.target.checked })}
            className="w-5 h-5 rounded border-slate-300 text-[#0D9488] focus:ring-[#0D9488]"
          />
        </label>

        <label className="p-5 flex items-center justify-between gap-4 cursor-pointer">
          <div>
            <span className="block font-display text-sm font-bold text-[#0B1F3A]">
              {isAr
                ? 'تفضيل المسارات الميسرة افتراضيًا'
                : 'Default to Accessible Routes'}
            </span>
            <span className="block text-xs text-slate-500">
              {isAr
                ? 'إعطاء الأولوية للمصاعد وتجنب الدرج عند حساب المسار'
                : 'Prioritize elevators and exclude stairs when calculating routes'}
            </span>
          </div>
          <input
            type="checkbox"
            checked={settings.preferAccessibleRoute}
            onChange={(e) =>
              onUpdateSettings({ preferAccessibleRoute: e.target.checked })
            }
            className="w-5 h-5 rounded border-slate-300 text-[#0D9488] focus:ring-[#0D9488]"
          />
        </label>

        <label className="p-5 flex items-center justify-between gap-4 cursor-pointer">
          <div>
            <span className="block font-display text-sm font-bold text-[#0B1F3A]">
              {isAr ? 'تعليمات توجيه مفصلة بالمسافات' : 'Detailed Distance Instructions'}
            </span>
            <span className="block text-xs text-slate-500">
              {isAr
                ? 'عرض المسافة التقديرية بالأمتار داخل كل خطوة توجيه'
                : 'Include estimated meter distances inside turn-by-turn steps'}
            </span>
          </div>
          <input
            type="checkbox"
            checked={settings.detailedInstructions}
            onChange={(e) =>
              onUpdateSettings({ detailedInstructions: e.target.checked })
            }
            className="w-5 h-5 rounded border-slate-300 text-[#0D9488] focus:ring-[#0D9488]"
          />
        </label>

        <div className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <span className="block font-display text-sm font-bold text-[#0B1F3A]">
              {isAr ? 'سرعة محاكاة الحركة' : 'Movement Simulation Speed'}
            </span>
            <span className="block text-xs text-slate-500">
              {isAr
                ? 'الفاصل الزمني بين كل خطوة وأخرى أثناء المحاكاة التلقائية'
                : 'Interval between steps during automatic route simulation'}
            </span>
          </div>
          <div className="inline-flex p-1 bg-slate-100 rounded-lg border border-slate-200 self-start">
            {[
              { ms: 2000, labelAr: 'بطيء', labelEn: 'Slow' },
              { ms: 1400, labelAr: 'متوسط', labelEn: 'Normal' },
              { ms: 800, labelAr: 'سريع', labelEn: 'Fast' },
            ].map((opt) => (
              <button
                key={opt.ms}
                type="button"
                onClick={() => onUpdateSettings({ simulationSpeedMs: opt.ms })}
                className={`px-3 py-1.5 min-h-[36px] rounded-md text-xs font-semibold transition-colors ${
                  settings.simulationSpeedMs === opt.ms
                    ? 'bg-[#0B1F3A] text-white'
                    : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                {isAr ? opt.labelAr : opt.labelEn}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Map Display Preferences */}
      <section className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100">
        <div className="p-5">
          <h2 className="font-display text-base font-bold text-[#0B1F3A]">
            {isAr ? 'تفضيلات عرض الخريطة الداخلية' : 'Indoor Map Display Preferences'}
          </h2>
        </div>

        <label className="p-5 flex items-center justify-between gap-4 cursor-pointer">
          <span className="text-sm font-medium text-[#0B1F3A]">
            {isAr ? 'إظهار مسميات القاعات والمرافق على الخريطة' : 'Show Room & Facility Labels'}
          </span>
          <input
            type="checkbox"
            checked={settings.showRoomLabels}
            onChange={(e) => onUpdateSettings({ showRoomLabels: e.target.checked })}
            className="w-5 h-5 rounded border-slate-300 text-[#0D9488] focus:ring-[#0D9488]"
          />
        </label>

        <label className="p-5 flex items-center justify-between gap-4 cursor-pointer">
          <span className="text-sm font-medium text-[#0B1F3A]">
            {isAr ? 'إظهار نقاط الممرات والتقاطعات' : 'Show Corridor & Junction Nodes'}
          </span>
          <input
            type="checkbox"
            checked={settings.showCorridorNodes}
            onChange={(e) =>
              onUpdateSettings({ showCorridorNodes: e.target.checked })
            }
            className="w-5 h-5 rounded border-slate-300 text-[#0D9488] focus:ring-[#0D9488]"
          />
        </label>

        <label className="p-5 flex items-center justify-between gap-4 cursor-pointer">
          <span className="text-sm font-medium text-[#0B1F3A]">
            {isAr ? 'إظهار الشبكة الهندسية للخلفية' : 'Show Architectural Grid'}
          </span>
          <input
            type="checkbox"
            checked={settings.showMapGrid}
            onChange={(e) => onUpdateSettings({ showMapGrid: e.target.checked })}
            className="w-5 h-5 rounded border-slate-300 text-[#0D9488] focus:ring-[#0D9488]"
          />
        </label>

        <label className="p-5 flex items-center justify-between gap-4 cursor-pointer">
          <span className="text-sm font-medium text-[#0B1F3A]">
            {isAr ? 'وضع التباين العالي للخريطة' : 'High-Contrast Map Mode'}
          </span>
          <input
            type="checkbox"
            checked={settings.highContrastMap}
            onChange={(e) =>
              onUpdateSettings({ highContrastMap: e.target.checked })
            }
            className="w-5 h-5 rounded border-slate-300 text-[#0D9488] focus:ring-[#0D9488]"
          />
        </label>
      </section>

      {/* Locally Editable Demonstration Data (Room/Connector Availability) */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 space-y-4">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h2 className="font-display text-base font-bold text-[#0B1F3A]">
              {isAr
                ? 'إدارة حالة المرافق محليًا (بيانات تجريبية قابلة للتعديل)'
                : 'Local Facility Status (Editable Demo Data)'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isAr
                ? 'يمكنك إغلاق أو فتح أي قاعة أو مصعد أو درج لاختبار إعادة حساب المسارات البديلة.'
                : 'Toggle any room, elevator, or staircase closed to test dynamic rerouting.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onResetAllData}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[38px] rounded-lg border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-[#0B1F3A] whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{isAr ? 'استعادة البيانات الافتراضية' : 'Reset Demo Defaults'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-64 overflow-y-auto pt-1">
          {editableRooms.map((node) => {
            const isClosed = closedNodeIds.has(node.id);
            return (
              <button
                key={node.id}
                type="button"
                onClick={() => onToggleNodeClosed(node.id)}
                className={`flex items-center justify-between gap-2 px-3 py-2 min-h-[42px] rounded-lg border text-xs font-medium transition-colors text-start ${
                  isClosed
                    ? 'bg-red-50 border-red-200 text-red-800'
                    : 'bg-slate-50 border-slate-200 text-[#0B1F3A] hover:border-[#0D9488]'
                }`}
              >
                <span className="truncate">
                  {isAr ? node.name : node.nameEn}
                </span>
                <span className="inline-flex items-center gap-1 shrink-0 font-semibold">
                  {isClosed ? (
                    <>
                      <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{isAr ? 'مغلق' : 'Closed'}</span>
                    </>
                  ) : (
                    <>
                      <Unlock className="w-3.5 h-3.5 text-[#0D9488]" aria-hidden="true" />
                      <span>{isAr ? 'متاح' : 'Open'}</span>
                    </>
                  )}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
