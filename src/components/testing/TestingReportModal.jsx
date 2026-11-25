import React, { useRef } from 'react';
import { createPortal } from 'react-dom';
import { X, Printer, FlaskConical, CheckCircle2, Circle, Sparkles } from 'lucide-react';
import { TESTING_ESTATS, TESTING_VEREDICTES } from './testingConstants';
import { TestingChartSVG, parseNumericCell, formatNumDisplay } from './TestingDataSection';
import { resolveMediaUrl } from '../../utils/mediaUtils';

export default function TestingReportModal({ prova, onClose }) {
  const printAreaRef = useRef(null);

  if (!prova || typeof document === 'undefined') return null;

  const est = TESTING_ESTATS.find(e => e.id === prova.estat) || TESTING_ESTATS[0];
  const ver = TESTING_VEREDICTES.find(v => v.id === prova.veredicte) || TESTING_VEREDICTES[0];

  const passos = Array.isArray(prova.passos) ? prova.passos : [];
  const iteracions = Array.isArray(prova.iteracions) ? prova.iteracions : [];
  const imatges = Array.isArray(prova.imatges) ? prova.imatges : [];
  const columns = Array.isArray(prova.taulaColumnes) ? prova.taulaColumnes : [];
  const rows = Array.isArray(prova.taulaFiles) ? prova.taulaFiles : [];
  const chartConfig = prova.graficaConfig || {};

  const numericCols = columns.filter(c => c.tipus === 'numero');
  const effectiveXColId = (chartConfig.xColId && columns.some(c => c.id === chartConfig.xColId))
    ? chartConfig.xColId
    : (columns[0]?.id || '');
  const effectiveYColIds = (chartConfig.yColIds || []).filter(id => numericCols.some(c => c.id === id));
  const chartYIds = effectiveYColIds.length > 0 ? effectiveYColIds : (numericCols[0] ? [numericCols[0].id] : []);
  const hasChart = numericCols.length > 0 && rows.length >= 2 && chartYIds.length > 0;

  const resolveImg = (url) => {
    if (!url) return '';
    if (url.startsWith('data:') || url.startsWith('http://') || url.startsWith('https://')) return url;
    return resolveMediaUrl(url);
  };

  // Estadístiques de la taula
  const colStats = {};
  columns.forEach(col => {
    if (col.tipus !== 'numero') return;
    const vals = rows.map(r => parseNumericCell(r.valors?.[col.id])).filter(v => v !== null);
    if (vals.length === 0) return;
    colStats[col.id] = {
      min: Math.min(...vals),
      max: Math.max(...vals),
      avg: vals.reduce((a, b) => a + b, 0) / vals.length
    };
  });

  const handlePrint = () => {
    const contentHtml = printAreaRef.current?.innerHTML || '';
    const win = window.open('', '_blank', 'width=960,height=1100');
    if (!win) {
      window.print();
      return;
    }

    const styles = Array.from(document.querySelectorAll('link[rel="stylesheet"], style'))
      .map(el => el.outerHTML)
      .join('\n');

    win.document.open();
    win.document.write(`
      <!DOCTYPE html>
      <html lang="ca">
        <head>
          <meta charset="UTF-8" />
          <title>${prova.codi || 'Testing'} — ${prova.titol || 'Fitxa de Prova'}</title>
          ${styles}
          <style>
            @page { size: A4; margin: 14mm; }
            body { background: #ffffff !important; color: #1c1917 !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            .avoid-break { break-inside: avoid; page-break-inside: avoid; }
          </style>
        </head>
        <body class="bg-white text-stone-900 p-4">
          ${contentHtml}
        </body>
      </html>
    `);
    win.document.close();
    win.focus();
    setTimeout(() => {
      win.print();
    }, 450);
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[1100] bg-black/80 backdrop-blur-xs overflow-y-auto p-2 sm:p-6 flex flex-col items-center justify-start"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl bg-white text-stone-900 rounded-2xl shadow-2xl overflow-hidden my-auto flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Barra d'accions superior (no s'imprimeix) */}
        <div className="px-5 py-3.5 bg-stone-900 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <FlaskConical className="w-4 h-4 text-amber-400" />
            <span>Vista prèvia d'informe · {prova.codi}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir / Desar PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/15 text-white cursor-pointer"
              title="Tancar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Àrea imprimible A4 */}
        <div ref={printAreaRef} className="p-6 sm:p-10 space-y-7 bg-white text-stone-900 text-sm">
          {/* Capçalera editorial */}
          <div className="flex items-start justify-between gap-4 border-b-2 border-stone-800 pb-4">
            <div>
              <div className="text-[10px] font-mono uppercase tracking-widest text-stone-500 font-bold">
                <span className="notranslate" translate="no">Mínim Món</span> · Laboratori de Proves (Testing)
              </div>
              <h1 className="font-serif text-2xl font-bold text-stone-900 mt-1">
                {prova.titol || 'Prova sense títol'}
              </h1>
              {(prova.arees || []).length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {prova.arees.map(a => (
                    <span key={a} className="px-2 py-0.5 rounded bg-stone-100 border border-stone-300 text-[11px] font-semibold text-stone-700">
                      {a}
                    </span>
                  ))}
                </div>
              )}
            </div>
            <div className="text-right shrink-0 space-y-1">
              <div className="font-mono text-base font-bold px-3 py-1 rounded-lg bg-stone-100 border border-stone-300">
                {prova.codi}
              </div>
              <div className="text-[11px] font-mono text-stone-600">
                Estat: <strong>{est.label}</strong>
              </div>
              <div className="text-[11px] font-mono text-stone-600">
                Inici: {prova.dataInici || '—'} {prova.dataFi ? `· Fi: ${prova.dataFi}` : ''}
              </div>
            </div>
          </div>

          {/* 1. Objectiu i Materials */}
          <div className="space-y-2 avoid-break">
            <h2 className="font-serif text-base font-bold uppercase tracking-wide text-stone-800 border-b border-stone-200 pb-1">
              1. Objectiu i Context
            </h2>
            {prova.materials && (
              <p className="text-xs text-stone-700">
                <strong>Materials / Equips:</strong> {prova.materials}
              </p>
            )}
            {prova.objectiu && (
              <p className="text-xs leading-relaxed text-stone-800 whitespace-pre-line">
                {prova.objectiu}
              </p>
            )}
          </div>

          {/* 2. Protocol / Passos */}
          {passos.length > 0 && (
            <div className="space-y-2 avoid-break">
              <h2 className="font-serif text-base font-bold uppercase tracking-wide text-stone-800 border-b border-stone-200 pb-1">
                2. Protocol i Passos ({passos.filter(p => p.completat).length}/{passos.length})
              </h2>
              <ol className="space-y-1.5 text-xs">
                {passos.map((pas, idx) => (
                  <li key={pas.id} className="flex items-start gap-2">
                    {pas.completat
                      ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
                      : <Circle className="w-3.5 h-3.5 text-stone-400 mt-0.5 shrink-0" />
                    }
                    <div>
                      <span className="font-semibold">{idx + 1}. {pas.titol}</span>
                      {pas.detall && <p className="text-stone-600 mt-0.5">{pas.detall}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* 3. Taula de Dades i Gràfica */}
          {columns.length > 0 && rows.length > 0 && (
            <div className="space-y-4">
              <h2 className="font-serif text-base font-bold uppercase tracking-wide text-stone-800 border-b border-stone-200 pb-1">
                3. Registre de Dades i Gràfica
              </h2>
              <div className="overflow-x-auto avoid-break">
                <table className="w-full text-left text-[11px] border border-stone-300 border-collapse">
                  <thead>
                    <tr className="bg-stone-100 text-stone-800">
                      <th className="p-2 border border-stone-300 font-mono w-8 text-center">#</th>
                      {columns.map(col => (
                        <th key={col.id} className={`p-2 border border-stone-300 font-bold ${col.tipus === 'numero' ? 'text-right' : ''}`}>
                          {col.nom}{col.unitat ? ` (${col.unitat})` : ''}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r, i) => (
                      <tr key={r.id}>
                        <td className="p-1.5 border border-stone-300 text-center font-mono text-stone-500">{i + 1}</td>
                        {columns.map(col => (
                          <td key={col.id} className={`p-1.5 border border-stone-300 ${col.tipus === 'numero' ? 'text-right font-mono' : ''}`}>
                            {col.tipus === 'numero'
                              ? formatNumDisplay(parseNumericCell(r.valors?.[col.id]))
                              : (r.valors?.[col.id] ?? '')}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                  {Object.keys(colStats).length > 0 && (
                    <tfoot>
                      <tr className="bg-stone-50 font-mono text-[10px]">
                        <td className="p-1.5 border border-stone-300 text-center font-bold">Σ</td>
                        {columns.map(col => {
                          const st = colStats[col.id];
                          if (!st) return <td key={col.id} className="p-1.5 border border-stone-300">—</td>;
                          return (
                            <td key={col.id} className="p-1.5 border border-stone-300 text-right">
                              <div>Mitj: <strong>{formatNumDisplay(st.avg)}</strong></div>
                              <div className="text-stone-500">Mín {formatNumDisplay(st.min)} · Màx {formatNumDisplay(st.max)}</div>
                            </td>
                          );
                        })}
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>

              {hasChart && (
                <div className="p-4 rounded-xl border border-stone-200 bg-white avoid-break">
                  <TestingChartSVG
                    columns={columns}
                    rows={rows}
                    chartType={chartConfig.type || 'line'}
                    xColId={effectiveXColId}
                    yColIds={chartYIds}
                    isDark={false}
                    printable={true}
                  />
                </div>
              )}
            </div>
          )}

          {/* 4. Diari d'Iteracions */}
          {iteracions.length > 0 && (
            <div className="space-y-2">
              <h2 className="font-serif text-base font-bold uppercase tracking-wide text-stone-800 border-b border-stone-200 pb-1">
                4. Diari d'Iteracions i Observacions
              </h2>
              <div className="space-y-2">
                {iteracions.map(it => (
                  <div key={it.id} className="p-2.5 rounded-lg border border-stone-200 bg-stone-50/70 text-xs avoid-break">
                    <div className="flex items-center justify-between gap-2 font-semibold">
                      <span>{it.titol} {it.parametres ? `· [${it.parametres}]` : ''}</span>
                      <span className="font-mono text-[10px] text-stone-500">{it.data ? it.data.replace('T', ' ') : ''}</span>
                    </div>
                    {it.resultat && <p className="text-stone-700 mt-1 whitespace-pre-line">{it.resultat}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5. Galeria d'Imatges */}
          {imatges.length > 0 && (
            <div className="space-y-2">
              <h2 className="font-serif text-base font-bold uppercase tracking-wide text-stone-800 border-b border-stone-200 pb-1">
                5. Registre Fotogràfic
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {imatges.map(im => (
                  <figure key={im.id} className="border border-stone-200 rounded-lg overflow-hidden avoid-break">
                    <img src={resolveImg(im.url)} alt={im.etiqueta || ''} className="w-full h-36 object-cover" />
                    {(im.etiqueta || im.data) && (
                      <figcaption className="p-1.5 text-[10px] text-stone-700 bg-stone-50">
                        <div className="font-semibold">{im.etiqueta || 'Mostra'}</div>
                        {im.data && <div className="font-mono text-stone-500">{im.data}</div>}
                      </figcaption>
                    )}
                  </figure>
                ))}
              </div>
            </div>
          )}

          {/* 6. Conclusió Final i Estàndard Aprovat */}
          <div className="space-y-3 avoid-break">
            <div className="flex items-center justify-between border-b border-stone-200 pb-1">
              <h2 className="font-serif text-base font-bold uppercase tracking-wide text-stone-800">
                6. Conclusió Final i Estàndard
              </h2>
              <span className="text-xs font-mono font-bold uppercase px-2.5 py-0.5 rounded bg-stone-100 border border-stone-300">
                Veredicte: {ver.label}
              </span>
            </div>

            {prova.conclusio && (
              <p className="text-xs leading-relaxed text-stone-800 whitespace-pre-line">
                {prova.conclusio}
              </p>
            )}

            {prova.estandardAprovat && (
              <div className="p-4 rounded-xl border-2 border-emerald-600/40 bg-emerald-50/70 space-y-1">
                <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-800 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Paràmetres / Mode de Treball Aprovat</span>
                </div>
                <p className="text-xs font-medium text-emerald-950 whitespace-pre-line leading-relaxed">
                  {prova.estandardAprovat}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}
