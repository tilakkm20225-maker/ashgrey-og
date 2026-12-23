import { Check, Play, RotateCcw } from 'lucide-react';
import { BADGES, TYPE_COLORS, TYPE_LABELS } from '../game/rpgData';
import { HudSnapshot } from '../game/types';
import { DISCOVERIES } from '../game/worldGen';

interface PauseModalProps {
  snap: HudSnapshot;
  onResume: () => void;
  onReset: () => void;
  onReleaseCreature: (idx: number) => void;
  onSetLead: (uid: string) => void;
  onFieldHeal: (uid: string, item: 'potions' | 'oranBerries' | 'sitrusBerries') => void;
}

export function PauseModal({
  snap,
  onResume,
  onReset,
  onSetLead,
  onFieldHeal,
}: PauseModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#141F17]/65 p-4">
      <div className="animate-panel-pop flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border-2 border-[#2D3B2F] bg-[#F7F2E4] shadow-[0_14px_42px_rgba(0,0,0,0.45)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#DDD6C2] px-6 py-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#1D281F]">Trainer Card &amp; Guide</h2>
            <p className="text-xs font-medium text-[#5A685B] tabular-nums">
              {snap.badges.length}/3 Badges · {snap.coins} Coins · {snap.discoveredIds.length}/{DISCOVERIES.length} Experiments
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onReset}
              className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#C9C1AA] bg-[#EFE9D6] px-3 py-2 text-xs font-semibold text-[#334034] hover:bg-[#E4DCC4]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset World
            </button>
            <button
              type="button"
              onClick={onResume}
              className="flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#2E6240] px-4 py-2 text-xs font-bold text-[#FFFDF7] hover:bg-[#255234]"
            >
              <Play className="h-3.5 w-3.5" />
              Resume
            </button>
          </div>
        </div>

        <div className="overflow-y-auto px-6 py-5 space-y-6">
          {/* Gym Badge Case */}
          <section>
            <h3 className="font-display text-sm font-bold text-[#253328] mb-2.5">
              Gym Badge Case
            </h3>
            <div className="grid grid-cols-3 gap-2.5">
              {BADGES.map((bd) => {
                const earned = snap.badges.includes(bd.id);
                return (
                  <div
                    key={bd.id}
                    className={`flex flex-col items-center rounded-xl border px-3 py-3 text-center ${
                      earned
                        ? 'border-[#2D3B2F]/60 bg-[#FCF9F1]'
                        : 'border-dashed border-[#C7BFA9] bg-[#EFE9D8]/60 opacity-65'
                    }`}
                  >
                    <div
                      className="flex h-10 w-10 items-center justify-center rounded-full border-2"
                      style={{
                        borderColor: earned ? '#1E2420' : '#B5AE99',
                        backgroundColor: earned ? bd.color : 'transparent',
                      }}
                    >
                      {earned && <Check className="h-5 w-5 text-white" />}
                    </div>
                    <div className="mt-2 text-xs font-bold text-[#1D281F]">{bd.name}</div>
                    <div className="text-[10px] text-[#5C695D]">{bd.leader}</div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Active Team Party */}
          <section>
            <div className="flex items-baseline justify-between mb-2.5">
              <h3 className="font-display text-sm font-bold text-[#253328]">
                Active Team ({snap.party.length}/6)
              </h3>
              <span className="text-[11px] font-medium text-[#5C695D] tabular-nums">
                Spheres ×{snap.bag.spheres} · Potions ×{snap.bag.potions} · Oran ×{snap.bag.oranBerries} · Sitrus ×{snap.bag.sitrusBerries}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {snap.party.map((m, idx) => {
                const pct = Math.max(0, Math.min(100, (m.hp / Math.max(1, m.maxHp)) * 100));
                return (
                  <div
                    key={m.uid}
                    className="rounded-xl border border-[#D8D1BD] bg-[#FCF9F1] p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-3.5 w-3.5 shrink-0 rounded-full border border-[#2D3B2F]/40"
                          style={{ backgroundColor: m.color }}
                        />
                        <span className="text-xs font-bold text-[#1D281F] truncate">{m.name}</span>
                        <span
                          className="rounded px-1.5 py-0.5 text-[9px] font-bold text-white"
                          style={{ backgroundColor: TYPE_COLORS[m.type] }}
                        >
                          {TYPE_LABELS[m.type]}
                        </span>
                      </div>
                      <span className="font-mono text-[11px] font-semibold text-[#556355] tabular-nums">
                        Lv.{m.level}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#E1DAC5]">
                        <div
                          className="h-full"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: pct > 50 ? '#3DA35D' : pct > 22 ? '#E6A229' : '#D94330',
                          }}
                        />
                      </div>
                      <span className="font-mono text-[10px] font-semibold text-[#4B584C] tabular-nums">
                        {m.hp}/{m.maxHp}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      {idx > 0 && (
                        <button
                          type="button"
                          onClick={() => onSetLead(m.uid)}
                          className="cursor-pointer rounded border border-[#C9C1AA] bg-[#EFE9D6] px-2 py-0.5 text-[10px] font-semibold text-[#2E3C30] hover:bg-[#E2DAC2]"
                        >
                          Set Lead
                        </button>
                      )}
                      {m.hp < m.maxHp && snap.bag.potions > 0 && (
                        <button
                          type="button"
                          onClick={() => onFieldHeal(m.uid, 'potions')}
                          className="cursor-pointer rounded bg-[#2E6240] px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-[#245033]"
                        >
                          Use Potion
                        </button>
                      )}
                      {m.hp < m.maxHp && snap.bag.oranBerries > 0 && (
                        <button
                          type="button"
                          onClick={() => onFieldHeal(m.uid, 'oranBerries')}
                          className="cursor-pointer rounded bg-[#3B82D6] px-2 py-0.5 text-[10px] font-semibold text-white hover:bg-[#2E6FB8]"
                        >
                          Oran Berry
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Physics Sandbox Discoveries */}
          <section>
            <h3 className="font-display text-sm font-bold text-[#253328] mb-2.5">
              Physics Experiments
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {DISCOVERIES.map((d) => {
                const done = snap.discoveredIds.includes(d.id);
                return (
                  <div
                    key={d.id}
                    className={`flex items-start gap-2.5 rounded-lg border px-3 py-2.5 ${
                      done
                        ? 'border-[#89B08B] bg-[#EAF4E8]'
                        : 'border-[#DDD6C2] bg-[#FCF9F1]'
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                        done
                          ? 'border-[#2E6240] bg-[#2E6240] text-white'
                          : 'border-[#B4AC96] bg-transparent'
                      }`}
                    >
                      {done && <Check className="h-2.5 w-2.5" />}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#1F2C22]">{d.title}</div>
                      <div className="text-[11px] text-[#5C695D] leading-snug">{d.hint}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Controls Summary */}
          <section className="border-t border-[#DDD6C2] pt-4 text-xs text-[#4F5D51] flex flex-wrap gap-x-4 gap-y-1.5">
            <span><strong>WASD / Arrows</strong> Move or Ride</span>
            <span><strong>E / Click NPC</strong> Talk, Heal, Shop, or Battle</span>
            <span><strong>Space</strong> Hop</span>
            <span><strong>1–9</strong> Switch tool</span>
            <span><strong>R</strong> Quick throw held item</span>
            <span><strong>Right-click</strong> Untie rope</span>
          </section>
        </div>
      </div>
    </div>
  );
}
