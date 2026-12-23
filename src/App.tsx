import { useEffect, useRef, useState } from 'react';
import { BattleModal } from './components/BattleModal';
import { DialogueBox } from './components/DialogueBox';
import { Hud } from './components/Hud';
import { PauseModal } from './components/PauseModal';
import { TitleScreen } from './components/TitleScreen';
import { SandboxEngine } from './game/engine';
import { EntityKind, HudSnapshot, TimeOfDay, ToolId, WeatherMode } from './game/types';
import { DISCOVERIES } from './game/worldGen';

const INITIAL_SNAPSHOT: HudSnapshot = {
  phase: 'TITLE_MENU',
  zoneName: 'Pallet Hamlet',
  activeTool: 'hand',
  spawnKind: 'crate',
  weather: 'sunny',
  timeOfDay: 'afternoon',
  muted: false,
  onBike: false,
  caughtCount: 0,
  caughtList: [],
  discoveredIds: [],
  totalDiscoveries: DISCOVERIES.length,
  latestDiscovery: null,
  activeObjectsCount: 0,
  windStrength: 24,
  fpsTip: '',
  promptHint: null,
  ropePending: false,
  coins: 150,
  badges: [],
  party: [],
  bag: { spheres: 6, potions: 3, oranBerries: 3, sitrusBerries: 1 },
  nearNpc: null,
  battle: null,
  dialogue: null,
  playerX: 415,
  playerY: 560,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SandboxEngine | null>(null);
  const [snap, setSnap] = useState<HudSnapshot>(INITIAL_SNAPSHOT);
  const [spawnOpen, setSpawnOpen] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new SandboxEngine(canvas, (next) => {
      setSnap(next);
    });
    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const handleSelectTool = (tool: ToolId) => {
    setSpawnOpen(false);
    engineRef.current?.setTool(tool);
  };

  const handleToggleSpawn = () => {
    setSpawnOpen((prev) => {
      const next = !prev;
      if (next) engineRef.current?.setTool('spawn');
      return next;
    });
  };

  const handleSelectSpawn = (kind: EntityKind) => {
    engineRef.current?.setSpawnKind(kind);
  };

  const handleSetWeather = (w: WeatherMode) => {
    engineRef.current?.setWeather(w);
  };

  const handleSetTime = (t: TimeOfDay) => {
    engineRef.current?.setTimeOfDay(t);
  };

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#2F5935]">
      {/* Isolated full-viewport game canvas */}
      <canvas
        ref={canvasRef}
        className={`block h-full w-full ${
          snap.phase === 'PLAYING' && !snap.battle
            ? snap.activeTool === 'hand'
              ? 'cursor-grab active:cursor-grabbing'
              : 'cursor-crosshair'
            : 'cursor-default'
        }`}
      />

      {snap.phase === 'TITLE_MENU' && (
        <TitleScreen
          onStart={() => engineRef.current?.startGame()}
          discoveredCount={snap.discoveredIds.length}
          totalDiscoveries={snap.totalDiscoveries}
        />
      )}

      {snap.phase === 'PLAYING' && !snap.battle && (
        <Hud
          snap={snap}
          spawnOpen={spawnOpen}
          onToggleSpawn={handleToggleSpawn}
          onSelectTool={handleSelectTool}
          onSelectSpawn={handleSelectSpawn}
          onSetWeather={handleSetWeather}
          onSetTime={handleSetTime}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onPause={() => {
            setSpawnOpen(false);
            engineRef.current?.togglePause();
          }}
          onReset={() => engineRef.current?.resetWorld()}
          onInteractNpc={() => engineRef.current?.interactNearestNpc()}
          onTeleport={(x, y, label) => engineRef.current?.teleportTo(x, y, label)}
        />
      )}

      {snap.phase === 'PLAYING' && snap.dialogue && !snap.battle && (
        <DialogueBox
          dialogue={snap.dialogue}
          coins={snap.coins}
          bag={snap.bag}
          onClose={() => engineRef.current?.closeDialogue()}
          onBattle={() => engineRef.current?.startDialogueBattle()}
          onHeal={() => engineRef.current?.healParty()}
          onBuy={(item) => engineRef.current?.buyShopItem(item)}
        />
      )}

      {snap.battle && (
        <BattleModal
          battle={snap.battle}
          party={snap.party}
          bag={snap.bag}
          onMenu={(m) => engineRef.current?.setBattleMenu(m)}
          onMove={(i) => engineRef.current?.battleUseMove(i)}
          onItem={(item) => engineRef.current?.battleUseItem(item)}
          onSwitch={(i) => engineRef.current?.battleSwitch(i)}
          onRun={() => engineRef.current?.battleRun()}
          onClose={() => engineRef.current?.battleClose()}
        />
      )}

      {snap.phase === 'PAUSED' && (
        <PauseModal
          snap={snap}
          onResume={() => engineRef.current?.togglePause()}
          onReset={() => engineRef.current?.resetWorld()}
          onReleaseCreature={(idx) => engineRef.current?.releaseCaughtCreature(idx)}
          onSetLead={(uid) => engineRef.current?.setLeadPartyMember(uid)}
          onFieldHeal={(uid, item) => engineRef.current?.useFieldHeal(uid, item)}
        />
      )}
    </div>
  );
}
