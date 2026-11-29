import React from 'react';
import { Building2, ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { AppLanguage, BuildingData } from '../types/navigationTypes';
import { getFloorsForBuilding, getNodesForBuilding } from '../services/navigationService';

interface BuildingSelectorProps {
  buildings: BuildingData[];
  selectedBuildingId: string;
  onSelectBuilding: (buildingId: string) => void;
  onOpenMap?: (buildingId: string) => void;
  language: AppLanguage;
  compact?: boolean;
}

export const BuildingSelector: React.FC<BuildingSelectorProps> = ({
  buildings,
  selectedBuildingId,
  onSelectBuilding,
  onOpenMap,
  language,
  compact = false,
}) => {
  const isAr = language === 'ar';

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {buildings.map((building) => {
        const isSelected = building.id === selectedBuildingId;
        const floors = getFloorsForBuilding(building.id);
        const nodes = getNodesForBuilding(building.id);
        const roomsCount = nodes.filter(
          (n) => n.type === 'room' || n.type === 'reception' || n.type === 'waiting'
        ).length;

        return (
          <div
            key={building.id}
            className={`rounded-xl border bg-white p-5 transition-colors flex flex-col justify-between gap-4 ${
              isSelected
                ? 'border-[#0D9488] ring-1 ring-[#0D9488]/30'
                : 'border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="space-y-2.5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                      isSelected
                        ? 'bg-[#0B1F3A] text-[#2DD4BF]'
                        : 'bg-slate-100 text-[#0B1F3A]'
                    }`}
                  >
                    <Building2 className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="font-display text-base font-bold text-[#0B1F3A]">
                      {isAr ? building.name : building.nameEn}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {isAr ? building.campus : building.campusEn}
                    </p>
                  </div>
                </div>
                {isSelected && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0D9488] shrink-0">
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>{isAr ? 'محدد' : 'Selected'}</span>
                  </span>
                )}
              </div>

              {!compact && (
                <p className="text-sm text-slate-600 leading-relaxed">
                  {isAr ? building.description : building.descriptionEn}
                </p>
              )}

              <div className="flex items-center flex-wrap gap-2 text-xs text-slate-500 tabular-nums pt-1">
                <span>
                  {floors.length} {isAr ? 'طوابق' : 'Floors'}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {roomsCount} {isAr ? 'قاعة ومرفق' : 'Rooms & Facilities'}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {building.hasElevator
                    ? isAr
                      ? 'مصعد ودرج'
                      : 'Elevator & Stairs'
                    : isAr
                    ? 'درج فقط'
                    : 'Stairs Only'}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {building.totalAreaSqm.toLocaleString(isAr ? 'ar-SA' : 'en-US')}{' '}
                  {isAr ? 'م²' : 'sqm'}
                </span>
              </div>

              {!compact && (
                <div className="pt-2 border-t border-slate-100 text-xs text-slate-500">
                  <span className="font-medium text-slate-700">
                    {isAr ? 'الطوابق المتاحة: ' : 'Available Floors: '}
                  </span>
                  {floors.map((f) => (isAr ? f.name : f.nameEn)).join(' · ')}
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => onSelectBuilding(building.id)}
                className={`px-4 py-2 min-h-[40px] rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                  isSelected
                    ? 'bg-slate-100 text-[#0B1F3A] hover:bg-slate-200'
                    : 'bg-[#0B1F3A] text-white hover:bg-[#132F54]'
                }`}
              >
                {isSelected
                  ? isAr
                    ? 'المبنى النشط'
                    : 'Active Building'
                  : isAr
                  ? 'اختيار المبنى'
                  : 'Select Building'}
              </button>

              {onOpenMap && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectBuilding(building.id);
                    onOpenMap(building.id);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 min-h-[40px] rounded-lg border border-slate-200 hover:border-[#0D9488] text-xs font-semibold text-[#0B1F3A] hover:text-[#0D9488] transition-colors whitespace-nowrap"
                >
                  <span>{isAr ? 'فتح خريطة المبنى' : 'Open Building Map'}</span>
                  {isAr ? (
                    <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};
