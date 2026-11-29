import React from 'react';
import { AppLanguage, NavigationNode } from '../types/navigationTypes';

interface MapNodeProps {
  node: NavigationNode;
  isCurrent: boolean;
  isDestination: boolean;
  isSelected: boolean;
  isOnRoute: boolean;
  isClosed: boolean;
  showLabel: boolean;
  highContrast: boolean;
  language: AppLanguage;
  onSelect: (node: NavigationNode) => void;
}

export const MapNode: React.FC<MapNodeProps> = ({
  node,
  isCurrent,
  isDestination,
  isSelected,
  isOnRoute,
  isClosed,
  showLabel,
  highContrast,
  language,
  onSelect,
}) => {
  const isAr = language === 'ar';
  const label = isAr ? node.name : node.nameEn;

  const isCorridorOrJunction =
    node.type === 'corridor' || node.type === 'intersection';

  const getMarkerStyle = () => {
    if (isClosed) {
      return { fill: '#EF4444', stroke: '#7F1D1D', r: 8 };
    }
    if (isCurrent) {
      return { fill: '#0D9488', stroke: '#FFFFFF', r: 12 };
    }
    if (isDestination) {
      return { fill: '#D97706', stroke: '#FFFFFF', r: 12 };
    }
    if (isSelected) {
      return { fill: '#0B1F3A', stroke: '#2DD4BF', r: 10 };
    }
    if (node.type === 'elevator') {
      return { fill: '#0F766E', stroke: '#FFFFFF', r: 9 };
    }
    if (node.type === 'stairs') {
      return { fill: '#334155', stroke: '#FFFFFF', r: 9 };
    }
    if (node.type === 'entrance' || node.type === 'reception') {
      return { fill: '#0B1F3A', stroke: '#FFFFFF', r: 9 };
    }
    if (isCorridorOrJunction) {
      return {
        fill: isOnRoute ? '#0D9488' : '#64748B',
        stroke: '#FFFFFF',
        r: isOnRoute ? 5 : 4,
      };
    }
    return {
      fill: isOnRoute ? '#0D9488' : highContrast ? '#0B1F3A' : '#1E3A5F',
      stroke: '#FFFFFF',
      r: 7.5,
    };
  };

  const style = getMarkerStyle();

  const handleKeyDown = (e: React.KeyboardEvent<SVGGElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onSelect(node);
    }
  };

  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(node);
      }}
      onKeyDown={handleKeyDown}
      className="cursor-pointer focus:outline-none group"
    >
      {/* Larger invisible touch hitbox >= 44px equivalent in SVG space */}
      <circle cx={node.x} cy={node.y} r={22} fill="transparent" />

      {/* Highlight halo for current location or destination */}
      {isCurrent && (
        <circle
          cx={node.x}
          cy={node.y}
          r={20}
          fill="#0D9488"
          fillOpacity={0.22}
          stroke="#0D9488"
          strokeWidth={1.5}
        />
      )}
      {isDestination && (
        <circle
          cx={node.x}
          cy={node.y}
          r={20}
          fill="#D97706"
          fillOpacity={0.22}
          stroke="#D97706"
          strokeWidth={1.5}
          strokeDasharray="4 3"
        />
      )}

      {/* Node circle */}
      <circle
        cx={node.x}
        cy={node.y}
        r={style.r}
        fill={style.fill}
        stroke={style.stroke}
        strokeWidth={2}
        className="transition-transform duration-150 group-hover:scale-110"
      />

      {/* Icon symbol inside special nodes */}
      {node.type === 'elevator' && !isCurrent && !isDestination && (
        <text
          x={node.x}
          y={node.y + 3.5}
          textAnchor="middle"
          fontSize="9"
          fontWeight="700"
          fill="#FFFFFF"
          className="pointer-events-none select-none"
        >
          E
        </text>
      )}
      {node.type === 'stairs' && !isCurrent && !isDestination && (
        <text
          x={node.x}
          y={node.y + 3.5}
          textAnchor="middle"
          fontSize="9"
          fontWeight="700"
          fill="#FFFFFF"
          className="pointer-events-none select-none"
        >
          S
        </text>
      )}
      {isClosed && (
        <text
          x={node.x}
          y={node.y + 3.5}
          textAnchor="middle"
          fontSize="10"
          fontWeight="700"
          fill="#FFFFFF"
          className="pointer-events-none select-none"
        >
          ×
        </text>
      )}

      {/* Label rendering */}
      {(showLabel || isCurrent || isDestination || isSelected) && (
        <g className="pointer-events-none select-none">
          <rect
            x={node.x - 54}
            y={node.y - (isCurrent || isDestination ? 38 : 29)}
            width={108}
            height={18}
            rx={4}
            fill={
              isCurrent
                ? '#0B1F3A'
                : isDestination
                ? '#B45309'
                : highContrast
                ? '#0B1F3A'
                : 'rgba(255,255,255,0.92)'
            }
            stroke={
              isCurrent
                ? '#0D9488'
                : isDestination
                ? '#D97706'
                : '#CBD5E1'
            }
            strokeWidth={0.8}
          />
          <text
            x={node.x}
            y={node.y - (isCurrent || isDestination ? 26 : 17)}
            textAnchor="middle"
            fontSize="9.5"
            fontWeight={isCurrent || isDestination ? '700' : '600'}
            fill={
              isCurrent || isDestination || highContrast ? '#FFFFFF' : '#0B1F3A'
            }
          >
            {label.length > 20 ? `${label.slice(0, 19)}…` : label}
          </text>
        </g>
      )}

      {/* "أنت هنا" / "الوجهة" micro-tag below active markers */}
      {(isCurrent || isDestination) && (
        <text
          x={node.x}
          y={node.y + 27}
          textAnchor="middle"
          fontSize="9.5"
          fontWeight="700"
          fill={isCurrent ? '#0F766E' : '#B45309'}
          className="pointer-events-none select-none"
        >
          {isCurrent
            ? isAr
              ? 'موقعك الحالي'
              : 'You are here'
            : isAr
            ? 'الوجهة'
            : 'Destination'}
        </text>
      )}
    </g>
  );
};
