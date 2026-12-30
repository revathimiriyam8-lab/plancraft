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
          <rect x={0} y={0} width={12} height={h} fill={stroke} fillOpacity={0.12} stroke={stroke} strokeWidth={sw * 0.75} />
          <line x1={w * 0.36} y1={12} x2={w * 0.36} y2={arm} stroke={stroke} strokeWidth={sw * 0.7} />
          <line x1={w * 0.68} y1={12} x2={w * 0.68} y2={arm} stroke={stroke} strokeWidth={sw * 0.7} />
          <line x1={12} y1={h * 0.65} x2={arm} y2={h * 0.65} stroke={stroke} strokeWidth={sw * 0.7} />
        </g>
      );
    }

    case 'armchair':
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} rx={5} fill={color} stroke={stroke} strokeWidth={sw} />
          <rect x={0} y={0} width={w} height={11} rx={3} fill={stroke} fillOpacity={0.12} stroke={stroke} strokeWidth={sw * 0.75} />
          <rect x={0} y={0} width={9} height={h} rx={3} fill={stroke} fillOpacity={0.1} stroke={stroke} strokeWidth={sw * 0.75} />
          <rect x={w - 9} y={0} width={9} height={h} rx={3} fill={stroke} fillOpacity={0.1} stroke={stroke} strokeWidth={sw * 0.75} />
        </g>
      );

    case 'coffee_table':
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} rx={4} fill={color} stroke={stroke} strokeWidth={sw} />
          <rect x={6} y={6} width={w - 12} height={h - 12} rx={2} fill="none" stroke={stroke} strokeOpacity={0.35} strokeWidth={1} />
        </g>
      );

    case 'tv_console':
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} rx={2} fill={color} stroke={stroke} strokeWidth={sw} />
          <rect x={w * 0.16} y={h * 0.34} width={w * 0.68} height={6} rx={1} fill={stroke} fillOpacity={0.7} />
        </g>
      );

    case 'area_rug':
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} rx={2} fill={color} fillOpacity={0.55} stroke={stroke} strokeWidth={1.1} strokeDasharray="5 3" />
          <rect x={10} y={10} width={w - 20} height={h - 20} fill="none" stroke={stroke} strokeOpacity={0.35} strokeWidth={0.9} />
        </g>
      );

    case 'dining_table':
    case 'conference_table': {
      const chairCount = kind === 'conference_table' ? 4 : 3;
      const step = w / (chairCount + 1);
      return (
        <g>
          {Array.from({ length: chairCount }).map((_, i) => (
            <g key={`t${i}`}>
              <rect x={step * (i + 1) - 10} y={-8} width={20} height={8} rx={2} fill="#EAE6DC" stroke={stroke} strokeWidth={1.1} />
              <rect x={step * (i + 1) - 10} y={h} width={20} height={8} rx={2} fill="#EAE6DC" stroke={stroke} strokeWidth={1.1} />
            </g>
          ))}
          <rect x={0} y={0} width={w} height={h} rx={4} fill={color} stroke={stroke} strokeWidth={sw} />
          <line x1={12} y1={h / 2} x2={w - 12} y2={h / 2} stroke={stroke} strokeOpacity={0.18} strokeWidth={1} />
        </g>
      );
    }

    case 'round_table': {
      const r = Math.min(w, h) / 2;
      const cx = w / 2;
      const cy = h / 2;
      return (
        <g>
          {[0, 90, 180, 270].map((deg) => (
            <rect
              key={deg}
              x={cx - 10}
              y={cy - r - 8}
              width={20}
              height={9}
              rx={2}
              fill="#EAE6DC"
              stroke={stroke}
              strokeWidth={1}
              transform={`rotate(${deg} ${cx} ${cy})`}
            />
          ))}
          <circle cx={cx} cy={cy} r={r} fill={color} stroke={stroke} strokeWidth={sw} />
        </g>
      );
    }

    case 'dining_chair':
    case 'office_chair':
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} rx={kind === 'office_chair' ? w / 2 : 3} fill={color} stroke={stroke} strokeWidth={sw} />
          <path d={`M4 6 Q${w / 2} 1 ${w - 4} 6`} fill="none" stroke={stroke} strokeWidth={sw * 1.1} />
        </g>
      );

    case 'sideboard':
    case 'bookshelf':
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} rx={2} fill={color} stroke={stroke} strokeWidth={sw} />
          {[0.25, 0.5, 0.75].map((p) => (
            <line key={p} x1={w * p} y1={0} x2={w * p} y2={h} stroke={stroke} strokeOpacity={0.5} strokeWidth={1} />
          ))}
        </g>
      );

    case 'kitchen_counter':
    case 'kitchen_island':
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} rx={1} fill={color} stroke={stroke} strokeWidth={sw} />
          <line x1={0} y1={h * 0.25} x2={w} y2={h * 0.25} stroke={stroke} strokeOpacity={0.28} strokeWidth={0.9} />
        </g>
      );

    case 'kitchen_sink':
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} rx={1} fill={color} stroke={stroke} strokeWidth={sw} />
          <rect x={6} y={9} width={(w - 16) / 2} height={h - 16} rx={3} fill="#FBF9F5" stroke={stroke} strokeWidth={1.1} />
          <rect x={10 + (w - 16) / 2} y={9} width={(w - 16) / 2} height={h - 16} rx={3} fill="#FBF9F5" stroke={stroke} strokeWidth={1.1} />
          <circle cx={w / 2} cy={6} r={2.2} fill={stroke} />
          <circle cx={6 + (w - 16) / 4} cy={h / 2 + 2} r={2.6} fill="none" stroke={stroke} strokeWidth={1} />
          <circle cx={10 + ((w - 16) * 3) / 4} cy={h / 2 + 2} r={2.6} fill="none" stroke={stroke} strokeWidth={1} />
        </g>
      );

    case 'stove_range': {
      const rx = w * 0.28;
      const rx2 = w * 0.72;
      const ry = h * 0.34;
      const ry2 = h * 0.7;
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} rx={1} fill={color} stroke={stroke} strokeWidth={sw} />
          {[
            [rx, ry, 7],
            [rx2, ry, 6],
            [rx, ry2, 6],
            [rx2, ry2, 7.5],
          ].map(([cx, cy, r], i) => (
            <g key={i}>
              <circle cx={cx} cy={cy} r={r} fill="none" stroke={stroke} strokeWidth={1.2} />
              <circle cx={cx} cy={cy} r={r * 0.45} fill={stroke} fillOpacity={0.25} />
            </g>
          ))}
        </g>
      );
    }

    case 'fridge':
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} rx={2} fill={color} stroke={stroke} strokeWidth={sw} />
          <line x1={0} y1={h - 8} x2={w} y2={h - 8} stroke={stroke} strokeWidth={sw} />
          <line x1={w / 2} y1={h - 8} x2={w / 2} y2={h} stroke={stroke} strokeWidth={sw} />
          <line x1={6} y1={6} x2={w - 6} y2={h - 14} stroke={stroke} strokeOpacity={0.22} strokeWidth={1} />
        </g>
      );

    case 'bathtub':
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} rx={3} fill={color} stroke={stroke} strokeWidth={sw} />
          <rect x={7} y={7} width={w - 14} height={h - 14} rx={Math.min(18, (h - 14) / 2)} fill="#F5F2EB" stroke={stroke} strokeWidth={1.1} />
          <circle cx={18} cy={h / 2} r={3.2} fill="none" stroke={stroke} strokeWidth={1.1} />
        </g>
      );

    case 'shower':
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} rx={2} fill={color} stroke={stroke} strokeWidth={sw} />
          <line x1={0} y1={0} x2={w} y2={h} stroke={stroke} strokeOpacity={0.38} strokeWidth={1} />
          <line x1={w} y1={0} x2={0} y2={h} stroke={stroke} strokeOpacity={0.38} strokeWidth={1} />
          <circle cx={w / 2} cy={h / 2} r={4.5} fill="#EAE6DC" stroke={stroke} strokeWidth={1.1} />
        </g>
      );

    case 'toilet':
      return (
        <g>
          <rect x={2} y={0} width={w - 4} height={14} rx={2} fill={color} stroke={stroke} strokeWidth={sw} />
          <ellipse cx={w / 2} cy={h - 16} rx={w * 0.4} ry={16} fill={color} stroke={stroke} strokeWidth={sw} />
          <ellipse cx={w / 2} cy={h - 16} rx={w * 0.25} ry={10} fill="none" stroke={stroke} strokeOpacity={0.45} strokeWidth={0.9} />
        </g>
      );

    case 'vanity':
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} rx={2} fill={color} stroke={stroke} strokeWidth={sw} />
          <ellipse cx={w / 2} cy={h / 2 + 2} rx={Math.min(18, w * 0.28)} ry={Math.min(12, h * 0.32)} fill="#FBF9F5" stroke={stroke} strokeWidth={1.1} />
          <circle cx={w / 2} cy={h / 2 + 2} r={2.2} fill={stroke} />
          <circle cx={w / 2} cy={6} r={2} fill={stroke} />
        </g>
      );

    case 'desk':
    default:
      return (
        <g>
          <rect x={0} y={0} width={w} height={h} rx={2} fill={color} stroke={stroke} strokeWidth={sw} />
          <rect x={w * 0.3} y={6} width={w * 0.4} height={6} rx={1} fill={stroke} fillOpacity={0.45} />
          <rect x={w * 0.34} y={h - 16} width={w * 0.32} height={9} rx={1} fill="#FBF9F5" stroke={stroke} strokeOpacity={0.5} strokeWidth={0.9} />
        </g>
      );
  }
}

export function renderDoorSymbol(door: DoorElement, isSelected: boolean) {
  const half = door.width / 2;
  const stroke = isSelected ? '#B9664D' : '#282A29';
  const sx = door.flipX ? -1 : 1;
  const sy = door.flipY ? -1 : 1;

  if (door.style === 'sliding') {
    return (
      <g>
        <rect x={-half} y={-6} width={door.width} height={12} fill="#FBF9F5" />
        <line x1={-half} y1={-3} x2={half * 0.1} y2={-3} stroke={stroke} strokeWidth={2.2} />
        <line x1={-half * 0.1} y1={3} x2={half} y2={3} stroke={stroke} strokeWidth={2.2} />
        <line x1={-half} y1={-6} x2={-half} y2={6} stroke={stroke} strokeWidth={1.6} />
        <line x1={half} y1={-6} x2={half} y2={6} stroke={stroke} strokeWidth={1.6} />
      </g>
    );
  }

  if (door.style === 'pocket') {
    return (
      <g>
        <rect x={-half} y={-6} width={door.width} height={12} fill="#FBF9F5" />
        <line x1={-half} y1={0} x2={half * 0.6} y2={0} stroke={stroke} strokeWidth={2.2} />
        <line x1={half * 0.6} y1={0} x2={half} y2={0} stroke={stroke} strokeDasharray="3 3" strokeWidth={1.5} />
        <line x1={-half} y1={-6} x2={-half} y2={6} stroke={stroke} strokeWidth={1.6} />
        <line x1={half} y1={-6} x2={half} y2={6} stroke={stroke} strokeWidth={1.6} />
      </g>
    );
  }

  if (door.style === 'double') {
    const r = half;
    return (
      <g transform={`scale(${sx} ${sy})`}>
        <rect x={-half} y={-7} width={door.width} height={14} fill="#FBF9F5" />
        <line x1={-half} y1={0} x2={-half} y2={-r} stroke={stroke} strokeWidth={2} />
        <path d={`M ${-half} ${-r} A ${r} ${r} 0 0 1 0 0`} fill="none" stroke={stroke} strokeOpacity={0.6} strokeWidth={1.1} strokeDasharray="3 3" />
        <line x1={half} y1={0} x2={half} y2={-r} stroke={stroke} strokeWidth={2} />
        <path d={`M ${half} ${-r} A ${r} ${r} 0 0 0 0 0`} fill="none" stroke={stroke} strokeOpacity={0.6} strokeWidth={1.1} strokeDasharray="3 3" />
        <line x1={-half} y1={-6} x2={-half} y2={6} stroke={stroke} strokeWidth={1.6} />
        <line x1={half} y1={-6} x2={half} y2={6} stroke={stroke} strokeWidth={1.6} />
      </g>
    );
  }

  // Single swing door
  const rad = ((door.swingAngle || 90) * Math.PI) / 180;
  const endX = -half + door.width * Math.cos(rad);
  const endY = -door.width * Math.sin(rad);
  return (
    <g transform={`scale(${sx} ${sy})`}>
      <rect x={-half} y={-7} width={door.width} height={14} fill="#FBF9F5" />
      <line x1={-half} y1={0} x2={endX} y2={endY} stroke={stroke} strokeWidth={2.2} />
      <path
        d={`M ${endX} ${endY} A ${door.width} ${door.width} 0 0 1 ${half} 0`}
        fill="none"
        stroke={stroke}
        strokeOpacity={0.62}
        strokeWidth={1.1}
        strokeDasharray="3 3"
      />
      <line x1={-half} y1={-6} x2={-half} y2={6} stroke={stroke} strokeWidth={1.8} />
      <line x1={half} y1={-6} x2={half} y2={6} stroke={stroke} strokeWidth={1.8} />
    </g>
  );
}

export function renderWindowSymbol(win: WindowElement, isSelected: boolean) {
  const half = win.width / 2;
  const h = Math.max(10, win.thickness + 2);
  const hh = h / 2;
  const stroke = isSelected ? '#B9664D' : '#282A29';
  const glass = isSelected ? '#B9664D' : '#6A8390';

  if (win.style === 'bay') {
    return (
      <g>
        <rect x={-half} y={-hh} width={win.width} height={h} fill="#FBF9F5" stroke={stroke} strokeWidth={1.2} />
        <path
          d={`M ${-half} ${-hh} L ${-half + 14} ${-hh - 14} L ${half - 14} ${-hh - 14} L ${half} ${-hh}`}
          fill="#EBF1F3"
          fillOpacity={0.75}
          stroke={stroke}
          strokeWidth={1.6}
        />
        <line x1={-half + 14} y1={-hh - 10} x2={half - 14} y2={-hh - 10} stroke={glass} strokeWidth={1.4} />
      </g>
    );
  }

  return (
    <g>
      <rect x={-half} y={-hh} width={win.width} height={h} fill="#FBF9F5" stroke={stroke} strokeWidth={1.4} />
      <line x1={-half} y1={-2} x2={half} y2={-2} stroke={glass} strokeWidth={1.5} />
      <line x1={-half} y1={2} x2={half} y2={2} stroke={glass} strokeWidth={1.5} />
      {win.style === 'sliding' && (
        <line x1={0} y1={-hh} x2={0} y2={hh} stroke={stroke} strokeWidth={1.5} />
      )}
      {win.style === 'casement' && (
        <>
          <line x1={-half + 4} y1={0} x2={-half + 10} y2={-hh + 2} stroke={stroke} strokeWidth={1} strokeOpacity={0.55} />
          <line x1={half - 4} y1={0} x2={half - 10} y2={-hh + 2} stroke={stroke} strokeWidth={1} strokeOpacity={0.55} />
        </>
      )}
    </g>
  );
}
