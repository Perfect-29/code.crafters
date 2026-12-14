export default function SiteBackground() {
  return (
    <div className="site-background" aria-hidden="true">
      <div className="site-background__dots site-background__dots--top" />
      <div className="site-background__dots site-background__dots--bottom" />
      <svg
        className="site-background__geometry"
        viewBox="0 0 1600 900"
        preserveAspectRatio="none"
        focusable="false"
      >
        <defs>
          <linearGradient id="site-gold-edge" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#9b690c" stopOpacity=".24" />
            <stop offset=".48" stopColor="#ffc21b" stopOpacity=".95" />
            <stop offset=".7" stopColor="#fff079" stopOpacity=".92" />
            <stop offset="1" stopColor="#b47b10" stopOpacity=".28" />
          </linearGradient>
          <filter id="site-gold-glow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <path d="M 1020 -30 L 1194 151 L 1605 151 L 1605 -30 Z" fill="#12110f" fillOpacity=".42" />
        <path d="M 1020 -30 L 1194 151 L 1605 151" fill="none" stroke="#77746a" strokeOpacity=".24" strokeWidth="1.2" />
        <path d="M 1158 -35 L 1398 216 L 1605 216" fill="none" stroke="url(#site-gold-edge)" strokeWidth="2" filter="url(#site-gold-glow)" />
        <path d="M 1310 -35 L 1510 162 L 1605 162" fill="none" stroke="#b37a0d" strokeOpacity=".62" strokeWidth="1.4" />
        <path d="M 1452 -32 L 1595 108" fill="none" stroke="#ffbf13" strokeOpacity=".76" strokeWidth="1.8" filter="url(#site-gold-glow)" />

        <path d="M -30 625 L 130 625 L 364 868 L -30 868 Z" fill="#12110f" fillOpacity=".38" />
        <path d="M -30 625 L 130 625 L 364 868" fill="none" stroke="#77746a" strokeOpacity=".22" strokeWidth="1.2" />
        <path d="M -30 674 L 126 674 L 350 900" fill="none" stroke="url(#site-gold-edge)" strokeWidth="2" filter="url(#site-gold-glow)" />
        <path d="M -30 735 L 146 900" fill="none" stroke="#ffbf13" strokeOpacity=".78" strokeWidth="1.8" filter="url(#site-gold-glow)" />
        <path d="M -30 563 L 104 563 L 336 802" fill="none" stroke="#a87512" strokeOpacity=".5" strokeWidth="1.2" />
      </svg>
    </div>
  );
}
