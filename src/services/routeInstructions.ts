import {
  DirectionType,
  FloorData,
  NavigationEdge,
  NavigationNode,
  NavigationStep,
} from '../types/navigationTypes';

function computeTurnDirection(
  prev: NavigationNode,
  curr: NavigationNode,
  next: NavigationNode
): DirectionType {
  const v1x = curr.x - prev.x;
  const v1y = curr.y - prev.y;
  const v2x = next.x - curr.x;
  const v2y = next.y - curr.y;

  const mag1 = Math.hypot(v1x, v1y);
  const mag2 = Math.hypot(v2x, v2y);
  if (mag1 < 1 || mag2 < 1) return 'straight';

  const dot = (v1x * v2x + v1y * v2y) / (mag1 * mag2);
  const cross = (v1x * v2y - v1y * v2x) / (mag1 * mag2);

  // Angle in degrees
  const clampedDot = Math.max(-1, Math.min(1, dot));
  const angleDeg = (Math.acos(clampedDot) * 180) / Math.PI;

  if (angleDeg <= 28) return 'straight';
  if (angleDeg >= 152) return 'u-turn';
  if (angleDeg < 65) return cross > 0 ? 'slight-right' : 'slight-left';
  return cross > 0 ? 'right' : 'left';
}

export function generateRouteInstructions(
  nodeIds: string[],
  edges: NavigationEdge[],
  nodeMap: Map<string, NavigationNode>,
  floorMap: Map<string, FloorData>,
  detailed = true
): NavigationStep[] {
  const steps: NavigationStep[] = [];
  if (nodeIds.length < 2) return steps;

  const destinationNode = nodeMap.get(nodeIds[nodeIds.length - 1])!;

  for (let i = 0; i < nodeIds.length; i++) {
    const curr = nodeMap.get(nodeIds[i]);
    if (!curr) continue;

    // Final arrival step
    if (i === nodeIds.length - 1) {
      steps.push({
        index: steps.length,
        nodeId: curr.id,
        floorId: curr.floorId,
        direction: 'arrive',
        instructionAr: `وصلت إلى وجهتك: ${curr.name}`,
        instructionEn: `You have arrived at your destination: ${curr.nameEn}`,
        distanceMeters: 0,
        isFloorTransition: false,
      });
      break;
    }

    const next = nodeMap.get(nodeIds[i + 1])!;
    const edge = edges[i];
    const currFloor = floorMap.get(curr.floorId);
    const nextFloor = floorMap.get(next.floorId);

    // Case 1: Floor Transition (Elevator or Stairs)
    if (curr.floorId !== next.floorId) {
      const currLevel = currFloor?.level ?? 0;
      const nextLevel = nextFloor?.level ?? 0;
      const isUp = nextLevel > currLevel;
      const isElevator = edge.type === 'elevator' || curr.type === 'elevator';

      const direction: DirectionType = isElevator
        ? isUp
          ? 'elevator-up'
          : 'elevator-down'
        : isUp
        ? 'stairs-up'
        : 'stairs-down';

      const targetFloorNameAr = nextFloor?.name ?? 'الطابق التالي';
      const targetFloorNameEn = nextFloor?.nameEn ?? 'the next floor';

      const instructionAr = isElevator
        ? isUp
          ? `اصعد بالمصعد إلى ${targetFloorNameAr}`
          : `انزل بالمصعد إلى ${targetFloorNameAr}`
        : isUp
        ? `اصعد عبر الدرج إلى ${targetFloorNameAr}`
        : `انزل عبر الدرج إلى ${targetFloorNameAr}`;

      const instructionEn = isElevator
        ? isUp
          ? `Take the elevator up to ${targetFloorNameEn}`
          : `Take the elevator down to ${targetFloorNameEn}`
        : isUp
        ? `Take the stairs up to ${targetFloorNameEn}`
        : `Take the stairs down to ${targetFloorNameEn}`;

      steps.push({
        index: steps.length,
        nodeId: curr.id,
        nextNodeId: next.id,
        floorId: curr.floorId,
        targetFloorId: next.floorId,
        direction,
        instructionAr,
        instructionEn,
        distanceMeters: edge.distanceMeters,
        isFloorTransition: true,
        transitionMethod: isElevator ? 'elevator' : 'stairs',
      });
      continue;
    }

    // Case 2: First step from start node
    if (i === 0) {
      let instructionAr = '';
      let instructionEn = '';

      if (next.id === destinationNode.id) {
        instructionAr = `وجهتك أمامك مباشرة: ${next.name}`;
        instructionEn = `Your destination is right ahead: ${next.nameEn}`;
      } else if (next.type === 'elevator') {
        instructionAr = `اتجه إلى ${next.name}`;
        instructionEn = `Head toward ${next.nameEn}`;
      } else if (next.type === 'stairs') {
        instructionAr = `اتجه إلى ${next.name}`;
        instructionEn = `Head toward ${next.nameEn}`;
      } else {
        instructionAr = detailed
          ? `اتجه للأمام نحو ${next.name} (${edge.distanceMeters} م)`
          : `اتجه للأمام نحو ${next.name}`;
        instructionEn = detailed
          ? `Head straight toward ${next.nameEn} (${edge.distanceMeters} m)`
          : `Head straight toward ${next.nameEn}`;
      }

      steps.push({
        index: steps.length,
        nodeId: curr.id,
        nextNodeId: next.id,
        floorId: curr.floorId,
        direction: 'start',
        instructionAr,
        instructionEn,
        distanceMeters: edge.distanceMeters,
        isFloorTransition: false,
      });
      continue;
    }

    // Case 3: Intermediate step on the same floor
    const prev = nodeMap.get(nodeIds[i - 1])!;
    // If previous step was a vertical floor transition, walker just exited elevator/stairs
    const justChangedFloor = prev.floorId !== curr.floorId;
    const direction: DirectionType = justChangedFloor
      ? 'straight'
      : computeTurnDirection(prev, curr, next);

    let instructionAr = '';
    let instructionEn = '';

    if (next.id === destinationNode.id) {
      const turnPrefixAr =
        direction === 'right'
          ? 'انعطف يمينًا، '
          : direction === 'left'
          ? 'انعطف يسارًا، '
          : '';
      const turnPrefixEn =
        direction === 'right'
          ? 'Turn right, '
          : direction === 'left'
          ? 'Turn left, '
          : '';
      instructionAr = `${turnPrefixAr}وجهتك أمامك: ${next.name}`;
      instructionEn = `${turnPrefixEn}your destination is ahead: ${next.nameEn}`;
    } else if (next.type === 'elevator') {
      const turnAr =
        direction === 'right'
          ? 'انعطف يمينًا واتجه إلى المصعد الرئيسي'
          : direction === 'left'
          ? 'انعطف يسارًا واتجه إلى المصعد الرئيسي'
          : 'اتجه للأمام إلى المصعد الرئيسي';
      instructionAr = turnAr;
      instructionEn = `Proceed to ${next.nameEn}`;
    } else if (next.type === 'stairs') {
      const turnAr =
        direction === 'right'
          ? `انعطف يمينًا واتجه إلى ${next.name}`
          : direction === 'left'
          ? `انعطف يسارًا واتجه إلى ${next.name}`
          : `اتجه إلى ${next.name}`;
      instructionAr = turnAr;
      instructionEn = `Proceed to ${next.nameEn}`;
    } else {
      switch (direction) {
        case 'right':
          instructionAr = detailed
            ? `انعطف يمينًا باتجاه ${next.name} (${edge.distanceMeters} م)`
            : `انعطف يمينًا نحو ${next.name}`;
          instructionEn = `Turn right toward ${next.nameEn}`;
          break;
        case 'slight-right':
          instructionAr = `اتجه قليلاً لليمين نحو ${next.name}`;
          instructionEn = `Keep slightly right toward ${next.nameEn}`;
          break;
        case 'left':
          instructionAr = detailed
            ? `انعطف يسارًا باتجاه ${next.name} (${edge.distanceMeters} م)`
            : `انعطف يسارًا نحو ${next.name}`;
          instructionEn = `Turn left toward ${next.nameEn}`;
          break;
        case 'slight-left':
          instructionAr = `اتجه قليلاً لليسار نحو ${next.name}`;
          instructionEn = `Keep slightly left toward ${next.nameEn}`;
          break;
        case 'u-turn':
          instructionAr = `استدر للخلف وتابع السير نحو ${next.name}`;
          instructionEn = `Turn around toward ${next.nameEn}`;
          break;
        default:
          instructionAr = justChangedFloor
            ? `اخرج واتجه للأمام عبر ${next.name}`
            : detailed
            ? `تابع السير للأمام عبر ${next.name} (${edge.distanceMeters} م)`
            : `تابع السير نحو ${next.name}`;
          instructionEn = justChangedFloor
            ? `Exit and continue straight toward ${next.nameEn}`
            : `Continue straight toward ${next.nameEn}`;
          break;
      }
    }

    steps.push({
      index: steps.length,
      nodeId: curr.id,
      nextNodeId: next.id,
      floorId: curr.floorId,
      direction,
      instructionAr,
      instructionEn,
      distanceMeters: edge.distanceMeters,
      isFloorTransition: false,
    });
  }

  return steps;
}
