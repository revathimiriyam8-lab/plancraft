import type { FloorPlanElement, TemplateElement } from '../../types/plan.ts';
import { renderDoorSymbol, renderFurnitureSymbol, renderWindowSymbol } from '../../utils/furnitureSvg.tsx';
import { getElementBBox } from '../../utils/geometry.ts';

interface PlanThumbnailProps {
  elements: TemplateElement[];
  className?: string;
  showGrid?: boolean;
}

export function PlanThumbnail({ elements, className = '', showGrid = true }: PlanThumbnailProps) {
  if (!elements || elements.length === 0) {
    return (
      <div className={`w-full h-full bg-[#FBF9F5] flex items-center justify-center ${className}`}>
        <svg viewBox="0 0 320 200" className="w-full h-full" aria-hidden="true">
          <defs>
            <pattern id="empty-thumb-grid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#E2DCD0" strokeWidth="0.6" />
            </pattern>
          </defs>
          <rect width="320" height="200" fill="url(#empty-thumb-grid)" />
          <rect x="76" y="46" width="168" height="108" fill="none" stroke="#C8C0AE" strokeWidth="1.4" strokeDasharray="5 4" />
          <text x="160" y="104" textAnchor="middle" fill="#7A7264" fontSize="11" fontFamily="Manrope, sans-serif" fontWeight="500">
            Blank canvas
          </text>
        </svg>
      </div>
    );
  }

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const el of elements) {
    const box = getElementBBox(el as FloorPlanElement);
    minX = Math.min(minX, box.x);
    minY = Math.min(minY, box.y);
    maxX = Math.max(maxX, box.x + box.width);
    maxY = Math.max(maxY, box.y + box.height);
  }

  const pad = 44;
  const vbX = minX - pad;
  const vbY = minY - pad;
  const vbW = Math.max(240, maxX - minX + pad * 2);
  const vbH = Math.max(160, maxY - minY + pad * 2);

  const rooms = elements.filter((e) => e.type === 'room');
  const furniture = elements.filter((e) => e.type === 'furniture');
  const walls = elements.filter((e) => e.type === 'wall');
  const windows = elements.filter((e) => e.type === 'window');
  const doors = elements.filter((e) => e.type === 'door');

  const gridId = `thumb-grid-${elements.length}-${Math.round(Math.abs(vbX))}`;

  return (
    <div className={`w-full h-full bg-[#FBF9F5] overflow-hidden ${className}`}>
      <svg viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`} className="w-full h-full" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
        {showGrid && (
          <>
            <defs>
              <pattern id={gridId} width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#E8E3D9" strokeWidth="0.7" />
              </pattern>
            </defs>
            <rect x={vbX} y={vbY} width={vbW} height={vbH} fill={`url(#${gridId})`} />
          </>
        )}

        {rooms.map((el) => {
          if (el.type !== 'room') return null;
          return (
            <g key={el.id}>
              <rect x={el.x} y={el.y} width={el.width} height={el.height} fill={el.fill} stroke="#C8C0AE" strokeWidth={0.8} />
              <text
                x={el.x + el.width / 2}
                y={el.y + el.height / 2}
                textAnchor="middle"
                dominantBaseline="middle"
                fontSize={16}
                fontWeight={600}
                fill="#5B554B"
                fontFamily="Manrope, sans-serif"
              >
                {el.label}
              </text>
            </g>
          );
        })}

        {furniture.map((el) => {
          if (el.type !== 'furniture') return null;
          return (
            <g
              key={el.id}
              transform={`translate(${el.x + el.width / 2} ${el.y + el.height / 2}) rotate(${el.rotation}) translate(${-el.width / 2} ${-el.height / 2})`}
              opacity={0.92}
            >
              {renderFurnitureSymbol(el)}
            </g>
          );
        })}

        {walls.map((el) => {
          if (el.type !== 'wall') return null;
          return (
            <line
              key={el.id}
              x1={el.x1}
              y1={el.y1}
              x2={el.x2}
              y2={el.y2}
              stroke={el.color || '#282A29'}
              strokeWidth={el.thickness}
              strokeLinecap="square"
            />
          );
        })}

        {windows.map((el) => {
          if (el.type !== 'window') return null;
          return (
            <g key={el.id} transform={`translate(${el.x} ${el.y}) rotate(${el.rotation})`}>
              {renderWindowSymbol(el as FloorPlanElement & { type: 'window' }, false)}
            </g>
          );
        })}

        {doors.map((el) => {
          if (el.type !== 'door') return null;
          return (
            <g key={el.id} transform={`translate(${el.x} ${el.y}) rotate(${el.rotation})`}>
              {renderDoorSymbol(el as FloorPlanElement & { type: 'door' }, false)}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
