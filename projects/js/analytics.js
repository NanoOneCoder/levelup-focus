/* ==========================================
   ANALYTICS.JS - Custom SVG Area Chart Generator
   ========================================== */

import { getTasks, getLocalDateString } from './state.js';
import { getLanguage } from './localization.js';

// Get rolling 7 days starting from 6 days ago up to today
function getPast7Days() {
  const days = [];
  const today = new Date();
  
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(today.getDate() - i);
    days.push(d);
  }
  
  return days;
}

// Generate the day label (e.g., "Mon" or "Пн")
function getDayLabel(date, lang) {
  const ruDays = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
  const enDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  
  const dayIndex = date.getDay();
  return lang === 'ru' ? ruDays[dayIndex] : enDays[dayIndex];
}

// Render the custom SVG productivity chart
export function renderAnalyticsChart() {
  const container = document.getElementById('analytics-chart-container');
  if (!container) return;
  
  const lang = getLanguage();
  const tasks = getTasks();
  const pastDays = getPast7Days();
  
  // Calculate completed tasks for each day
  const data = pastDays.map(day => {
    const dateStr = getLocalDateString(day);
    const completedCount = tasks.filter(t => t.completed && t.completedDate === dateStr).length;
    return {
      date: day,
      label: getDayLabel(day, lang),
      value: completedCount
    };
  });
  
  // Chart dimensions
  const width = 280;
  const height = 150;
  const paddingX = 24;
  const paddingBottom = 24;
  const paddingTop = 16;
  
  // Calculate max value (at least 4 to prevent division by zero and look good empty)
  const maxVal = Math.max(4, ...data.map(d => d.value));
  
  // Generate coordinates for points
  const points = data.map((d, index) => {
    const x = paddingX + (index / 6) * (width - 2 * paddingX);
    // Y is inverted (0 is top)
    const y = paddingTop + ((maxVal - d.value) / maxVal) * (height - paddingTop - paddingBottom);
    return { x, y, val: d.value, label: d.label };
  });
  
  // Construct path strings
  // 1. Line Path
  let linePath = `M ${points[0].x} ${points[0].y}`;
  for (let i = 1; i < points.length; i++) {
    // We can draw straight lines or bezier curves. Straight lines are cleaner.
    linePath += ` L ${points[i].x} ${points[i].y}`;
  }
  
  // 2. Area/Fill Path (goes down to bottom of chart and closes)
  const chartBottomY = height - paddingBottom;
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${chartBottomY} L ${points[0].x} ${chartBottomY} Z`;
  
  // Grid Lines (3 horizontal lines)
  const gridLines = [];
  for (let i = 1; i <= 3; i++) {
    const y = paddingTop + (i / 4) * (height - paddingTop - paddingBottom);
    gridLines.push(`<line x1="${paddingX}" y1="${y}" x2="${width - paddingX}" y2="${y}" stroke="rgba(255,255,255,0.04)" stroke-dasharray="3,3" />`);
  }
  
  // Generate SVG Elements markup
  const gridLinesMarkup = gridLines.join('');
  
  const labelsMarkup = points.map(p => {
    return `<text x="${p.x}" y="${height - 6}" class="chart-axis-label" text-anchor="middle">${p.label}</text>`;
  }).join('');
  
  const dotsMarkup = points.map(p => {
    return `
      <g class="chart-point-group">
        <!-- Hover background ring -->
        <circle cx="${p.x}" cy="${p.y}" r="8" fill="rgba(157, 78, 221, 0)" class="chart-point-hover" />
        <!-- Glowing dot -->
        <circle cx="${p.x}" cy="${p.y}" r="4.5" fill="#fff" stroke="var(--accent-purple)" stroke-width="2.5" class="chart-point-dot" />
        <!-- Tooltip overlay -->
        <g class="chart-tooltip" opacity="0">
          <rect x="${p.x - 14}" y="${p.y - 25}" width="28" height="18" rx="4" fill="rgba(12, 6, 28, 0.95)" stroke="rgba(255, 255, 255, 0.15)" stroke-width="1" />
          <text x="${p.x}" y="${p.y - 13}" fill="#fff" font-size="9" font-weight="700" text-anchor="middle">${p.val}</text>
        </g>
      </g>
    `;
  }).join('');
  
  // Build final SVG
  const svgHTML = `
    <svg width="100%" height="100%" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg" class="analytics-svg">
      <defs>
        <!-- Area gradient -->
        <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--accent-purple)" stop-opacity="0.35" />
          <stop offset="100%" stop-color="var(--accent-purple)" stop-opacity="0.0" />
        </linearGradient>
        
        <!-- Glow filter -->
        <filter id="glow-filter" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="3.5" result="coloredBlur"/>
          <feMerge>
            <feMergeNode in="coloredBlur"/>
            <feMergeNode in="SourceGraphic"/>
          </feMerge>
        </filter>
      </defs>
      
      <!-- Grid -->
      ${gridLinesMarkup}
      
      <!-- Area Fill -->
      <path d="${areaPath}" fill="url(#areaGrad)" />
      
      <!-- Line Plot -->
      <path d="${linePath}" fill="none" stroke="var(--accent-purple)" stroke-width="3" filter="url(#glow-filter)" stroke-linecap="round" stroke-linejoin="round" />
      
      <!-- Axis labels -->
      ${labelsMarkup}
      
      <!-- Data Point Circles and Tooltips -->
      ${dotsMarkup}
    </svg>
  `;
  
  container.innerHTML = svgHTML;
  
  // Add CSS styles specifically for SVG chart elements inside document if needed
  injectChartStyles();
}

// Helper to inject chart CSS rules
let stylesInjected = false;
function injectChartStyles() {
  if (stylesInjected) return;
  
  const style = document.createElement('style');
  style.textContent = `
    .analytics-svg {
      overflow: visible;
    }
    .chart-axis-label {
      font-family: var(--font-body);
      font-size: 10px;
      font-weight: 500;
      fill: var(--text-purple-muted);
    }
    .chart-point-dot {
      transition: transform var(--transition-fast), r var(--transition-fast);
      filter: drop-shadow(0 0 4px var(--accent-purple-glow));
    }
    .chart-point-group:hover .chart-point-dot {
      r: 6;
      transform: scale(1.1);
      fill: var(--accent-cyan);
      stroke: #fff;
    }
    .chart-point-group:hover .chart-tooltip {
      opacity: 1;
      transform: translateY(-2px);
    }
    .chart-tooltip {
      transition: opacity var(--transition-fast), transform var(--transition-fast);
      pointer-events: none;
    }
  `;
  document.head.appendChild(style);
  stylesInjected = true;
}
