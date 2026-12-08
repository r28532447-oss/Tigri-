import React from 'react';
import { X } from 'lucide-react';

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
}

const RULES_LIST = [
  {
    num: '01',
    enTitle: 'Place Your 9 Pieces',
    hiTitle: '9 गोटियाँ बोर्ड पर रखें',
    enBody:
      'Players take turns placing one piece at a time on any empty intersection until both players have placed all 9 pieces.',
    hiBody:
      'दोनों खिलाड़ी बारी-बारी से खाली बिंदु (जगह) पर 1-1 गोटी रखते हैं, जब तक दोनों की सभी 9 गोटियाँ बोर्ड पर न लग जाएं।',
  },
  {
    num: '02',
    enTitle: 'Form 3 in a Row to Remove',
    hiTitle: 'सीधी लाइन (तिकड़ी) बनाकर गोटी काटें',
    enBody:
      "Aligning 3 of your pieces along any straight board line forms a mill. Immediately remove 1 opponent piece—it is permanently eliminated and never added to your side. Pieces inside an opponent's mill are protected unless no other pieces are available.",
    hiBody:
      'किसी भी सीधी लाइन में अपनी 3 गोटियाँ (तिकड़ी) बनाने पर आप सामने वाले की 1 गोटी हटा सकते हैं। कटी गोटी हमेशा के लिए बाहर हो जाती है। यदि सामने वाले की कोई दूसरी गोटी खाली हो, तो उसकी बनी हुई तिकड़ी की सुरक्षित गोटी नहीं काटी जा सकती।',
  },
  {
    num: '03',
    enTitle: 'Move Along Board Lines',
    hiTitle: 'लाइन के साथ गोटी आगे बढ़ाएं',
    enBody:
      'Once all 9 pieces each are placed, move one piece per turn to an adjacent empty spot connected by a board line. If a player has 3 pieces left in a completed line, they must move one piece from that line to an adjacent empty spot if available (with 4+ pieces, any piece may move).',
    hiBody:
      'सभी 9-9 गोटियाँ रखने के बाद अपनी एक गोटी को लाइन से जुड़ी पास की खाली जगह पर खिसकाएं (तिरछी या दूर कूदना मना है)। यदि केवल 3 गोटियाँ बची हों और तीनों एक लाइन में हों, तो उसी लाइन की एक गोटी पास की खाली जगह पर चलनी होगी (4 या ज्यादा गोटियाँ होने पर कोई भी गोटी चल सकते हैं)।',
  },
  {
    num: '04',
    enTitle: 'Winning the Match',
    hiTitle: 'मैच कैसे जीतें',
    enBody:
      'A player loses when only 2 or fewer pieces remain after placement, or when they have no legal adjacent moves on their turn.',
    hiBody:
      'सभी गोटियाँ रखने के बाद यदि किसी खिलाड़ी के पास केवल 2 या उससे कम गोटियाँ बचें, या अपनी बारी पर चलने के लिए कोई रास्ता न बचे, तो वह हार जाता है।',
  },
];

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
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl futuristic-surface border border-sky-300/25 p-5 sm:p-6 max-h-[88dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile sheet drag handle */}
        <div className="w-10 h-1 bg-white/20 rounded-full mx-auto mb-4 sm:hidden" />

        <div className="flex items-center justify-between gap-4 pb-3 border-b border-white/10">
          <div>
            <h2
              id="rules-modal-title"
              className="font-display text-lg sm:text-xl font-bold text-[#F8FAFC]"
            >
              How to Play RajanTigri
            </h2>
            <p className="text-xs text-sky-300 font-medium mt-0.5">
              खेलने के नियम (English &amp; हिंदी)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#94A3B8] hover:text-white hover:bg-sky-400/10 transition-colors"
            aria-label="Close rules"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-4 space-y-3 text-sm leading-relaxed">
          {RULES_LIST.map((rule) => (
            <div
              key={rule.num}
              className="rounded-2xl border border-sky-300/15 bg-[#070E1D]/85 p-3.5 space-y-2"
            >
              <div>
                <h3 className="font-semibold text-[#F1F5F9]">
                  {rule.num}. {rule.enTitle}
                </h3>
                <p className="text-xs sm:text-sm text-[#94A3B8] mt-1">
                  {rule.enBody}
                </p>
              </div>
              <div className="pt-2 border-t border-white/10">
                <h4 className="font-semibold text-sky-300 text-xs sm:text-sm">
                  {rule.num}. {rule.hiTitle}
                </h4>
                <p className="text-xs sm:text-sm text-[#CBD5E1] mt-1">
                  {rule.hiBody}
                </p>
              </div>
            </div>
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full min-h-[48px] rounded-xl bg-gradient-to-r from-sky-400 to-cyan-300 text-[#050D1A] font-bold text-sm hover:from-sky-300 hover:to-cyan-200 transition-all shadow-[0_6px_22px_rgba(56,189,248,0.25)]"
        >
          Back to Game · खेल पर वापस जाएं
        </button>
      </div>
    </div>
  );
};
