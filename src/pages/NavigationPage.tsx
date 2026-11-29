import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Building2, Compass } from 'lucide-react';
import {
  AppPage,
  AppSettings,
  BuildingData,
  NavigationHistoryItem,
  RouteResult,
} from '../types/navigationTypes';
import {
  calculateNavigationRoute,
  getFloorsForBuilding,
  getNodesForBuilding,
} from '../services/navigationService';
import { LocationSelector } from '../components/LocationSelector';
import { FloorSelector } from '../components/FloorSelector';
import { IndoorMap } from '../components/IndoorMap';
import { NavigationInstructions } from '../components/NavigationInstructions';
import { MovementSimulator } from '../components/MovementSimulator';
import { CameraMode } from '../components/CameraMode';
import { ArrivalScreen } from '../components/ArrivalScreen';
import { playArrivalCue, playStepCue } from '../services/soundService';

interface NavigationPageProps {
  building: BuildingData;
  buildings: BuildingData[];
  onChangeBuilding: (buildingId: string) => void;
  startNodeId: string;
  endNodeId: string;
  onChangeStartNode: (nodeId: string) => void;
  onChangeEndNode: (nodeId: string) => void;
  settings: AppSettings;
  closedNodeIds: Set<string>;
  onRecordHistory: (entry: NavigationHistoryItem) => void;
  onNavigatePage: (page: AppPage) => void;
  activeRoute: RouteResult | null;
  onChangeRoute: (route: RouteResult | null) => void;
}

export const NavigationPage: React.FC<NavigationPageProps> = ({
  building,
  buildings,
  onChangeBuilding,
  startNodeId,
  endNodeId,
  onChangeStartNode,
  onChangeEndNode,
  settings,
  closedNodeIds,
  onRecordHistory,
  onNavigatePage,
  activeRoute,
  onChangeRoute,
}) => {
  const isAr = settings.language === 'ar';

  const floors = useMemo(
    () => getFloorsForBuilding(building.id),
    [building.id]
  );
  const allBuildingNodes = useMemo(
    () => getNodesForBuilding(building.id),
    [building.id]
  );
  const nodeMap = useMemo(
    () => new Map(allBuildingNodes.map((n) => [n.id, n])),
    [allBuildingNodes]
  );

  const [activeFloorId, setActiveFloorId] = useState<string>(
    floors[0]?.id ?? ''
  );
  const [preferAccessible, setPreferAccessible] = useState<boolean>(
    settings.preferAccessibleRoute
  );
  const [verticalPreference, setVerticalPreference] = useState<
    'auto' | 'elevator' | 'stairs'
  >(settings.preferAccessibleRoute ? 'elevator' : 'auto');
  const [validationError, setValidationError] = useState<string | null>(null);

  const [currentStepIndex, setCurrentStepIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [hasArrived, setHasArrived] = useState<boolean>(false);
  const [cameraOpen, setCameraOpen] = useState<boolean>(false);

  const recordedArrivalRef = useRef<string | null>(null);

  // Sync active floor when building changes
  useEffect(() => {
    if (floors.length > 0 && !floors.some((f) => f.id === activeFloorId)) {
      setActiveFloorId(floors[0].id);
    }
  }, [floors, activeFloorId]);

  // Sync accessibility preference default from settings
  useEffect(() => {
    setPreferAccessible(settings.preferAccessibleRoute);
    if (settings.preferAccessibleRoute) {
      setVerticalPreference('elevator');
    }
  }, [settings.preferAccessibleRoute]);

  // Calculate current simulated node
  const simulatedNodeId =
    activeRoute && activeRoute.valid && activeRoute.steps[currentStepIndex]
      ? activeRoute.steps[currentStepIndex].nodeId
      : startNodeId;

  const simulatedNode = simulatedNodeId ? nodeMap.get(simulatedNodeId) : undefined;
  const activeFloor =
    floors.find((f) => f.id === activeFloorId) ?? floors[0];
  const activeFloorNodes = useMemo(
    () => allBuildingNodes.filter((n) => n.floorId === activeFloor?.id),
    [allBuildingNodes, activeFloor]
  );

  // Automatically switch floor map when simulation moves to a different floor
  useEffect(() => {
    if (activeRoute && activeRoute.valid && simulatedNode) {
      setActiveFloorId(simulatedNode.floorId);
    }
  }, [activeRoute, simulatedNode]);

  // Simulation timer
  useEffect(() => {
    if (!isPlaying || !activeRoute || !activeRoute.valid) return;

    const timer = window.setInterval(() => {
      setCurrentStepIndex((prev) => {
        const lastIndex = activeRoute.steps.length - 1;
        if (prev >= lastIndex) {
          setIsPlaying(false);
          setIsPaused(false);
          return lastIndex;
        }
        const next = prev + 1;
        if (next === lastIndex) {
          setIsPlaying(false);
          setIsPaused(false);
          setHasArrived(true);
          playArrivalCue(settings.soundEnabled);
        } else {
          playStepCue(settings.soundEnabled);
        }
        return next;
      });
    }, settings.simulationSpeedMs);

    return () => window.clearInterval(timer);
  }, [isPlaying, activeRoute, settings.simulationSpeedMs, settings.soundEnabled]);

  // Record arrival into history once per completed route session
  useEffect(() => {
    if (!hasArrived || !activeRoute || !activeRoute.valid) return;
    const startNode = nodeMap.get(activeRoute.nodeIds[0]);
    const endNode = nodeMap.get(
      activeRoute.nodeIds[activeRoute.nodeIds.length - 1]
    );
    if (!startNode || !endNode) return;

    const signature = `${startNode.id}->${endNode.id}-${activeRoute.steps.length}`;
    if (recordedArrivalRef.current === signature) return;
    recordedArrivalRef.current = signature;

    onRecordHistory({
      id: `hist-${Date.now()}`,
      buildingId: building.id,
      buildingName: isAr ? building.name : building.nameEn,
      startNodeId: startNode.id,
      startName: isAr ? startNode.name : startNode.nameEn,
      endNodeId: endNode.id,
      endName: isAr ? endNode.name : endNode.nameEn,
      timestamp: new Date().toISOString(),
      status: 'completed',
      distanceMeters: activeRoute.totalDistanceMeters,
      stepsCount: activeRoute.steps.length,
    });
  }, [hasArrived, activeRoute, nodeMap, building, isAr, onRecordHistory]);

  const runRouteCalculation = (
    fromId: string,
    toId: string,
    accessible = preferAccessible,
    vertPref = verticalPreference
  ) => {
    setValidationError(null);
    setHasArrived(false);
    setIsPlaying(false);
    setIsPaused(false);
    setCurrentStepIndex(0);
    recordedArrivalRef.current = null;

    if (!fromId) {
      setValidationError(
        isAr
          ? 'يرجى اختيار الموقع الحالي أولاً.'
          : 'Please select your current location first.'
      );
      onChangeRoute(null);
      return;
    }
    if (!toId) {
      setValidationError(
        isAr
          ? 'يرجى اختيار الوجهة المطلوبة.'
          : 'Please select your desired destination.'
      );
      onChangeRoute(null);
      return;
    }

    const result = calculateNavigationRoute(fromId, toId, {
      preferAccessibleRoute: accessible,
      verticalPreference: vertPref,
      closedNodeIds,
      detailedInstructions: settings.detailedInstructions,
    });

    if (!result.valid) {
      setValidationError(
        result.errorMessage ??
          (isAr
            ? 'تعذر حساب مسار صالح بين الموقعين المحددين.'
            : 'Unable to calculate a valid route.')
      );
      onChangeRoute(null);
      return;
    }

    onChangeRoute(result);
    const startN = nodeMap.get(fromId);
    if (startN) {
      setActiveFloorId(startN.floorId);
    }
  };

  const handleStartNavigation = () => {
    runRouteCalculation(startNodeId, endNodeId);
  };

  const handleSwapLocations = () => {
    const nextStart = endNodeId;
    const nextEnd = startNodeId;
    onChangeStartNode(nextStart);
    onChangeEndNode(nextEnd);
    if (nextStart && nextEnd) {
      runRouteCalculation(nextStart, nextEnd);
    } else {
      setValidationError(null);
      onChangeRoute(null);
    }
  };

  const handleToggleAccessible = (val: boolean) => {
    setPreferAccessible(val);
    const nextVert = val
      ? verticalPreference === 'stairs'
        ? 'elevator'
        : verticalPreference
      : verticalPreference;
    setVerticalPreference(nextVert);
    if (activeRoute?.valid && startNodeId && endNodeId) {
      runRouteCalculation(startNodeId, endNodeId, val, nextVert);
    }
  };

  const handleChangeVerticalPref = (val: 'auto' | 'elevator' | 'stairs') => {
    setVerticalPreference(val);
    if (activeRoute?.valid && startNodeId && endNodeId) {
      runRouteCalculation(startNodeId, endNodeId, preferAccessible, val);
    }
  };

  const handleSetStartFromMap = (nodeId: string) => {
    onChangeStartNode(nodeId);
    setValidationError(null);
    const n = nodeMap.get(nodeId);
    if (n) setActiveFloorId(n.floorId);
    if (activeRoute?.valid && endNodeId) {
      runRouteCalculation(nodeId, endNodeId);
    }
  };

  const handleSetEndFromMap = (nodeId: string) => {
    onChangeEndNode(nodeId);
    setValidationError(null);
    if (activeRoute?.valid && startNodeId) {
      runRouteCalculation(startNodeId, nodeId);
    }
  };

  const handleJumpLocationDuringNav = (newStartId: string) => {
    onChangeStartNode(newStartId);
    runRouteCalculation(newStartId, endNodeId);
  };

  const handleStepTo = (targetIdx: number) => {
    if (!activeRoute || !activeRoute.valid) return;
    const lastIdx = activeRoute.steps.length - 1;
    const clamped = Math.max(0, Math.min(lastIdx, targetIdx));
    setCurrentStepIndex(clamped);
    if (clamped === lastIdx) {
      setIsPlaying(false);
      setIsPaused(false);
      setHasArrived(true);
      playArrivalCue(settings.soundEnabled);
    } else {
      setHasArrived(false);
      playStepCue(settings.soundEnabled);
    }
  };

  const handleResetSimulation = () => {
    setIsPlaying(false);
    setIsPaused(false);
    setHasArrived(false);
    setCurrentStepIndex(0);
    if (activeRoute?.valid) {
      const startN = nodeMap.get(activeRoute.nodeIds[0]);
      if (startN) setActiveFloorId(startN.floorId);
    }
  };

  const handleCancelActiveRoute = () => {
    if (activeRoute && activeRoute.valid && !hasArrived) {
      const startN = nodeMap.get(activeRoute.nodeIds[0]);
      const endN = nodeMap.get(
        activeRoute.nodeIds[activeRoute.nodeIds.length - 1]
      );
      if (startN && endN) {
        onRecordHistory({
          id: `hist-${Date.now()}`,
          buildingId: building.id,
          buildingName: isAr ? building.name : building.nameEn,
          startNodeId: startN.id,
          startName: isAr ? startN.name : startN.nameEn,
          endNodeId: endN.id,
          endName: isAr ? endN.name : endN.nameEn,
          timestamp: new Date().toISOString(),
          status: 'cancelled',
          distanceMeters: activeRoute.totalDistanceMeters,
          stepsCount: activeRoute.steps.length,
        });
      }
    }
    setIsPlaying(false);
    setIsPaused(false);
    setHasArrived(false);
    setCurrentStepIndex(0);
    onChangeRoute(null);
  };

  const startNode = startNodeId ? nodeMap.get(startNodeId) : undefined;
  const endNode = endNodeId ? nodeMap.get(endNodeId) : undefined;
  const isViewingDifferentFloor =
    Boolean(activeRoute?.valid && simulatedNode) &&
    simulatedNode?.floorId !== activeFloor?.id;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6 space-y-5">
      {/* Top Building Context & Floor Bar */}
      <div className="bg-white rounded-xl border border-slate-200 p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0B1F3A]">
            <Building2 className="w-4 h-4 text-[#0D9488]" aria-hidden="true" />
            <label htmlFor="nav-building-switch" className="sr-only">
              {isAr ? 'تبديل المبنى' : 'Switch Building'}
            </label>
            <select
              id="nav-building-switch"
              value={building.id}
              onChange={(e) => {
                onChangeBuilding(e.target.value);
                setValidationError(null);
                setHasArrived(false);
                setIsPlaying(false);
                setIsPaused(false);
              }}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs sm:text-sm font-bold text-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0D9488]"
            >
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {isAr ? b.name : b.nameEn}
                </option>
              ))}
            </select>
          </div>
          <span className="text-xs text-slate-500 hidden sm:inline">
            {isAr ? building.disclaimer : building.disclaimerEn}
          </span>
        </div>

        <FloorSelector
          floors={floors}
          activeFloorId={activeFloor?.id ?? ''}
          onSelectFloor={setActiveFloorId}
          startFloorId={simulatedNode?.floorId ?? startNode?.floorId}
          endFloorId={endNode?.floorId}
          language={settings.language}
        />
      </div>

      {/* Main 2-Column Interactive Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Setup & Active Navigation Column */}
        <div className="lg:col-span-4 space-y-4">
          <LocationSelector
            floors={floors}
            nodes={allBuildingNodes}
            startNodeId={startNodeId}
            endNodeId={endNodeId}
            onChangeStart={(id) => {
              onChangeStartNode(id);
              setValidationError(null);
              const n = nodeMap.get(id);
              if (n) setActiveFloorId(n.floorId);
              if (activeRoute?.valid && endNodeId && id && id !== endNodeId) {
                runRouteCalculation(id, endNodeId);
              } else {
                onChangeRoute(null);
                setHasArrived(false);
              }
            }}
            onChangeEnd={(id) => {
              onChangeEndNode(id);
              setValidationError(null);
              if (activeRoute?.valid && startNodeId && id && id !== startNodeId) {
                runRouteCalculation(startNodeId, id);
              } else {
                onChangeRoute(null);
                setHasArrived(false);
              }
            }}
            onSwap={handleSwapLocations}
            onStartNavigation={handleStartNavigation}
            preferAccessible={preferAccessible}
            onToggleAccessible={handleToggleAccessible}
            verticalPreference={verticalPreference}
            onChangeVerticalPreference={handleChangeVerticalPref}
            validationError={validationError}
            closedNodeIds={closedNodeIds}
            language={settings.language}
          />

          {activeRoute?.valid && !hasArrived && (
            <div className="space-y-2">
              <NavigationInstructions
                route={activeRoute}
                currentStepIndex={currentStepIndex}
                floors={floors}
                nodeMap={nodeMap}
                language={settings.language}
                onSelectStep={handleStepTo}
                onOpenCameraMode={() => setCameraOpen(true)}
              />
              <button
                type="button"
                onClick={handleCancelActiveRoute}
                className="w-full min-h-[38px] rounded-lg border border-slate-200 hover:bg-slate-100 text-xs font-semibold text-slate-600 transition-colors"
              >
                {isAr ? 'إنهاء المسار الحالي' : 'End Active Route'}
              </button>
            </div>
          )}

          {hasArrived && endNode && activeRoute && (
            <ArrivalScreen
              destinationNode={endNode}
              destinationFloor={floors.find((f) => f.id === endNode.floorId)}
              totalDistanceMeters={activeRoute.totalDistanceMeters}
              stepsCount={activeRoute.steps.length}
              language={settings.language}
              onStartNewNavigation={() => {
                setHasArrived(false);
                setIsPlaying(false);
                setIsPaused(false);
                setCurrentStepIndex(0);
                onChangeRoute(null);
                onChangeStartNode('');
                onChangeEndNode('');
              }}
              onReturnHome={() => onNavigatePage('home')}
            />
          )}
        </div>

        {/* Interactive Map & Movement Simulator Column */}
        <div className="lg:col-span-8 space-y-4">
          {isViewingDifferentFloor && simulatedNode && (
            <div className="bg-[#0B1F3A] text-white rounded-xl px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
              <span>
                {isAr
                  ? `موقعك المحاكى حاليًا في: ${
                      floors.find((f) => f.id === simulatedNode.floorId)?.name ??
                      ''
                    }`
                  : `Your simulated position is on ${
                      floors.find((f) => f.id === simulatedNode.floorId)
                        ?.nameEn ?? ''
                    }`}
              </span>
              <button
                type="button"
                onClick={() => setActiveFloorId(simulatedNode.floorId)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0D9488] hover:bg-[#0F766E] text-white font-bold whitespace-nowrap"
              >
                <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isAr ? 'العودة لطابقي الحالي' : 'Go to Current Floor'}</span>
              </button>
            </div>
          )}

          {activeFloor && (
            <IndoorMap
              floor={activeFloor}
              nodes={activeFloorNodes}
              allBuildingNodes={allBuildingNodes}
              startNodeId={startNodeId}
              endNodeId={endNodeId}
              simulatedNodeId={activeRoute?.valid ? simulatedNodeId : undefined}
              route={activeRoute}
              currentStepIndex={currentStepIndex}
              closedNodeIds={closedNodeIds}
              settings={settings}
              isNavigating={Boolean(activeRoute?.valid)}
              onSetStartNode={handleSetStartFromMap}
              onSetEndNode={handleSetEndFromMap}
              onJumpLocationDuringNav={handleJumpLocationDuringNav}
            />
          )}

          {activeRoute?.valid && (
            <MovementSimulator
              isPlaying={isPlaying}
              isPaused={isPaused}
              currentStepIndex={currentStepIndex}
              totalSteps={activeRoute.steps.length}
              language={settings.language}
              onStartSimulation={() => {
                setHasArrived(false);
                setIsPlaying(true);
                setIsPaused(false);
              }}
              onPauseSimulation={() => {
                setIsPlaying(false);
                setIsPaused(true);
              }}
              onResumeSimulation={() => {
                setIsPlaying(true);
                setIsPaused(false);
              }}
              onResetSimulation={handleResetSimulation}
              onNextStep={() => handleStepTo(currentStepIndex + 1)}
              onPrevStep={() => handleStepTo(currentStepIndex - 1)}
            />
          )}
        </div>
      </div>

      {/* Live Camera & 3D AR Directional Navigation */}
      {cameraOpen && activeRoute?.valid && (() => {
        const activeStep = activeRoute.steps[currentStepIndex] ?? activeRoute.steps[0];
        const currNode = nodeMap.get(activeStep.nodeId);
        const nxtNode = activeStep.nextNodeId ? nodeMap.get(activeStep.nextNodeId) : undefined;
        const currFloor = currNode ? floors.find((f) => f.id === currNode.floorId) : undefined;

        return (
          <CameraMode
            currentStep={activeStep}
            currentNode={currNode}
            nextNode={nxtNode}
            destinationNode={endNode}
            currentFloor={currFloor}
            remainingSteps={Math.max(
              0,
              activeRoute.steps.length - 1 - currentStepIndex
            )}
            hasArrived={hasArrived}
            language={settings.language}
            onNextStep={() => handleStepTo(currentStepIndex + 1)}
            onPrevStep={() => handleStepTo(currentStepIndex - 1)}
            onClose={() => setCameraOpen(false)}
          />
        );
      })()}
    </div>
  );
};
