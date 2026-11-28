import type { GameId } from '../data/games';

export function GameIcon({ id }: { id: GameId }) {
  switch (id) {
    case 'battleship':
      return (
        <svg viewBox="0 0 120 90" className="w-24 h-18 drop-shadow-sm">
          {/* Water waves */}
          <path d="M10 68 Q25 60 40 68 T70 68 T100 68" fill="none" stroke="#8AD2FF" strokeWidth="4" strokeLinecap="round" />
          <path d="M18 76 Q33 70 48 76 T78 76 T105 76" fill="none" stroke="#B7E4FF" strokeWidth="3" strokeLinecap="round" />
          {/* Ship hull */}
          <path d="M18 54 L96 54 L86 67 L26 67 Z" fill="#94A3B8" stroke="#1E293B" strokeWidth="3.5" strokeLinejoin="round" />
          {/* Cabin & funnel */}
          <rect x="38" y="38" width="32" height="16" rx="3" fill="#CBD5E1" stroke="#1E293B" strokeWidth="3.5" />
          <rect x="44" y="25" width="12" height="13" rx="2" fill="#E2E8F0" stroke="#1E293B" strokeWidth="3.5" />
          <rect x="44" y="25" width="12" height="5" fill="#EF4444" stroke="#1E293B" strokeWidth="3" />
          {/* Portholes */}
          <circle cx="34" cy="60" r="2.5" fill="#1E293B" />
          <circle cx="48" cy="60" r="2.5" fill="#1E293B" />
          <circle cx="62" cy="60" r="2.5" fill="#1E293B" />
          {/* Crosshair */}
          <circle cx="88" cy="28" r="13" fill="none" stroke="#1E293B" strokeWidth="3" />
          <circle cx="88" cy="28" r="7" fill="none" stroke="#1E293B" strokeWidth="2.5" />
          <line x1="88" y1="11" x2="88" y2="45" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="71" y1="28" x2="105" y2="28" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );

    case 'durak':
      return (
        <svg viewBox="0 0 120 90" className="w-24 h-18 drop-shadow-sm">
          {/* Jester hat behind cards */}
          <path d="M35 32 Q25 10 45 18 Q55 5 65 18 Q85 10 75 32 Z" fill="#FACC15" stroke="#1E293B" strokeWidth="3.5" strokeLinejoin="round" />
          <path d="M35 32 Q25 10 45 18 L55 32 Z" fill="#3B82F6" stroke="#1E293B" strokeWidth="3" />
          <circle cx="28" cy="14" r="4" fill="#FACC15" stroke="#1E293B" strokeWidth="2.5" />
          <circle cx="55" cy="9" r="4" fill="#EF4444" stroke="#1E293B" strokeWidth="2.5" />
          <circle cx="82" cy="14" r="4" fill="#3B82F6" stroke="#1E293B" strokeWidth="2.5" />
          {/* Left card */}
          <g transform="rotate(-14 45 55)">
            <rect x="26" y="34" width="32" height="44" rx="5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="3.5" />
            <text x="33" y="50" fontSize="14" fontWeight="bold" fill="#EF4444">♥</text>
          </g>
          {/* Right card */}
          <g transform="rotate(8 72 55)">
            <rect x="52" y="30" width="36" height="48" rx="5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="3.5" />
            <text x="58" y="45" fontSize="12" fontWeight="bold" fill="#1E293B">A</text>
            <path d="M70 46 C64 53 60 59 65 63 C68 65 70 62 70 60 C70 62 72 65 75 63 C80 59 76 53 70 46 Z" fill="#1E293B" />
            <path d="M68 62 L72 62 L73 67 L67 67 Z" fill="#1E293B" />
          </g>
        </svg>
      );

    case 'spy':
      return (
        <svg viewBox="0 0 120 90" className="w-24 h-18 drop-shadow-sm">
          {/* Trenchcoat */}
          <path d="M28 82 L36 48 L84 48 L92 82 Z" fill="#475569" stroke="#1E293B" strokeWidth="3.5" strokeLinejoin="round" />
          {/* Collar */}
          <path d="M38 48 L48 64 L60 52 L72 64 L82 48 Z" fill="#334155" stroke="#1E293B" strokeWidth="3" strokeLinejoin="round" />
          {/* Shadow face */}
          <ellipse cx="60" cy="40" rx="14" ry="11" fill="#0F172A" />
          {/* Glowing eyes */}
          <ellipse cx="53" cy="40" rx="4" ry="2.2" fill="#FFFFFF" transform="rotate(10 53 40)" />
          <ellipse cx="67" cy="40" rx="4" ry="2.2" fill="#FFFFFF" transform="rotate(-10 67 40)" />
          {/* Hat */}
          <path d="M36 33 L44 14 L60 18 L76 14 L84 33 Z" fill="#334155" stroke="#1E293B" strokeWidth="3.5" strokeLinejoin="round" />
          <ellipse cx="60" cy="33" rx="28" ry="6" fill="#475569" stroke="#1E293B" strokeWidth="3.5" />
        </svg>
      );

    case 'dots':
      return (
        <svg viewBox="0 0 120 90" className="w-24 h-18 drop-shadow-sm">
          {/* Grid */}
          <rect x="26" y="14" width="68" height="64" rx="8" fill="#4ADE80" stroke="#1E293B" strokeWidth="3.5" />
          <line x1="48" y1="14" x2="48" y2="78" stroke="#166534" strokeWidth="2" opacity="0.4" />
          <line x1="72" y1="14" x2="72" y2="78" stroke="#166534" strokeWidth="2" opacity="0.4" />
          <line x1="26" y1="35" x2="94" y2="35" stroke="#166534" strokeWidth="2" opacity="0.4" />
          <line x1="26" y1="57" x2="94" y2="57" stroke="#166534" strokeWidth="2" opacity="0.4" />
          {/* Connected lines */}
          <line x1="38" y1="30" x2="76" y2="48" stroke="#1E293B" strokeWidth="4" strokeLinecap="round" />
          <line x1="76" y1="48" x2="54" y2="66" stroke="#1E293B" strokeWidth="4" strokeLinecap="round" />
          <line x1="40" y1="62" x2="68" y2="26" stroke="#1E293B" strokeWidth="4" strokeLinecap="round" />
          {/* Dots */}
          <circle cx="38" cy="30" r="6" fill="#FACC15" stroke="#1E293B" strokeWidth="3" />
          <circle cx="68" cy="26" r="6" fill="#FACC15" stroke="#1E293B" strokeWidth="3" />
          <circle cx="76" cy="48" r="6" fill="#EF4444" stroke="#1E293B" strokeWidth="3" />
          <circle cx="54" cy="66" r="6" fill="#22C55E" stroke="#1E293B" strokeWidth="3" />
          <circle cx="40" cy="62" r="6" fill="#EF4444" stroke="#1E293B" strokeWidth="3" />
        </svg>
      );

    case 'checkers':
      return (
        <svg viewBox="0 0 120 90" className="w-24 h-18 drop-shadow-sm">
          {/* Board */}
          <rect x="22" y="18" width="76" height="58" rx="8" fill="#FDE68A" stroke="#1E293B" strokeWidth="3.5" />
          <rect x="25" y="21" width="17" height="17" fill="#B45309" opacity="0.85" />
          <rect x="60" y="21" width="17" height="17" fill="#B45309" opacity="0.85" />
          <rect x="42" y="38" width="18" height="17" fill="#B45309" opacity="0.85" />
          <rect x="77" y="38" width="18" height="17" fill="#B45309" opacity="0.85" />
          <rect x="25" y="55" width="17" height="18" fill="#B45309" opacity="0.85" />
          <rect x="60" y="55" width="17" height="18" fill="#B45309" opacity="0.85" />
          {/* Checker piece */}
          <ellipse cx="60" cy="49" rx="18" ry="12" fill="#D97706" stroke="#1E293B" strokeWidth="3.5" />
          <ellipse cx="60" cy="43" rx="18" ry="12" fill="#FBBF24" stroke="#1E293B" strokeWidth="3.5" />
          <ellipse cx="60" cy="43" rx="11" ry="7" fill="none" stroke="#B45309" strokeWidth="2.5" />
        </svg>
      );

    case 'uno':
      return (
        <svg viewBox="0 0 120 90" className="w-24 h-18 drop-shadow-sm">
          <g transform="rotate(-12 46 48)">
            <rect x="28" y="20" width="36" height="52" rx="6" fill="#3B82F6" stroke="#1E293B" strokeWidth="3.5" />
            <ellipse cx="46" cy="46" rx="14" ry="20" fill="#FFFFFF" transform="rotate(20 46 46)" />
            <text x="38" y="53" fontSize="20" fontWeight="900" fill="#3B82F6">+2</text>
          </g>
          <g transform="rotate(10 74 48)">
            <rect x="54" y="18" width="38" height="54" rx="6" fill="#FACC15" stroke="#1E293B" strokeWidth="3.5" />
            <ellipse cx="73" cy="45" rx="14" ry="20" fill="#EF4444" transform="rotate(20 73 45)" />
            <text x="64" y="52" fontSize="22" fontWeight="900" fill="#FFFFFF">7</text>
          </g>
        </svg>
      );

    case 'chess':
      return (
        <svg viewBox="0 0 120 90" className="w-24 h-18 drop-shadow-sm">
          {/* King / Knight silhouette */}
          <path d="M40 76 L80 76 L76 66 L44 66 Z" fill="#F8FAFC" stroke="#1E293B" strokeWidth="3.5" strokeLinejoin="round" />
          <path d="M46 66 C46 50 52 40 46 32 C42 28 48 16 60 16 C70 16 76 26 76 34 C76 42 66 44 64 50 C64 56 72 60 72 66 Z" fill="#FFFFFF" stroke="#1E293B" strokeWidth="3.5" strokeLinejoin="round" />
          <circle cx="56" cy="25" r="2.5" fill="#1E293B" />
        </svg>
      );

    case 'snakesladders':
      return (
        <svg viewBox="0 0 120 90" className="w-24 h-18 drop-shadow-sm">
          {/* Ladder */}
          <line x1="28" y1="74" x2="48" y2="20" stroke="#FDE047" strokeWidth="4" strokeLinecap="round" />
          <line x1="42" y1="74" x2="62" y2="20" stroke="#FDE047" strokeWidth="4" strokeLinecap="round" />
          <line x1="32" y1="62" x2="46" y2="62" stroke="#FACC15" strokeWidth="3" />
          <line x1="37" y1="48" x2="51" y2="48" stroke="#FACC15" strokeWidth="3" />
          <line x1="42" y1="34" x2="56" y2="34" stroke="#FACC15" strokeWidth="3" />
          {/* Snake */}
          <path d="M90 22 C70 28 102 48 76 58 C62 64 72 76 86 72" fill="none" stroke="#4ADE80" strokeWidth="8" strokeLinecap="round" />
          <circle cx="90" cy="22" r="6" fill="#22C55E" stroke="#1E293B" strokeWidth="2.5" />
          <circle cx="88" cy="21" r="1.5" fill="#FFFFFF" />
          <circle cx="92" cy="21" r="1.5" fill="#FFFFFF" />
        </svg>
      );

    case 'airhockey':
      return (
        <svg viewBox="0 0 120 90" className="w-24 h-18 drop-shadow-sm">
          {/* Rink line */}
          <line x1="60" y1="14" x2="60" y2="76" stroke="#EF4444" strokeWidth="3" strokeDasharray="5 5" opacity="0.8" />
          <circle cx="60" cy="45" r="14" fill="none" stroke="#EF4444" strokeWidth="2.5" opacity="0.7" />
          {/* Left Mallet (Cyan) */}
          <circle cx="32" cy="45" r="14" fill="#38BDF8" stroke="#1E293B" strokeWidth="3.5" />
          <circle cx="32" cy="45" r="6" fill="#0284C7" stroke="#1E293B" strokeWidth="2" />
          {/* Right Mallet (Red) */}
          <circle cx="88" cy="45" r="14" fill="#EF4444" stroke="#1E293B" strokeWidth="3.5" />
          <circle cx="88" cy="45" r="6" fill="#991B1B" stroke="#1E293B" strokeWidth="2" />
          {/* Puck */}
          <circle cx="60" cy="45" r="7" fill="#FACC15" stroke="#1E293B" strokeWidth="3" />
        </svg>
      );

    case 'blockblast':
      return (
        <svg viewBox="0 0 120 90" className="w-24 h-18 drop-shadow-sm">
          {/* L-block */}
          <rect x="28" y="20" width="20" height="20" rx="4" fill="#FACC15" stroke="#1E293B" strokeWidth="3" />
          <rect x="28" y="42" width="20" height="20" rx="4" fill="#FACC15" stroke="#1E293B" strokeWidth="3" />
          <rect x="50" y="42" width="20" height="20" rx="4" fill="#FACC15" stroke="#1E293B" strokeWidth="3" />
          {/* 2x2 block */}
          <rect x="58" y="16" width="18" height="18" rx="4" fill="#38BDF8" stroke="#1E293B" strokeWidth="3" />
          <rect x="78" y="16" width="18" height="18" rx="4" fill="#38BDF8" stroke="#1E293B" strokeWidth="3" />
          <rect x="78" y="36" width="18" height="18" rx="4" fill="#4ADE80" stroke="#1E293B" strokeWidth="3" />
        </svg>
      );

    case 'snake':
      return (
        <svg viewBox="0 0 120 90" className="w-24 h-18 drop-shadow-sm">
          {/* Snake body */}
          <path
            d="M26 62 L52 62 L52 34 L78 34 L78 52"
            fill="none"
            stroke="#BEF264"
            strokeWidth="14"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M26 62 L52 62 L52 34 L78 34 L78 52"
            fill="none"
            stroke="#1E293B"
            strokeWidth="18"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity="0.15"
          />
          {/* Eyes on head */}
          <circle cx="75" cy="52" r="2.5" fill="#1E293B" />
          <circle cx="81" cy="52" r="2.5" fill="#1E293B" />
          {/* Apple */}
          <circle cx="94" cy="28" r="8" fill="#EF4444" stroke="#1E293B" strokeWidth="3" />
          <path d="M94 20 L97 14" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
  }
}
