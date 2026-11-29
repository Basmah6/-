import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AppPage,
  AppSettings,
  NavigationHistoryItem,
  RouteResult,
} from './types/navigationTypes';
import {
  calculateNavigationRoute,
  getBuildings,
  getNodesForBuilding,
} from './services/navigationService';
import {
  addHistoryEntry,
  clearHistoryStorage,
  DEFAULT_SETTINGS,
  loadClosedNodeIds,
  loadHistory,
  loadSelectedBuildingId,
  loadSettings,
  resetAllLocalData,
  saveClosedNodeIds,
  saveSelectedBuildingId,
  saveSettings,
} from './services/storageService';
import { Header } from './components/Header';
import { HomePage } from './pages/HomePage';
import { BuildingsPage } from './pages/BuildingsPage';
import { NavigationPage } from './pages/NavigationPage';
import { HistoryPage } from './pages/HistoryPage';
import { SettingsPage } from './pages/SettingsPage';

export default function App() {
  const buildings = useMemo(() => getBuildings(), []);

  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [selectedBuildingId, setSelectedBuildingId] = useState<string>(() =>
    loadSelectedBuildingId(buildings[0]?.id ?? 'uqu-cs-demo')
  );
  const [history, setHistory] = useState<NavigationHistoryItem[]>(() =>
    loadHistory()
  );
  const [closedNodeList, setClosedNodeList] = useState<string[]>(() =>
    loadClosedNodeIds()
  );

  const [currentPage, setCurrentPage] = useState<AppPage>('home');
  const [startNodeId, setStartNodeId] = useState<string>('');
  const [endNodeId, setEndNodeId] = useState<string>('');
  const [activeRoute, setActiveRoute] = useState<RouteResult | null>(null);

  const closedNodeIds = useMemo(
    () => new Set(closedNodeList),
    [closedNodeList]
  );

  // Keep HTML lang & dir synchronized with user language setting
  useEffect(() => {
    const html = document.documentElement;
    html.lang = settings.language;
    html.dir = settings.language === 'ar' ? 'rtl' : 'ltr';
  }, [settings.language]);

  const selectedBuilding =
    buildings.find((b) => b.id === selectedBuildingId) ?? buildings[0];

  const buildingNodes = useMemo(
    () => getNodesForBuilding(selectedBuilding.id),
    [selectedBuilding.id]
  );

  const handleSelectBuilding = useCallback(
    (buildingId: string) => {
      if (buildingId === selectedBuildingId) return;
      setSelectedBuildingId(buildingId);
      saveSelectedBuildingId(buildingId);
      setStartNodeId('');
      setEndNodeId('');
      setActiveRoute(null);
    },
    [selectedBuildingId]
  );

  const handleUpdateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  }, []);

  const handleRecordHistory = useCallback((entry: NavigationHistoryItem) => {
    setHistory(addHistoryEntry(entry));
  }, []);

  const handleClearHistory = useCallback(() => {
    clearHistoryStorage();
    setHistory([]);
  }, []);

  const handleRepeatTrip = useCallback(
    (item: NavigationHistoryItem) => {
      setSelectedBuildingId(item.buildingId);
      saveSelectedBuildingId(item.buildingId);
      setStartNodeId(item.startNodeId);
      setEndNodeId(item.endNodeId);
      const recalculated = calculateNavigationRoute(
        item.startNodeId,
        item.endNodeId,
        {
          preferAccessibleRoute: settings.preferAccessibleRoute,
          closedNodeIds,
          detailedInstructions: settings.detailedInstructions,
        }
      );
      setActiveRoute(recalculated.valid ? recalculated : null);
      setCurrentPage('navigation');
    },
    [settings.preferAccessibleRoute, settings.detailedInstructions, closedNodeIds]
  );

  const handleToggleNodeClosed = useCallback((nodeId: string) => {
    setClosedNodeList((prev) => {
      const next = prev.includes(nodeId)
        ? prev.filter((id) => id !== nodeId)
        : [...prev, nodeId];
      saveClosedNodeIds(next);
      return next;
    });
  }, []);

  const handleResetAllData = useCallback(() => {
    resetAllLocalData();
    setSettings(DEFAULT_SETTINGS);
    setHistory([]);
    setClosedNodeList([]);
    setSelectedBuildingId(buildings[0]?.id ?? 'uqu-cs-demo');
    setStartNodeId('');
    setEndNodeId('');
    setActiveRoute(null);
  }, [buildings]);

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F9] text-[#0B1F3A] pb-16 md:pb-0">
      <Header
        currentPage={currentPage}
        onNavigate={setCurrentPage}
        language={settings.language}
        hasActiveRoute={Boolean(activeRoute?.valid)}
      />

      <main className="flex-1">
        {currentPage === 'home' && (
          <HomePage
            buildings={buildings}
            selectedBuildingId={selectedBuilding.id}
            onSelectBuilding={handleSelectBuilding}
            onNavigatePage={setCurrentPage}
            settings={settings}
            closedNodeIds={closedNodeIds}
          />
        )}

        {currentPage === 'buildings' && (
          <BuildingsPage
            buildings={buildings}
            selectedBuildingId={selectedBuilding.id}
            onSelectBuilding={handleSelectBuilding}
            onOpenBuildingMap={(id) => {
              handleSelectBuilding(id);
              setCurrentPage('navigation');
            }}
            language={settings.language}
          />
        )}

        {currentPage === 'navigation' && (
          <NavigationPage
            building={selectedBuilding}
            buildings={buildings}
            onChangeBuilding={handleSelectBuilding}
            startNodeId={startNodeId}
            endNodeId={endNodeId}
            onChangeStartNode={setStartNodeId}
            onChangeEndNode={setEndNodeId}
            settings={settings}
            closedNodeIds={closedNodeIds}
            onRecordHistory={handleRecordHistory}
            onNavigatePage={setCurrentPage}
            activeRoute={activeRoute}
            onChangeRoute={setActiveRoute}
          />
        )}

        {currentPage === 'history' && (
          <HistoryPage
            history={history}
            language={settings.language}
            onRepeatTrip={handleRepeatTrip}
            onClearHistory={handleClearHistory}
            onGoToNavigation={() => setCurrentPage('navigation')}
          />
        )}

        {currentPage === 'settings' && (
          <SettingsPage
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
            buildingNodes={buildingNodes}
            closedNodeIds={closedNodeIds}
            onToggleNodeClosed={handleToggleNodeClosed}
            onResetAllData={handleResetAllData}
          />
        )}
      </main>

      <footer className="hidden md:block border-t border-slate-200 bg-white mt-10">
        <div className="max-w-[1440px] mx-auto px-6 lg:px-8 py-4 flex items-center justify-between text-xs text-slate-500">
          <span>
            {settings.language === 'ar'
              ? 'دُلني (DULLANI) — نموذج أولي تفاعلي للملاحة الداخلية الجامعية'
              : 'DULLANI — Interactive University Indoor Navigation Prototype'}
          </span>
          <span>
            {settings.language === 'ar'
              ? 'يعمل محليًا في المتصفح بدون خوادم خارجية'
              : 'Runs locally in-browser without external servers'}
          </span>
        </div>
      </footer>
    </div>
  );
}
