import {
  FloorData,
  NavigationEdge,
  NavigationNode,
  RouteResult,
} from '../types/navigationTypes';
import { generateRouteInstructions } from './routeInstructions';

export interface PathfindingOptions {
  preferAccessibleRoute?: boolean;
  verticalPreference?: 'auto' | 'elevator' | 'stairs';
  closedNodeIds?: Set<string>;
  detailedInstructions?: boolean;
}

interface QueueEntry {
  nodeId: string;
  gCost: number;
  fCost: number;
}

/**
 * Computes the shortest valid multi-floor route using A* (with admissible floor-aware heuristic).
 */
export function findShortestRoute(
  startId: string,
  endId: string,
  nodes: NavigationNode[],
  edges: NavigationEdge[],
  floors: FloorData[],
  options: PathfindingOptions = {}
): RouteResult {
  const {
    preferAccessibleRoute = false,
    verticalPreference = 'auto',
    closedNodeIds = new Set<string>(),
    detailedInstructions = true,
  } = options;

  const emptyFailure = (
    errorCode: RouteResult['errorCode'],
    errorMessage: string
  ): RouteResult => ({
    valid: false,
    errorCode,
    errorMessage,
    nodeIds: [],
    edges: [],
    totalDistanceMeters: 0,
    estimatedSeconds: 0,
    floorsTraversed: [],
    steps: [],
    usedElevator: false,
    usedStairs: false,
  });

  if (!startId || !endId) {
    return emptyFailure(
      'MISSING_NODE',
      'يرجى تحديد كل من الموقع الحالي والوجهة المطلوبة.'
    );
  }

  if (startId === endId) {
    return emptyFailure(
      'SAME_LOCATION',
      'لا يمكن أن تكون الوجهة مطابقة للموقع الحالي. يرجى اختيار موقع مختلف.'
    );
  }

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const floorMap = new Map(floors.map((f) => [f.id, f]));
  const startNode = nodeMap.get(startId);
  const endNode = nodeMap.get(endId);

  if (!startNode || !endNode) {
    return emptyFailure(
      'MISSING_NODE',
      'أحد المواقع المحددة غير متوفر في بيانات المبنى.'
    );
  }

  if (startNode.buildingId !== endNode.buildingId) {
    return emptyFailure(
      'UNREACHABLE',
      'لا يمكن حساب مسار مباشر بين مبنيين مختلفين. يرجى اختيار موقعين داخل نفس المبنى.'
    );
  }

  if (closedNodeIds.has(startNode.id) || closedNodeIds.has(endNode.id)) {
    return emptyFailure(
      'UNREACHABLE',
      'الموقع المحدد مغلق حاليًا أو غير متاح للوصول.'
    );
  }

  // Build undirected adjacency list
  const adjacency = new Map<
    string,
    Array<{ neighborId: string; edge: NavigationEdge }>
  >();

  for (const e of edges) {
    if (e.buildingId !== startNode.buildingId) continue;
    const fromNode = nodeMap.get(e.from);
    const toNode = nodeMap.get(e.to);
    if (!fromNode || !toNode) continue;
    if (closedNodeIds.has(e.from) || closedNodeIds.has(e.to)) continue;

    // Accessibility filter: skip stairs if accessible route is enforced
    if (preferAccessibleRoute && (!e.accessible || e.type === 'stairs')) {
      continue;
    }

    // Explicit vertical preference filter
    if (verticalPreference === 'elevator' && e.type === 'stairs') {
      continue;
    }
    if (verticalPreference === 'stairs' && e.type === 'elevator') {
      continue;
    }

    if (!adjacency.has(e.from)) adjacency.set(e.from, []);
    if (!adjacency.has(e.to)) adjacency.set(e.to, []);
    adjacency.get(e.from)!.push({ neighborId: e.to, edge: e });
    adjacency.get(e.to)!.push({ neighborId: e.from, edge: e });
  }

  const heuristic = (nodeA: NavigationNode, nodeB: NavigationNode): number => {
    const dx = (nodeA.x - nodeB.x) / 10;
    const dy = (nodeA.y - nodeB.y) / 10;
    const floorA = floorMap.get(nodeA.floorId)?.level ?? 0;
    const floorB = floorMap.get(nodeB.floorId)?.level ?? 0;
    const floorPenalty = Math.abs(floorA - floorB) * 12;
    return Math.hypot(dx, dy) + floorPenalty;
  };

  const gScore = new Map<string, number>();
  const cameFrom = new Map<string, { prevId: string; edge: NavigationEdge }>();
  const closedSet = new Set<string>();
  const openQueue: QueueEntry[] = [];

  gScore.set(startId, 0);
  openQueue.push({
    nodeId: startId,
    gCost: 0,
    fCost: heuristic(startNode, endNode),
  });

  while (openQueue.length > 0) {
    // Pop lowest fCost
    openQueue.sort((a, b) => a.fCost - b.fCost);
    const current = openQueue.shift()!;

    if (current.nodeId === endId) {
      // Reconstruct path
      const nodeIds: string[] = [endId];
      const pathEdges: NavigationEdge[] = [];
      let cursor = endId;

      while (cameFrom.has(cursor)) {
        const prev = cameFrom.get(cursor)!;
        pathEdges.unshift(prev.edge);
        nodeIds.unshift(prev.prevId);
        cursor = prev.prevId;
      }

      const totalDistanceMeters = pathEdges.reduce(
        (sum, e) => sum + e.distanceMeters,
        0
      );
      const usedElevator = pathEdges.some((e) => e.type === 'elevator');
      const usedStairs = pathEdges.some((e) => e.type === 'stairs');

      const floorsTraversed: string[] = [];
      for (const nid of nodeIds) {
        const n = nodeMap.get(nid);
        if (n && !floorsTraversed.includes(n.floorId)) {
          floorsTraversed.push(n.floorId);
        }
      }

      const steps = generateRouteInstructions(
        nodeIds,
        pathEdges,
        nodeMap,
        floorMap,
        detailedInstructions
      );

      // ~1.15 m/s indoor walking speed + 8s per floor transition
      const floorTransitions = pathEdges.filter(
        (e) => e.type === 'elevator' || e.type === 'stairs'
      ).length;
      const estimatedSeconds = Math.max(
        10,
        Math.round(totalDistanceMeters / 1.15 + floorTransitions * 10)
      );

      return {
        valid: true,
        nodeIds,
        edges: pathEdges,
        totalDistanceMeters,
        estimatedSeconds,
        floorsTraversed,
        steps,
        usedElevator,
        usedStairs,
      };
    }

    if (closedSet.has(current.nodeId)) continue;
    closedSet.add(current.nodeId);

    const neighbors = adjacency.get(current.nodeId) ?? [];
    for (const { neighborId, edge } of neighbors) {
      if (closedSet.has(neighborId)) continue;
      const neighborNode = nodeMap.get(neighborId);
      if (!neighborNode) continue;

      const tentativeG = (gScore.get(current.nodeId) ?? Infinity) + edge.cost;
      if (tentativeG < (gScore.get(neighborId) ?? Infinity)) {
        cameFrom.set(neighborId, { prevId: current.nodeId, edge });
        gScore.set(neighborId, tentativeG);
        openQueue.push({
          nodeId: neighborId,
          gCost: tentativeG,
          fCost: tentativeG + heuristic(neighborNode, endNode),
        });
      }
    }
  }

  // Distinguish accessible failure vs general unreachable node
  if (preferAccessibleRoute) {
    return emptyFailure(
      'NO_ACCESSIBLE_ROUTE',
      'لا يوجد مسار ميسر متاح (دون درج) إلى هذه الوجهة أو أن المنطقة مغلقة حاليًا.'
    );
  }

  return emptyFailure(
    'UNREACHABLE',
    'لا يوجد مسار متاح بين الموقع الحالي والوجهة المحددة (قد تكون المنطقة مغلقة أو غير متصلة).'
  );
}
