import React, { useState, useMemo } from 'react';
import {
  Table2, BarChart3, TrendingUp, ScatterChart, Plus, Trash2, Copy,
  Download, Settings2, Check, X, Sparkles
} from 'lucide-react';
import { getTodayISO } from './testingConstants';
import DecimalInput from '../common/DecimalInput';
import { parseDecimal } from '../../utils/numberUtils';

const SERIES_COLORS = [
  '#d97706', // amber-600
  '#2563eb', // blue-600
  '#059669', // emerald-600
  '#7c3aed', // violet-600
  '#e11d48', // rose-600
  '#0891b2'  // cyan-600
];

const COLUMN_PRESETS = [
  {
    id: 'laser',
    label: 'Làser (Tall / Gravat)',
    columns: [
      { id: 'col_mostra', nom: 'Mostra', tipus: 'text', unitat: '' },
      { id: 'col_potencia', nom: 'Potència', tipus: 'numero', unitat: '%' },
      { id: 'col_velocitat', nom: 'Velocitat', tipus: 'numero', unitat: 'mm/s' },
      { id: 'col_passades', nom: 'Passades', tipus: 'numero', unitat: '' },
      { id: 'col_qualitat', nom: 'Qualitat', tipus: 'numero', unitat: '/5' }
    ]
  },
  {
    id: '3d',
    label: 'Impressió 3D',
    columns: [
      { id: 'col_mostra', nom: 'Mostra', tipus: 'text', unitat: '' },
      { id: 'col_temp', nom: 'Temp. Broquet', tipus: 'numero', unitat: '°C' },
      { id: 'col_capa', nom: 'Alçada Capa', tipus: 'numero', unitat: 'mm' },
      { id: 'col_temps', nom: 'Temps', tipus: 'numero', unitat: 'min' },
      { id: 'col_acabat', nom: 'Acabat', tipus: 'numero', unitat: '/5' }
    ]
  },
  {
    id: 'temps',
    label: 'Seguiment en el temps',
    columns: [
      { id: 'col_data', nom: 'Data', tipus: 'data', unitat: '' },
      { id: 'col_nota', nom: 'Estat / Nota', tipus: 'text', unitat: '' },
      { id: 'col_mesura', nom: 'Mesura', tipus: 'numero', unitat: '' },
      { id: 'col_puntuacio', nom: 'Valoració', tipus: 'numero', unitat: '/10' }
    ]
  }
];

export function parseNumericCell(val) {
  return parseDecimal(val, null);
}

export function formatNumDisplay(num) {
  if (num === null || num === undefined || isNaN(num)) return '-';
  return Number.isInteger(num)
    ? String(num)
    : num.toFixed(2).replace(/\.?0+$/, '').replace('.', ',');
}

/**
 * Gràfica SVG reutilitzable (tant per la vista interactiva com per l'informe PDF)
 */
export function TestingChartSVG({
  columns = [],
  rows = [],
  chartType = 'line',
  xColId = '',
  yColIds = [],
  isDark = false,
  printable = false
}) {
  const [hovered, setHovered] = useState(null);

  const xCol = columns.find(c => c.id === xColId) || columns[0];
  const activeYCols = columns.filter(c => yColIds.includes(c.id) && c.tipus === 'numero');

  if (!xCol || activeYCols.length === 0 || rows.length === 0) {
    return null;
  }

  const width = 760;
  const height = 310;
  const pad = { top: 24, right: 28, bottom: 54, left: 56 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  // Preparar punts vàlids
  const isXNumeric = chartType === 'scatter' && xCol.tipus === 'numero';
  const preparedRows = rows.map((row, idx) => {
    const rawX = row.valors?.[xCol.id] ?? '';
    const numX = isXNumeric ? parseNumericCell(rawX) : idx;
    const labelX = String(rawX || `#${idx + 1}`);
    return { row, idx, rawX, numX, labelX };
  }).filter(r => !isXNumeric || r.numX !== null);

  if (preparedRows.length === 0) return null;

  // Si és dispersió numèrica, ordenem per X per visualització neta
  const sortedRows = isXNumeric
    ? [...preparedRows].sort((a, b) => a.numX - b.numX)
    : preparedRows;

  // Escala Y global
  let minY = Infinity;
  let maxY = -Infinity;
  sortedRows.forEach(r => {
    activeYCols.forEach(yc => {
      const v = parseNumericCell(r.row.valors?.[yc.id]);
      if (v !== null) {
        if (v < minY) minY = v;
        if (v > maxY) maxY = v;
      }
    });
  });

  if (!isFinite(minY) || !isFinite(maxY)) return null;
  if (chartType === 'bar' && minY > 0) minY = 0;
  if (minY === maxY) {
    minY = minY === 0 ? 0 : minY * 0.8;
    maxY = maxY === 0 ? 10 : maxY * 1.2;
  } else {
    const margin = (maxY - minY) * 0.1;
    minY = chartType === 'bar' && minY >= 0 ? 0 : minY - margin;
    maxY = maxY + margin;
  }

  // Escala X
  let minX = 0;
  let maxX = Math.max(1, sortedRows.length - 1);
  if (isXNumeric) {
    const xs = sortedRows.map(r => r.numX);
    minX = Math.min(...xs);
    maxX = Math.max(...xs);
    if (minX === maxX) {
      minX -= 1;
      maxX += 1;
    }
  }

  const getX = (item, i) => {
    if (chartType === 'bar') {
      const step = plotW / sortedRows.length;
      return pad.left + step * i + step / 2;
    }
    if (isXNumeric) {
      return pad.left + ((item.numX - minX) / (maxX - minX)) * plotW;
    }
    if (sortedRows.length === 1) return pad.left + plotW / 2;
    return pad.left + (i / (sortedRows.length - 1)) * plotW;
  };

  const getY = (val) => {
    return pad.top + plotH - ((val - minY) / (maxY - minY)) * plotH;
  };

  const yTicks = 5;
  const gridColor = printable ? '#e5e7eb' : (isDark ? '#334155' : '#e7e5e4');
  const axisTextColor = printable ? '#475569' : (isDark ? '#94a3b8' : '#78716c');

  // Color estable per columna (coincident sempre amb els botons selectors de sèries Y)
  const allNumericCols = columns.filter(c => c.tipus === 'numero');
  const getSeriesColor = (colId) => {
    const idx = allNumericCols.findIndex(c => c.id === colId);
    return SERIES_COLORS[(idx >= 0 ? idx : 0) % SERIES_COLORS.length];
  };

  // Evitar solapament d'etiquetes X quan hi ha moltes files
  const maxXLabels = 8;
  const xLabelStep = Math.max(1, Math.ceil(sortedRows.length / maxXLabels));

  return (
    <div className="space-y-3">
      {/* Llegenda */}
      <div className="flex flex-wrap items-center gap-4 text-xs">
        {activeYCols.map((yc) => (
          <div key={yc.id} className="flex items-center gap-1.5 font-semibold">
            <span
              className="w-3 h-3 rounded-sm inline-block shrink-0"
              style={{ backgroundColor: getSeriesColor(yc.id) }}
            />
            <span>
              {yc.nom}{yc.unitat ? ` (${yc.unitat})` : ''}
            </span>
          </div>
        ))}
        <span className="text-[11px] font-mono opacity-60 ml-auto">
          Eix X: {xCol.nom}{xCol.unitat ? ` (${xCol.unitat})` : ''}
        </span>
      </div>

      {/* Contenidor SVG */}
      <div className="relative w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto min-w-[460px] select-none"
          role="img"
          aria-label="Gràfica de resultats de la prova"
        >
          {/* Línies de graella horitzontals + etiquetes Y */}
          {Array.from({ length: yTicks + 1 }).map((_, idx) => {
            const frac = idx / yTicks;
            const yVal = minY + frac * (maxY - minY);
            const yPos = getY(yVal);
            return (
              <g key={idx}>
                <line
                  x1={pad.left}
                  y1={yPos}
                  x2={width - pad.right}
                  y2={yPos}
                  stroke={gridColor}
                  strokeDasharray={idx === 0 ? undefined : '3 3'}
                  strokeWidth={idx === 0 ? 1.2 : 1}
                />
                <text
                  x={pad.left - 8}
                  y={yPos + 4}
                  textAnchor="end"
                  fontSize="10"
                  fontFamily="monospace"
                  fill={axisTextColor}
                >
                  {formatNumDisplay(yVal)}
                </text>
              </g>
            );
          })}

          {/* Eix Y vertical */}
          <line
            x1={pad.left}
            y1={pad.top}
            x2={pad.left}
            y2={pad.top + plotH}
            stroke={gridColor}
            strokeWidth={1.2}
          />

          {/* Etiquetes Eix X */}
          {sortedRows.map((item, i) => {
            if (i % xLabelStep !== 0 && i !== sortedRows.length - 1) return null;
            const xPos = getX(item, i);
            const shortLabel = item.labelX.length > 14 ? `${item.labelX.slice(0, 12)}…` : item.labelX;
            return (
              <g key={item.row.id || i}>
                <line
                  x1={xPos}
                  y1={pad.top + plotH}
                  x2={xPos}
                  y2={pad.top + plotH + 5}
                  stroke={gridColor}
                />
                <text
                  x={xPos}
                  y={pad.top + plotH + 18}
                  textAnchor="middle"
                  fontSize="10"
                  fontFamily="monospace"
                  fill={axisTextColor}
                >
                  {shortLabel}
                </text>
              </g>
            );
          })}

          {/* Sèries: Barres */}
          {chartType === 'bar' && (() => {
            const groupW = (plotW / sortedRows.length) * 0.72;
            const barW = Math.max(6, Math.min(36, groupW / activeYCols.length - 2));
            const totalBarsW = barW * activeYCols.length + (activeYCols.length - 1) * 2;
            const zeroY = getY(Math.max(minY, Math.min(maxY, 0)));

            return sortedRows.map((item, i) => {
              const centerX = getX(item, i);
              const startX = centerX - totalBarsW / 2;
              return activeYCols.map((yc, sIdx) => {
                const v = parseNumericCell(item.row.valors?.[yc.id]);
                if (v === null) return null;
                const yValPos = getY(v);
                const rectY = Math.min(yValPos, zeroY);
                const rectH = Math.max(2, Math.abs(zeroY - yValPos));
                const rectX = startX + sIdx * (barW + 2);
                const color = getSeriesColor(yc.id);

                return (
                  <rect
                    key={`${item.row.id}-${yc.id}`}
                    x={rectX}
                    y={rectY}
                    width={barW}
                    height={rectH}
                    rx={3}
                    fill={color}
                    opacity={hovered && hovered.key !== `${item.row.id}-${yc.id}` ? 0.55 : 0.9}
                    className="transition-opacity cursor-pointer"
                    onMouseEnter={() => !printable && setHovered({
                      key: `${item.row.id}-${yc.id}`,
                      x: rectX + barW / 2,
                      y: rectY,
                      xLabel: item.labelX,
                      series: yc.nom,
                      value: `${formatNumDisplay(v)}${yc.unitat ? ` ${yc.unitat}` : ''}`,
                      color
                    })}
                    onMouseLeave={() => !printable && setHovered(null)}
                  />
                );
              });
            });
          })()}

          {/* Sèries: Línies i/o Dispersió */}
          {(chartType === 'line' || chartType === 'scatter') && activeYCols.map((yc) => {
            const color = getSeriesColor(yc.id);
            const pts = sortedRows
              .map((item, i) => {
                const v = parseNumericCell(item.row.valors?.[yc.id]);
                if (v === null) return null;
                return {
                  key: `${item.row.id}-${yc.id}`,
                  cx: getX(item, i),
                  cy: getY(v),
                  val: v,
                  xLabel: item.labelX
                };
              })
              .filter(Boolean);

            const pathD = pts.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.cx.toFixed(1)} ${p.cy.toFixed(1)}`).join(' ');

            return (
              <g key={yc.id}>
                {chartType === 'line' && pts.length > 1 && (
                  <path
                    d={pathD}
                    fill="none"
                    stroke={color}
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
                {pts.map((p) => (
                  <circle
                    key={p.key}
                    cx={p.cx}
                    cy={p.cy}
                    r={hovered?.key === p.key ? 6.5 : 4.5}
                    fill={color}
                    stroke={printable ? '#ffffff' : (isDark ? '#0f172a' : '#ffffff')}
                    strokeWidth={2}
                    className="cursor-pointer transition-all"
                    onMouseEnter={() => !printable && setHovered({
                      key: p.key,
                      x: p.cx,
                      y: p.cy,
                      xLabel: p.xLabel,
                      series: yc.nom,
                      value: `${formatNumDisplay(p.val)}${yc.unitat ? ` ${yc.unitat}` : ''}`,
                      color
                    })}
                    onMouseLeave={() => !printable && setHovered(null)}
                  />
                ))}
              </g>
            );
          })}

          {/* Tooltip SVG */}
          {hovered && !printable && (() => {
            const boxW = 165;
            const boxH = 44;
            const tx = Math.min(Math.max(pad.left, hovered.x - boxW / 2), width - pad.right - boxW);
            const ty = Math.max(6, hovered.y - boxH - 10);
            return (
              <g className="pointer-events-none">
                <rect
                  x={tx}
                  y={ty}
                  width={boxW}
                  height={boxH}
                  rx={8}
                  fill={isDark ? '#1e293b' : '#1c1917'}
                  opacity={0.95}
                />
                <text x={tx + 10} y={ty + 16} fontSize="10" fill="#cbd5e1" fontFamily="monospace">
                  {hovered.xLabel.slice(0, 22)}
                </text>
                <text x={tx + 10} y={ty + 33} fontSize="11.5" fontWeight="bold" fill="#ffffff" fontFamily="sans-serif">
                  {hovered.series}: {hovered.value}
                </text>
              </g>
            );
          })()}
        </svg>
      </div>
    </div>
  );
}

export default function TestingDataSection({
  columns = [],
  rows = [],
  chartConfig = {},
  onChangeData,
  isDark = false,
  provaCodi = 'TST'
}) {
  const [newColNom, setNewColNom] = useState('');
  const [newColTipus, setNewColTipus] = useState('numero');
  const [newColUnitat, setNewColUnitat] = useState('');
  const [showColManager, setShowColManager] = useState(false);

  const numericCols = useMemo(() => columns.filter(c => c.tipus === 'numero'), [columns]);

  // Configuració efectiva de la gràfica
  const chartType = chartConfig?.type || 'line';
  const effectiveXColId = (chartConfig?.xColId && columns.some(c => c.id === chartConfig.xColId))
    ? chartConfig.xColId
    : (columns[0]?.id || '');

  const effectiveYColIds = useMemo(() => {
    const validSaved = (chartConfig?.yColIds || []).filter(id => numericCols.some(c => c.id === id));
    if (validSaved.length > 0) return validSaved;
    return numericCols.length > 0 ? [numericCols[0].id] : [];
  }, [chartConfig?.yColIds, numericCols]);

  const updateChartConfig = (patch) => {
    onChangeData({
      taulaColumnes: columns,
      taulaFiles: rows,
      graficaConfig: {
        type: chartType,
        xColId: effectiveXColId,
        yColIds: effectiveYColIds,
        ...patch
      }
    });
  };

  // Aplicar plantilla predefinida
  const handleApplyPreset = (preset) => {
    if (columns.length > 0 && !window.confirm('Ja tens columnes definides. Vols substituir-les per aquesta plantilla?')) {
      return;
    }
    const firstNum = preset.columns.find(c => c.tipus === 'numero');
    onChangeData({
      taulaColumnes: preset.columns.map(c => ({ ...c })),
      taulaFiles: rows.length > 0 ? rows : [],
      graficaConfig: {
        type: preset.id === 'temps' ? 'line' : 'bar',
        xColId: preset.columns[0].id,
        yColIds: firstNum ? [firstNum.id] : []
      }
    });
  };

  // Afegir columna personalitzada
  const handleAddColumn = (e) => {
    e.preventDefault();
    if (!newColNom.trim()) return;
    const newCol = {
      id: `col_${Date.now()}`,
      nom: newColNom.trim(),
      tipus: newColTipus,
      unitat: newColUnitat.trim()
    };
    const nextCols = [...columns, newCol];
    const nextYIds = (effectiveYColIds.length === 0 && newCol.tipus === 'numero')
      ? [newCol.id]
      : effectiveYColIds;

    onChangeData({
      taulaColumnes: nextCols,
      taulaFiles: rows,
      graficaConfig: {
        type: chartType,
        xColId: effectiveXColId || newCol.id,
        yColIds: nextYIds
      }
    });
    setNewColNom('');
    setNewColUnitat('');
  };

  const handleDeleteColumn = (colId) => {
    if (!window.confirm('Vols eliminar aquesta columna i les seves dades?')) return;
    const nextCols = columns.filter(c => c.id !== colId);
    const nextRows = rows.map(r => {
      const nextValors = { ...(r.valors || {}) };
      delete nextValors[colId];
      return { ...r, valors: nextValors };
    });
    onChangeData({
      taulaColumnes: nextCols,
      taulaFiles: nextRows,
      graficaConfig: {
        type: chartType,
        xColId: effectiveXColId === colId ? (nextCols[0]?.id || '') : effectiveXColId,
        yColIds: effectiveYColIds.filter(id => id !== colId)
      }
    });
  };

  // Gestió de files
  const handleAddRow = () => {
    const valors = {};
    columns.forEach((col, idx) => {
      if (col.tipus === 'data') {
        valors[col.id] = getTodayISO();
      } else if (idx === 0 && col.tipus === 'text') {
        valors[col.id] = `Mostra ${rows.length + 1}`;
      } else {
        valors[col.id] = '';
      }
    });
    onChangeData({
      taulaColumnes: columns,
      taulaFiles: [...rows, { id: `row_${Date.now()}`, valors }],
      graficaConfig: { type: chartType, xColId: effectiveXColId, yColIds: effectiveYColIds }
    });
  };

  const handleDuplicateRow = (row) => {
    const copy = {
      id: `row_${Date.now()}`,
      valors: { ...(row.valors || {}) }
    };
    onChangeData({
      taulaColumnes: columns,
      taulaFiles: [...rows, copy],
      graficaConfig: { type: chartType, xColId: effectiveXColId, yColIds: effectiveYColIds }
    });
  };

  const handleDeleteRow = (rowId) => {
    onChangeData({
      taulaColumnes: columns,
      taulaFiles: rows.filter(r => r.id !== rowId),
      graficaConfig: { type: chartType, xColId: effectiveXColId, yColIds: effectiveYColIds }
    });
  };

  const handleCellChange = (rowId, colId, value) => {
    const nextRows = rows.map(r =>
      r.id === rowId
        ? { ...r, valors: { ...(r.valors || {}), [colId]: value } }
        : r
    );
    onChangeData({
      taulaColumnes: columns,
      taulaFiles: nextRows,
      graficaConfig: { type: chartType, xColId: effectiveXColId, yColIds: effectiveYColIds }
    });
  };

  // Estadístiques per columna numèrica
  const colStats = useMemo(() => {
    const map = {};
    columns.forEach(col => {
      if (col.tipus !== 'numero') return;
      const vals = rows.map(r => parseNumericCell(r.valors?.[col.id])).filter(v => v !== null);
      if (vals.length === 0) return;
      const min = Math.min(...vals);
      const max = Math.max(...vals);
      const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
      map[col.id] = { min, max, avg, count: vals.length };
    });
    return map;
  }, [columns, rows]);

  // Exportar CSV
  const handleExportCSV = () => {
    if (columns.length === 0) return;
    const headers = columns.map(c => `"${(c.nom + (c.unitat ? ` (${c.unitat})` : '')).replace(/"/g, '""')}"`).join(';');
    const body = rows.map(r =>
      columns.map(c => `"${String(r.valors?.[c.id] ?? '').replace(/"/g, '""')}"`).join(';')
    ).join('\n');
    const blob = new Blob(['\uFEFF' + headers + '\n' + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${provaCodi || 'testing'}_dades.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const toggleYSeries = (colId) => {
    const exists = effectiveYColIds.includes(colId);
    if (exists && effectiveYColIds.length === 1) return; // mantenir com a mínim 1 sèrie
    const next = exists
      ? effectiveYColIds.filter(id => id !== colId)
      : [...effectiveYColIds, colId];
    updateChartConfig({ yColIds: next });
  };

  const cardBg = isDark
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-stone-200 text-stone-800';
  const subCardBg = isDark
    ? 'bg-slate-950/60 border-slate-800'
    : 'bg-stone-50/80 border-stone-200';
  const inputCls = isDark
    ? 'bg-slate-950 border-slate-700 text-slate-100 placeholder:text-slate-500 focus:border-amber-500'
    : 'bg-white border-stone-300 text-stone-900 placeholder:text-stone-400 focus:border-amber-600';

  return (
    <section className={`p-6 rounded-2xl border space-y-5 shadow-2xs ${cardBg}`}>
      {/* Capçalera de la secció */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3 border-current/10">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-teal-500/15 text-teal-600 dark:text-teal-400 flex items-center justify-center">
            <Table2 className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-serif text-lg font-bold">4. Taula de Dades i Gràfiques</h2>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
              Defineix les teves pròpies columnes de mesura, registra valors i visualitza tendències automàticament.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {columns.length > 0 && (
            <>
              <button
                type="button"
                onClick={() => setShowColManager(!showColManager)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                  showColManager
                    ? 'bg-teal-600 text-white border-teal-600'
                    : (isDark ? 'border-slate-700 hover:bg-slate-800 text-slate-300' : 'border-stone-300 hover:bg-stone-100 text-stone-700')
                }`}
              >
                <Settings2 className="w-3.5 h-3.5" />
                <span>Columnes ({columns.length})</span>
              </button>

              {rows.length > 0 && (
                <button
                  type="button"
                  onClick={handleExportCSV}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                    isDark ? 'border-slate-700 hover:bg-slate-800 text-slate-300' : 'border-stone-300 hover:bg-stone-100 text-stone-700'
                  }`}
                  title="Descarregar taula en format CSV per a Excel"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>CSV</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleAddRow}
                className="px-3.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Afegir fila</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Si encara no hi ha columnes: plantilles ràpides */}
      {columns.length === 0 && (
        <div className={`p-5 rounded-xl border space-y-4 ${subCardBg}`}>
          <div className="space-y-1">
            <h3 className="text-sm font-bold flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-teal-500" />
              <span>Tria una plantilla ràpida o crea les teves columnes des de zero</span>
            </h3>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
              Sempre podràs afegir, reanomenar o esborrar qualsevol columna més endavant.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {COLUMN_PRESETS.map(preset => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleApplyPreset(preset)}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer space-y-1.5 ${
                  isDark
                    ? 'bg-slate-900 border-slate-700 hover:border-teal-500'
                    : 'bg-white border-stone-200 hover:border-teal-500 shadow-2xs'
                }`}
              >
                <span className="block text-xs font-bold text-teal-600 dark:text-teal-400">{preset.label}</span>
                <span className="block text-[11px] opacity-70 font-mono">
                  {preset.columns.map(c => c.nom).join(' · ')}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Gestor per afegir / eliminar columnes */}
      {(columns.length === 0 || showColManager) && (
        <div className={`p-4 rounded-xl border space-y-3 ${subCardBg}`}>
          <form onSubmit={handleAddColumn} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
            <div className="sm:col-span-4">
              <label className="block text-[10px] font-bold uppercase tracking-wider opacity-70 mb-1">
                Nom de la columna *
              </label>
              <input
                type="text"
                value={newColNom}
                onChange={(e) => setNewColNom(e.target.value)}
                placeholder="Ex: Temperatura, Potència, Pes, Data..."
                className={`w-full px-3 py-1.5 rounded-lg border text-xs outline-none ${inputCls}`}
              />
            </div>
            <div className="sm:col-span-3">
              <label className="block text-[10px] font-bold uppercase tracking-wider opacity-70 mb-1">
                Tipus de dada
              </label>
              <select
                value={newColTipus}
                onChange={(e) => setNewColTipus(e.target.value)}
                className={`w-full px-3 py-1.5 rounded-lg border text-xs font-semibold outline-none cursor-pointer ${inputCls}`}
              >
                <option value="numero">Número (graficable)</option>
                <option value="text">Text / Etiqueta</option>
                <option value="data">Data</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[10px] font-bold uppercase tracking-wider opacity-70 mb-1">
                Unitat (opc.)
              </label>
              <input
                type="text"
                value={newColUnitat}
                onChange={(e) => setNewColUnitat(e.target.value)}
                placeholder="%, mm, °C..."
                className={`w-full px-3 py-1.5 rounded-lg border text-xs font-mono outline-none ${inputCls}`}
              />
            </div>
            <div className="sm:col-span-3">
              <button
                type="submit"
                disabled={!newColNom.trim()}
                className="w-full px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Afegir columna</span>
              </button>
            </div>
          </form>

          {columns.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-2 border-t border-current/10">
              {columns.map(col => (
                <span
                  key={col.id}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs ${
                    isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-stone-200'
                  }`}
                >
                  <span className="font-semibold">{col.nom}</span>
                  {col.unitat && <span className="font-mono text-[10px] opacity-60">({col.unitat})</span>}
                  <span className="text-[10px] font-mono uppercase opacity-50">· {col.tipus}</span>
                  <button
                    type="button"
                    onClick={() => handleDeleteColumn(col.id)}
                    className="text-rose-500 hover:text-rose-400 cursor-pointer ml-1"
                    title="Eliminar columna"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Taula editable de dades */}
      {columns.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-current/15">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className={isDark ? 'bg-slate-800/80 text-slate-300' : 'bg-stone-100 text-stone-700'}>
                <th className="p-2.5 font-mono text-[10px] uppercase w-10 text-center">#</th>
                {columns.map(col => (
                  <th key={col.id} className="p-2.5 font-bold whitespace-nowrap">
                    <span>{col.nom}</span>
                    {col.unitat && <span className="ml-1 font-mono text-[10px] opacity-65">({col.unitat})</span>}
                  </th>
                ))}
                <th className="p-2.5 text-right w-20">Accions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-current/10">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length + 2} className="p-6 text-center italic opacity-55">
                    Sense files de dades. Fes clic a «+ Afegir fila» per començar a registrar mesures.
                  </td>
                </tr>
              ) : (
                rows.map((row, rIdx) => (
                  <tr key={row.id} className={isDark ? 'hover:bg-slate-800/30' : 'hover:bg-stone-50'}>
                    <td className="p-2 text-center font-mono text-[11px] opacity-50">{rIdx + 1}</td>
                    {columns.map(col => (
                      <td key={col.id} className="p-1.5 min-w-[110px]">
                        {col.tipus === 'numero' ? (
                          <DecimalInput
                            value={row.valors?.[col.id] ?? ''}
                            onChange={(e) => handleCellChange(row.id, col.id, e.target.value)}
                            placeholder="0"
                            step={0.1}
                            className={`w-full px-2.5 py-1.5 rounded-lg border text-xs outline-none font-mono text-right ${inputCls}`}
                          />
                        ) : (
                          <input
                            type={col.tipus === 'data' ? 'date' : 'text'}
                            value={row.valors?.[col.id] ?? ''}
                            onChange={(e) => handleCellChange(row.id, col.id, e.target.value)}
                            placeholder="..."
                            className={`w-full px-2.5 py-1.5 rounded-lg border text-xs outline-none ${inputCls}`}
                          />
                        )}
                      </td>
                    ))}
                    <td className="p-2 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleDuplicateRow(row)}
                        className="p-1 rounded hover:bg-current/10 opacity-70 hover:opacity-100 cursor-pointer"
                        title="Duplicar fila"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteRow(row.id)}
                        className="p-1 rounded text-rose-500 hover:bg-rose-500/10 cursor-pointer ml-1"
                        title="Eliminar fila"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>

            {/* Fila de resum estadístic per a columnes numèriques */}
            {rows.length > 0 && Object.keys(colStats).length > 0 && (
              <tfoot>
                <tr className={`border-t-2 border-current/15 font-mono text-[10px] ${
                  isDark ? 'bg-slate-950/70 text-slate-300' : 'bg-stone-50 text-stone-600'
                }`}>
                  <td className="p-2 text-center font-bold uppercase opacity-70">Σ</td>
                  {columns.map(col => {
                    const st = colStats[col.id];
                    if (!st) return <td key={col.id} className="p-2 opacity-30">—</td>;
                    return (
                      <td key={col.id} className="p-2 text-right leading-tight">
                        <div>Mitj: <strong className="text-teal-600 dark:text-teal-400">{formatNumDisplay(st.avg)}</strong></div>
                        <div className="opacity-70">Mín {formatNumDisplay(st.min)} · Màx {formatNumDisplay(st.max)}</div>
                      </td>
                    );
                  })}
                  <td />
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      )}

      {/* Botó inferior ràpid per afegir una nova línia sense haver de pujar */}
      {columns.length > 0 && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleAddRow}
            className="w-full sm:w-auto px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-2xs transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Afegir línia</span>
          </button>
        </div>
      )}

      {/* BLOC DE GRÀFIQUES AUTOMÀTIQUES */}
      {numericCols.length > 0 && rows.length >= 2 && (
        <div className={`p-5 rounded-2xl border space-y-4 ${subCardBg}`}>
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b pb-3 border-current/10">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-amber-500" />
              <h3 className="font-serif text-base font-bold">Visualització Gràfica de Resultats</h3>
            </div>

            {/* Controls de la gràfica */}
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {/* Tipus de gràfica */}
              <div className={`inline-flex rounded-xl border p-0.5 ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-stone-300'}`}>
                {[
                  { id: 'line', label: 'Línies', Icon: TrendingUp },
                  { id: 'bar', label: 'Barres', Icon: BarChart3 },
                  { id: 'scatter', label: 'Dispersió', Icon: ScatterChart }
                ].map(({ id, label, Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => updateChartConfig({ type: id })}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition-colors ${
                      chartType === id
                        ? 'bg-amber-600 text-white'
                        : 'opacity-70 hover:opacity-100'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>

              {/* Selector Eix X */}
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-mono opacity-70">Eix X:</span>
                <select
                  value={effectiveXColId}
                  onChange={(e) => updateChartConfig({ xColId: e.target.value })}
                  className={`px-2.5 py-1 rounded-lg border text-xs font-semibold outline-none cursor-pointer ${inputCls}`}
                >
                  {columns.map(c => (
                    <option key={c.id} value={c.id}>{c.nom}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Selector de sèries Y (multi-selecció) */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-[11px] font-mono opacity-70">Sèries Eix Y:</span>
            {numericCols.map((col, idx) => {
              const active = effectiveYColIds.includes(col.id);
              const color = SERIES_COLORS[idx % SERIES_COLORS.length];
              return (
                <button
                  key={col.id}
                  type="button"
                  onClick={() => toggleYSeries(col.id)}
                  className={`px-2.5 py-1 rounded-full border text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer transition-all ${
                    active
                      ? 'text-white border-transparent shadow-2xs'
                      : (isDark ? 'bg-slate-900 border-slate-700 text-slate-400' : 'bg-white border-stone-300 text-stone-600')
                  }`}
                  style={active ? { backgroundColor: color } : undefined}
                >
                  {active && <Check className="w-3 h-3" />}
                  <span>{col.nom}{col.unitat ? ` (${col.unitat})` : ''}</span>
                </button>
              );
            })}
          </div>

          <TestingChartSVG
            columns={columns}
            rows={rows}
            chartType={chartType}
            xColId={effectiveXColId}
            yColIds={effectiveYColIds}
            isDark={isDark}
          />
        </div>
      )}
    </section>
  );
}
