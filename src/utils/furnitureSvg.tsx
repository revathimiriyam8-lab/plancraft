import type { DoorElement, FurnitureElement, WindowElement } from '../types/plan.ts';

export function renderFurnitureSymbol(el: Pick<FurnitureElement, 'kind' | 'width' | 'height' | 'color' | 'stroke'>) {
  const { kind, width: w, height: h, color, stroke } = el;
  const sw = 1.4;

  switch (kind) {
    case 'bed_king':
    case 'bed_queen':
    case 'bed_single': {
      const pillowCount = kind === 'bed_single' ? 1 : 2;
      const pw = (w - 18 - (pillowCount - 1) * 8) / pillowCount;
      const ph = Math.min(26, h * 0.22);
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} rx={3} fill={color} stroke={stroke} strokeWidth={sw} />
          <rect x={0} y={h - 8} width={w} height={8} rx={2} fill={stroke} fillOpacity={0.14} stroke={stroke} strokeWidth={sw * 0.8} />
          {Array.from({ length: pillowCount }).map((_, i) => (
            <rect
              key={i}
              x={9 + i * (pw + 8)}
              y={h - 14 - ph}
              width={pw}
              height={ph}
              rx={4}
              fill="#FBF9F5"
              stroke={stroke}
              strokeWidth={sw * 0.85}
            />
          ))}
          <line x1={0} y1={h * 0.56} x2={w} y2={h * 0.56} stroke={stroke} strokeWidth={sw * 0.8} />
          <path d={`M0 ${h * 0.56} L${w * 0.28} ${h * 0.42} L${w * 0.28} ${h * 0.56}`} fill={stroke} fillOpacity={0.07} stroke={stroke} strokeWidth={sw * 0.7} />
        </g>
      );
    }

    case 'nightstand':
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} rx={2} fill={color} stroke={stroke} strokeWidth={sw} />
          <circle cx={w / 2} cy={h / 2} r={Math.min(w, h) * 0.22} fill="#FBF9F5" stroke={stroke} strokeWidth={sw * 0.75} />
        </g>
      );

    case 'wardrobe':
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} rx={2} fill={color} stroke={stroke} strokeWidth={sw} />
          <line x1={w / 2} y1={0} x2={w / 2} y2={h} stroke={stroke} strokeWidth={sw * 0.8} />
          <line x1={6} y1={h / 2} x2={w - 6} y2={h / 2} stroke={stroke} strokeDasharray="4 3" strokeWidth={sw * 0.7} />
        </g>
      );

    case 'sofa_3': {
      const cushionW = (w - 22) / 3;
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} rx={4} fill={color} stroke={stroke} strokeWidth={sw} />
          <rect x={0} y={0} width={w} height={13} rx={3} fill={stroke} fillOpacity={0.12} stroke={stroke} strokeWidth={sw * 0.8} />
          <rect x={0} y={0} width={11} height={h} rx={3} fill={stroke} fillOpacity={0.1} stroke={stroke} strokeWidth={sw * 0.8} />
          <rect x={w - 11} y={0} width={11} height={h} rx={3} fill={stroke} fillOpacity={0.1} stroke={stroke} strokeWidth={sw * 0.8} />
          <line x1={11 + cushionW} y1={13} x2={11 + cushionW} y2={h} stroke={stroke} strokeWidth={sw * 0.7} />
          <line x1={11 + cushionW * 2} y1={13} x2={11 + cushionW * 2} y2={h} stroke={stroke} strokeWidth={sw * 0.7} />
        </g>
      );
    }

    case 'sofa_l': {
      const arm = 54;
      return (
        <g>
          <path
            d={`M0 0 H${w} V${arm} H${arm} V${h} H0 Z`}
            fill={color}
            stroke={stroke}
            strokeWidth={sw}
            strokeLinejoin="round"
          />
          <rect x={0} y={0} width={w} height={12} fill={stroke} fillOpacity={0.12} stroke={stroke} strokeWidth={sw * 0.75} />
