import { BUILDINGS } from '../data/buildingData';
import { FLOORS } from '../data/floorData';
import { NAVIGATION_EDGES } from '../data/navigationEdges';
import { NAVIGATION_NODES } from '../data/navigationNodes';
import {
  BuildingData,
  FloorData,
  NavigationEdge,
  NavigationNode,
  RouteResult,
} from '../types/navigationTypes';
import { findShortestRoute, PathfindingOptions } from './pathfinding';

export function getBuildings(): BuildingData[] {
  return BUILDINGS;
}

export function getBuildingById(buildingId: string): BuildingData | undefined {
  return BUILDINGS.find((b) => b.id === buildingId);
}

export function getFloorsForBuilding(buildingId: string): FloorData[] {
  return FLOORS.filter((f) => f.buildingId === buildingId).sort(
    (a, b) => a.level - b.level
  );
}

export function getFloorById(floorId: string): FloorData | undefined {
  return FLOORS.find((f) => f.id === floorId);
}

export function getNodesForBuilding(buildingId: string): NavigationNode[] {
  return NAVIGATION_NODES.filter((n) => n.buildingId === buildingId);
}

export function getNodesForFloor(floorId: string): NavigationNode[] {
  return NAVIGATION_NODES.filter((n) => n.floorId === floorId);
}

export function getSelectableDestinations(buildingId: string): NavigationNode[] {
  return NAVIGATION_NODES.filter(
    (n) =>
      n.buildingId === buildingId &&
      n.type !== 'corridor' &&
      n.type !== 'intersection'
  );
}

export function getEdgesForBuilding(buildingId: string): NavigationEdge[] {
  return NAVIGATION_EDGES.filter((e) => e.buildingId === buildingId);
}

export function getNodeById(nodeId: string): NavigationNode | undefined {
  return NAVIGATION_NODES.find((n) => n.id === nodeId);
}

export function calculateNavigationRoute(
  startId: string,
  endId: string,
  options: PathfindingOptions = {}
): RouteResult {
  return findShortestRoute(
    startId,
    endId,
    NAVIGATION_NODES,
    NAVIGATION_EDGES,
    FLOORS,
    options
  );
}
