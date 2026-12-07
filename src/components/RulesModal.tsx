import React from 'react';
import { X } from 'lucide-react';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
}

export const RulesModal: React.FC<RulesModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="rules-modal-title"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-[#1D1B18] border border-white/15 shadow-2xl p-5 sm:p-6 max-h-[88dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile sheet drag handle */}
        <div className="w-10 h-1 bg-white/20 rounded-full mx-auto mb-4 sm:hidden" />

        <div className="flex items-center justify-between gap-4 pb-3 border-b border-white/10">
          <h2
            id="rules-modal-title"
            className="font-display text-xl font-bold text-[#F5F2EB]"
          >
            How to Play RajanTigri
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#B6AEA2] hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Close rules"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 space-y-4 text-sm text-[#D6CFC3] leading-relaxed">
          <div>
            <h3 className="font-semibold text-[#F5F2EB] mb-1">
              01. Place Your 9 Pieces
            </h3>
            <p className="text-[#B6AEA2]">
              Players take turns placing one piece at a time on any empty
              intersection until both players have placed all 9 pieces.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-[#F5F2EB] mb-1">
              02. Form 3 in a Row to Remove
            </h3>
            <p className="text-[#B6AEA2]">
              Aligning 3 of your pieces along any straight board line forms a
              mill. Immediately remove 1 opponent piece—it is permanently
              eliminated from the game and never added to your side. Pieces
              inside an opponent&apos;s mill are protected unless no other
              pieces are available.
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-[#F5F2EB] mb-1">
              03. Move Along Board Lines
            </h3>
            <p className="text-[#B6AEA2]">
              Once all 9 pieces each are placed, players take turns moving one
              piece to an adjacent empty position connected by a board line. If
              a player has 3 pieces left and all 3 form a completed line, they
              must move one piece from that line to a legal adjacent empty
              position if available (with 4 or more pieces, any piece may move).
            </p>
          </div>

          <div>
            <h3 className="font-semibold text-[#F5F2EB] mb-1">
              04. Winning the Match
            </h3>
            <p className="text-[#B6AEA2]">
              A player loses when only 2 or fewer pieces remain after placement,
              or when they have no legal adjacent moves on their turn.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full min-h-[48px] rounded-xl bg-[#F5F2EB] text-[#141312] font-semibold text-sm hover:bg-white transition-colors"
        >
          Back to Game
        </button>
      </div>
    </div>
  );
};
