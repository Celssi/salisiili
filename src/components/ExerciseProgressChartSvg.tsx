'use client';

import { format } from 'date-fns';
import { fi } from 'date-fns/locale';
import type { ProgressData } from '@/components/ExerciseProgressChart';

function createSmoothPath(pathPoints: Array<{ x: number; y: number }>) {
  if (pathPoints.length < 2) return '';
  let path = `M ${pathPoints[0].x} ${pathPoints[0].y}`;
  for (let i = 1; i < pathPoints.length; i++) {
    const prev = pathPoints[i - 1];
    const curr = pathPoints[i];
    const controlX = (prev.x + curr.x) / 2;
    path += ` Q ${controlX} ${prev.y} ${curr.x} ${curr.y}`;
  }
  return path;
}

interface ExerciseProgressChartSvgProps {
  progressData: ProgressData[];
  chartGridStroke: string;
  chartAxisFill: string;
  chartStrongFill: string;
  chartPointCenterFill: string;
  chartLabelRectFill: string;
  chartLabelRectStroke: string;
  chartTooltipFill: string;
  hoveredPoint: number | null;
  onHoverPoint: (index: number | null) => void;
}

export function ExerciseProgressChartSvg({
  progressData,
  chartGridStroke,
  chartAxisFill,
  chartStrongFill,
  chartPointCenterFill,
  chartLabelRectFill,
  chartLabelRectStroke,
  chartTooltipFill,
  hoveredPoint,
  onHoverPoint,
}: ExerciseProgressChartSvgProps) {
  const chartData = progressData.slice(-10);
  const minWeight = Math.min(...chartData.map(d => d.weight));
  const maxWeight = Math.max(...chartData.map(d => d.weight));
  const weightRange = maxWeight - minWeight || 1;
  const padding = Math.max(weightRange * 0.15, 2);
  const adjustedMin = Math.max(0, minWeight - padding);
  const adjustedMax = maxWeight + padding;
  const adjustedRange = adjustedMax - adjustedMin;

  const chartLeft = 75;
  const chartRight = 490;
  const chartTop = 20;
  const chartBottom = 250;
  const chartWidth = chartRight - chartLeft;
  const chartHeight = chartBottom - chartTop;

  const points = chartData.map((data, index) => {
    const x =
      chartLeft + (index / Math.max(chartData.length - 1, 1)) * chartWidth;
    const y =
      chartBottom - ((data.weight - adjustedMin) / adjustedRange) * chartHeight;
    return { x, y, weight: data.weight, date: data.date };
  });

  const pathData = createSmoothPath(points);
  const areaPath =
    pathData +
    ` L ${points[points.length - 1].x} ${chartBottom}` +
    ` L ${points[0].x} ${chartBottom} Z`;

  const gridLines: Array<{ y: number; weight: number }> = [];
  const range = adjustedMax - adjustedMin;
  let increment: number;
  if (range <= 5) increment = 0.5;
  else if (range <= 10) increment = 1;
  else if (range <= 20) increment = 2;
  else increment = 5;

  const roundedMin = Math.floor(adjustedMin / increment) * increment;
  const roundedMax = Math.ceil(adjustedMax / increment) * increment;

  for (let weight = roundedMin; weight <= roundedMax; weight += increment) {
    const y =
      chartBottom - ((weight - adjustedMin) / adjustedRange) * chartHeight;
    if (y >= chartTop && y <= chartBottom) {
      gridLines.push({ y, weight });
    }
  }

  return (
    <svg
      width="100%"
      height="100%"
      viewBox="0 0 500 280"
      role="group"
      aria-labelledby="chart-title"
      aria-describedby="chart-description"
      style={{ overflow: 'visible' }}
    >
      <title id="chart-title">Painokehityskaavio</title>
      <desc id="chart-description">
        Kaavio näyttää painokehityksen {progressData.length} viimeisimmän
        treenin aikana. Pienin paino:{' '}
        {Math.min(...progressData.slice(-10).map(d => d.weight))}
        kg, suurin paino:{' '}
        {Math.max(...progressData.slice(-10).map(d => d.weight))}
        kg.
      </desc>
      <defs>
        <linearGradient id="lineGradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#4299e1" />
          <stop offset="100%" stopColor="#38a169" />
        </linearGradient>
        <linearGradient id="areaGradient" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#4299e1" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#38a169" stopOpacity="0.1" />
        </linearGradient>
        <filter id="dropShadow" x="-50%" y="-50%" width="200%" height="200%">
          <feDropShadow
            dx="0"
            dy="2"
            stdDeviation="3"
            floodColor="#000000"
            floodOpacity="0.1"
          />
        </filter>
      </defs>
      {gridLines.map((line, i) => (
        <g key={i}>
          <line
            x1={chartLeft}
            y1={line.y}
            x2={chartRight}
            y2={line.y}
            stroke={chartGridStroke}
            strokeWidth="1"
            strokeDasharray={
              i === 0 || i === gridLines.length - 1 ? '0' : '2,2'
            }
          />
          <text
            x={chartLeft - 25}
            y={line.y + 3}
            textAnchor="end"
            fontSize="10"
            fill={chartAxisFill}
            fontWeight="500"
          >
            {line.weight % 1 === 0
              ? `${line.weight.toFixed(0)}kg`
              : `${line.weight.toFixed(1)}kg`}
          </text>
        </g>
      ))}
      <path d={areaPath} fill="url(#areaGradient)" />
      <path
        d={pathData}
        fill="none"
        stroke="url(#lineGradient)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        filter="url(#dropShadow)"
      />
      {points.map((point, index) => {
        const isHovered = hoveredPoint === index;
        const isActive = hoveredPoint === null || isHovered;

        return (
          <g key={index}>
            <circle
              cx={point.x}
              cy={point.y}
              r="15"
              fill="transparent"
              style={{ cursor: 'pointer' }}
              tabIndex={0}
              role="button"
              aria-label={`Datapiste ${index + 1}: ${point.weight}kg, ${format(point.date, 'dd.MM.yyyy', { locale: fi })}`}
              onMouseEnter={() => onHoverPoint(index)}
              onMouseLeave={() => onHoverPoint(null)}
              onFocus={() => onHoverPoint(index)}
              onBlur={() => onHoverPoint(null)}
              onKeyDown={e => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onHoverPoint(hoveredPoint === index ? null : index);
                }
              }}
            />
            <circle
              cx={point.x}
              cy={point.y}
              r={isHovered ? '12' : '8'}
              fill="url(#lineGradient)"
              opacity={isHovered ? '0.4' : '0.2'}
              style={{ transition: 'opacity 0.3s ease' }}
            />
            <circle
              cx={point.x}
              cy={point.y}
              r={isHovered ? '6' : '5'}
              fill={chartPointCenterFill}
              stroke="url(#lineGradient)"
              strokeWidth={isHovered ? '4' : '3'}
              filter="url(#dropShadow)"
              opacity={isActive ? 1 : 0.5}
              style={{
                cursor: 'pointer',
                transition: 'opacity 0.3s ease',
              }}
            />
            {isHovered && (
              <g>
                <rect
                  x={point.x - 45}
                  y={point.y - 55}
                  width="90"
                  height="40"
                  rx="8"
                  fill={chartTooltipFill}
                  stroke="url(#lineGradient)"
                  strokeWidth="2"
                  filter="url(#dropShadow)"
                />
                <path
                  d={`M ${point.x - 6} ${point.y - 15} L ${point.x} ${point.y - 8} L ${point.x + 6} ${point.y - 15} Z`}
                  fill={chartTooltipFill}
                />
                <text
                  x={point.x}
                  y={point.y - 35}
                  textAnchor="middle"
                  fontSize="12"
                  fill="white"
                  fontWeight="700"
                >
                  {point.weight}kg
                </text>
                <text
                  x={point.x}
                  y={point.y - 22}
                  textAnchor="middle"
                  fontSize="9"
                  fill="#cbd5e0"
                  fontWeight="500"
                >
                  {format(point.date, 'dd.MM.yyyy', { locale: fi })}
                </text>
              </g>
            )}
            {!isHovered && (
              <g
                opacity={isActive ? 1 : 0.5}
                style={{ transition: 'opacity 0.3s ease' }}
              >
                <rect
                  x={point.x - 18}
                  y={point.y - 25}
                  width="36"
                  height="16"
                  rx="8"
                  fill={chartLabelRectFill}
                  stroke={chartLabelRectStroke}
                  strokeWidth="1"
                  filter="url(#dropShadow)"
                />
                <text
                  x={point.x}
                  y={point.y - 13}
                  textAnchor="middle"
                  fontSize="9"
                  fill={chartStrongFill}
                  fontWeight="600"
                >
                  {point.weight}kg
                </text>
              </g>
            )}
            <text
              x={point.x}
              y={chartBottom + 15}
              textAnchor="middle"
              fontSize="9"
              fill={chartAxisFill}
              fontWeight="500"
              opacity={isActive ? 1 : 0.5}
              style={{ transition: 'opacity 0.3s ease' }}
            >
              {format(point.date, 'dd.MM', { locale: fi })}
            </text>
          </g>
        );
      })}
      <text
        x={250}
        y={15}
        textAnchor="middle"
        fontSize="14"
        fill={chartStrongFill}
        fontWeight="600"
      >
        Painokehitys
      </text>
    </svg>
  );
}
