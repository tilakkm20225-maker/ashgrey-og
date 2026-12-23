import { BagInventory, DialogueState } from '../game/types';
import { SHOP_ITEMS } from '../game/rpgData';

interface DialogueBoxProps {
  dialogue: DialogueState;
  coins: number;
  bag: BagInventory;
  onClose: () => void;
  onBattle: () => void;
  onHeal: () => void;
  onBuy: (item: 'spheres' | 'potions' | 'oranBerries' | 'sitrusBerries') => void;
}

export function DialogueBox({
  dialogue,
  coins,
  bag,
  onClose,
  onBattle,
  onHeal,
  onBuy,
}: DialogueBoxProps) {
  return (
    <div className="fixed inset-x-0 bottom-20 z-30 flex justify-center px-4 pointer-events-none">
      <div className="animate-panel-pop pointer-events-auto w-full max-w-xl rounded-2xl border-2 border-[#263329] bg-[#F7F2E4]/98 p-4 shadow-[0_12px_34px_rgba(0,0,0,0.38)]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-base font-bold text-[#1D281F]">
                {dialogue.speaker}
              </span>
              {dialogue.badgeEarned && (
                <span className="text-[11px] font-bold text-[#2E6240]">
                  · Badge Earned
                </span>
              )}
            </div>
            <p className="mt-1 text-sm font-medium text-[#374439] leading-relaxed">
              {dialogue.text}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-[#C9C1AA] bg-[#EFE9D6] px-2.5 py-1 text-xs font-semibold text-[#334034] hover:bg-[#E2DAC2]"
          >
            Close
          </button>
        </div>

        {/* Shop grid for Mart Clerk */}
        {dialogue.isShop && (
          <div className="mt-3 border-t border-[#DDD6C2] pt-3">
            <div className="mb-2 flex items-center justify-between text-xs font-semibold text-[#4B584C]">
              <span>Mart Supplies</span>
              <span className="font-mono font-bold text-[#946416] tabular-nums">{coins} Coins</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {SHOP_ITEMS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  disabled={coins < item.price}
                  onClick={() => onBuy(item.id)}
                  className="cursor-pointer rounded-lg border border-[#CFC7B2] bg-[#FCF9F1] px-3 py-2 text-left hover:bg-[#EFE9D6] disabled:opacity-45"
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-bold text-[#1D281F]">
                    <span>{item.name}</span>
                    <span className="font-mono text-[#946416] tabular-nums">{item.price}c</span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between text-[10px] text-[#5C695D]">
                    <span className="truncate">{item.desc}</span>
                    <span className="font-mono ml-2 shrink-0 tabular-nums">Own: {bag[item.id]}</span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Action buttons for Rival / Gym Leaders / Nurse */}
        {(dialogue.canBattle || dialogue.isHealer) && (
          <div className="mt-3 flex items-center justify-end gap-2 border-t border-[#DDD6C2] pt-3">
            {dialogue.isHealer && (
              <button
                type="button"
                onClick={onHeal}
                className="cursor-pointer rounded-lg bg-[#D65045] px-4 py-2 text-xs font-bold text-white hover:bg-[#BE4238]"
              >
                Heal Entire Team
              </button>
            )}
            {dialogue.canBattle && (
              <button
                type="button"
                onClick={onBattle}
                className="cursor-pointer rounded-lg bg-[#2E6240] px-5 py-2 text-xs font-bold text-white hover:bg-[#245033]"
              >
                {dialogue.badgeEarned ? 'Rematch' : 'Start Battle'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
