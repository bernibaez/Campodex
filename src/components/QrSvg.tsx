import React from "react";
import Svg, { Rect } from "react-native-svg";

interface QrSvgProps {
  matrix: { size: number; rows: boolean[][] };
  size?: number;
  color?: string;
  bgColor?: string;
}

export function QrSvg({
  matrix,
  size = 196,
  color = "#102C36",
  bgColor = "#FFFFFF",
}: QrSvgProps) {
  const quietZone = 2;
  const totalCells = matrix.size + quietZone * 2;
  const cellSize = size / totalCells;

  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <Rect x={0} y={0} width={size} height={size} fill={bgColor} />
      {matrix.rows.map((row, r) =>
        row.map((dark, c) =>
          dark ? (
            <Rect
              key={`${r}-${c}`}
              x={(c + quietZone) * cellSize}
              y={(r + quietZone) * cellSize}
              width={cellSize + 0.35}
              height={cellSize + 0.35}
              fill={color}
            />
          ) : null,
        ),
      )}
    </Svg>
  );
}
