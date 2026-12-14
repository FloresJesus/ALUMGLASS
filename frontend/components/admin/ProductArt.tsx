/* =========================================================
   Ilustración de producto por categoría (SVG).
   ========================================================= */

type ArtKind = "ventanas" | "puertas" | "mostradores" | "expositores" | "muebles";

const GLASS_TINT: Record<string, { tint: string; opacity: number }> = {
  Claro: { tint: "#A9D8F0", opacity: 0.55 },
  Templado: { tint: "#8CCBEA", opacity: 0.6 },
  Laminado: { tint: "#6FB8E0", opacity: 0.66 },
  Esmerilado: { tint: "#D6E8F2", opacity: 0.9 },
  Reflectivo: { tint: "#5FA6D4", opacity: 0.7 },
};

const WALLS: Record<ArtKind, [string, string]> = {
  ventanas: ["#E9F3FA", "#D3E5F2"],
  puertas: ["#F0F5FA", "#DDE8F2"],
  mostradores: ["#E9F2F8", "#D2E1EC"],
  expositores: ["#F0F4F9", "#D9E4EF"],
  muebles: ["#F1F5FA", "#DFE9F2"],
};

function clamp(n: number, min = 0, max = 255): number {
  return Math.min(max, Math.max(min, n));
}

function mix(hex: string, target: string, weight: number): string {
  const toRgb = (h: string): number[] => {
    const v = h.replace("#", "");
    return [
      parseInt(v.slice(0, 2), 16),
      parseInt(v.slice(2, 4), 16),
      parseInt(v.slice(4, 6), 16),
    ];
  };
  const a = toRgb(hex);
  const b = toRgb(target);
  const c = a.map((channel, i) => clamp(Math.round(channel * (1 - weight) + b[i] * weight)));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

type ProductArtProps = {
  kind: ArtKind;
  frame?: string;
  glass?: string;
  className?: string;
};

export default function ProductArt({
  kind,
  frame = "#22282D",
  glass = "Claro",
  className,
}: ProductArtProps) {
  const uid = `art-${kind}-${frame.replace("#", "")}-${glass.replace(/\s+/g, "")}`;
  const url = (suffix: string) => `url(#${uid}-${suffix})`;

  const wall = WALLS[kind] ?? WALLS.ventanas;
  const floor: [string, string] =
    kind === "expositores" || kind === "muebles"
      ? ["#DCE7F1", "#C7D6E4"]
      : ["#D9E4EE", "#C4D2E0"];

  const frameLight = mix(frame, "#FFFFFF", 0.35);
  const frameDark = mix(frame, "#0F2A44", 0.35);
  const glassInfo = GLASS_TINT[glass] ?? GLASS_TINT.Claro;
  const glassTint = glassInfo.tint;
  const glassOpacity = glassInfo.opacity * 0.9;
  const glassLight = mix(glassInfo.tint, "#FFFFFF", 0.5);
  const glassDark = mix(glassInfo.tint, "#0F2A44", 0.3);

  return (
    <svg
      viewBox="0 0 480 360"
      preserveAspectRatio="xMidYMid slice"
      role="img"
      aria-label={`Ilustración de ${kind}`}
      className={className}
    >
      <defs>
        <linearGradient id={`${uid}-wall`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={wall[0]} />
          <stop offset="1" stopColor={wall[1]} />
        </linearGradient>
        <linearGradient id={`${uid}-floor`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={floor[0]} />
          <stop offset="1" stopColor={floor[1]} />
        </linearGradient>
        <linearGradient id={`${uid}-frame`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={frameLight} />
          <stop offset="0.55" stopColor={frame} />
          <stop offset="1" stopColor={frameDark} />
        </linearGradient>
        <linearGradient id={`${uid}-glass`} x1="0" y1="0" x2="0.75" y2="1">
          <stop offset="0" stopColor={glassLight} />
          <stop offset="1" stopColor={glassDark} />
        </linearGradient>
        <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#CDE9F6" />
          <stop offset="0.6" stopColor="#E8F3F9" />
          <stop offset="1" stopColor="#F1F7FB" />
        </linearGradient>
        <linearGradient id={`${uid}-wood`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#C9D3DC" />
          <stop offset="0.5" stopColor="#E2E9EF" />
          <stop offset="1" stopColor="#B4C2CE" />
        </linearGradient>
        <radialGradient id={`${uid}-glow`}>
          <stop offset="0" stopColor="#E6F4FB" stopOpacity="0.95" />
          <stop offset="1" stopColor="#E6F4FB" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-shade`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0F2A44" stopOpacity="0" />
          <stop offset="1" stopColor="#0F2A44" stopOpacity="0.55" />
        </linearGradient>
        <clipPath id={`${uid}-winclip`}>
          <rect x="78" y="62" width="158" height="204" rx="1" />
          <rect x="244" y="62" width="158" height="204" rx="1" />
        </clipPath>
        <clipPath id={`${uid}-doorclip`}>
          <rect x="160" y="28" width="164" height="242" rx="1" />
        </clipPath>
        <clipPath id={`${uid}-glassclip`}>
          <rect x="78" y="174" width="324" height="82" rx="2" />
        </clipPath>
        <clipPath id={`${uid}-showclip`}>
          <rect x="156" y="46" width="170" height="218" rx="1" />
        </clipPath>
      </defs>

      <rect width="480" height="360" fill={url("wall")} />
      <circle cx="392" cy="58" r="120" fill={url("glow")} opacity="0.75" />
      <rect y="272" width="480" height="88" fill={url("floor")} />
      <line x1="0" y1="272" x2="480" y2="272" stroke="#0F2A44" strokeOpacity="0.08" />

      {kind === "ventanas" && (
        <>
          <rect x="62" y="46" width="356" height="232" rx="12" fill="#FFFFFF" opacity="0.45" />
          <rect x="70" y="54" width="340" height="220" rx="4" fill={url("frame")} />
          <rect x="78" y="62" width="324" height="204" rx="1" fill="#0F2A44" />
          <g clipPath={url("winclip")}>
            <rect x="60" y="46" width="360" height="228" fill={url("sky")} />
            <circle cx="330" cy="118" r="36" fill="#CDE9F6" opacity="0.9" />
            <path d="M54 252 Q140 194 226 250 T432 246 V286 H54 Z" fill="#9BC4D6" opacity="0.55" />
            <path d="M54 266 Q172 226 292 266 T472 262 V292 H54 Z" fill="#6E9DB3" opacity="0.55" />
            <g fill="#4F7F99" opacity="0.55">
              <path d="M128 270 l13-56 13 56 z" />
              <path d="M158 270 l10-42 10 42 z" />
              <path d="M368 270 l14-62 14 62 z" />
            </g>
            <rect x="60" y="46" width="360" height="228" fill={glassTint} opacity={glassOpacity} />
            <path d="M94 54 L146 54 L96 210 Z" fill="#FFFFFF" opacity="0.24" />
            <path d="M262 54 L288 54 L218 270 L192 270 Z" fill="#FFFFFF" opacity="0.13" />
            <path d="M348 54 L360 54 L306 270 L294 270 Z" fill="#FFFFFF" opacity="0.1" />
            <rect x="60" y="46" width="360" height="60" fill="#0F2A44" opacity="0.06" />
          </g>
          <rect x="236" y="54" width="8" height="220" fill={url("frame")} />
          <rect x="239" y="54" width="2" height="220" fill="#FFFFFF" opacity="0.16" />
          <rect x="251" y="140" width="6" height="48" rx="3" fill="#FFFFFF" opacity="0.9" />
          <rect
            x="70"
            y="54"
            width="340"
            height="220"
            rx="4"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.22"
          />
          <rect x="56" y="274" width="368" height="10" rx="3" fill={url("frame")} />
          <rect x="56" y="284" width="368" height="5" rx="2" fill="#0F2A44" opacity="0.14" />
          <ellipse cx="238" cy="300" rx="160" ry="16" fill="#0F2A44" opacity="0.07" />
        </>
      )}

      {kind === "puertas" && (
        <>
          <rect x="146" y="14" width="192" height="258" rx="4" fill={url("frame")} />
          <rect x="160" y="28" width="164" height="242" fill="#0F2A44" />
          <g clipPath={url("doorclip")}>
            <rect x="150" y="18" width="184" height="256" fill={url("glass")} />
            <path d="M150 240 Q220 180 334 232 V282 H150 Z" fill="#FFFFFF" opacity="0.22" />
            <path d="M150 262 Q240 208 334 258 V282 H150 Z" fill="#1F7DB5" opacity="0.18" />
            <path d="M172 28 L226 28 L168 270 L146 270 Z" fill="#FFFFFF" opacity="0.28" />
            <path d="M262 28 L286 28 L238 270 L218 270 Z" fill="#FFFFFF" opacity="0.14" />
            <rect x="150" y="18" width="184" height="256" fill={glassTint} opacity={glassOpacity} />
            <rect x="150" y="18" width="184" height="40" fill="#0F2A44" opacity="0.05" />
          </g>
          <rect
            x="146"
            y="14"
            width="192"
            height="258"
            rx="4"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.2"
          />
          <rect x="302" y="150" width="8" height="62" rx="4" fill="#FFFFFF" opacity="0.92" />
          <circle cx="306" cy="146" r="3.4" fill="#FFFFFF" />
          <rect x="348" y="26" width="42" height="246" rx="3" fill={url("frame")} />
          <rect x="353" y="31" width="32" height="236" fill={url("glass")} opacity="0.9" />
          <rect
            x="352"
            y="26"
            width="34"
            height="246"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.2"
          />
          <rect x="132" y="272" width="266" height="7" rx="2" fill="#0F2A44" opacity="0.16" />
          <circle cx="100" cy="86" r="24" fill="#FFFFFF" opacity="0.55" />
          <path d="M100 64v44" stroke="#CBD5E1" strokeWidth="2" />
          <ellipse cx="240" cy="292" rx="130" ry="13" fill="#0F2A44" opacity="0.06" />
        </>
      )}

      {kind === "mostradores" && (
        <>
          <rect x="56" y="146" width="372" height="16" rx="6" fill={url("wood")} />
          <rect x="56" y="158" width="372" height="6" fill="#0F2A44" opacity="0.16" />
          <rect x="66" y="164" width="352" height="106" fill={url("frame")} />
          <rect x="78" y="174" width="324" height="82" rx="2" fill="#0F2A44" />
          <g clipPath={url("glassclip")}>
            <rect x="78" y="174" width="324" height="82" fill={url("glass")} />
            <rect x="78" y="208" width="324" height="4" fill="#FFFFFF" opacity="0.4" />
            <path d="M104 174 L158 174 L100 256 L78 256 Z" fill="#FFFFFF" opacity="0.2" />
            <path d="M262 174 L286 174 L238 256 L214 256 Z" fill="#FFFFFF" opacity="0.12" />
            <rect x="78" y="174" width="324" height="82" fill={glassTint} opacity={glassOpacity} />
          </g>
          <rect
            x="78"
            y="174"
            width="324"
            height="82"
            rx="2"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.16"
          />
          <rect x="66" y="256" width="352" height="14" fill={frameDark} />
          <rect x="66" y="270" width="352" height="5" fill="#0F2A44" opacity="0.2" />
          <rect x="196" y="146" width="88" height="5" rx="2" fill="#BFE6FA" opacity="0.85" />
          <ellipse cx="366" cy="146" rx="20" ry="4" fill="#0F2A44" opacity="0.12" />
          <path d="M358 140 h16 l-3 -26 h-10 z" fill="#1F7DB5" />
          <path d="M366 114 q-10 -14 -2 -24 q10 10 2 24" fill="#5FA6D4" />
          <path d="M366 118 q12 -10 20 -4 q-8 12 -20 8" fill="#5FA6D4" />
          <rect x="112" y="132" width="38" height="14" rx="2" fill="#FFFFFF" opacity="0.85" />
          <rect x="118" y="136" width="26" height="4" rx="2" fill="#2998D8" opacity="0.8" />
          <g>
            <ellipse cx="118" cy="292" rx="30" ry="6" fill="#0F2A44" opacity="0.12" />
            <rect x="106" y="268" width="24" height="22" rx="4" fill={frame} />
            <rect x="86" y="288" width="64" height="6" rx="3" fill={frameDark} />
            <rect x="90" y="294" width="5" height="18" fill={frameDark} />
            <rect x="141" y="294" width="5" height="18" fill={frameDark} />
          </g>
          <ellipse cx="242" cy="298" rx="190" ry="14" fill="#0F2A44" opacity="0.06" />
        </>
      )}

      {kind === "expositores" && (
        <>
          <rect x="140" y="30" width="202" height="244" rx="4" fill={url("frame")} />
          <rect x="156" y="46" width="170" height="218" fill="#0F2A44" />
          <g clipPath={url("showclip")}>
            <rect x="156" y="46" width="170" height="218" fill={url("glass")} />
            <rect x="160" y="96" width="162" height="4" fill="#FFFFFF" opacity="0.5" />
            <rect x="160" y="140" width="162" height="4" fill="#FFFFFF" opacity="0.5" />
            <rect x="160" y="184" width="162" height="4" fill="#FFFFFF" opacity="0.5" />
            <rect x="160" y="228" width="162" height="4" fill="#FFFFFF" opacity="0.5" />
            <rect x="162" y="50" width="158" height="3" rx="1.5" fill="#BFE6FA" opacity="0.9" />
            <rect x="162" y="100" width="158" height="3" rx="1.5" fill="#BFE6FA" opacity="0.55" />
            <rect x="162" y="144" width="158" height="3" rx="1.5" fill="#BFE6FA" opacity="0.55" />
            <rect x="162" y="188" width="158" height="3" rx="1.5" fill="#BFE6FA" opacity="0.55" />
            <path d="M186 88 h10 l-4 -34 h-2 z" fill="#2998D8" opacity="0.85" />
            <rect x="214" y="70" width="26" height="18" rx="3" fill="#1F7DB5" opacity="0.8" />
            <rect x="254" y="62" width="30" height="26" rx="3" fill="#0F2A44" opacity="0.55" />
            <path d="M196 134 q-8 -16 4 -26 q4 14 -4 26" fill="#5FA6D4" opacity="0.85" />
            <rect x="180" y="128" width="18" height="8" rx="4" fill="#FFFFFF" opacity="0.7" />
            <rect x="228" y="120" width="42" height="8" rx="4" fill="#2998D8" opacity="0.55" />
            <rect x="228" y="132" width="30" height="6" rx="3" fill="#0F2A44" opacity="0.4" />
            <circle cx="286" cy="120" r="8" fill="#FFFFFF" opacity="0.55" />
            <rect x="186" y="170" width="52" height="10" rx="5" fill="#1F7DB5" opacity="0.55" />
            <rect x="248" y="164" width="14" height="16" rx="3" fill="#FFFFFF" opacity="0.6" />
            <rect x="272" y="158" width="24" height="22" rx="3" fill="#2998D8" opacity="0.45" />
            <rect x="180" y="214" width="34" height="12" rx="3" fill="#0F2A44" opacity="0.45" />
            <rect x="224" y="208" width="26" height="18" rx="3" fill="#FFFFFF" opacity="0.55" />
            <path d="M104 46 L152 46 L96 264 L62 264 Z" fill="#FFFFFF" opacity="0.18" />
            <rect x="156" y="46" width="170" height="218" fill={glassTint} opacity={glassOpacity} />
          </g>
          <rect
            x="156"
            y="46"
            width="170"
            height="218"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.18"
          />
          <rect x="204" y="46" width="3" height="218" fill="#FFFFFF" opacity="0.35" />
          <rect x="262" y="46" width="10" height="28" rx="4" fill="#FFFFFF" opacity="0.75" />
          <rect x="150" y="274" width="18" height="10" fill={frameDark} />
          <rect x="314" y="274" width="18" height="10" fill={frameDark} />
          <ellipse cx="240" cy="296" rx="150" ry="14" fill="#0F2A44" opacity="0.07" />
        </>
      )}

      {kind === "muebles" && (
        <>
          <rect x="92" y="32" width="142" height="112" rx="6" fill={url("frame")} />
          <rect x="100" y="40" width="126" height="96" rx="3" fill="#DCEAF4" />
          <path d="M100 40 h126 v96 h-126 z" fill={url("sky")} opacity="0.7" />
          <path d="M112 40 L146 40 L112 136 Z" fill="#FFFFFF" opacity="0.35" />
          <path d="M174 40 L190 40 L160 136 L146 136 Z" fill="#FFFFFF" opacity="0.2" />
          <rect
            x="100"
            y="40"
            width="126"
            height="96"
            rx="3"
            fill="none"
            stroke="#FFFFFF"
            strokeOpacity="0.5"
          />
          <rect x="74" y="156" width="300" height="14" rx="4" fill={url("wood")} />
          <rect x="74" y="168" width="300" height="6" fill="#0F2A44" opacity="0.16" />
          <rect x="84" y="174" width="280" height="92" fill={url("frame")} />
          <rect x="96" y="184" width="118" height="72" fill={url("glass")} />
          <rect x="224" y="184" width="128" height="72" fill={url("glass")} />
          <rect x="96" y="184" width="118" height="72" fill={glassTint} opacity={glassOpacity} />
          <rect x="224" y="184" width="128" height="72" fill={glassTint} opacity={glassOpacity} />
          <path d="M106 184 L132 184 L100 256 L86 256 Z" fill="#FFFFFF" opacity="0.22" />
          <path d="M234 184 L250 184 L222 256 L208 256 Z" fill="#FFFFFF" opacity="0.16" />
          <rect x="214" y="184" width="6" height="72" fill={frameDark} />
          <rect x="220" y="210" width="4" height="22" rx="2" fill="#FFFFFF" opacity="0.85" />
          <rect x="198" y="212" width="4" height="18" rx="2" fill="#FFFFFF" opacity="0.85" />
          <rect x="84" y="266" width="280" height="8" fill={frameDark} />
          <ellipse cx="212" cy="156" rx="58" ry="10" fill="#FFFFFF" />
          <ellipse cx="212" cy="156" rx="40" ry="6" fill="#CFE3F1" />
          <path
            d="M212 150 v-16 q0 -6 6 -6"
            fill="none"
            stroke="#9AAEC0"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path d="M394 156 h14 v92 h-14z" fill="#0F2A44" opacity="0.08" />
          <path d="M398 156 h6 v92 h-6z" fill="#FFFFFF" opacity="0.4" />
          <path
            d="M56 156 q-14 0 -14 -18 q0 -10 10 -10 q-3 -16 12 -16 q14 0 12 18 q10 2 8 14 q-2 12 -16 12 z"
            fill="#5FA6D4"
            opacity="0.8"
          />
          <rect x="48" y="156" width="34" height="6" rx="3" fill={frameDark} />
          <ellipse cx="224" cy="288" rx="150" ry="13" fill="#0F2A44" opacity="0.07" />
        </>
      )}

      <rect x="0" y="272" width="480" height="12" fill={url("shade")} opacity="0.35" />
    </svg>
  );
}
