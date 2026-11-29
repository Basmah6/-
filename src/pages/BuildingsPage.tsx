import React from 'react';
import { Info } from 'lucide-react';
import { AppLanguage, BuildingData } from '../types/navigationTypes';
import { BuildingSelector } from '../components/BuildingSelector';

interface BuildingsPageProps {
  buildings: BuildingData[];
  selectedBuildingId: string;
  onSelectBuilding: (buildingId: string) => void;
  onOpenBuildingMap: (buildingId: string) => void;
  language: AppLanguage;
}

export const BuildingsPage: React.FC<BuildingsPageProps> = ({
  buildings,
  selectedBuildingId,
  onSelectBuilding,
  onOpenBuildingMap,
  language,
}) => {
  const isAr = language === 'ar';

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="space-y-1.5">
        <h1 className="font-display text-2xl font-extrabold text-[#0B1F3A]">
          {isAr ? 'اختيار المبنى الجامعي' : 'Select University Building'}
        </h1>
        <p className="text-sm text-slate-600">
          {isAr
            ? 'اختر المبنى للاطلاع على الطوابق المتوفرة والمرافق وفتح خريطة الملاحة الداخلية.'
            : 'Choose a building to view available floors, facilities, and open the interactive indoor map.'}
        </p>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl bg-white border border-slate-200 p-4 text-xs text-slate-600">
        <Info className="w-4 h-4 text-[#0D9488] shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          {isAr
            ? 'بيئة عرض تجريبية مستلهمة من مباني جامعة أم القرى: جميع المخططات وأسماء القاعات والمسارات في هذا النموذج بيانات توضيحية تجريبية ولا تمثل المخططات المعمارية الفعلية للجامعة.'
            : 'Umm Al-Qura University demonstration environment: all blueprints, room names, and paths in this prototype are illustrative demonstration data and do not represent actual university architectural plans.'}
        </span>
      </div>

      <BuildingSelector
        buildings={buildings}
        selectedBuildingId={selectedBuildingId}
        onSelectBuilding={onSelectBuilding}
        onOpenMap={onOpenBuildingMap}
        language={language}
      />
    </div>
  );
};
