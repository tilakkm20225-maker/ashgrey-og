import {
  Bike,
  Box,
  CircleDot,
  CloudRain,
  Droplets,
  Flame,
  Hand,
  Link2,
  Moon,
  Pause,
  RotateCcw,
  Sun,
  Sunrise,
  Sunset,
  Volume2,
  VolumeX,
  Wind,
  Zap,
  CloudLightning,
} from 'lucide-react';
import { EntityKind, HudSnapshot, TimeOfDay, ToolId, WeatherMode } from '../game/types';
import { SPAWN_ITEMS } from '../game/worldGen';

interface HudProps {
  snap: HudSnapshot;
  spawnOpen: boolean;
  onToggleSpawn: () => void;
  onSelectTool: (tool: ToolId) => void;
  onSelectSpawn: (kind: EntityKind) => void;
  onSetWeather: (w: WeatherMode) => void;
  onSetTime: (t: TimeOfDay) => void;
  onToggleMute: () => void;
  onPause: () => void;
  onReset: () => void;
  onInteractNpc: () => void;
}

const TOOLS: { id: ToolId; key: string; label: string; icon: typeof Hand }[] = [
  { id: 'hand', key: '1', label: 'Grab', icon: Hand },
  { id: 'ball', key: '2', label: 'Sphere', icon: CircleDot },
  { id: 'bike', key: '3', label: 'Bike', icon: Bike },
  { id: 'spawn', key: '4', label: 'Items', icon: Box },
  { id: 'spark', key: '5', label: 'Spark', icon: Zap },
  { id: 'water', key: '6', label: 'Hose', icon: Droplets },
  { id: 'wind', key: '7', label: 'Gust', icon: Wind },
  { id: 'rope', key: '8', label: 'Rope', icon: Link2 },
  { id: 'match', key: '9', label: 'Match', icon: Flame },
];

const WEATHER_BTNS: { id: WeatherMode; label: string; icon: typeof Sun }[] = [
  { id: 'sunny', label: 'Clear', icon: Sun },
  { id: 'windy', label: 'Windy', icon: Wind },
  { id: 'rainy', label: 'Rain', icon: CloudRain },
  { id: 'stormy', label: 'Storm', icon: CloudLightning },
];

const TIME_BTNS: { id: TimeOfDay; label: string; icon: typeof Sun }[] = [
  { id: 'morning', label: 'Dawn', icon: Sunrise },
  { id: 'afternoon', label: 'Day', icon: Sun },
  { id: 'sunset', label: 'Dusk', icon: Sunset },
  { id: 'night', label: 'Night', icon: Moon },
];

export function Hud({
  snap,
  spawnOpen,
  onToggleSpawn,
  onSelectTool,
  onSelectSpawn,
  onSetWeather,
  onSetTime,
  onToggleMute,
  onPause,
  onReset,
  onInteractNpc,
}: HudProps) {
  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-4">
      {/* Top perimeter row */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-left compact location & trainer counters */}
        <div className="pointer-events-auto rounded-xl border-2 border-[#2D3B2F]/80 bg-[#F6F1E3]/95 px-3.5 py-2 shadow-[0_3px_0_rgba(29,36,30,0.35)]">
          <div className="font-display text-sm font-bold leading-tight text-[#1D281F]">
            {snap.zoneName}
          </div>
          <div className="mt-0.5 flex items-center gap-2 text-[11px] font-medium text-[#526052] tabular-nums">
            <span>{snap.badges.length}/3 Badges</span>
            <span aria-hidden="true">·</span>
            <span>{snap.coins} Coins</span>
            <span aria-hidden="true">·</span>
            <span>{snap.party.length} Team</span>
          </div>
        </div>

        {/* Center discovery toast (only appears momentarily when earned!) */}
        {snap.latestDiscovery && (
          <div className="animate-toast-in pointer-events-none rounded-xl border-2 border-[#A47222] bg-[#FFF8DF]/95 px-4 py-2 text-center shadow-[0_4px_12px_rgba(0,0,0,0.22)]">
            <div className="text-[11px] font-semibold text-[#946416]">
              Discovery Unlocked
            </div>
            <div className="font-display text-sm font-bold text-[#2D2414]">
              {snap.latestDiscovery.title}
            </div>
          </div>
        )}

        {/* Top-right weather, time, audio & menu controls */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5">
          {/* Weather switcher */}
          <div className="flex items-center rounded-xl border-2 border-[#2D3B2F]/80 bg-[#F6F1E3]/95 p-0.5 shadow-[0_3px_0_rgba(29,36,30,0.35)]">
            {WEATHER_BTNS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                title={label}
                aria-label={`Weather: ${label}`}
                onClick={() => onSetWeather(id)}
                className={`cursor-pointer rounded-lg p-1.5 transition-colors duration-150 ${
                  snap.weather === id
                    ? 'bg-[#2F6240] text-[#FFFDF7]'
                    : 'text-[#425044] hover:bg-[#E7E0CC]'
                }`}
              >
                <Icon className="h-4 w-4" />
              </button>
            ))}
          </div>

          {/* Time switcher */}
          <div className="hidden sm:flex items-center rounded-xl border-2 border-[#2D3B2F]/80 bg-[#F6F1E3]/95 p-0.5 shadow-[0_3px_0_rgba(29,36,30,0.35)]">
            {TIME_BTNS.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                title={label}
                aria-label={`Time: ${label}`}
                onClick={() => onSetTime(id)}
                className={`cursor-pointer rounded-lg p-1.5 transition-colors duration-150 ${
                  snap.timeOfDay === id
                    ? 'bg-[#B97228] text-[#FFFDF7]'
                    : 'text-[#425044] hover:bg-[#E7E0CC]'
                }`}
              >
                <Icon className="h-4 w-4" />
              </button>
            ))}
          </div>

          {/* Utility buttons */}
          <div className="flex items-center gap-1 rounded-xl border-2 border-[#2D3B2F]/80 bg-[#F6F1E3]/95 p-0.5 shadow-[0_3px_0_rgba(29,36,30,0.35)]">
            <button
              type="button"
              onClick={onToggleMute}
              title={snap.muted ? 'Unmute (M)' : 'Mute (M)'}
              aria-label={snap.muted ? 'Unmute sound' : 'Mute sound'}
              className="cursor-pointer rounded-lg p-1.5 text-[#364438] hover:bg-[#E7E0CC]"
            >
              {snap.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onReset}
              title="Reset world"
              aria-label="Reset world"
              className="cursor-pointer rounded-lg p-1.5 text-[#364438] hover:bg-[#E7E0CC]"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onPause}
              title="Menu & Field Guide (Esc)"
              aria-label="Pause and open menu"
              className="cursor-pointer rounded-lg p-1.5 text-[#364438] hover:bg-[#E7E0CC]"
            >
              <Pause className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Bottom dock & optional Spawn drawer */}
      <div className="flex flex-col items-center gap-2">
        {/* Contextual NPC action button (click or press E) */}
        {snap.nearNpc && !snap.dialogue && !snap.battle && (
          <button
            type="button"
            onClick={onInteractNpc}
            className="pointer-events-auto cursor-pointer rounded-xl border-2 border-[#263329] bg-[#FFE478] px-4 py-1.5 text-xs font-bold text-[#1D281F] shadow-[0_3px_0_rgba(29,36,30,0.35)] hover:bg-[#F5D352]"
          >
            E · {snap.nearNpc.actionLabel} {snap.nearNpc.name}
          </button>
        )}

        {/* Contextual single-line action prompt */}
        {snap.promptHint && (
          <div className="pointer-events-none text-xs font-semibold text-[#FFFDF7] drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]">
            {snap.promptHint}
          </div>
        )}

        {/* Popover Spawn Tray */}
        {spawnOpen && (
          <div className="animate-panel-pop pointer-events-auto max-w-[660px] w-full rounded-xl border-2 border-[#2D3B2F]/85 bg-[#F6F1E3]/97 p-2.5 shadow-[0_6px_24px_rgba(0,0,0,0.3)]">
            <div className="mb-1.5 flex items-center justify-between px-1">
              <span className="font-display text-xs font-bold text-[#253328]">
                Drop Object (click anywhere in the world)
              </span>
              <span className="text-[11px] font-medium text-[#5D6B5E] tabular-nums">
                {snap.activeObjectsCount} active
              </span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 max-h-[168px] overflow-y-auto pr-0.5">
              {SPAWN_ITEMS.map((item) => {
                const selected = snap.spawnKind === item.kind && snap.activeTool === 'spawn';
                return (
                  <button
                    key={item.kind}
                    type="button"
                    onClick={() => onSelectSpawn(item.kind)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-left transition-colors duration-150 ${
                      selected
                        ? 'border-[#B83B2E] bg-[#FCEAE7] text-[#7D221A]'
                        : 'border-[#D8D1BD] bg-[#FCF9F1] text-[#2A352C] hover:bg-[#EFE9D8]'
                    }`}
                  >
                    <div className="text-xs font-bold leading-tight truncate">{item.label}</div>
                    <div className="text-[10px] font-medium text-[#667367] truncate">
                      {item.shortTag}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Main 1–9 Tool Dock */}
        <div className="pointer-events-auto flex items-center gap-1 overflow-x-auto max-w-full rounded-xl border-2 border-[#2D3B2F]/85 bg-[#F6F1E3]/95 p-1 shadow-[0_4px_0_rgba(29,36,30,0.38)]">
          {TOOLS.map(({ id, key, label, icon: Icon }) => {
            const isActive = id === 'bike' ? snap.onBike : snap.activeTool === id;
            const handleClick = () => {
              if (id === 'spawn') {
                onToggleSpawn();
              } else {
                onSelectTool(id);
              }
            };
            return (
              <button
                key={id}
                type="button"
                onClick={handleClick}
                className={`relative flex shrink-0 cursor-pointer flex-col items-center justify-center rounded-lg px-2.5 sm:px-3 py-1.5 transition-colors duration-150 min-w-[48px] ${
                  isActive
                    ? id === 'bike'
                      ? 'bg-[#C93B2F] text-[#FFFDF7]'
                      : 'bg-[#2E6240] text-[#FFFDF7]'
                    : 'text-[#2D392F] hover:bg-[#E7E0CC]'
                }`}
              >
                <span
                  className={`absolute left-1 top-0.5 font-mono text-[9px] font-semibold leading-none ${
                    isActive ? 'text-white/75' : 'text-[#6A766B]'
                  }`}
                >
                  {key}
                </span>
                <Icon className="h-4 w-4 mt-1" />
                <span className="mt-0.5 text-[10px] font-semibold whitespace-nowrap leading-tight">
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
