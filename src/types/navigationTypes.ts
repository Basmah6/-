export type NodeType =
  | 'room'
  | 'corridor'
  | 'entrance'
  | 'intersection'
  | 'elevator'
  | 'stairs'
  | 'reception'
  | 'waiting';

export type ConnectionType =
  | 'corridor'
  | 'doorway'
  | 'elevator'
  | 'stairs'
  | 'hallway';

export interface NavigationNode {
  id: string;
  buildingId: string;
  floorId: string;
  name: string;
  nameEn: string;
  roomCode?: string;
  x: number;
  y: number;
  type: NodeType;
  accessible: boolean;
  description?: string;
}

export interface NavigationEdge {
  id: string;
  buildingId: string;
  from: string;
  to: string;
  distanceMeters: number;
  cost: number;
  type: ConnectionType;
  accessible: boolean;
}

export interface FloorSpace {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  kind: 'shell' | 'corridor' | 'room' | 'lobby' | 'elevator' | 'stairs' | 'courtyard';
  label?: string;
  nodeId?: string;
  doorSide?: 'top' | 'bottom' | 'left' | 'right';
}

export interface FloorData {
  id: string;
  buildingId: string;
  level: number;
  name: string;
  nameEn: string;
  shortLabel: string;
  width: number;
  height: number;
  spaces: FloorSpace[];
}

export interface BuildingData {
  id: string;
  name: string;
  nameEn: string;
  campus: string;
  campusEn: string;
  description: string;
  descriptionEn: string;
  disclaimer: string;
  disclaimerEn: string;
  floorIds: string[];
  hasElevator: boolean;
  totalAreaSqm: number;
}

export type DirectionType =
  | 'start'
  | 'straight'
  | 'right'
  | 'left'
  | 'slight-right'
  | 'slight-left'
  | 'u-turn'
  | 'elevator-up'
  | 'elevator-down'
  | 'stairs-up'
  | 'stairs-down'
  | 'arrive';

export interface NavigationStep {
  index: number;
  nodeId: string;
  nextNodeId?: string;
  floorId: string;
  targetFloorId?: string;
  direction: DirectionType;
  instructionAr: string;
  instructionEn: string;
  distanceMeters: number;
  isFloorTransition: boolean;
  transitionMethod?: 'elevator' | 'stairs';
}

export interface RouteResult {
  valid: boolean;
  errorCode?: 'SAME_LOCATION' | 'MISSING_NODE' | 'UNREACHABLE' | 'NO_ACCESSIBLE_ROUTE';
  errorMessage?: string;
  nodeIds: string[];
  edges: NavigationEdge[];
  totalDistanceMeters: number;
  estimatedSeconds: number;
  floorsTraversed: string[];
  steps: NavigationStep[];
  usedElevator: boolean;
  usedStairs: boolean;
}

export type HistoryStatus = 'completed' | 'cancelled' | 'in_progress';

export interface NavigationHistoryItem {
  id: string;
  buildingId: string;
  buildingName: string;
  startNodeId: string;
  startName: string;
  endNodeId: string;
  endName: string;
  timestamp: string;
  status: HistoryStatus;
  distanceMeters: number;
  stepsCount: number;
}

export type AppLanguage = 'ar' | 'en';

export interface AppSettings {
  language: AppLanguage;
  soundEnabled: boolean;
  preferAccessibleRoute: boolean;
  detailedInstructions: boolean;
  showCorridorNodes: boolean;
  showRoomLabels: boolean;
  showMapGrid: boolean;
  highContrastMap: boolean;
  simulationSpeedMs: number;
}

export type AppPage = 'home' | 'buildings' | 'navigation' | 'history' | 'settings';
