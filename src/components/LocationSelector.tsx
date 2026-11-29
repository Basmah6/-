import React from 'react';
import {
  ArrowUpDown,
  AlertCircle,
  Accessibility,
  MapPin,
  Flag,
  Navigation,
} from 'lucide-react';
import {
  AppLanguage,
  FloorData,
  NavigationNode,
} from '../types/navigationTypes';
import { t } from '../services/i18n';

interface LocationSelectorProps {
  floors: FloorData[];
  nodes: NavigationNode[];
  startNodeId: string;
  endNodeId: string;
  onChangeStart: (nodeId: string) => void;
  onChangeEnd: (nodeId: string) => void;
  onSwap: () => void;
  onStartNavigation: () => void;
  preferAccessible: boolean;
  onToggleAccessible: (val: boolean) => void;
  verticalPreference: 'auto' | 'elevator' | 'stairs';
  onChangeVerticalPreference: (val: 'auto' | 'elevator' | 'stairs') => void;
  validationError: string | null;
  closedNodeIds: Set<string>;
  language: AppLanguage;
}

export const LocationSelector: React.FC<LocationSelectorProps> = ({
  floors,
  nodes,
  startNodeId,
  endNodeId,
  onChangeStart,
  onChangeEnd,
  onSwap,
  onStartNavigation,
  preferAccessible,
  onToggleAccessible,
  verticalPreference,
  onChangeVerticalPreference,
  validationError,
  closedNodeIds,
  language,
}) => {
  const isAr = language === 'ar';
  const labels = t(language);

  const floorMap = new Map(floors.map((f) => [f.id, f]));
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  const startNode = startNodeId ? nodeMap.get(startNodeId) : undefined;
  const endNode = endNodeId ? nodeMap.get(endNodeId) : undefined;

  // Group selectable nodes by floor (include all rooms, entrances, reception, waiting, elevators, stairs, and major intersections)
  const selectableNodesByFloor = floors.map((floor) => ({
    floor,
    items: nodes.filter(
      (n) =>
        n.floorId === floor.id &&
        n.type !== 'corridor'
    ),
  }));

  const formatNodeOption = (node: NavigationNode) => {
    const baseName = isAr ? node.name : node.nameEn;
    const isClosed = closedNodeIds.has(node.id) || (node.type === 'room' && !node.accessible);
    const code = node.roomCode ? ` (${node.roomCode})` : '';
    const closedTag = isClosed ? (isAr ? ' — مغلق/غير متصل' : ' — Closed') : '';
    return `${baseName}${code}${closedTag}`;
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 p-4 sm:p-5 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-base font-bold text-[#0B1F3A]">
          {isAr ? 'إعداد المسار والموقع' : 'Navigation Setup'}
        </h2>
        <button
          type="button"
          onClick={onSwap}
          disabled={!startNodeId && !endNodeId}
          title={labels.swapLocations}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg border border-slate-200 hover:border-[#0D9488] text-xs font-semibold text-[#0B1F3A] hover:text-[#0D9488] disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap"
        >
          <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{labels.swapLocations}</span>
        </button>
      </div>

      {/* Independent Start & Destination Selectors */}
      <div className="space-y-3">
        <div>
          <label
            htmlFor="start-location-select"
            className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1.5"
          >
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#0D9488]" aria-hidden="true" />
              <span>{labels.currentLocation}</span>
            </span>
            {startNode && (
              <span className="text-[11px] font-medium text-slate-500">
                {isAr
                  ? floorMap.get(startNode.floorId)?.name
                  : floorMap.get(startNode.floorId)?.nameEn}
              </span>
            )}
          </label>
          <select
            id="start-location-select"
            value={startNodeId}
            onChange={(e) => onChangeStart(e.target.value)}
            className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0D9488] focus:border-[#0D9488]"
          >
            <option value="">{labels.chooseCurrentPlaceholder}</option>
            {selectableNodesByFloor.map(({ floor, items }) => (
              <optgroup
                key={floor.id}
                label={isAr ? floor.name : floor.nameEn}
              >
                {items.map((node) => (
                  <option key={node.id} value={node.id}>
                    {formatNodeOption(node)}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="end-location-select"
            className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1.5"
          >
            <span className="inline-flex items-center gap-1.5">
              <Flag className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
              <span>{labels.destination}</span>
            </span>
            {endNode && (
              <span className="text-[11px] font-medium text-slate-500">
                {isAr
                  ? floorMap.get(endNode.floorId)?.name
                  : floorMap.get(endNode.floorId)?.nameEn}
              </span>
            )}
          </label>
          <select
            id="end-location-select"
            value={endNodeId}
            onChange={(e) => onChangeEnd(e.target.value)}
            className="w-full min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0D9488] focus:border-[#0D9488]"
          >
            <option value="">{labels.chooseDestPlaceholder}</option>
            {selectableNodesByFloor.map(({ floor, items }) => (
              <optgroup
                key={floor.id}
                label={isAr ? floor.name : floor.nameEn}
              >
                {items.map((node) => (
                  <option key={node.id} value={node.id}>
                    {formatNodeOption(node)}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
      </div>

      {/* Floor transition & Accessibility options */}
      <div className="pt-2 border-t border-slate-100 space-y-3">
        <div>
          <span className="block text-xs font-semibold text-slate-700 mb-1.5">
            {labels.routeMethodLabel}
          </span>
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                { id: 'auto', label: labels.methodAuto },
                { id: 'elevator', label: labels.methodElevator },
                { id: 'stairs', label: labels.methodStairs },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeVerticalPreference(opt.id)}
                disabled={preferAccessible && opt.id === 'stairs'}
                className={`py-1.5 px-2 min-h-[36px] rounded-md text-xs font-medium transition-colors whitespace-nowrap disabled:opacity-40 ${
                  verticalPreference === opt.id
                    ? 'bg-white text-[#0B1F3A] shadow-xs font-semibold'
                    : 'text-slate-600 hover:text-[#0B1F3A]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <label className="flex items-center gap-2.5 cursor-pointer select-none min-h-[40px]">
          <input
            type="checkbox"
            checked={preferAccessible}
            onChange={(e) => onToggleAccessible(e.target.checked)}
            className="w-4 h-4 rounded border-slate-300 text-[#0D9488] focus:ring-[#0D9488]"
          />
          <Accessibility className="w-4 h-4 text-[#0D9488] shrink-0" aria-hidden="true" />
          <span className="text-xs font-medium text-slate-700">
            {labels.accessibleRouteLabel}
          </span>
        </label>
      </div>

      {/* Validation Message */}
      {validationError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-800"
        >
          <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{validationError}</span>
        </div>
      )}

      {/* Primary Action */}
      <button
        type="button"
        onClick={onStartNavigation}
        className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-bold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0B1F3A]"
      >
        <Navigation className="w-4 h-4" aria-hidden="true" />
        <span>{labels.calculateRoute}</span>
      </button>

      <p className="text-[11px] text-slate-500 leading-relaxed">
        {isAr
          ? 'تلميح: يمكنك أيضًا النقر مباشرة على أي قاعة أو ممر في الخريطة لتحديده كموقع حالي أو وجهة.'
          : 'Tip: You can also click any room or node directly on the map to set it as your current location or destination.'}
      </p>
    </div>
  );
};
