import { BagInventory, BattleState, PartyMember } from '../game/types';
import { TYPE_COLORS, TYPE_LABELS } from '../game/rpgData';

interface BattleModalProps {
  battle: BattleState;
  party: PartyMember[];
  bag: BagInventory;
  onMenu: (m: BattleState['menu']) => void;
  onMove: (idx: number) => void;
  onItem: (item: 'spheres' | 'potions' | 'oranBerries' | 'sitrusBerries') => void;
  onSwitch: (idx: number) => void;
  onRun: () => void;
  onClose: () => void;
}

function CreatureSvg({ m, flip = false }: { m: PartyMember; flip?: boolean }) {
  return (
    <svg
      viewBox="0 0 120 120"
      className="h-28 w-28 sm:h-36 sm:w-36 drop-shadow-[0_10px_12px_rgba(20,32,20,0.35)]"
      style={flip ? { transform: 'scaleX(-1)' } : undefined}
    >
      <ellipse cx="60" cy="100" rx="34" ry="11" fill="rgba(24,38,24,0.22)" />
      {m.kind === 'companion' ? (
        <g>
          <path d="M 30 74 L 16 60 L 26 52 L 10 34" fill="none" stroke="#E0AC12" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          <ellipse cx="44" cy="30" rx="10" ry="22" transform="rotate(-18 44 30)" fill={m.color} stroke="#4B3C12" strokeWidth="3" />
          <ellipse cx="76" cy="30" rx="10" ry="22" transform="rotate(18 76 30)" fill={m.color} stroke="#4B3C12" strokeWidth="3" />
          <circle cx="38" cy="13" r="6.5" fill="#2A2D30" />
          <circle cx="82" cy="13" r="6.5" fill="#2A2D30" />
          <ellipse cx="60" cy="68" rx="30" ry="29" fill={m.color} stroke="#4B3C12" strokeWidth="3.5" />
          <circle cx="43" cy="69" r="7" fill={m.accent} />
          <circle cx="77" cy="69" r="7" fill={m.accent} />
          <circle cx="49" cy="57" r="4.5" fill="#1F2426" />
          <circle cx="71" cy="57" r="4.5" fill="#1F2426" />
          <circle cx="50.5" cy="55.5" r="1.6" fill="#FFFFFF" />
          <circle cx="72.5" cy="55.5" r="1.6" fill="#FFFFFF" />
          <path d="M 55 69 Q 60 74 65 69" fill="none" stroke="#3D3112" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      ) : m.kind === 'boulder' ? (
        <g>
          <polygon points="34,42 60,24 88,42 94,76 66,94 30,82" fill={m.color} stroke="#3D352C" strokeWidth="4" />
          <polygon points="40,48 62,33 78,48 64,66" fill={m.accent} opacity="0.65" />
          <rect x="44" y="57" width="9" height="6" rx="2" fill="#1F2426" />
          <rect x="68" y="57" width="9" height="6" rx="2" fill="#1F2426" />
          <path d="M 48 75 L 72 73" stroke="#2D261F" strokeWidth="3.5" strokeLinecap="round" />
        </g>
      ) : m.kind === 'ember_lizard' ? (
        <g>
          <path d="M 28 74 Q 14 70 16 54" fill="none" stroke={m.color} strokeWidth="9" strokeLinecap="round" />
          <circle cx="16" cy="48" r="9" fill="#FFD452" />
          <circle cx="16" cy="48" r="4.5" fill="#FFFFFF" opacity="0.6" />
          <ellipse cx="60" cy="68" rx="28" ry="30" fill={m.color} stroke="#5E2E14" strokeWidth="3.5" />
          <ellipse cx="64" cy="74" rx="16" ry="18" fill={m.accent} />
          <circle cx="51" cy="54" r="4.5" fill="#1F2426" />
          <circle cx="71" cy="54" r="4.5" fill="#1F2426" />
        </g>
      ) : m.kind === 'shell_turtle' ? (
        <g>
          <ellipse cx="56" cy="70" rx="31" ry="25" fill={m.accent} stroke="#4B341E" strokeWidth="3.5" />
          <path d="M 32 70 H 80 M 56 46 V 94" stroke="#6E4C2B" strokeWidth="2.5" opacity="0.5" />
          <circle cx="84" cy="56" r="18" fill={m.color} stroke="#284B5C" strokeWidth="3.5" />
          <circle cx="89" cy="52" r="4" fill="#1F2426" />
          <circle cx="90.5" cy="50.5" r="1.4" fill="#FFFFFF" />
        </g>
      ) : m.kind === 'bird' ? (
        <g>
          <ellipse cx="44" cy="68" rx="18" ry="12" transform="rotate(-24 44 68)" fill="#8F5D37" stroke="#4D331E" strokeWidth="3" />
          <ellipse cx="60" cy="66" rx="26" ry="24" fill={m.color} stroke="#4D331E" strokeWidth="3.5" />
          <ellipse cx="64" cy="74" rx="16" ry="13" fill={m.accent} />
          <polygon points="84,56 102,62 84,68" fill="#F2C13A" stroke="#7A5B12" strokeWidth="2" />
          <circle cx="71" cy="54" r="4.2" fill="#1F2426" />
        </g>
      ) : m.kind === 'pond_frog' ? (
        <g>
          <ellipse cx="60" cy="70" rx="30" ry="24" fill={m.color} stroke="#1F4A59" strokeWidth="3.5" />
          <ellipse cx="62" cy="76" rx="18" ry="13" fill={m.accent} />
          <circle cx="46" cy="48" r="9.5" fill="#FFFFFF" stroke="#1F4A59" strokeWidth="3" />
          <circle cx="74" cy="48" r="9.5" fill="#FFFFFF" stroke="#1F4A59" strokeWidth="3" />
          <circle cx="48" cy="48" r="4.2" fill="#1F2426" />
          <circle cx="76" cy="48" r="4.2" fill="#1F2426" />
        </g>
      ) : (
        <g>
          <circle cx="60" cy="36" r="10" fill={m.accent} stroke="#4D2420" strokeWidth="2.5" />
          <ellipse cx="60" cy="70" rx="26" ry="28" fill={m.color} stroke="#285228" strokeWidth="3.5" />
          <circle cx="50" cy="60" r="4.2" fill="#1F2426" />
          <circle cx="70" cy="60" r="4.2" fill="#1F2426" />
        </g>
      )}
    </svg>
  );
}

function HpBar({ cur, max }: { cur: number; max: number }) {
  const pct = Math.max(0, Math.min(100, (cur / Math.max(1, max)) * 100));
  const color = pct > 50 ? '#3DA35D' : pct > 22 ? '#E6A229' : '#D94330';
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full border border-[#2D3B2F]/60 bg-[#2C352E]/20">
      <div
        className="h-full transition-all duration-300"
        style={{ width: `${pct}%`, backgroundColor: color }}
      />
    </div>
  );
}

export function BattleModal({
  battle,
  party,
  bag,
  onMenu,
  onMove,
  onItem,
  onSwitch,
  onRun,
  onClose,
}: BattleModalProps) {
  const playerMon = party[battle.playerIndex];
  const enemyMon = battle.enemyTeam[battle.enemyIndex];
  const isEnd = battle.phase === 'victory' || battle.phase === 'defeat' || battle.phase === 'caught';

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#121D15]/80 p-3 sm:p-6">
      <div className="animate-panel-pop flex w-full max-w-3xl flex-col overflow-hidden rounded-2xl border-3 border-[#263329] bg-[#F5F0E1] shadow-[0_18px_50px_rgba(0,0,0,0.55)]">
        {/* Top arena viewport */}
        <div
          className="relative flex h-[280px] sm:h-[320px] flex-col justify-between p-4 sm:p-6 overflow-hidden"
          style={{
            background:
              battle.badgeId === 'cascade' || battle.opponentId === 'leader_misty'
                ? 'linear-gradient(180deg, #9CD4EC 0%, #58A6CE 65%, #3B7FA6 100%)'
                : battle.opponentId === 'leader_brock'
                  ? 'linear-gradient(180deg, #D9CEB8 0%, #B8A586 65%, #8F7C60 100%)'
                  : battle.opponentId === 'leader_surge'
                    ? 'linear-gradient(180deg, #E8DE9B 0%, #C7B86B 65%, #6A7552 100%)'
                    : 'linear-gradient(180deg, #A9D8F0 0%, #7BBF6B 62%, #5A9C4E 100%)',
          }}
        >
          {/* Opponent status box + sprite */}
          <div className="flex items-start justify-between gap-4">
            <div className="w-52 sm:w-64 rounded-xl border-2 border-[#263329] bg-[#FAF6EB]/95 p-3 shadow-[0_4px_0_rgba(24,34,26,0.3)]">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display text-sm font-bold text-[#1D281F] truncate">
                  {enemyMon.name}
                </span>
                <span className="font-mono text-xs font-semibold text-[#556355] tabular-nums">
                  Lv.{enemyMon.level}
                </span>
              </div>
              <div className="mt-1 flex items-center gap-2 text-[10px] font-semibold">
                <span
                  className="rounded px-1.5 py-0.5 text-white"
                  style={{ backgroundColor: TYPE_COLORS[enemyMon.type] }}
                >
                  {TYPE_LABELS[enemyMon.type]}
                </span>
                <span className="text-[#5C695D] truncate">{battle.opponentTitle}</span>
              </div>
              <div className="mt-2">
                <HpBar cur={enemyMon.hp} max={enemyMon.maxHp} />
                <div className="mt-0.5 text-right font-mono text-[10px] font-semibold text-[#4B584C] tabular-nums">
                  {enemyMon.hp} / {enemyMon.maxHp}
                </div>
              </div>
            </div>

            <div
              className={`mr-2 sm:mr-8 transition-transform duration-200 ${
                battle.enemyAnim === 'attack'
                  ? '-translate-x-8 translate-y-4'
                  : battle.enemyAnim === 'hit'
                    ? 'translate-x-3 opacity-60'
                    : battle.enemyAnim === 'catch'
                      ? 'scale-75 rotate-12 opacity-70'
                      : ''
              }`}
            >
              <CreatureSvg m={enemyMon} />
            </div>
          </div>

          {/* Player sprite + status box */}
          <div className="flex items-end justify-between gap-4">
            <div
              className={`ml-2 sm:ml-8 transition-transform duration-200 ${
                battle.playerAnim === 'attack'
                  ? 'translate-x-8 -translate-y-4'
                  : battle.playerAnim === 'hit'
                    ? '-translate-x-3 opacity-60'
                    : battle.playerAnim === 'heal'
                      ? 'scale-105 brightness-110'
                      : ''
              }`}
            >
              <CreatureSvg m={playerMon} flip />
            </div>

            <div className="w-56 sm:w-68 rounded-xl border-2 border-[#263329] bg-[#FAF6EB]/95 p-3 shadow-[0_4px_0_rgba(24,34,26,0.3)]">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-display text-sm font-bold text-[#1D281F] truncate">
                  {playerMon.name}
                </span>
                <span className="font-mono text-xs font-semibold text-[#556355] tabular-nums">
                  Lv.{playerMon.level}
                </span>
              </div>
              <div className="mt-1 flex items-center justify-between text-[10px] font-semibold">
                <span
                  className="rounded px-1.5 py-0.5 text-white"
                  style={{ backgroundColor: TYPE_COLORS[playerMon.type] }}
                >
                  {TYPE_LABELS[playerMon.type]}
                </span>
                <span className="font-mono text-[#5C695D] tabular-nums">
                  {playerMon.hp} / {playerMon.maxHp} HP
                </span>
              </div>
              <div className="mt-2">
                <HpBar cur={playerMon.hp} max={playerMon.maxHp} />
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#DCE4EE]">
                  <div
                    className="h-full bg-[#3A84C9] transition-all duration-300"
                    style={{
                      width: `${Math.min(100, (playerMon.xp / Math.max(1, playerMon.xpToNext)) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Command & Log Panel */}
        <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 border-t-2 border-[#263329] bg-[#F5F0E1] p-4">
          {/* Battle Log */}
          <div className="sm:col-span-2 flex flex-col justify-between rounded-xl border border-[#CFC7B2] bg-[#FCF9F1] p-3">
            <p className="text-sm font-semibold text-[#1E2A20] leading-snug">
              {battle.log}
            </p>
            {isEnd && (
              <button
                type="button"
                onClick={onClose}
                className="mt-3 w-full cursor-pointer rounded-lg bg-[#2E6240] py-2 text-xs font-bold text-white hover:bg-[#245033]"
              >
                Return to World
              </button>
            )}
          </div>

          {/* Interactive Menus */}
          <div className="sm:col-span-3">
            {isEnd ? (
              <div className="flex h-full items-center justify-center rounded-xl border border-[#CFC7B2] bg-[#EFE9D8] p-4 text-center text-xs font-semibold text-[#3C4A3E]">
                {battle.phase === 'caught'
                  ? 'Added to your team & Field Guide!'
                  : battle.phase === 'victory'
                    ? 'Battle complete! Your rewards are saved.'
                    : 'Visit the Healing Center in Pallet Hamlet to recover.'}
              </div>
            ) : battle.menu === 'fight' ? (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  {playerMon.moves.map((mv, idx) => (
                    <button
                      key={mv.def.id}
                      type="button"
                      disabled={battle.phase !== 'player_turn' || mv.pp <= 0}
                      onClick={() => onMove(idx)}
                      className="cursor-pointer rounded-lg border-2 border-[#2D3B2F]/70 bg-[#FFFDF7] px-3 py-2 text-left transition-colors hover:bg-[#EFE9D6] disabled:opacity-45"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-[#1D281F]">{mv.def.name}</span>
                        <span className="font-mono text-[10px] font-semibold text-[#5C695D] tabular-nums">
                          {mv.pp}/{mv.def.maxPp}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-[10px] font-semibold">
                        <span
                          className="rounded px-1.5 py-0.5 text-white"
                          style={{ backgroundColor: TYPE_COLORS[mv.def.type] }}
                        >
                          {TYPE_LABELS[mv.def.type]}
                        </span>
                        <span className="text-[#5C695D] tabular-nums">Pwr {mv.def.power}</span>
                      </div>
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => onMenu('root')}
                  className="w-full cursor-pointer rounded-lg border border-[#C9C1AA] bg-[#E8E1CC] py-1.5 text-xs font-semibold text-[#334034] hover:bg-[#DDD5BE]"
                >
                  Back
                </button>
              </div>
            ) : battle.menu === 'bag' ? (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={bag.spheres <= 0 || battle.mode !== 'wild'}
                    onClick={() => onItem('spheres')}
                    className="cursor-pointer rounded-lg border-2 border-[#2D3B2F]/60 bg-[#FFFDF7] px-3 py-2 text-left hover:bg-[#EFE9D6] disabled:opacity-45"
                  >
                    <div className="flex justify-between text-xs font-bold text-[#1D281F]">
                      <span>Capture Sphere</span>
                      <span className="font-mono tabular-nums">×{bag.spheres}</span>
                    </div>
                    <div className="text-[10px] text-[#5C695D]">Catch wild creature</div>
                  </button>
                  <button
                    type="button"
                    disabled={bag.potions <= 0}
                    onClick={() => onItem('potions')}
                    className="cursor-pointer rounded-lg border-2 border-[#2D3B2F]/60 bg-[#FFFDF7] px-3 py-2 text-left hover:bg-[#EFE9D6] disabled:opacity-45"
                  >
                    <div className="flex justify-between text-xs font-bold text-[#1D281F]">
                      <span>Field Potion</span>
                      <span className="font-mono tabular-nums">×{bag.potions}</span>
                    </div>
                    <div className="text-[10px] text-[#5C695D]">Restore 35 HP</div>
                  </button>
                  <button
                    type="button"
                    disabled={bag.oranBerries <= 0}
                    onClick={() => onItem('oranBerries')}
                    className="cursor-pointer rounded-lg border-2 border-[#2D3B2F]/60 bg-[#FFFDF7] px-3 py-2 text-left hover:bg-[#EFE9D6] disabled:opacity-45"
                  >
                    <div className="flex justify-between text-xs font-bold text-[#1D281F]">
                      <span>Oran Berry</span>
                      <span className="font-mono tabular-nums">×{bag.oranBerries}</span>
                    </div>
                    <div className="text-[10px] text-[#5C695D]">Restore 18 HP</div>
                  </button>
                  <button
                    type="button"
                    disabled={bag.sitrusBerries <= 0}
                    onClick={() => onItem('sitrusBerries')}
                    className="cursor-pointer rounded-lg border-2 border-[#2D3B2F]/60 bg-[#FFFDF7] px-3 py-2 text-left hover:bg-[#EFE9D6] disabled:opacity-45"
                  >
                    <div className="flex justify-between text-xs font-bold text-[#1D281F]">
                      <span>Sitrus Berry</span>
                      <span className="font-mono tabular-nums">×{bag.sitrusBerries}</span>
                    </div>
                    <div className="text-[10px] text-[#5C695D]">Restore 48 HP</div>
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => onMenu('root')}
                  className="w-full cursor-pointer rounded-lg border border-[#C9C1AA] bg-[#E8E1CC] py-1.5 text-xs font-semibold text-[#334034] hover:bg-[#DDD5BE]"
                >
                  Back
                </button>
              </div>
            ) : battle.menu === 'party' ? (
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2 max-h-[120px] overflow-y-auto">
                  {party.map((m, idx) => (
                    <button
                      key={m.uid}
                      type="button"
                      disabled={m.hp <= 0 || idx === battle.playerIndex}
                      onClick={() => onSwitch(idx)}
                      className="cursor-pointer rounded-lg border-2 border-[#2D3B2F]/60 bg-[#FFFDF7] px-2.5 py-1.5 text-left hover:bg-[#EFE9D6] disabled:opacity-45"
                    >
                      <div className="flex justify-between text-xs font-bold text-[#1D281F]">
                        <span>{m.name}</span>
                        <span className="font-mono text-[10px] tabular-nums">Lv.{m.level}</span>
                      </div>
                      <div className="font-mono text-[10px] text-[#556355] tabular-nums">
                        {m.hp}/{m.maxHp} HP
                      </div>
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => onMenu('root')}
                  className="w-full cursor-pointer rounded-lg border border-[#C9C1AA] bg-[#E8E1CC] py-1.5 text-xs font-semibold text-[#334034] hover:bg-[#DDD5BE]"
                >
                  Back
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5 h-full">
                <button
                  type="button"
                  disabled={battle.phase !== 'player_turn'}
                  onClick={() => onMenu('fight')}
                  className="cursor-pointer rounded-xl bg-[#C93B2F] px-4 py-3 font-display text-base font-bold text-white shadow-[0_3px_0_#8C241B] hover:bg-[#B83429] disabled:opacity-50"
                >
                  Fight
                </button>
                <button
                  type="button"
                  disabled={battle.phase !== 'player_turn'}
                  onClick={() => onMenu('bag')}
                  className="cursor-pointer rounded-xl bg-[#C98A2B] px-4 py-3 font-display text-base font-bold text-white shadow-[0_3px_0_#8F5F1A] hover:bg-[#B87C22] disabled:opacity-50"
                >
                  Bag
                </button>
                <button
                  type="button"
                  disabled={battle.phase !== 'player_turn'}
                  onClick={() => onMenu('party')}
                  className="cursor-pointer rounded-xl bg-[#2E6240] px-4 py-3 font-display text-base font-bold text-white shadow-[0_3px_0_#1D422A] hover:bg-[#255235] disabled:opacity-50"
                >
                  Team ({party.length})
                </button>
                <button
                  type="button"
                  disabled={battle.phase !== 'player_turn'}
                  onClick={onRun}
                  className="cursor-pointer rounded-xl bg-[#4B5D73] px-4 py-3 font-display text-base font-bold text-white shadow-[0_3px_0_#2F3C4A] hover:bg-[#3F5063] disabled:opacity-50"
                >
                  Run
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
