import React, { useState, useMemo } from 'react';
import {
  Ruler, Copy, Check, Download, RotateCcw, Layers, ArrowRightLeft, Info
} from 'lucide-react';
import DecimalInput from '../common/DecimalInput';
import { parseDecimal, formatDecimal } from '../../utils/numberUtils';

function fmt(val, dec = 2) {
  return formatDecimal(val, dec);
}

function round3(val) {
  return Math.round(val * 1000) / 1000;
}

export default function EncaixosManager({ isDark = false }) {
  // Paràmetres principals
  const [tipus, setTipus] = useState('lateral'); // 'lateral' | 'tancat'
  const [gruix, setGruix] = useState(3); // 2 o 3 mm (ajustable)
  const [longitud, setLongitud] = useState(120); // L en mm
  const [margeMode, setMargeMode] = useState('percent'); // 'percent' | 'mm'
  const [margePercent, setMargePercent] = useState(5); // 5% per defecte
  const [margeMmManual, setMargeMmManual] = useState(6);

  const [midaFemella, setMidaFemella] = useState(10); // M en mm
  const [distanciaMin, setDistanciaMin] = useState(10); // D en mm
  const [compMascle, setCompMascle] = useState(0.3); // +0.3 mm per defecte
  const [compAmpladaTancat, setCompAmpladaTancat] = useState(-0.1); // -0.1 mm per defecte

  // Millores pràctiques per a Inkscape / Affinity
  const [distribucio, setDistribucio] = useState('centrat'); // 'centrat' | 'repartit'
  const [orientacio, setOrientacio] = useState('horitzontal'); // 'horitzontal' (guies X) | 'vertical' (guies Y)
  const [origenOffset, setOrigenOffset] = useState(0); // Desplaçament des de 0,0 del full
  const [distVoraTancat, setDistVoraTancat] = useState(5); // Distància de la ranura a la vora en mode Tancat

  // Feedback còpia
  const [copiedKey, setCopiedKey] = useState(null);

  const handleCopyText = (text, key) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleReset = () => {
    setTipus('lateral');
    setGruix(3);
    setLongitud(120);
    setMargeMode('percent');
    setMargePercent(5);
    setMargeMmManual(6);
    setMidaFemella(10);
    setDistanciaMin(10);
    setCompMascle(0.3);
    setCompAmpladaTancat(-0.1);
    setDistribucio('centrat');
    setOrientacio('horitzontal');
    setOrigenOffset(0);
    setDistVoraTancat(5);
  };

  // Càlcul geomètric complet
  const calc = useMemo(() => {
    const G = Math.max(0.5, parseDecimal(gruix, 3));
    const L = Math.max(1, parseDecimal(longitud, 120));
    const M = Math.max(1, parseDecimal(midaFemella, 10));
    const D = Math.max(0.5, parseDecimal(distanciaMin, 10));
    const deltaM = parseDecimal(compMascle, 0.3);
    const deltaG = parseDecimal(compAmpladaTancat, -0.1);
    const offset = parseDecimal(origenOffset, 0);
    const distVora = Math.max(0, parseDecimal(distVoraTancat, 5));

    const margePct = Math.max(0, Math.min(45, parseDecimal(margePercent, 5)));
    const margeBase = margeMode === 'percent'
      ? round3((L * margePct) / 100)
      : Math.max(0, parseDecimal(margeMmManual, 0));

    const Lutil = round3(L - 2 * margeBase);

    // Mides efectives
    const M_femella = round3(M);
    const M_mascle = round3(Math.max(0.5, M + deltaM));
    const halfDelta = round3((M_mascle - M_femella) / 2);

    const ampladaFemella = tipus === 'tancat' ? round3(Math.max(0.2, G + deltaG)) : round3(G);
    const profunditatMascle = round3(G);

    if (Lutil < M_femella) {
      return {
        valid: false,
        error: `L'espai útil (${fmt(Lutil)} mm) és inferior a la mida d'un sol encaix (${fmt(M_femella)} mm). Redueix els marges o la mida M.`,
        G, L, M_femella, M_mascle, margeBase, Lutil, ampladaFemella, profunditatMascle, offset, distVora
      };
    }

    // Nombre màxim d'encaixos que hi caben amb separació mínima D
    const N = Math.max(1, Math.floor((Lutil + D + 1e-9) / (M_femella + D)));

    let margeReal = margeBase;
    let distReal = D;

    if (distribucio === 'centrat' || N === 1) {
      // Mantenim exactament M i D, i centrem el bloc dins de L
      const blocTotal = N * M_femella + (N - 1) * D;
      margeReal = round3((L - blocTotal) / 2);
      distReal = D;
    } else {
      // Mantenim exactament el marge als extrems i repartim el sobrant entre els (N-1) espais
      margeReal = margeBase;
      distReal = round3((Lutil - N * M_femella) / (N - 1));
    }

    // Comprovar si els mascles se solapen o surten fora de L
    const distEntreMascles = round3(distReal - (M_mascle - M_femella));
    const margeMascle = round3(margeReal - halfDelta);

    const slots = [];
    for (let i = 0; i < N; i++) {
      const fStartLocal = round3(margeReal + i * (M_femella + distReal));
      const fEndLocal = round3(fStartLocal + M_femella);
      const centerLocal = round3((fStartLocal + fEndLocal) / 2);

      const mStartLocal = round3(centerLocal - M_mascle / 2);
      const mEndLocal = round3(centerLocal + M_mascle / 2);

      slots.push({
        index: i + 1,
        centerLocal,
        center: round3(offset + centerLocal),
        femella: {
          startLocal: fStartLocal,
          endLocal: fEndLocal,
          start: round3(offset + fStartLocal),
          end: round3(offset + fEndLocal)
        },
        mascle: {
          startLocal: mStartLocal,
          endLocal: mEndLocal,
          start: round3(offset + mStartLocal),
          end: round3(offset + mEndLocal)
        }
      });
    }

    // Llistes planes de guies (incloent inici i final de peça si es vol referència)
    const guiesFemella = slots.flatMap(s => [s.femella.start, s.femella.end]);
    const guiesMascle = slots.flatMap(s => [s.mascle.start, s.mascle.end]);

    // Guies transversals (perpendiculars a L)
    const transversalFemella = tipus === 'tancat'
      ? [round3(distVora), round3(distVora + ampladaFemella)]
      : [0, round3(G)];
    const transversalMascle = [0, round3(profunditatMascle)];

    return {
      valid: true,
      warningOverlap: distEntreMascles <= 0.2 || margeMascle < 0,
      G,
      L,
      N,
      M_femella,
      M_mascle,
      halfDelta,
      D,
      distReal,
      distEntreMascles,
      margeBase,
      margeReal,
      margeMascle,
      Lutil,
      ampladaFemella,
      profunditatMascle,
      offset,
      distVora,
      slots,
      guiesFemella,
      guiesMascle,
      transversalFemella,
      transversalMascle
    };
  }, [
    tipus, gruix, longitud, margeMode, margePercent, margeMmManual,
    midaFemella, distanciaMin, compMascle, compAmpladaTancat,
    distribucio, origenOffset, distVoraTancat
  ]);

  // Exportar SVG a escala real 1:1 en mm (compatible amb Inkscape i Affinity Designer)
  const handleDownloadSVG = () => {
    if (!calc.valid) return;

    const pieceDepth = Math.max(25, calc.G * 5 + (tipus === 'tancat' ? calc.distVora : 0));
    const gapBetweenPieces = 16;
    const marginDoc = 10;
    const totalW = round3(calc.L + marginDoc * 2);
    const totalH = round3(pieceDepth * 2 + gapBetweenPieces + marginDoc * 2 + calc.G);

    const x0 = marginDoc;
    const yFem = marginDoc;
    const yMas = marginDoc + pieceDepth + gapBetweenPieces;

    // Construir camí de la Peça Femella
    let femellaMarkup = '';
    if (tipus === 'tancat') {
      const slotRects = calc.slots.map(s =>
        `<rect x="${round3(x0 + s.femella.startLocal)}" y="${round3(yFem + calc.distVora)}" width="${calc.M_femella}" height="${calc.ampladaFemella}" fill="none" stroke="#b91c1c" stroke-width="0.15" />`
      ).join('\n      ');
      femellaMarkup = `
      <rect x="${x0}" y="${yFem}" width="${calc.L}" height="${pieceDepth}" fill="none" stroke="#1e293b" stroke-width="0.2" />
      ${slotRects}`;
    } else {
      // Lateral: contorn amb osques a la vora inferior de la peça femella
      let d = `M ${x0} ${yFem} L ${round3(x0 + calc.L)} ${yFem} L ${round3(x0 + calc.L)} ${round3(yFem + pieceDepth)}`;
      for (let i = calc.slots.length - 1; i >= 0; i--) {
        const s = calc.slots[i];
        d += ` L ${round3(x0 + s.femella.endLocal)} ${round3(yFem + pieceDepth)}`;
        d += ` L ${round3(x0 + s.femella.endLocal)} ${round3(yFem + pieceDepth - calc.G)}`;
        d += ` L ${round3(x0 + s.femella.startLocal)} ${round3(yFem + pieceDepth - calc.G)}`;
        d += ` L ${round3(x0 + s.femella.startLocal)} ${round3(yFem + pieceDepth)}`;
      }
      d += ` L ${x0} ${round3(yFem + pieceDepth)} Z`;
      femellaMarkup = `<path d="${d}" fill="none" stroke="#1e293b" stroke-width="0.2" />`;
    }

    // Construir camí de la Peça Mascle (pestanyes sortints a la vora superior)
    let dMas = `M ${x0} ${round3(yMas + calc.G)}`;
    calc.slots.forEach(s => {
      dMas += ` L ${round3(x0 + s.mascle.startLocal)} ${round3(yMas + calc.G)}`;
      dMas += ` L ${round3(x0 + s.mascle.startLocal)} ${yMas}`;
      dMas += ` L ${round3(x0 + s.mascle.endLocal)} ${yMas}`;
      dMas += ` L ${round3(x0 + s.mascle.endLocal)} ${round3(yMas + calc.G)}`;
    });
    dMas += ` L ${round3(x0 + calc.L)} ${round3(yMas + calc.G)}`;
    dMas += ` L ${round3(x0 + calc.L)} ${round3(yMas + calc.G + pieceDepth)}`;
    dMas += ` L ${x0} ${round3(yMas + calc.G + pieceDepth)} Z`;

    // Guies natives d'Inkscape (sodipodi:guide) + capa de línies auxiliars per a Affinity
    const inkscapeGuides = [
      ...calc.slots.flatMap(s => [
        `<sodipodi:guide position="${round3(x0 + s.femella.startLocal)},0" orientation="1,0" inkscape:label="F${s.index}_ini (${fmt(s.femella.start)})" />`,
        `<sodipodi:guide position="${round3(x0 + s.femella.endLocal)},0" orientation="1,0" inkscape:label="F${s.index}_fi (${fmt(s.femella.end)})" />`
      ])
    ].join('\n    ');

    const guideLinesSvg = calc.slots.flatMap(s => [
      `<line x1="${round3(x0 + s.femella.startLocal)}" y1="0" x2="${round3(x0 + s.femella.startLocal)}" y2="${totalH}" stroke="#0284c7" stroke-width="0.1" stroke-dasharray="1.5,1.5" />`,
      `<line x1="${round3(x0 + s.femella.endLocal)}" y1="0" x2="${round3(x0 + s.femella.endLocal)}" y2="${totalH}" stroke="#0284c7" stroke-width="0.1" stroke-dasharray="1.5,1.5" />`
    ]).join('\n      ');

    const svgContent = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg"
     xmlns:inkscape="http://www.inkscape.org/namespaces/inkscape"
     xmlns:sodipodi="http://sodipodi.sourceforge.net/DTD/sodipodi-0.dtd"
     width="${totalW}mm" height="${totalH}mm" viewBox="0 0 ${totalW} ${totalH}">
  <sodipodi:namedview inkscape:document-units="mm">
    ${inkscapeGuides}
  </sodipodi:namedview>
  <g id="Guies_Referencia" inkscape:label="Guies Referència" opacity="0.6">
      ${guideLinesSvg}
  </g>
  ${tipus === 'tancat'
    ? `<g id="Peca_Femella" inkscape:label="Peça Femella (tancat)">\n      ${femellaMarkup}\n  </g>`
    : femellaMarkup.replace('<path ', '<path id="Peca_Femella" inkscape:label="Peça Femella (lateral)" ')}
  <path id="Peca_Mascle" inkscape:label="Peça Mascle" d="${dMas}" fill="none" stroke="#d97706" stroke-width="0.2" />
</svg>`;

    const blob = new Blob([svgContent], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `encaixos_${tipus}_L${calc.L}_G${calc.G}_${calc.N}u.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const axisLetter = orientacio === 'horitzontal' ? 'X' : 'Y';
  const guideTypeLabel = orientacio === 'horitzontal' ? 'Guies verticals (eix X)' : 'Guies horitzontals (eix Y)';

  const cardBg = isDark
    ? 'bg-slate-900 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900';
  const subCardBg = isDark
    ? 'bg-slate-950/60 border-slate-800'
    : 'bg-slate-50 border-slate-200';
  const inputCls = isDark
    ? 'bg-slate-950 border-slate-700 text-slate-100 focus:border-amber-500'
    : 'bg-white border-slate-300 text-slate-900 focus:border-amber-600';

  return (
    <div className="space-y-6 pb-12">
      {/* Capçalera */}
      <div className={`p-5 rounded-2xl border shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4 ${cardBg}`}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Ruler className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-serif text-xl font-bold">Calculadora d'Encaixos per a Làser</h2>
            <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Càlcul exacte de guies (origen 0,0 a dalt/esquerra) per acoblar dues peces de fusta de til·ler perpendicularment a Inkscape o Affinity.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            onClick={handleReset}
            className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
              isDark ? 'border-slate-700 hover:bg-slate-800 text-slate-300' : 'border-slate-300 hover:bg-slate-100 text-slate-700'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Valors estàndard</span>
          </button>

          <button
            type="button"
            disabled={!calc.valid}
            onClick={handleDownloadSVG}
            className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer disabled:opacity-40"
            title="Descarrega un fitxer SVG a escala 1:1 en mm amb les dues peces i les guies ja traçades"
          >
            <Download className="w-4 h-4" />
            <span>Exportar SVG 1:1 (mm)</span>
          </button>
        </div>
      </div>

      {/* Graella principal: Paràmetres (esquerra) + Resum & Esquema (dreta) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* COLUMNA ESQUERRA: PARÀMETRES */}
        <div className={`lg:col-span-5 p-5 rounded-2xl border space-y-5 shadow-2xs ${cardBg}`}>
          {/* Tipus d'encaix */}
          <div className="space-y-2">
            <label className="block text-[11px] font-bold uppercase tracking-wider opacity-70">
              1. Tipus d'encaix
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { id: 'lateral', label: 'Lateral', desc: 'Dents obertes a la vora' },
                { id: 'tancat', label: 'Tancat', desc: 'Ranura interior (G − 0,1 mm)' }
              ].map(t => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTipus(t.id)}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    tipus === t.id
                      ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                      : (isDark ? 'bg-slate-950 border-slate-700 hover:border-amber-500/50' : 'bg-slate-50 border-slate-200 hover:border-amber-500/60')
                  }`}
                >
                  <span className="block text-sm font-bold">{t.label}</span>
                  <span className={`block text-[11px] mt-0.5 ${tipus === t.id ? 'text-amber-100' : 'opacity-65'}`}>
                    {t.desc}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Gruix (G) i Longitud (L) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold uppercase tracking-wider opacity-70">
                2. Gruix fusta til·ler (G)
              </label>
              <div className="flex items-center gap-1.5">
                {[2, 3].map(g => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setGruix(g)}
                    className={`px-3 py-2 rounded-lg border text-xs font-bold font-mono cursor-pointer transition-colors ${
                      parseDecimal(gruix) === g
                        ? 'bg-amber-600 text-white border-amber-600'
                        : (isDark ? 'bg-slate-950 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-300 text-slate-700')
                    }`}
                  >
                    {g} mm
                  </button>
                ))}
                <DecimalInput
                  value={gruix}
                  onChange={(e) => setGruix(e.target.value)}
                  step={0.5}
                  min={0.5}
                  className={`flex-1 min-w-[60px] px-2.5 py-2 rounded-lg border text-xs font-mono text-right outline-none ${inputCls}`}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold uppercase tracking-wider opacity-70">
                3. Longitud total peça (L)
              </label>
              <div className="relative">
                <DecimalInput
                  value={longitud}
                  onChange={(e) => setLongitud(e.target.value)}
                  step={5}
                  min={10}
                  className={`w-full pl-3 pr-10 py-2 rounded-lg border text-sm font-mono font-bold text-right outline-none ${inputCls}`}
                />
                <span className="absolute right-3 top-2 text-xs font-mono opacity-55">mm</span>
              </div>
            </div>
          </div>

          {/* Marge als extrems */}
          <div className={`p-3.5 rounded-xl border space-y-2.5 ${subCardBg}`}>
            <div className="flex items-center justify-between gap-2">
              <label className="text-[11px] font-bold uppercase tracking-wider opacity-75">
                4. Marge mínim a cada extrem
              </label>
              <div className={`inline-flex rounded-lg border p-0.5 text-[11px] ${isDark ? 'bg-slate-900 border-slate-700' : 'bg-white border-slate-300'}`}>
                <button
                  type="button"
                  onClick={() => setMargeMode('percent')}
                  className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${margeMode === 'percent' ? 'bg-amber-600 text-white' : 'opacity-70'}`}
                >
                  % de L
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMargeMmManual(calc.margeBase);
                    setMargeMode('mm');
                  }}
                  className={`px-2 py-0.5 rounded font-semibold cursor-pointer ${margeMode === 'mm' ? 'bg-amber-600 text-white' : 'opacity-70'}`}
                >
                  mm fix
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3">
              {margeMode === 'percent' ? (
                <div className="relative w-28">
                  <DecimalInput
                    value={margePercent}
                    onChange={(e) => setMargePercent(e.target.value)}
                    step={0.5}
                    min={0}
                    max={45}
                    className={`w-full pl-3 pr-7 py-1.5 rounded-lg border text-xs font-mono text-right outline-none ${inputCls}`}
                  />
                  <span className="absolute right-2.5 top-1.5 text-xs font-mono opacity-60">%</span>
                </div>
              ) : (
                <div className="relative w-28">
                  <DecimalInput
                    value={margeMmManual}
                    onChange={(e) => setMargeMmManual(e.target.value)}
                    step={0.5}
                    min={0}
                    className={`w-full pl-3 pr-9 py-1.5 rounded-lg border text-xs font-mono text-right outline-none ${inputCls}`}
                  />
                  <span className="absolute right-2.5 top-1.5 text-xs font-mono opacity-60">mm</span>
                </div>
              )}
              <span className="text-xs font-mono opacity-75">
                = <strong>{fmt(calc.margeBase)} mm</strong> per extrem · Espai útil: <strong>{fmt(calc.Lutil)} mm</strong>
              </span>
            </div>
          </div>

          {/* Mida femella (M) i Distància (D) */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="block text-[11px] font-bold uppercase tracking-wider opacity-70">
                5. Encaix femella (M)
              </label>
              <div className="relative">
                <DecimalInput
                  value={midaFemella}
                  onChange={(e) => setMidaFemella(e.target.value)}
                  step={1}
                  min={1}
                  className={`w-full pl-3 pr-10 py-2 rounded-lg border text-xs font-mono text-right outline-none ${inputCls}`}
                />
                <span className="absolute right-3 top-2 text-xs font-mono opacity-55">mm</span>
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-[11px] font-bold uppercase tracking-wider opacity-70">
                6. Distància mínima (D)
              </label>
              <div className="relative">
                <DecimalInput
                  value={distanciaMin}
                  onChange={(e) => setDistanciaMin(e.target.value)}
                  step={1}
                  min={1}
                  className={`w-full pl-3 pr-10 py-2 rounded-lg border text-xs font-mono text-right outline-none ${inputCls}`}
                />
                <span className="absolute right-3 top-2 text-xs font-mono opacity-55">mm</span>
              </div>
            </div>
          </div>

          {/* Toleràncies / Ajust làser */}
          <div className={`p-3.5 rounded-xl border space-y-3 ${subCardBg}`}>
            <span className="block text-[11px] font-bold uppercase tracking-wider opacity-75">
              7. Toleràncies d'ajust (Kerf làser)
            </span>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-semibold opacity-70 mb-1">
                  Increment mascle (M + Δ)
                </label>
                <div className="relative">
                  <DecimalInput
                    value={compMascle}
                    onChange={(e) => setCompMascle(e.target.value)}
                    step={0.05}
                    className={`w-full pl-3 pr-10 py-1.5 rounded-lg border text-xs font-mono text-right outline-none ${inputCls}`}
                  />
                  <span className="absolute right-2.5 top-1.5 text-[11px] font-mono opacity-55">mm</span>
                </div>
                <span className="block text-[10px] font-mono opacity-65 mt-1">
                  Mascle: <strong>{fmt(calc.M_mascle)} mm</strong> (±{fmt(Math.abs(calc.halfDelta))} mm/costat)
                </span>
              </div>

              {tipus === 'tancat' ? (
                <div>
                  <label className="block text-[10px] font-semibold opacity-70 mb-1">
                    Ajust amplada tancat (G + Δ)
                  </label>
                  <div className="relative">
                    <DecimalInput
                      value={compAmpladaTancat}
                      onChange={(e) => setCompAmpladaTancat(e.target.value)}
                      step={0.05}
                      className={`w-full pl-3 pr-10 py-1.5 rounded-lg border text-xs font-mono text-right outline-none ${inputCls}`}
                    />
                    <span className="absolute right-2.5 top-1.5 text-[11px] font-mono opacity-55">mm</span>
                  </div>
                  <span className="block text-[10px] font-mono opacity-65 mt-1">
                    Ranura: <strong>{fmt(calc.ampladaFemella)} mm</strong>
                  </span>
                </div>
              ) : (
                <div className="flex items-center text-[11px] opacity-65 leading-snug">
                  En mode Lateral, la profunditat de l'osca coincideix amb el gruix G ({fmt(calc.G, 1)} mm).
                </div>
              )}
            </div>
          </div>

          {/* Opcions avançades de dibuix (Inkscape / Affinity) */}
          <div className={`p-3.5 rounded-xl border space-y-3 ${subCardBg}`}>
            <span className="block text-[11px] font-bold uppercase tracking-wider opacity-75">
              8. Opcions de guies al full (origen 0,0 dalt/esquerra)
            </span>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-semibold opacity-70 mb-1">Distribució del sobrant</label>
                <select
                  value={distribucio}
                  onChange={(e) => setDistribucio(e.target.value)}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-xs font-semibold outline-none cursor-pointer ${inputCls}`}
                >
                  <option value="centrat">Centrat (D exacta)</option>
                  <option value="repartit">Repartit als espais (marge exacte)</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-semibold opacity-70 mb-1">Orientació de la peça</label>
                <select
                  value={orientacio}
                  onChange={(e) => setOrientacio(e.target.value)}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-xs font-semibold outline-none cursor-pointer ${inputCls}`}
                >
                  <option value="horitzontal">Horitzontal (guies X)</option>
                  <option value="vertical">Vertical (guies Y)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-semibold opacity-70 mb-1">
                  Inici peça des de 0,0 ({axisLetter}0)
                </label>
                <div className="relative">
                  <DecimalInput
                    value={origenOffset}
                    onChange={(e) => setOrigenOffset(e.target.value)}
                    step={5}
                    className={`w-full pl-3 pr-10 py-1.5 rounded-lg border text-xs font-mono text-right outline-none ${inputCls}`}
                  />
                  <span className="absolute right-2.5 top-1.5 text-[11px] font-mono opacity-55">mm</span>
                </div>
              </div>

              {tipus === 'tancat' && (
                <div>
                  <label className="block text-[10px] font-semibold opacity-70 mb-1">
                    Distància ranura a la vora
                  </label>
                  <div className="relative">
                    <DecimalInput
                      value={distVoraTancat}
                      onChange={(e) => setDistVoraTancat(e.target.value)}
                      step={1}
                      min={0}
                      className={`w-full pl-3 pr-10 py-1.5 rounded-lg border text-xs font-mono text-right outline-none ${inputCls}`}
                    />
                    <span className="absolute right-2.5 top-1.5 text-[11px] font-mono opacity-55">mm</span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* COLUMNA DRETA: RESULTATS + ESQUEMA TÈCNIC + TAULA DE GUIES */}
        <div className="lg:col-span-7 space-y-5">
          {!calc.valid ? (
            <div className="p-6 rounded-2xl border border-rose-300 bg-rose-50 dark:bg-rose-950/30 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-sm font-medium">
              {calc.error}
            </div>
          ) : (
            <>
              {/* Targetes resum */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  { label: 'Encaixos (N)', val: `${calc.N} u.`, sub: tipus === 'tancat' ? 'Tancats' : 'Laterals', accent: 'text-amber-600 dark:text-amber-400' },
                  { label: 'Femella (M × A)', val: `${fmt(calc.M_femella, 1)} × ${fmt(calc.ampladaFemella, 1)}`, sub: 'mm (llarg × ample)', accent: 'text-sky-600 dark:text-sky-400' },
                  { label: 'Mascle (M+Δ × G)', val: `${fmt(calc.M_mascle, 2)} × ${fmt(calc.profunditatMascle, 1)}`, sub: 'mm (llarg × prof.)', accent: 'text-emerald-600 dark:text-emerald-400' },
                  { label: 'Marge / Espai real', val: `${fmt(calc.margeReal, 2)} / ${fmt(calc.distReal, 2)}`, sub: 'mm (extrem / entre)', accent: isDark ? 'text-slate-100' : 'text-slate-900' }
                ].map(k => (
                  <div key={k.label} className={`p-3.5 rounded-2xl border shadow-2xs ${cardBg}`}>
                    <span className="block text-[10px] font-mono uppercase font-bold opacity-60">{k.label}</span>
                    <span className={`block text-lg font-serif font-bold mt-0.5 ${k.accent}`}>{k.val}</span>
                    <span className="block text-[10px] font-mono opacity-55">{k.sub}</span>
                  </div>
                ))}
              </div>

              {calc.warningOverlap && (
                <div className="p-3 rounded-xl border border-amber-400/60 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 text-xs flex items-center gap-2">
                  <Info className="w-4 h-4 shrink-0" />
                  <span>Atenció: amb la compensació del mascle actual, la distància entre mascles ({fmt(calc.distEntreMascles)} mm) o el marge ({fmt(calc.margeMascle)} mm) és molt justa.</span>
                </div>
              )}

              {/* ESQUEMA TÈCNIC VISUAL (SVG) */}
              <div className={`p-5 rounded-2xl border space-y-3 shadow-2xs ${cardBg}`}>
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <h3 className="font-serif text-base font-bold flex items-center gap-2">
                    <Layers className="w-4 h-4 text-amber-500" />
                    <span>Esquema visual proporcional ({tipus === 'tancat' ? 'Encaix Tancat' : 'Encaix Lateral'})</span>
                  </h3>
                  <span className="text-[11px] font-mono opacity-60">
                    Origen 0,0 a dalt/esquerra · {guideTypeLabel}
                  </span>
                </div>

                {(() => {
                  const svgW = 720;
                  const svgH = 215;
                  const padX = 36;
                  const drawW = svgW - padX * 2;
                  const scale = drawW / calc.L;
                  const femY = 30;
                  const femH = 52;
                  const masY = 128;
                  const masH = 52;
                  const gPx = Math.max(8, Math.min(20, calc.G * scale * 2.2));
                  const slotHPx = Math.max(7, Math.min(18, calc.ampladaFemella * scale * 2.2));

                  return (
                    <div className={`rounded-xl border p-2 overflow-x-auto ${subCardBg}`}>
                      <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-auto min-w-[460px]">
                        {/* Etiquetes de peces */}
                        <text x={padX} y={18} fontSize="11" fontWeight="bold" fill="#0284c7" fontFamily="sans-serif">
                          PEÇA FEMELLA (M = {fmt(calc.M_femella)} mm · {tipus === 'tancat' ? `ranura ${fmt(calc.ampladaFemella)} mm` : `prof. ${fmt(calc.G)} mm`})
                        </text>
                        <text x={padX} y={114} fontSize="11" fontWeight="bold" fill="#d97706" fontFamily="sans-serif">
                          PEÇA MASCLE (M + Δ = {fmt(calc.M_mascle)} mm · prof. {fmt(calc.profunditatMascle)} mm)
                        </text>

                        {/* Guies verticals puntejats */}
                        {calc.slots.map(s => {
                          const x1 = padX + s.femella.startLocal * scale;
                          const x2 = padX + s.femella.endLocal * scale;
                          return (
                            <g key={`g-${s.index}`}>
                              <line x1={x1} y1={24} x2={x1} y2={svgH - 18} stroke="#0284c7" strokeWidth="0.9" strokeDasharray="3 3" opacity="0.55" />
                              <line x1={x2} y1={24} x2={x2} y2={svgH - 18} stroke="#0284c7" strokeWidth="0.9" strokeDasharray="3 3" opacity="0.55" />
                              <text x={(x1 + x2) / 2} y={svgH - 5} textAnchor="middle" fontSize="9.5" fontFamily="monospace" fill={isDark ? '#94a3b8' : '#64748b'}>
                                #{s.index}
                              </text>
                            </g>
                          );
                        })}

                        {/* Cos Peça Femella */}
                        <rect
                          x={padX}
                          y={femY}
                          width={drawW}
                          height={femH}
                          rx={2}
                          fill={isDark ? '#3b2f24' : '#efe3ce'}
                          stroke={isDark ? '#b48a5a' : '#8c6239'}
                          strokeWidth="1.5"
                        />
                        {calc.slots.map(s => {
                          const sx = padX + s.femella.startLocal * scale;
                          const sw = Math.max(2, calc.M_femella * scale);
                          const sy = tipus === 'tancat' ? femY + (femH - slotHPx) / 2 : femY + femH - gPx;
                          return (
                            <rect
                              key={`f-${s.index}`}
                              x={sx}
                              y={sy}
                              width={sw}
                              height={tipus === 'tancat' ? slotHPx : gPx + 1}
                              fill={isDark ? '#0f172a' : '#ffffff'}
                              stroke="#0284c7"
                              strokeWidth="1.3"
                            />
                          );
                        })}

                        {/* Cos Peça Mascle */}
                        <rect
                          x={padX}
                          y={masY + gPx}
                          width={drawW}
                          height={masH - gPx}
                          rx={2}
                          fill={isDark ? '#3b2f24' : '#efe3ce'}
                          stroke={isDark ? '#b48a5a' : '#8c6239'}
                          strokeWidth="1.5"
                        />
                        {calc.slots.map(s => {
                          const mx = padX + s.mascle.startLocal * scale;
                          const mw = Math.max(2, calc.M_mascle * scale);
                          return (
                            <rect
                              key={`m-${s.index}`}
                              x={mx}
                              y={masY}
                              width={mw}
                              height={gPx + 2}
                              fill={isDark ? '#4a3a2c' : '#e6d3b3'}
                              stroke="#d97706"
                              strokeWidth="1.4"
                            />
                          );
                        })}
                      </svg>
                    </div>
                  );
                })()}
              </div>

              {/* TAULA DE POSICIONS DE GUIES (FEMELLA I MASCLE) */}
              <div className={`p-5 rounded-2xl border space-y-4 shadow-2xs ${cardBg}`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="font-serif text-base font-bold flex items-center gap-2">
                      <ArrowRightLeft className="w-4 h-4 text-sky-500" />
                      <span>Posicions exactes de les guies ({guideTypeLabel})</span>
                    </h3>
                    <p className={`text-[11px] mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                      Tots els encaixos mascle estan centrats respecte als femella (±{fmt(Math.abs(calc.halfDelta))} mm a cada costat) perquè no s'acumuli cap error al llarg de la peça.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    <button
                      type="button"
                      onClick={() => handleCopyText(calc.guiesFemella.map(v => fmt(v)).join(' ; '), 'allF')}
                      className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
                        isDark ? 'border-sky-800 bg-sky-950/50 text-sky-300 hover:bg-sky-900/50' : 'border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100'
                      }`}
                    >
                      {copiedKey === 'allF' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>Copiar Femella</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopyText(calc.guiesMascle.map(v => fmt(v)).join(' ; '), 'allM')}
                      className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold flex items-center gap-1 cursor-pointer ${
                        isDark ? 'border-amber-800 bg-amber-950/50 text-amber-300 hover:bg-amber-900/50' : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
                      }`}
                    >
                      {copiedKey === 'allM' ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      <span>Copiar Mascle</span>
                    </button>
                  </div>
                </div>

                {/* Guies transversals (amplada / profunditat) */}
                <div className={`p-3 rounded-xl border text-xs grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono ${subCardBg}`}>
                  <div>
                    <span className="text-sky-600 dark:text-sky-400 font-bold">Transversal Femella:</span>{' '}
                    {fmt(calc.transversalFemella[0])} mm → {fmt(calc.transversalFemella[1])} mm{' '}
                    <span className="opacity-65">({fmt(calc.ampladaFemella)} mm)</span>
                  </div>
                  <div>
                    <span className="text-amber-600 dark:text-amber-400 font-bold">Transversal Mascle:</span>{' '}
                    {fmt(calc.transversalMascle[0])} mm → {fmt(calc.transversalMascle[1])} mm{' '}
                    <span className="opacity-65">({fmt(calc.profunditatMascle)} mm)</span>
                  </div>
                </div>

                {/* Taula detall per encaix */}
                <div className="overflow-x-auto rounded-xl border border-current/15">
                  <table className="w-full text-left text-xs border-collapse font-mono">
                    <thead>
                      <tr className={isDark ? 'bg-slate-800/80 text-slate-300' : 'bg-slate-100 text-slate-700'}>
                        <th className="p-2.5 text-center w-14">Encaix</th>
                        <th className="p-2.5 text-right text-sky-600 dark:text-sky-400">Femella Inici ({axisLetter})</th>
                        <th className="p-2.5 text-right text-sky-600 dark:text-sky-400">Femella Fi ({axisLetter})</th>
                        <th className="p-2.5 text-right text-amber-600 dark:text-amber-400">Mascle Inici ({axisLetter})</th>
                        <th className="p-2.5 text-right text-amber-600 dark:text-amber-400">Mascle Fi ({axisLetter})</th>
                        <th className="p-2.5 text-right opacity-70">Centre</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-current/10">
                      {calc.slots.map(s => (
                        <tr key={s.index} className={isDark ? 'hover:bg-slate-800/40' : 'hover:bg-slate-50'}>
                          <td className="p-2.5 text-center font-bold opacity-70">#{s.index}</td>
                          <td className="p-2.5 text-right font-bold text-sky-700 dark:text-sky-300">
                            {fmt(s.femella.start)} mm
                          </td>
                          <td className="p-2.5 text-right font-bold text-sky-700 dark:text-sky-300">
                            {fmt(s.femella.end)} mm
                          </td>
                          <td className="p-2.5 text-right font-bold text-amber-700 dark:text-amber-300">
                            {fmt(s.mascle.start)} mm
                          </td>
                          <td className="p-2.5 text-right font-bold text-amber-700 dark:text-amber-300">
                            {fmt(s.mascle.end)} mm
                          </td>
                          <td className="p-2.5 text-right opacity-60">
                            {fmt(s.center)} mm
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
