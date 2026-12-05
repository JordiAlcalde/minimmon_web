import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Calculator, Download, Printer, ShieldCheck, AlertTriangle,
  Calendar, FileSpreadsheet, Save, CheckCircle2, Info, Euro
} from 'lucide-react';
import { db } from '../../firebase';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import DecimalInput from '../common/DecimalInput';
import { formatCurrency, formatDecimal, parseDecimal } from '../../utils/numberUtils';

const TRIMESTRES_META = [
  { id: '1T', label: '1r Trimestre (Gen–Mar)', mesos: [0, 1, 2], termini: '1 – 20 d\'abril' },
  { id: '2T', label: '2n Trimestre (Abr–Jun)', mesos: [3, 4, 5], termini: '1 – 20 de juliol' },
  { id: '3T', label: '3r Trimestre (Jul–Set)', mesos: [6, 7, 8], termini: '1 – 20 d\'octubre' },
  { id: '4T', label: '4t Trimestre (Oct–Des)', mesos: [9, 10, 11], termini: '1 – 30 de gener (+ Mod. 390)' }
];

const DEFAULT_SMI_ANUAL = 16576; // SMI anual orientatiu (editable cada exercici)

function getTrimestreFromDate(dateStr) {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;
  const m = d.getMonth();
  if (m <= 2) return '1T';
  if (m <= 5) return '2T';
  if (m <= 8) return '3T';
  return '4T';
}

export default function ResumFiscalTrimestral({
  factures = [],
  anysDisponibles = [],
  selectedAny,
  onChangeAny,
  isDark = false
}) {
  const [smiAnual, setSmiAnual] = useState(DEFAULT_SMI_ANUAL);
  const [despesesPerTrimestre, setDespesesPerTrimestre] = useState({
    '1T': { base: 0, iva: 0 },
    '2T': { base: 0, iva: 0 },
    '3T': { base: 0, iva: 0 },
    '4T': { base: 0, iva: 0 }
  });
  const [savingFiscal, setSavingFiscal] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const printRef = useRef(null);

  // Carregar configuració de despeses deduïbles i SMI de l'any des de Firestore
  useEffect(() => {
    const docRef = doc(db, 'vendes_configuracio', `fiscal_${selectedAny}`);
    const unsub = onSnapshot(docRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        if (data.smiAnual !== undefined) setSmiAnual(Number(data.smiAnual) || DEFAULT_SMI_ANUAL);
        if (data.despeses) {
          setDespesesPerTrimestre({
            '1T': { base: Number(data.despeses['1T']?.base || 0), iva: Number(data.despeses['1T']?.iva || 0) },
            '2T': { base: Number(data.despeses['2T']?.base || 0), iva: Number(data.despeses['2T']?.iva || 0) },
            '3T': { base: Number(data.despeses['3T']?.base || 0), iva: Number(data.despeses['3T']?.iva || 0) },
            '4T': { base: Number(data.despeses['4T']?.base || 0), iva: Number(data.despeses['4T']?.iva || 0) }
          });
        }
      } else {
        setDespesesPerTrimestre({
          '1T': { base: 0, iva: 0 },
          '2T': { base: 0, iva: 0 },
          '3T': { base: 0, iva: 0 },
          '4T': { base: 0, iva: 0 }
        });
      }
    }, (err) => {
      console.warn('Error carregant dades fiscals trimestrals:', err);
    });
    return () => unsub();
  }, [selectedAny]);

  const handleSaveFiscalData = async () => {
    setSavingFiscal(true);
    try {
      const cleanDespeses = {};
      ['1T', '2T', '3T', '4T'].forEach(t => {
        cleanDespeses[t] = {
          base: parseDecimal(despesesPerTrimestre[t]?.base, 0),
          iva: parseDecimal(despesesPerTrimestre[t]?.iva, 0)
        };
      });
      await setDoc(doc(db, 'vendes_configuracio', `fiscal_${selectedAny}`), {
        any: Number(selectedAny),
        smiAnual: parseDecimal(smiAnual, DEFAULT_SMI_ANUAL),
        despeses: cleanDespeses,
        updatedAt: new Date().toISOString()
      }, { merge: true });
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2500);
    } catch (err) {
      alert('Error desant les dades fiscals: ' + err.message);
    } finally {
      setSavingFiscal(false);
    }
  };

  // Factures de l'any seleccionat
  const facturesAny = useMemo(() => {
    return factures
      .filter(f => {
        if (!f.dataEmissio) return false;
        const d = new Date(f.dataEmissio);
        return !isNaN(d.getTime()) && d.getFullYear() === Number(selectedAny);
      })
      .sort((a, b) => String(a.dataEmissio || '').localeCompare(String(b.dataEmissio || '')));
  }, [factures, selectedAny]);

  // Càlculs per trimestre + totals anuals
  const resum = useMemo(() => {
    const perTrimestre = TRIMESTRES_META.map(meta => {
      const facs = facturesAny.filter(f => getTrimestreFromDate(f.dataEmissio) === meta.id);
      let baseIngressos = 0;
      let ivaRepercutit = 0;
      let totalFacturat = 0;
      let totalCobrat = 0;
      let totalPendent = 0;

      facs.forEach(f => {
        const b = Number(f.baseImposable || 0);
        const iv = Number(f.importIva || 0);
        const tot = Number(f.total || 0);
        baseIngressos += b;
        ivaRepercutit += iv;
        totalFacturat += tot;

        const isCobrada = f.estatCobrament === 'cobrada' || f.estatPagament === 'pagat';
        if (isCobrada) totalCobrat += tot;
        else totalPendent += tot;
      });

      const despBase = parseDecimal(despesesPerTrimestre[meta.id]?.base, 0);
      const despIva = parseDecimal(despesesPerTrimestre[meta.id]?.iva, 0);

      const resultat303 = ivaRepercutit - despIva; // >0 a ingressar, <0 a compensar
      const rendimentNet = baseIngressos - despBase;
      const quota130 = Math.max(0, rendimentNet * 0.20);

      return {
        ...meta,
        count: facs.length,
        factures: facs,
        baseIngressos,
        ivaRepercutit,
        totalFacturat,
        totalCobrat,
        totalPendent,
        despBase,
        despIva,
        resultat303,
        rendimentNet,
        quota130
      };
    });

    const totals = perTrimestre.reduce((acc, t) => ({
      count: acc.count + t.count,
      baseIngressos: acc.baseIngressos + t.baseIngressos,
      ivaRepercutit: acc.ivaRepercutit + t.ivaRepercutit,
      totalFacturat: acc.totalFacturat + t.totalFacturat,
      totalCobrat: acc.totalCobrat + t.totalCobrat,
      totalPendent: acc.totalPendent + t.totalPendent,
      despBase: acc.despBase + t.despBase,
      despIva: acc.despIva + t.despIva,
      resultat303: acc.resultat303 + t.resultat303,
      rendimentNet: acc.rendimentNet + t.rendimentNet,
      quota130: acc.quota130 + t.quota130
    }), {
      count: 0, baseIngressos: 0, ivaRepercutit: 0, totalFacturat: 0,
      totalCobrat: 0, totalPendent: 0, despBase: 0, despIva: 0,
      resultat303: 0, rendimentNet: 0, quota130: 0
    });

    const smiLimit = Math.max(1, parseDecimal(smiAnual, DEFAULT_SMI_ANUAL));
    const smiPercent = Math.min(100, (totals.baseIngressos / smiLimit) * 100);
    const smiRestant = smiLimit - totals.baseIngressos;

    return { perTrimestre, totals, smiLimit, smiPercent, smiRestant };
  }, [facturesAny, despesesPerTrimestre, smiAnual]);

  // Exportar Llibre de Factures Emeses en CSV (anual o per trimestre)
  const handleExportCSV = (trimestreId = 'tots') => {
    const list = trimestreId === 'tots'
      ? facturesAny
      : facturesAny.filter(f => getTrimestreFromDate(f.dataEmissio) === trimestreId);

    if (list.length === 0) {
      alert(`No hi ha factures emeses per exportar (${trimestreId === 'tots' ? selectedAny : `${trimestreId} ${selectedAny}`}).`);
      return;
    }

    const headers = [
      'Trimestre', 'Data Emissió', 'Núm. Factura', 'Client', 'NIF/CIF',
      'Base Imposable (€)', '% IVA', 'Quota IVA (€)', 'Total Factura (€)',
      'Estat Cobrament', 'Mètode Pagament'
    ];

    const rows = list.map(f => {
      const tr = getTrimestreFromDate(f.dataEmissio) || '';
      const isCobrada = f.estatCobrament === 'cobrada' || f.estatPagament === 'pagat';
      return [
        tr,
        f.dataEmissio || '',
        f.numero || f.codi || '',
        f.clientRaoSocial || f.clientNom || f.nomClient || '',
        f.clientNif || f.nif || '',
        formatDecimal(f.baseImposable || 0, 2),
        formatDecimal(f.ivaPercent !== undefined ? f.ivaPercent : 21, 0),
        formatDecimal(f.importIva || 0, 2),
        formatDecimal(f.total || 0, 2),
        isCobrada ? 'Cobrada' : 'Pendent',
        f.metodePagament || 'Transferència'
      ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(';');
    });

    const csv = '\uFEFF' + headers.join(';') + '\n' + rows.join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `llibre_factures_minimmon_${selectedAny}_${trimestreId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Imprimir resum fiscal net en A4
  const handlePrint = () => {
    const html = printRef.current?.innerHTML || '';
    const win = window.open('', '_blank', 'width=960,height=1000');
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
          <title>Resum Fiscal ${selectedAny} — Mínim Món</title>
          ${styles}
          <style>
            @page { size: A4 landscape; margin: 12mm; }
            body { background: #ffffff !important; color: #1c1917 !important; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
            .no-print { display: none !important; }
          </style>
        </head>
        <body class="bg-white text-stone-900 p-4">${html}</body>
      </html>
    `);
    win.document.close();
    win.focus();
    setTimeout(() => win.print(), 400);
  };

  const smiTone = resum.smiPercent >= 95
    ? { bar: 'bg-rose-600', badge: 'bg-rose-100 text-rose-800 border-rose-300 dark:bg-rose-950/60 dark:text-rose-300', msg: 'Alerta: facturació anual molt propera o superior al límit SMI.' }
    : resum.smiPercent >= 75
      ? { bar: 'bg-amber-500', badge: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300', msg: 'Atenció: t\'acostes al límit anual del SMI (Art. 213.4 LGSS).' }
      : { bar: 'bg-emerald-600', badge: 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300', msg: 'Dins el marge segur del SMI anual (compatible amb jubilació sense RETA).' };

  return (
    <div className="space-y-6">
      {/* Barra superior de control d'any i exportacions */}
      <div className="bg-white dark:bg-stone-800/80 rounded-2xl p-4 sm:p-5 border border-stone-200 dark:border-stone-700 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 flex items-center justify-center shrink-0">
            <Calculator className="w-5 h-5" />
          </div>
          <div>
            <h3 className="font-serif text-lg font-bold text-stone-900 dark:text-stone-100">
              Resum Fiscal Trimestral (Models 303 · 130 · 390)
            </h3>
            <p className="text-xs text-stone-500 dark:text-stone-400">
              Càlcul automàtic d'IVA, pagament fraccionat d'IRPF (20%) i seguiment del límit anual del SMI.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs">
            <Calendar className="w-4 h-4 text-stone-400" />
            <select
              value={selectedAny}
              onChange={(e) => onChangeAny(Number(e.target.value))}
              className="px-3 py-1.5 rounded-xl bg-stone-50 dark:bg-stone-900 border border-stone-300 dark:border-stone-700 font-bold text-sm cursor-pointer"
            >
              {anysDisponibles.map(a => (
                <option key={a} value={a}>Exercici {a}</option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => handleExportCSV('tots')}
            className="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Llibre Factures {selectedAny} (CSV)</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="px-3.5 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimir / PDF</span>
          </button>
        </div>
      </div>

      {/* Àrea imprimible */}
      <div ref={printRef} className="space-y-6">
        {/* CONTROL DEL LÍMIT SMI ANUAL (Art. 213.4 LGSS) */}
        <div className="bg-white dark:bg-stone-800/80 rounded-2xl p-5 border border-stone-200 dark:border-stone-700 shadow-xs space-y-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              {resum.smiPercent >= 75
                ? <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                : <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
              }
              <div>
                <h4 className="font-serif text-base font-bold text-stone-900 dark:text-stone-100">
                  Control Anual del Límit SMI ({selectedAny}) — Compatibilitat Jubilació (Art. 213.4 LGSS)
                </h4>
                <span className={`inline-block mt-1 text-[11px] font-semibold px-2.5 py-0.5 rounded-full border ${smiTone.badge}`}>
                  {smiTone.msg}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs no-print">
              <span className="text-stone-500 dark:text-stone-400 font-semibold whitespace-nowrap">SMI Anual ref.:</span>
              <div className="relative w-28">
                <DecimalInput
                  value={smiAnual}
                  onChange={(e) => setSmiAnual(e.target.value)}
                  step={100}
                  className="w-full pl-2.5 pr-6 py-1.5 rounded-lg bg-stone-50 dark:bg-stone-900 border border-stone-300 dark:border-stone-700 font-mono text-xs text-right font-bold"
                />
                <span className="absolute right-2 top-1.5 text-stone-400 font-mono">€</span>
              </div>
            </div>
          </div>

          {/* Barra de progrés SMI */}
          <div className="space-y-1.5">
            <div className="w-full h-3.5 rounded-full bg-stone-200 dark:bg-stone-700 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${smiTone.bar}`}
                style={{ width: `${Math.max(resum.totals.baseIngressos > 0 ? 2 : 0, resum.smiPercent)}%` }}
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
              <span>
                Base facturada {selectedAny}: <strong className="text-stone-900 dark:text-white">{formatCurrency(resum.totals.baseIngressos)}</strong>{' '}
                ({formatDecimal(resum.smiPercent, 1)}% del SMI)
              </span>
              <span>
                {resum.smiRestant >= 0 ? (
                  <>Marge disponible fins al SMI: <strong className="text-emerald-700 dark:text-emerald-400">{formatCurrency(resum.smiRestant)}</strong></>
                ) : (
                  <>Excés sobre el SMI: <strong className="text-rose-600">{formatCurrency(Math.abs(resum.smiRestant))}</strong></>
                )}
              </span>
            </div>
          </div>
        </div>

        {/* TAULA RESUM DELS 4 TRIMESTRES + TOTAL ANUAL (MOD. 390) */}
        <div className="bg-white dark:bg-stone-800/80 rounded-2xl border border-stone-200 dark:border-stone-700 shadow-xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-stone-200 dark:border-stone-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h4 className="font-serif text-base font-bold text-stone-900 dark:text-stone-100">
                Liquidació per Trimestres — Exercici {selectedAny}
              </h4>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                Pots introduir la base i l'IVA de les teves factures de despeses deduïbles del taller (amb el teu NIF) per obtenir la previsió exacta dels Models 303 i 130.
              </p>
            </div>

            <div className="flex items-center gap-2 no-print shrink-0">
              {savedToast && (
                <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4" /> Desat!
                </span>
              )}
              <button
                type="button"
                onClick={handleSaveFiscalData}
                disabled={savingFiscal}
                className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{savingFiscal ? 'Desant...' : 'Desar despeses i SMI'}</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-stone-100 dark:bg-stone-900/70 text-stone-600 dark:text-stone-300 border-b border-stone-200 dark:border-stone-700 uppercase font-mono text-[10px]">
                  <th className="p-3">Trimestre / Termini</th>
                  <th className="p-3 text-center">Fact.</th>
                  <th className="p-3 text-right">Base Ingressos</th>
                  <th className="p-3 text-right">IVA Repercutit</th>
                  <th className="p-3 text-right">Base Despeses</th>
                  <th className="p-3 text-right">IVA Suportat</th>
                  <th className="p-3 text-right text-sky-700 dark:text-sky-300">Mod. 303 (IVA)</th>
                  <th className="p-3 text-right text-amber-800 dark:text-amber-300">Mod. 130 (20%)</th>
                  <th className="p-3 text-center no-print">CSV</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-200 dark:divide-stone-700">
                {resum.perTrimestre.map(t => (
                  <tr key={t.id} className="hover:bg-stone-50/70 dark:hover:bg-stone-900/30">
                    <td className="p-3">
                      <div className="font-bold text-stone-900 dark:text-stone-100">{t.label}</div>
                      <div className="text-[10px] font-mono text-stone-500">Presentació: {t.termini}</div>
                    </td>
                    <td className="p-3 text-center font-mono font-bold">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] ${
                        t.count > 0 ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300' : 'bg-stone-100 text-stone-400 dark:bg-stone-800'
                      }`}>
                        {t.count}
                      </span>
                    </td>
                    <td className="p-3 text-right font-mono font-semibold">
                      {formatCurrency(t.baseIngressos)}
                    </td>
                    <td className="p-3 text-right font-mono text-stone-700 dark:text-stone-300">
                      {formatCurrency(t.ivaRepercutit)}
                    </td>
                    <td className="p-2 text-right">
                      <DecimalInput
                        value={despesesPerTrimestre[t.id]?.base ?? 0}
                        onChange={(e) => {
                          const baseVal = e.target.value;
                          const numBase = parseDecimal(baseVal, 0);
                          setDespesesPerTrimestre(prev => ({
                            ...prev,
                            [t.id]: {
                              base: baseVal,
                              iva: prev[t.id]?.iva === 0 && numBase > 0 ? Math.round(numBase * 0.21 * 100) / 100 : prev[t.id]?.iva
                            }
                          }));
                        }}
                        step={10}
                        min={0}
                        className="w-24 px-2 py-1 rounded-lg bg-stone-50 dark:bg-stone-900 border border-stone-300 dark:border-stone-700 font-mono text-xs text-right"
                      />
                    </td>
                    <td className="p-2 text-right">
                      <DecimalInput
                        value={despesesPerTrimestre[t.id]?.iva ?? 0}
                        onChange={(e) => setDespesesPerTrimestre(prev => ({
                          ...prev,
                          [t.id]: { ...prev[t.id], iva: e.target.value }
                        }))}
                        step={5}
                        min={0}
                        className="w-24 px-2 py-1 rounded-lg bg-stone-50 dark:bg-stone-900 border border-stone-300 dark:border-stone-700 font-mono text-xs text-right"
                      />
                    </td>
                    <td className="p-3 text-right font-mono font-bold">
                      <span className={t.resultat303 > 0 ? 'text-sky-700 dark:text-sky-300' : (t.resultat303 < 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-stone-400')}>
                        {formatCurrency(t.resultat303)}
                      </span>
                      {t.resultat303 !== 0 && (
                        <span className="block text-[9px] font-normal opacity-70">
                          {t.resultat303 > 0 ? 'A ingressar' : 'A compensar'}
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-right font-mono font-bold text-amber-800 dark:text-amber-300">
                      {formatCurrency(t.quota130)}
                      <span className="block text-[9px] font-normal text-stone-500">
                        Net: {formatCurrency(t.rendimentNet)}
                      </span>
                    </td>
                    <td className="p-3 text-center no-print">
                      <button
                        type="button"
                        disabled={t.count === 0}
                        onClick={() => handleExportCSV(t.id)}
                        className="p-1.5 rounded-lg border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 disabled:opacity-30 cursor-pointer"
                        title={`Exportar CSV del ${t.id}`}
                      >
                        <Download className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-stone-100 dark:bg-stone-900 border-t-2 border-stone-300 dark:border-stone-600 font-mono font-bold text-xs">
                  <td className="p-3 font-sans uppercase text-stone-800 dark:text-stone-100">
                    TOTAL ANUAL {selectedAny} (Mod. 390)
                  </td>
                  <td className="p-3 text-center">{resum.totals.count}</td>
                  <td className="p-3 text-right">{formatCurrency(resum.totals.baseIngressos)}</td>
                  <td className="p-3 text-right">{formatCurrency(resum.totals.ivaRepercutit)}</td>
                  <td className="p-3 text-right">{formatCurrency(resum.totals.despBase)}</td>
                  <td className="p-3 text-right">{formatCurrency(resum.totals.despIva)}</td>
                  <td className="p-3 text-right text-sky-700 dark:text-sky-300">{formatCurrency(resum.totals.resultat303)}</td>
                  <td className="p-3 text-right text-amber-800 dark:text-amber-300">{formatCurrency(resum.totals.quota130)}</td>
                  <td className="no-print" />
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        {/* Nota informativa útil */}
        <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800/50 text-xs text-stone-700 dark:text-stone-300 flex items-start gap-2.5">
          <Info className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1 leading-relaxed">
            <p>
              <strong>Recordatori pràctic per al gestor:</strong> El <strong>Model 303</strong> liquida la diferència entre l'IVA cobrat a clients i l'IVA de les factures de despeses amb el teu NIF. El <strong>Model 130</strong> avança un 20% del benefici net (es regularitza després a la Renda anual).
            </p>
            <p className="text-[11px] opacity-80">
              Total cobrat {selectedAny}: <strong>{formatCurrency(resum.totals.totalCobrat)}</strong> · Pendent de cobrament: <strong>{formatCurrency(resum.totals.totalPendent)}</strong>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
