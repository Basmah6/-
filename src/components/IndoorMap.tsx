import React, { useRef, useState } from 'react';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  MapPin,
  Flag,
  Navigation,
  X,
} from 'lucide-react';
import {
  AppLanguage,
  AppSettings,
  FloorData,
  FloorSpace,
  NavigationNode,
  RouteResult,
} from '../types/navigationTypes';
import { MapNode } from './MapNode';
import { RoutePath } from './RoutePath';
import { t } from '../services/i18n';

interface IndoorMapProps {
  floor: FloorData;
  nodes: NavigationNode[];
  allBuildingNodes: NavigationNode[];
  startNodeId: string;
  endNodeId: string;
  simulatedNodeId?: string;
  route: RouteResult | null;
  currentStepIndex: number;
  closedNodeIds: Set<string>;
  settings: AppSettings;
  isNavigating: boolean;
  onSetStartNode: (nodeId: string) => void;
  onSetEndNode: (nodeId: string) => void;
  onJumpLocationDuringNav?: (nodeId: string) => void;
  previewOnly?: boolean;
}

export const IndoorMap: React.FC<IndoorMapProps> = ({
  floor,
  nodes,
  allBuildingNodes,
  startNodeId,
  endNodeId,
  simulatedNodeId,
  route,
  currentStepIndex,
  closedNodeIds,
  settings,
  isNavigating,
  onSetStartNode,
  onSetEndNode,
  onJumpLocationDuringNav,
  previewOnly = false,
}) => {
  const language: AppLanguage = settings.language;
  const isAr = language === 'ar';
  const labels = t(language);

  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [selectedNode, setSelectedNode] = useState<NavigationNode | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(
    null
  );

  const nodeMap = new Map(allBuildingNodes.map((n) => [n.id, n]));
  const activeCurrentId = simulatedNodeId || startNodeId;
  const routeNodeSet = new Set(route?.valid ? route.nodeIds : []);

  const visibleNodes = nodes.filter((n) => {
    if (
      (n.type === 'corridor' || n.type === 'intersection') &&
      !settings.showCorridorNodes &&
      !routeNodeSet.has(n.id) &&
      n.id !== activeCurrentId &&
      n.id !== endNodeId
    ) {
      return false;
    }
    return true;
  });

  const handleZoomIn = () => setZoom((z) => Math.min(2.4, Number((z + 0.25).toFixed(2))));
  const handleZoomOut = () => setZoom((z) => Math.max(0.65, Number((z - 0.25).toFixed(2))));
  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (previewOnly) return;
    if ((e.target as HTMLElement).closest('button')) return;
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPan({
      x: dragStartRef.current.panX + dx,
      y: dragStartRef.current.panY + dy,
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (previewOnly) return;
    e.preventDefault();
    if (e.deltaY < 0) {
      handleZoomIn();
    } else {
      handleZoomOut();
    }
  };

  const renderSpace = (sp: FloorSpace) => {
    const hc = settings.highContrastMap;
    if (sp.kind === 'shell') {
      return (
        <rect
          key={sp.id}
          x={sp.x}
          y={sp.y}
          width={sp.width}
          height={sp.height}
          rx={8}
          fill={hc ? '#FFFFFF' : '#F8FAFC'}
          stroke={hc ? '#0B1F3A' : '#334155'}
          strokeWidth={3}
        />
      );
    }
    if (sp.kind === 'corridor') {
      return (
        <rect
          key={sp.id}
          x={sp.x}
          y={sp.y}
          width={sp.width}
          height={sp.height}
          fill={hc ? '#E2E8F0' : '#EAEFF5'}
          stroke="none"
        />
      );
    }
    if (sp.kind === 'courtyard') {
      return (
        <g key={sp.id}>
          <rect
            x={sp.x}
            y={sp.y}
            width={sp.width}
            height={sp.height}
            rx={6}
            fill="#ECFDF5"
            stroke="#94A3B8"
            strokeWidth={1.5}
            strokeDasharray="6 4"
          />
          {sp.label && (
            <text
              x={sp.x + sp.width / 2}
              y={sp.y + sp.height / 2}
              textAnchor="middle"
              fontSize="12"
              fontWeight="600"
              fill="#0F766E"
              className="pointer-events-none select-none"
            >
              {sp.label}
            </text>
          )}
        </g>
      );
    }
    if (sp.kind === 'lobby') {
      const node = sp.nodeId ? nodeMap.get(sp.nodeId) : undefined;
      const isHighlighted =
        sp.nodeId && (sp.nodeId === activeCurrentId || sp.nodeId === endNodeId);
      return (
        <g
          key={sp.id}
          onClick={() => !previewOnly && node && setSelectedNode(node)}
          className={node && !previewOnly ? 'cursor-pointer' : ''}
        >
          <rect
            x={sp.x}
            y={sp.y}
            width={sp.width}
            height={sp.height}
            rx={4}
            fill={isHighlighted ? '#CCFBF1' : '#F1F5F9'}
            stroke={hc ? '#0B1F3A' : '#94A3B8'}
            strokeWidth={1.5}
          />
        </g>
      );
    }
    if (sp.kind === 'elevator') {
      return (
        <g key={sp.id}>
          <rect
            x={sp.x}
            y={sp.y}
            width={sp.width}
            height={sp.height}
            rx={4}
            fill="#CCFBF1"
            stroke="#0F766E"
            strokeWidth={2}
          />
          <line
            x1={sp.x + 12}
            y1={sp.y + 12}
            x2={sp.x + sp.width - 12}
            y2={sp.y + sp.height - 12}
            stroke="#0F766E"
            strokeWidth={0.8}
            strokeOpacity={0.35}
          />
          <line
            x1={sp.x + sp.width - 12}
            y1={sp.y + 12}
            x2={sp.x + 12}
            y2={sp.y + sp.height - 12}
            stroke="#0F766E"
            strokeWidth={0.8}
            strokeOpacity={0.35}
          />
        </g>
      );
    }
    if (sp.kind === 'stairs') {
      const treadCount = 6;
      const stepW = (sp.width - 16) / treadCount;
      return (
        <g key={sp.id}>
          <rect
            x={sp.x}
            y={sp.y}
            width={sp.width}
            height={sp.height}
            rx={4}
            fill="#E2E8F0"
            stroke="#334155"
            strokeWidth={2}
          />
          {Array.from({ length: treadCount }).map((_, idx) => (
            <line
              key={idx}
              x1={sp.x + 8 + idx * stepW}
              y1={sp.y + 10}
              x2={sp.x + 8 + idx * stepW}
              y2={sp.y + sp.height - 10}
              stroke="#475569"
              strokeWidth={1.4}
            />
          ))}
        </g>
      );
    }

    // Room space
    const node = sp.nodeId ? nodeMap.get(sp.nodeId) : undefined;
    const isCurrent = sp.nodeId === activeCurrentId;
    const isDest = sp.nodeId === endNodeId;
    const isClosed =
      (sp.nodeId && closedNodeIds.has(sp.nodeId)) ||
      (node?.type === 'room' && !node.accessible);

    // Door opening indicator
    const doorRect = () => {
      if (!sp.doorSide) return null;
      const dw = 24;
      const dh = 6;
      if (sp.doorSide === 'top') {
        return (
          <rect
            x={sp.x + sp.width / 2 - dw / 2}
            y={sp.y - 3}
            width={dw}
            height={dh}
            fill="#EAEFF5"
          />
        );
      }
      if (sp.doorSide === 'bottom') {
        return (
          <rect
            x={sp.x + sp.width / 2 - dw / 2}
            y={sp.y + sp.height - 3}
            width={dw}
            height={dh}
            fill="#EAEFF5"
          />
        );
      }
      if (sp.doorSide === 'left') {
        return (
          <rect
            x={sp.x - 3}
            y={sp.y + sp.height / 2 - dw / 2}
            width={dh}
            height={dw}
            fill="#EAEFF5"
          />
        );
      }
      return (
        <rect
          x={sp.x + sp.width - 3}
          y={sp.y + sp.height / 2 - dw / 2}
          width={dh}
          height={dw}
          fill="#EAEFF5"
        />
      );
    };

    return (
      <g
        key={sp.id}
        onClick={() => !previewOnly && node && setSelectedNode(node)}
        className={node && !previewOnly ? 'cursor-pointer' : ''}
      >
        <rect
          x={sp.x}
          y={sp.y}
          width={sp.width}
          height={sp.height}
          rx={4}
          fill={
            isClosed
              ? '#FEF2F2'
              : isCurrent
              ? '#CCFBF1'
              : isDest
              ? '#FEF3C7'
              : '#FFFFFF'
          }
          stroke={
            isClosed
              ? '#DC2626'
              : isCurrent
              ? '#0D9488'
              : isDest
              ? '#D97706'
              : hc
              ? '#0B1F3A'
              : '#64748B'
          }
          strokeWidth={isCurrent || isDest || hc ? 2 : 1.5}
        />
        {doorRect()}
      </g>
    );
  };

  return (
    <div className="relative bg-white rounded-xl border border-slate-200 overflow-hidden select-none">
      {/* Top Map Toolbar */}
      {!previewOnly && (
        <div className="flex items-center justify-between gap-2 px-3 sm:px-4 py-2.5 border-b border-slate-200 bg-slate-50/70">
          <div className="flex items-center gap-3 text-xs text-slate-600 flex-wrap">
            <span className="font-bold text-[#0B1F3A]">
              {isAr ? floor.name : floor.nameEn}
            </span>
            <span className="hidden sm:inline text-slate-400">|</span>
            <span className="hidden sm:inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0D9488]" />
              <span>{isAr ? 'الموقع الحالي' : 'Current'}</span>
            </span>
            <span className="hidden sm:inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-600" />
              <span>{isAr ? 'الوجهة' : 'Destination'}</span>
            </span>
            <span className="hidden sm:inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0F766E]" />
              <span>{isAr ? 'مصعد (E) · درج (S)' : 'Elevator (E) · Stairs (S)'}</span>
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handleZoomIn}
              aria-label={isAr ? 'تكبير الخريطة' : 'Zoom in'}
              className="w-9 h-9 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-[#0B1F3A] flex items-center justify-center transition-colors"
            >
              <ZoomIn className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleZoomOut}
              aria-label={isAr ? 'تصغير الخريطة' : 'Zoom out'}
              className="w-9 h-9 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-[#0B1F3A] flex items-center justify-center transition-colors"
            >
              <ZoomOut className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleResetView}
              title={labels.resetView}
              className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-[#0B1F3A] text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">{labels.resetView}</span>
            </button>
          </div>
        </div>
      )}

      {/* Interactive SVG Canvas */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        onWheel={handleWheel}
        className={`relative w-full overflow-hidden bg-[#F1F5F9] ${
          previewOnly
            ? 'h-[230px] sm:h-[260px]'
            : 'h-[380px] sm:h-[470px] lg:h-[520px] cursor-grab active:cursor-grabbing'
        }`}
        style={{ touchAction: previewOnly ? 'auto' : 'none' }}
      >
        <svg
          viewBox={`0 0 ${floor.width} ${floor.height}`}
          className="w-full h-full"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: 'center center',
            transition: isDragging ? 'none' : 'transform 120ms ease-out',
          }}
        >
          {/* Optional architectural grid */}
          {settings.showMapGrid && (
            <defs>
              <pattern
                id={`grid-${floor.id}`}
                width="40"
                height="40"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 40 0 L 0 0 0 40"
                  fill="none"
                  stroke="#CBD5E1"
                  strokeWidth="0.6"
                  strokeOpacity="0.45"
                />
              </pattern>
            </defs>
          )}
          {settings.showMapGrid && (
            <rect
              x="0"
              y="0"
              width={floor.width}
              height={floor.height}
              fill={`url(#grid-${floor.id})`}
            />
          )}

          {/* Architectural spaces (shell, corridors, rooms, stairs, elevators) */}
          {floor.spaces.map(renderSpace)}

          {/* Active route segments & directional arrows */}
          <RoutePath
            route={route}
            activeFloorId={floor.id}
            currentStepIndex={currentStepIndex}
            nodeMap={nodeMap}
            language={language}
          />

          {/* Interactive navigation nodes */}
          {visibleNodes.map((node) => (
            <MapNode
              key={node.id}
              node={node}
              isCurrent={node.id === activeCurrentId}
              isDestination={node.id === endNodeId}
              isSelected={selectedNode?.id === node.id}
              isOnRoute={routeNodeSet.has(node.id)}
              isClosed={
                closedNodeIds.has(node.id) ||
                (node.type === 'room' && !node.accessible)
              }
              showLabel={settings.showRoomLabels && !previewOnly}
              highContrast={settings.highContrastMap}
              language={language}
              onSelect={(clicked) => {
                if (!previewOnly) {
                  setSelectedNode(clicked);
                }
              }}
            />
          ))}

          {/* Compass North indicator & architectural scale */}
          <g transform="translate(945, 32)" className="pointer-events-none">
            <circle cx="0" cy="0" r="16" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1" />
            <polygon points="0,-11 4,3 0,0 -4,3" fill="#0B1F3A" />
            <text
              x="0"
              y="12"
              textAnchor="middle"
              fontSize="8"
              fontWeight="700"
              fill="#475569"
            >
              N
            </text>
          </g>
          <g transform="translate(55, 616)" className="pointer-events-none">
            <line x1="0" y1="0" x2="100" y2="0" stroke="#475569" strokeWidth="2" />
            <line x1="0" y1="-4" x2="0" y2="4" stroke="#475569" strokeWidth="2" />
            <line x1="100" y1="-4" x2="100" y2="4" stroke="#475569" strokeWidth="2" />
            <text x="50" y="-6" textAnchor="middle" fontSize="9.5" fill="#475569">
              {isAr ? '١٠ أمتار (تقديري)' : '10m (approx.)'}
            </text>
          </g>
        </svg>

        {/* Contextual Node Action Card when user clicks a room/node */}
        {selectedNode && !previewOnly && (
          <div className="absolute bottom-3 inset-x-3 sm:inset-x-auto sm:start-3 sm:w-80 bg-white rounded-xl border border-slate-200 shadow-lg p-3.5 z-20">
            <div className="flex items-start justify-between gap-2 mb-2.5">
              <div>
                <h4 className="font-display text-sm font-bold text-[#0B1F3A]">
                  {isAr ? selectedNode.name : selectedNode.nameEn}
                </h4>
                <p className="text-xs text-slate-500">
                  {isAr ? floor.name : floor.nameEn}
                  {selectedNode.roomCode ? ` · ${selectedNode.roomCode}` : ''}
                </p>
                {selectedNode.description && isAr && (
                  <p className="text-[11px] text-slate-500 mt-1">
                    {selectedNode.description}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setSelectedNode(null)}
                aria-label={isAr ? 'إغلاق' : 'Close'}
                className="w-7 h-7 rounded-md hover:bg-slate-100 text-slate-500 flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  onSetStartNode(selectedNode.id);
                  setSelectedNode(null);
                }}
                className="flex-1 min-h-[36px] px-2.5 py-1.5 rounded-lg bg-[#0B1F3A] hover:bg-[#132F54] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <MapPin className="w-3.5 h-3.5 text-[#2DD4BF]" aria-hidden="true" />
                <span>{isAr ? 'تعيين كموقع حالي' : 'Set as Start'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  onSetEndNode(selectedNode.id);
                  setSelectedNode(null);
                }}
                className="flex-1 min-h-[36px] px-2.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <Flag className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isAr ? 'تعيين كوجهة' : 'Set as Destination'}</span>
              </button>

              {isNavigating && onJumpLocationDuringNav && (
                <button
                  type="button"
                  onClick={() => {
                    onJumpLocationDuringNav(selectedNode.id);
                    setSelectedNode(null);
                  }}
                  className="w-full min-h-[36px] px-2.5 py-1.5 rounded-lg border border-[#0D9488] text-[#0D9488] hover:bg-[#0D9488]/5 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <Navigation className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>
                    {isAr
                      ? 'تحديث موقعي هنا وإعادة حساب المسار'
                      : 'Update Current Location & Reroute'}
                  </span>
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
