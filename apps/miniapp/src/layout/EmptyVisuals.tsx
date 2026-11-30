export function CartEmptyVisual({ logoSrc }: { logoSrc: string }) {
  return (
    <div className="vk-empty-stage" aria-hidden="true">
      <svg className="vk-empty-svg" viewBox="0 0 180 148" fill="none">
        <defs>
          <linearGradient id="vkBasketBody" x1="42" y1="54" x2="138" y2="122" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#323846" />
            <stop offset="48%" stopColor="#191c24" />
            <stop offset="100%" stopColor="#0d0f14" />
          </linearGradient>
          <linearGradient id="vkBasketRim" x1="30" y1="54" x2="150" y2="66" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#a7ddf5" stopOpacity="0.65" />
            <stop offset="50%" stopColor="#f4f5f7" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#fa1739" stopOpacity="0.75" />
          </linearGradient>
          <linearGradient id="vkHandle" x1="62" y1="18" x2="122" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#d7dde8" />
            <stop offset="55%" stopColor="#464d5d" />
            <stop offset="100%" stopColor="#1b1f28" />
          </linearGradient>
          <radialGradient id="vkBasketGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fa1739" stopOpacity="0.58" />
            <stop offset="100%" stopColor="#fa1739" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="90" cy="126" rx="58" ry="13" fill="url(#vkBasketGlow)" />
        <path
          d="M62 56 L72 25 C75 18 82 15 90 15 C98 15 105 18 108 25 L118 56"
          stroke="url(#vkHandle)"
          strokeWidth="6.5"
          strokeLinecap="round"
        />
        <path
          d="M36 58 H144 L131 114 C129.5 120 124 124 118 124 H62 C56 124 50.5 120 49 114 L36 58 Z"
          fill="url(#vkBasketBody)"
          stroke="rgba(244,245,247,0.16)"
          strokeWidth="1.4"
        />
        <path
          d="M52 123 H128"
          stroke="#fa1739"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <rect
          x="31"
          y="51"
          width="118"
          height="12"
          rx="6"
          fill="#20242e"
          stroke="url(#vkBasketRim)"
          strokeWidth="1.4"
        />
        <line x1="58" y1="72" x2="63" y2="110" stroke="rgba(244,245,247,0.08)" strokeWidth="2" strokeLinecap="round" />
        <line x1="122" y1="72" x2="117" y2="110" stroke="rgba(244,245,247,0.08)" strokeWidth="2" strokeLinecap="round" />
      </svg>
      <img className="vk-empty-emblem" src={logoSrc} alt="" width={34} height={34} />
    </div>
  );
}

export function OrdersEmptyVisual() {
  return (
    <div className="vk-empty-stage" aria-hidden="true">
      <svg className="vk-empty-svg" viewBox="0 0 180 148" fill="none">
        <defs>
          <linearGradient id="vkBoardBody" x1="48" y1="22" x2="128" y2="124" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#323846" />
            <stop offset="52%" stopColor="#181b23" />
            <stop offset="100%" stopColor="#0d0f14" />
          </linearGradient>
          <linearGradient id="vkBoardEdge" x1="46" y1="22" x2="130" y2="124" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#a7ddf5" stopOpacity="0.6" />
            <stop offset="60%" stopColor="#f4f5f7" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#fa1739" stopOpacity="0.7" />
          </linearGradient>
          <radialGradient id="vkClockGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#fa1739" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#fa1739" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="94" cy="128" rx="54" ry="12" fill="url(#vkClockGlow)" />
        <g transform="rotate(-6 86 72)">
          <rect
            x="48"
            y="24"
            width="76"
            height="96"
            rx="14"
            fill="url(#vkBoardBody)"
            stroke="url(#vkBoardEdge)"
            strokeWidth="1.5"
          />
          <rect x="70" y="16" width="32" height="14" rx="6" fill="#2c313e" stroke="rgba(244,245,247,0.28)" strokeWidth="1.3" />
          <circle cx="86" cy="21" r="2.3" fill="#a7ddf5" />
          <path d="M62 50 l4 4 l8 -8" stroke="#a7ddf5" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="81" y1="50" x2="108" y2="50" stroke="rgba(244,245,247,0.34)" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M62 69 l4 4 l8 -8" stroke="#a7ddf5" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="81" y1="69" x2="104" y2="69" stroke="rgba(244,245,247,0.26)" strokeWidth="2.4" strokeLinecap="round" />
          <path d="M62 88 l4 4 l8 -8" stroke="rgba(244,245,247,0.38)" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
          <line x1="81" y1="88" x2="98" y2="88" stroke="rgba(244,245,247,0.2)" strokeWidth="2.4" strokeLinecap="round" />
        </g>
        <circle cx="121" cy="101" r="22" fill="#14171f" stroke="#fa1739" strokeWidth="2" />
        <circle cx="121" cy="101" r="17" stroke="rgba(250,23,57,0.28)" strokeWidth="1" />
        <path d="M121 91 v10 l7 5" stroke="#fa1739" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}
