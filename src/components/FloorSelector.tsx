import React from 'react';
import { Layers } from 'lucide-react';
import { AppLanguage, FloorData } from '../types/navigationTypes';

interface FloorSelectorProps {
  floors: FloorData[];
  activeFloorId: string;
  onSelectFloor: (floorId: string) => void;
  startFloorId?: string;
  endFloorId?: string;
  language: AppLanguage;
}

export const FloorSelector: React.FC<FloorSelectorProps> = ({
  floors,
  activeFloorId,
  onSelectFloor,
  startFloorId,
  endFloorId,
  language,
}) => {
  return (
    <div
      className="flex items-center gap-1.5 flex-wrap"
      role="tablist"
      aria-label={language === 'ar' ? 'اختيار الطابق' : 'Select Floor'}
    >
      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 me-1">
        <Layers className="w-3.5 h-3.5" aria-hidden="true" />
        <span>{language === 'ar' ? 'الطابق:' : 'Floor:'}</span>
      </span>
      <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg border border-slate-200">
        {floors.map((floor) => {
          const isActive = floor.id === activeFloorId;
          const hasStart = floor.id === startFloorId;
          const hasEnd = floor.id === endFloorId;

          return (
            <button
              key={floor.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectFloor(floor.id)}
              className={`relative px-3 py-1.5 min-h-[36px] text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D9488] ${
                isActive
                  ? 'bg-[#0B1F3A] text-white shadow-xs'
                  : 'text-slate-700 hover:text-[#0B1F3A] hover:bg-white/60'
              }`}
            >
              <span>{language === 'ar' ? floor.name : floor.nameEn}</span>
              {(hasStart || hasEnd) && (
                <span className="inline-flex items-center gap-0.5 text-[10px]">
                  {hasStart && (
                    <span
                      title={language === 'ar' ? 'الموقع الحالي' : 'Current Location'}
                      className={`inline-block w-2 h-2 rounded-full ${
                        isActive ? 'bg-[#2DD4BF]' : 'bg-[#0D9488]'
                      }`}
                    />
                  )}
                  {hasEnd && (
                    <span
                      title={language === 'ar' ? 'الوجهة' : 'Destination'}
                      className="inline-block w-2 h-2 rounded-full bg-amber-400"
                    />
                  )}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
