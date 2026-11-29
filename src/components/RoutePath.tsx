import React from 'react';
import { AppLanguage, NavigationNode, RouteResult } from '../types/navigationTypes';

interface RoutePathProps {
  route: RouteResult | null;
  activeFloorId: string;
  currentStepIndex: number;
  nodeMap: Map<string, NavigationNode>;
  language: AppLanguage;
}

export const RoutePath: React.FC<RoutePathProps> = ({
  route,
  activeFloorId,
  currentStepIndex,
  nodeMap,
  language,
}) => {
  if (!route || !route.valid || route.nodeIds.length < 2) {
    return null;
  }

  const isAr = language === 'ar';

  // Collect consecutive segments on the active floor
  const floorSegments: Array<{
    from: NavigationNode;
    to: NavigationNode;
    completed: boolean;
    index: number;
  }> = [];

  const transitionMarkers: Array<{
    node: NavigationNode;
    method: 'elevator' | 'stairs';
    direction: 'up' | 'down';
    isArrivalSide: boolean;
  }> = [];

  for (let i = 0; i < route.nodeIds.length - 1; i++) {
    const a = nodeMap.get(route.nodeIds[i]);
    const b = nodeMap.get(route.nodeIds[i + 1]);
    if (!a || !b) continue;

    if (a.floorId === activeFloorId && b.floorId === activeFloorId) {
      floorSegments.push({
        from: a,
        to: b,
        completed: i < currentStepIndex,
        index: i,
      });
    } else if (a.floorId !== b.floorId) {
      const edge = route.edges[i];
      const method: 'elevator' | 'stairs' =
        edge?.type === 'elevator' || a.type === 'elevator'
          ? 'elevator'
          : 'stairs';
      // Determine vertical direction by floor suffix f0/f1/f2
      const levelA = Number(a.floorId.slice(-1)) || 0;
      const levelB = Number(b.floorId.slice(-1)) || 0;
      const dir = levelB > levelA ? 'up' : 'down';

      if (a.floorId === activeFloorId) {
        transitionMarkers.push({
          node: a,
          method,
          direction: dir,
          isArrivalSide: false,
        });
      }
      if (b.floorId === activeFloorId) {
        transitionMarkers.push({
          node: b,
          method,
          direction: dir,
          isArrivalSide: true,
        });
      }
    }
  }

  return (
    <g className="pointer-events-none">
      {/* Base solid backdrop path */}
      {floorSegments.map((seg) => (
        <line
          key={`bg-${seg.index}`}
          x1={seg.from.x}
          y1={seg.from.y}
          x2={seg.to.x}
          y2={seg.to.y}
          stroke={seg.completed ? '#94A3B8' : '#0B1F3A'}
          strokeWidth={seg.completed ? 4 : 7}
          strokeLinecap="round"
          strokeOpacity={seg.completed ? 0.45 : 0.22}
        />
      ))}

      {/* Animated active route dashed flow */}
      {floorSegments.map((seg) => {
        const midX = (seg.from.x + seg.to.x) / 2;
        const midY = (seg.from.y + seg.to.y) / 2;
        const angleDeg =
          (Math.atan2(seg.to.y - seg.from.y, seg.to.x - seg.from.x) * 180) /
          Math.PI;

        return (
          <g key={`fg-${seg.index}`}>
            <line
              x1={seg.from.x}
              y1={seg.from.y}
              x2={seg.to.x}
              y2={seg.to.y}
              stroke={seg.completed ? '#64748B' : '#0D9488'}
              strokeWidth={seg.completed ? 3 : 4}
              strokeLinecap="round"
              strokeDasharray={seg.completed ? undefined : '10 8'}
              className={seg.completed ? '' : 'animate-route-flow'}
            />
            {/* Directional arrowhead at segment midpoint */}
            {!seg.completed && (
              <g transform={`translate(${midX}, ${midY}) rotate(${angleDeg})`}>
                <polygon
                  points="-5,-5 7,0 -5,5 -2,0"
                  fill="#0B1F3A"
                  stroke="#FFFFFF"
                  strokeWidth={0.8}
                />
              </g>
            )}
          </g>
        );
      })}

      {/* Floor transition badge near elevator/stairs */}
      {transitionMarkers.map((tm, idx) => {
        const text = tm.isArrivalSide
          ? isAr
            ? 'متابعة المسار'
            : 'Continue here'
          : tm.method === 'elevator'
          ? tm.direction === 'up'
            ? isAr
              ? 'صعود بالمصعد ↑'
              : 'Elevator Up ↑'
            : isAr
            ? 'نزول بالمصعد ↓'
            : 'Elevator Down ↓'
          : tm.direction === 'up'
          ? isAr
            ? 'صعود بالدرج ↑'
            : 'Stairs Up ↑'
          : isAr
          ? 'نزول بالدرج ↓'
          : 'Stairs Down ↓';

        return (
          <g key={`tm-${idx}`} transform={`translate(${tm.node.x}, ${tm.node.y + 38})`}>
            <rect
              x={-52}
              y={-10}
              width={104}
              height={20}
              rx={5}
              fill="#0B1F3A"
              stroke="#2DD4BF"
              strokeWidth={1.2}
            />
            <text
              x={0}
              y={3.5}
              textAnchor="middle"
              fontSize="9.5"
              fontWeight="700"
              fill="#FFFFFF"
            >
              {text}
            </text>
          </g>
        );
      })}
    </g>
  );
};
