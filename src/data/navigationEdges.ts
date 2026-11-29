import { ConnectionType, NavigationEdge } from '../types/navigationTypes';
import { NAVIGATION_NODES } from './navigationNodes';

const nodeMap = new Map(NAVIGATION_NODES.map((n) => [n.id, n]));

function edge(
  buildingId: string,
  from: string,
  to: string,
  type: ConnectionType = 'corridor',
  accessible = true,
  overrideDistance?: number
): NavigationEdge {
  const a = nodeMap.get(from);
  const b = nodeMap.get(to);
  let dist = overrideDistance ?? 10;
  if (!overrideDistance && a && b) {
    const dx = a.x - b.x;
    const dy = a.y - b.y;
    // 10 SVG units ~ 1 meter
    dist = Math.max(3, Math.round(Math.hypot(dx, dy) / 10));
  }
  const cost =
    type === 'elevator'
      ? 14
      : type === 'stairs'
      ? 16
      : dist;
  return {
    id: `${from}__${to}`,
    buildingId,
    from,
    to,
    distanceMeters: dist,
    cost,
    type,
    accessible,
  };
}

function createCsFloorCommonEdges(prefix: string): NavigationEdge[] {
  const b = 'uqu-cs-demo';
  return [
    // East-West central spine
    edge(b, `${prefix}-junc-west`, `${prefix}-corr-west-mid`, 'corridor', true),
    edge(b, `${prefix}-corr-west-mid`, `${prefix}-junc-center`, 'corridor', true),
    edge(b, `${prefix}-junc-center`, `${prefix}-corr-east-mid`, 'corridor', true),
    edge(b, `${prefix}-corr-east-mid`, `${prefix}-junc-east`, 'corridor', true),
    // West wing vertical corridor
    edge(b, `${prefix}-corr-west-n`, `${prefix}-junc-west`, 'corridor', true),
    edge(b, `${prefix}-junc-west`, `${prefix}-corr-west-s`, 'corridor', true),
    // East wing vertical corridor
    edge(b, `${prefix}-corr-east-n`, `${prefix}-junc-east`, 'corridor', true),
    edge(b, `${prefix}-junc-east`, `${prefix}-corr-east-s`, 'corridor', true),
    // Central elevator & stairs doorways
    edge(b, `${prefix}-junc-center`, `${prefix}-elevator`, 'hallway', true),
    edge(b, `${prefix}-corr-west-n`, `${prefix}-stairs-west`, 'doorway', false),
    edge(b, `${prefix}-corr-east-n`, `${prefix}-stairs-east`, 'doorway', false),
  ];
}

function createLibFloorCommonEdges(prefix: string): NavigationEdge[] {
  const b = 'uqu-lib-demo';
  return [
    // North corridor
    edge(b, `${prefix}-junc-nw`, `${prefix}-corr-nw-mid`, 'corridor', true),
    edge(b, `${prefix}-corr-nw-mid`, `${prefix}-corr-n-mid`, 'corridor', true),
    edge(b, `${prefix}-corr-n-mid`, `${prefix}-corr-ne-mid`, 'corridor', true),
    edge(b, `${prefix}-corr-ne-mid`, `${prefix}-junc-ne`, 'corridor', true),
    // East corridor
    edge(b, `${prefix}-junc-ne`, `${prefix}-corr-e-mid`, 'corridor', true),
    edge(b, `${prefix}-corr-e-mid`, `${prefix}-junc-se`, 'corridor', true),
    // West corridor
    edge(b, `${prefix}-junc-nw`, `${prefix}-corr-w-mid`, 'corridor', true),
    edge(b, `${prefix}-corr-w-mid`, `${prefix}-junc-sw`, 'corridor', true),
    // Vertical connectors on floor
    edge(b, `${prefix}-corr-n-mid`, `${prefix}-elevator`, 'hallway', true),
    edge(b, `${prefix}-junc-nw`, `${prefix}-stairs-west`, 'doorway', false),
    edge(b, `${prefix}-junc-ne`, `${prefix}-stairs-east`, 'doorway', false),
  ];
}

export const NAVIGATION_EDGES: NavigationEdge[] = [
  // ==================== BUILDING 1: CS BUILDING ====================
  // Floor 0
  ...createCsFloorCommonEdges('cs-f0'),
  edge('uqu-cs-demo', 'cs-f0-entrance', 'cs-f0-reception', 'hallway', true),
  edge('uqu-cs-demo', 'cs-f0-reception', 'cs-f0-junc-center', 'hallway', true),
  edge('uqu-cs-demo', 'cs-f0-corr-west-mid', 'cs-f0-room-101', 'doorway', true),
  edge('uqu-cs-demo', 'cs-f0-corr-east-mid', 'cs-f0-room-102', 'doorway', true),
  edge('uqu-cs-demo', 'cs-f0-corr-west-mid', 'cs-f0-waiting', 'doorway', true),
  edge('uqu-cs-demo', 'cs-f0-waiting', 'cs-f0-reception', 'hallway', true),
  edge('uqu-cs-demo', 'cs-f0-corr-east-mid', 'cs-f0-student-affairs', 'doorway', true),
  edge('uqu-cs-demo', 'cs-f0-junc-west', 'cs-f0-lab-01', 'doorway', true),
  edge('uqu-cs-demo', 'cs-f0-corr-west-s', 'cs-f0-prayer', 'doorway', true),
  edge('uqu-cs-demo', 'cs-f0-corr-east-s', 'cs-f0-cafeteria', 'doorway', true),
  // Note: cs-f0-maint-closed is intentionally disconnected (no edges) for testing inaccessible nodes!

  // Floor 1
  ...createCsFloorCommonEdges('cs-f1'),
  edge('uqu-cs-demo', 'cs-f1-junc-center', 'cs-f1-faculty', 'doorway', true),
  edge('uqu-cs-demo', 'cs-f1-corr-west-mid', 'cs-f1-lab-cs', 'doorway', true),
  edge('uqu-cs-demo', 'cs-f1-corr-east-mid', 'cs-f1-lab-ai', 'doorway', true),
  edge('uqu-cs-demo', 'cs-f1-corr-west-mid', 'cs-f1-reading', 'doorway', true),
  edge('uqu-cs-demo', 'cs-f1-corr-east-mid', 'cs-f1-project-hall', 'doorway', true),
  edge('uqu-cs-demo', 'cs-f1-junc-west', 'cs-f1-room-201', 'doorway', true),
  edge('uqu-cs-demo', 'cs-f1-corr-west-s', 'cs-f1-room-202', 'doorway', true),
  edge('uqu-cs-demo', 'cs-f1-junc-east', 'cs-f1-room-203', 'doorway', true),
  edge('uqu-cs-demo', 'cs-f1-corr-east-s', 'cs-f1-meeting', 'doorway', true),

  // Floor 2
  ...createCsFloorCommonEdges('cs-f2'),
  edge('uqu-cs-demo', 'cs-f2-junc-center', 'cs-f2-dean-office', 'doorway', true),
  edge('uqu-cs-demo', 'cs-f2-corr-west-mid', 'cs-f2-auditorium', 'doorway', true),
  edge('uqu-cs-demo', 'cs-f2-corr-east-mid', 'cs-f2-networks-lab', 'doorway', true),
  edge('uqu-cs-demo', 'cs-f2-corr-west-mid', 'cs-f2-waiting-admin', 'doorway', true),
  edge('uqu-cs-demo', 'cs-f2-corr-east-mid', 'cs-f2-quality-unit', 'doorway', true),
  edge('uqu-cs-demo', 'cs-f2-junc-west', 'cs-f2-room-301', 'doorway', true),
  edge('uqu-cs-demo', 'cs-f2-corr-west-s', 'cs-f2-grad-office', 'doorway', true),
  edge('uqu-cs-demo', 'cs-f2-junc-east', 'cs-f2-vr-lab', 'doorway', true),
  edge('uqu-cs-demo', 'cs-f2-corr-east-s', 'cs-f2-seminar', 'doorway', true),

  // Multi-floor vertical transitions (Building 1)
  edge('uqu-cs-demo', 'cs-f0-elevator', 'cs-f1-elevator', 'elevator', true, 6),
  edge('uqu-cs-demo', 'cs-f1-elevator', 'cs-f2-elevator', 'elevator', true, 6),
  edge('uqu-cs-demo', 'cs-f0-stairs-west', 'cs-f1-stairs-west', 'stairs', false, 8),
  edge('uqu-cs-demo', 'cs-f1-stairs-west', 'cs-f2-stairs-west', 'stairs', false, 8),
  edge('uqu-cs-demo', 'cs-f0-stairs-east', 'cs-f1-stairs-east', 'stairs', false, 8),
  edge('uqu-cs-demo', 'cs-f1-stairs-east', 'cs-f2-stairs-east', 'stairs', false, 8),

  // ==================== BUILDING 2: LIBRARY ANNEX ====================
  // Floor 0
  ...createLibFloorCommonEdges('lib-f0'),
  edge('uqu-lib-demo', 'lib-f0-junc-sw', 'lib-f0-corr-sw-mid', 'corridor', true),
  edge('uqu-lib-demo', 'lib-f0-corr-sw-mid', 'lib-f0-junc-sn', 'corridor', true),
  edge('uqu-lib-demo', 'lib-f0-junc-sn', 'lib-f0-corr-se-mid', 'corridor', true),
  edge('uqu-lib-demo', 'lib-f0-corr-se-mid', 'lib-f0-junc-se', 'corridor', true),
  edge('uqu-lib-demo', 'lib-f0-entrance', 'lib-f0-junc-sn', 'hallway', true),
  edge('uqu-lib-demo', 'lib-f0-corr-sw-mid', 'lib-f0-reception', 'doorway', true),
  edge('uqu-lib-demo', 'lib-f0-corr-se-mid', 'lib-f0-waiting', 'doorway', true),
  edge('uqu-lib-demo', 'lib-f0-corr-nw-mid', 'lib-f0-reference', 'doorway', true),
  edge('uqu-lib-demo', 'lib-f0-corr-ne-mid', 'lib-f0-borrowing', 'doorway', true),
  edge('uqu-lib-demo', 'lib-f0-corr-w-mid', 'lib-f0-reading', 'doorway', true),
  edge('uqu-lib-demo', 'lib-f0-corr-e-mid', 'lib-f0-digital', 'doorway', true),
  edge('uqu-lib-demo', 'lib-f0-junc-se', 'lib-f0-printing', 'doorway', true),
  // Note: lib-f0-archive-closed is intentionally disconnected for testing inaccessible nodes!

  // Floor 1
  ...createLibFloorCommonEdges('lib-f1'),
  edge('uqu-lib-demo', 'lib-f1-junc-sw', 'lib-f1-junc-sn', 'corridor', true),
  edge('uqu-lib-demo', 'lib-f1-junc-sn', 'lib-f1-junc-se', 'corridor', true),
  edge('uqu-lib-demo', 'lib-f1-corr-nw-mid', 'lib-f1-periodicals', 'doorway', true),
  edge('uqu-lib-demo', 'lib-f1-corr-ne-mid', 'lib-f1-theses', 'doorway', true),
  edge('uqu-lib-demo', 'lib-f1-corr-w-mid', 'lib-f1-quiet-hall', 'doorway', true),
  edge('uqu-lib-demo', 'lib-f1-junc-sw', 'lib-f1-group-1', 'doorway', true),
  edge('uqu-lib-demo', 'lib-f1-corr-e-mid', 'lib-f1-group-2', 'doorway', true),
  edge('uqu-lib-demo', 'lib-f1-junc-se', 'lib-f1-media-room', 'doorway', true),
  edge('uqu-lib-demo', 'lib-f1-junc-sn', 'lib-f1-lounge', 'doorway', true),

  // Floor 2
  ...createLibFloorCommonEdges('lib-f2'),
  edge('uqu-lib-demo', 'lib-f2-junc-sw', 'lib-f2-junc-sn', 'corridor', true),
  edge('uqu-lib-demo', 'lib-f2-junc-sn', 'lib-f2-junc-se', 'corridor', true),
  edge('uqu-lib-demo', 'lib-f2-corr-nw-mid', 'lib-f2-manuscripts', 'doorway', true),
  edge('uqu-lib-demo', 'lib-f2-corr-ne-mid', 'lib-f2-researchers', 'doorway', true),
  edge('uqu-lib-demo', 'lib-f2-corr-w-mid', 'lib-f2-seminar', 'doorway', true),
  edge('uqu-lib-demo', 'lib-f2-junc-sw', 'lib-f2-training', 'doorway', true),
  edge('uqu-lib-demo', 'lib-f2-corr-e-mid', 'lib-f2-admin', 'doorway', true),
  edge('uqu-lib-demo', 'lib-f2-junc-se', 'lib-f2-director', 'doorway', true),
  edge('uqu-lib-demo', 'lib-f2-junc-sn', 'lib-f2-studio', 'doorway', true),

  // Multi-floor vertical transitions (Building 2)
  edge('uqu-lib-demo', 'lib-f0-elevator', 'lib-f1-elevator', 'elevator', true, 6),
  edge('uqu-lib-demo', 'lib-f1-elevator', 'lib-f2-elevator', 'elevator', true, 6),
  edge('uqu-lib-demo', 'lib-f0-stairs-west', 'lib-f1-stairs-west', 'stairs', false, 8),
  edge('uqu-lib-demo', 'lib-f1-stairs-west', 'lib-f2-stairs-west', 'stairs', false, 8),
  edge('uqu-lib-demo', 'lib-f0-stairs-east', 'lib-f1-stairs-east', 'stairs', false, 8),
  edge('uqu-lib-demo', 'lib-f1-stairs-east', 'lib-f2-stairs-east', 'stairs', false, 8),
];
