import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft, Save, Trash2, CheckCircle2, Plus, ArrowUp, ArrowDown,
  FlaskConical, ListChecks, Clock, Image as ImageIcon, Award,
  Tag, X, Upload, Star, Columns2, Check, FileText, Sparkles, Printer, Edit3
} from 'lucide-react';
import {
  TESTING_AREES_DEFAULT,
  TESTING_ESTATS,
  TESTING_VEREDICTES,
  getNowDateTimeLocal,
  saveTestingImageFile
} from './testingConstants';
import { resolveMediaUrl } from '../../utils/mediaUtils';
import TestingDataSection from './TestingDataSection';
import TestingReportModal from './TestingReportModal';

export default function TestingDetailView({
  prova,
  onSave,
  onDelete,
  onBack,
  isDark = false,
  allCustomAreas = []
}) {
  const [form, setForm] = useState(() => ({ ...prova }));
  const [isSaving, setIsSaving] = useState(false);
  const [saveToast, setSaveToast] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Inputs auxiliars
  const [newCustomArea, setNewCustomArea] = useState('');
  const [newTagInput, setNewTagInput] = useState('');

  // Nou pas del protocol
  const [newPasTitol, setNewPasTitol] = useState('');
  const [newPasDetall, setNewPasDetall] = useState('');

  // Nova entrada al diari d'iteracions
  const [newLogData, setNewLogData] = useState(() => getNowDateTimeLocal());
  const [newLogTitol, setNewLogTitol] = useState('');
  const [newLogParametres, setNewLogParametres] = useState('');
  const [newLogResultat, setNewLogResultat] = useState('');
  const [newLogValoracio, setNewLogValoracio] = useState(0);
  const [editingLogId, setEditingLogId] = useState(null);
  const [editingLogDraft, setEditingLogDraft] = useState(null);

  // Imatges i comparativa
  const fileInputRef = useRef(null);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [newImgUrl, setNewImgUrl] = useState('');
  const [lightboxImg, setLightboxImg] = useState(null);
  const [compareMode, setCompareMode] = useState(false);
  const [compareSelection, setCompareSelection] = useState([]);
  const [showCompareModal, setShowCompareModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);

  // Sincronitzar si canvia l'ID de la prova seleccionada
  useEffect(() => {
    setForm({ ...prova });
    setHasUnsavedChanges(false);
    setCompareMode(false);
    setCompareSelection([]);
  }, [prova.id]);

  const updateField = (field, value) => {
    setForm(prev => ({ ...prev, [field]: value }));
    setHasUnsavedChanges(true);
  };

  const handlePersist = async (overrideForm = null) => {
    const payload = overrideForm || form;
    setIsSaving(true);
    try {
      await onSave({
        ...payload,
        dataModificacio: new Date().toISOString()
      });
      setHasUnsavedChanges(false);
      setSaveToast(true);
      setTimeout(() => setSaveToast(false), 2500);
    } finally {
      setIsSaving(false);
    }
  };

  // Àrees disponibles (predefinides + personalitzades de totes les proves)
  const availableAreas = Array.from(new Set([
    ...TESTING_AREES_DEFAULT,
    ...allCustomAreas,
    ...(Array.isArray(form.arees) ? form.arees : [])
  ])).filter(Boolean);

  const toggleArea = (area) => {
    const current = Array.isArray(form.arees) ? form.arees : [];
    const next = current.includes(area)
      ? current.filter(a => a !== area)
      : [...current, area];
    updateField('arees', next);
  };

  const handleAddCustomArea = () => {
    const clean = newCustomArea.trim();
    if (!clean) return;
    const current = Array.isArray(form.arees) ? form.arees : [];
    if (!current.includes(clean)) {
      updateField('arees', [...current, clean]);
    }
    setNewCustomArea('');
  };

  const handleAddTag = () => {
    const clean = newTagInput.trim().replace(/^#/, '');
    if (!clean) return;
    const current = Array.isArray(form.etiquetes) ? form.etiquetes : [];
    if (!current.includes(clean)) {
      updateField('etiquetes', [...current, clean]);
    }
    setNewTagInput('');
  };

  const handleRemoveTag = (tag) => {
    updateField('etiquetes', (form.etiquetes || []).filter(t => t !== tag));
  };

  // Gestió de Passos
  const passos = Array.isArray(form.passos) ? form.passos : [];
  const passosCompletats = passos.filter(p => p.completat).length;

  const handleAddPas = (e) => {
    e.preventDefault();
    if (!newPasTitol.trim()) return;
    const nextPassos = [
      ...passos,
      {
        id: `pas-${Date.now()}`,
        titol: newPasTitol.trim(),
        detall: newPasDetall.trim(),
        completat: false
      }
    ];
    updateField('passos', nextPassos);
    setNewPasTitol('');
    setNewPasDetall('');
  };

  const handleTogglePas = (id) => {
    updateField('passos', passos.map(p => p.id === id ? { ...p, completat: !p.completat } : p));
  };

  const handleUpdatePas = (id, key, val) => {
    updateField('passos', passos.map(p => p.id === id ? { ...p, [key]: val } : p));
  };

  const handleMovePas = (idx, dir) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= passos.length) return;
    const copy = [...passos];
    const [moved] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, moved);
    updateField('passos', copy);
  };

  const handleDeletePas = (id) => {
    updateField('passos', passos.filter(p => p.id !== id));
  };

  // Gestió del Diari d'Iteracions
  const iteracions = Array.isArray(form.iteracions) ? form.iteracions : [];

  const handleAddIteracio = (e) => {
    e.preventDefault();
    if (!newLogResultat.trim() && !newLogTitol.trim()) return;
    const novaEntrada = {
      id: `log-${Date.now()}`,
      data: newLogData || getNowDateTimeLocal(),
      titol: newLogTitol.trim() || `Iteració #${iteracions.length + 1}`,
      parametres: newLogParametres.trim(),
      resultat: newLogResultat.trim(),
      valoracio: Number(newLogValoracio) || 0
    };
    const nextIteracions = [novaEntrada, ...iteracions];
    updateField('iteracions', nextIteracions);
    setNewLogData(getNowDateTimeLocal());
    setNewLogTitol('');
    setNewLogParametres('');
    setNewLogResultat('');
    setNewLogValoracio(0);
  };

  const handleDeleteIteracio = (id) => {
    if (!window.confirm("Vols eliminar aquesta anotació del diari?")) return;
    updateField('iteracions', iteracions.filter(it => it.id !== id));
    if (editingLogId === id) {
      setEditingLogId(null);
      setEditingLogDraft(null);
    }
  };

  const handleStartEditIteracio = (it) => {
    setEditingLogId(it.id);
    setEditingLogDraft({
      data: it.data || getNowDateTimeLocal(),
      titol: it.titol || '',
      parametres: it.parametres || '',
      resultat: it.resultat || '',
      valoracio: Number(it.valoracio) || 0
    });
  };

  const handleSaveEditIteracio = () => {
    if (!editingLogId || !editingLogDraft) return;
    const nextIteracions = iteracions.map(it =>
      it.id === editingLogId
        ? {
            ...it,
            data: editingLogDraft.data || it.data,
            titol: editingLogDraft.titol.trim() || it.titol,
            parametres: editingLogDraft.parametres.trim(),
            resultat: editingLogDraft.resultat.trim(),
            valoracio: Number(editingLogDraft.valoracio) || 0
          }
        : it
    );
    updateField('iteracions', nextIteracions);
    setEditingLogId(null);
    setEditingLogDraft(null);
  };

  const handleCancelEditIteracio = () => {
    setEditingLogId(null);
    setEditingLogDraft(null);
  };

  // Gestió d'Imatges
  const imatges = Array.isArray(form.imatges) ? form.imatges : [];

  const handleFileUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingImg(true);
    try {
      const added = [];
      for (const file of files) {
        const savedUrl = await saveTestingImageFile(file, (form.codi || 'tst').toLowerCase());
        added.push({
          id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          url: savedUrl,
          etiqueta: file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' '),
          data: new Date().toISOString().slice(0, 10)
        });
      }
      const nextImatges = [...imatges, ...added];
      const nextForm = { ...form, imatges: nextImatges };
      setForm(nextForm);
      await handlePersist(nextForm);
    } catch (err) {
      alert("Error pujant la imatge: " + err.message);
    } finally {
      setUploadingImg(false);
      if (e.target) e.target.value = '';
    }
  };

  const handleAddImageUrl = () => {
    const clean = newImgUrl.trim();
    if (!clean) return;
    const nextImatges = [
      ...imatges,
      {
        id: `img-${Date.now()}`,
        url: clean,
        etiqueta: '',
        data: new Date().toISOString().slice(0, 10)
      }
    ];
    updateField('imatges', nextImatges);
    setNewImgUrl('');
  };

  const handleUpdateImgLabel = (id, etiqueta) => {
    updateField('imatges', imatges.map(im => im.id === id ? { ...im, etiqueta } : im));
  };

  const handleDeleteImg = (id) => {
    updateField('imatges', imatges.filter(im => im.id !== id));
    setCompareSelection(prev => prev.filter(cid => cid !== id));
  };

  const toggleCompareSelect = (id) => {
    setCompareSelection(prev => {
      if (prev.includes(id)) return prev.filter(x => x !== id);
      if (prev.length >= 2) return [prev[1], id];
      return [...prev, id];
    });
  };

  const resolveTestingImg = (url) => {
    if (!url) return '';
    if (url.startsWith('data:') || url.startsWith('http://') || url.startsWith('https://')) return url;
    return resolveMediaUrl(url);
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

  const compareImgs = compareSelection.map(id => imatges.find(im => im.id === id)).filter(Boolean);

  return (
    <div className="space-y-6 pb-16">
      {/* Barra superior enganxosa de la fitxa */}
      <div className={`sticky top-16 z-20 p-4 rounded-2xl border shadow-sm flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 backdrop-blur-md ${
        isDark ? 'bg-slate-900/95 border-slate-700' : 'bg-white/95 border-stone-200'
      }`}>
        <div className="flex items-center gap-3 min-w-0 flex-1 w-full">
          <button
            type="button"
            onClick={() => {
              if (hasUnsavedChanges && !window.confirm('Tens canvis pendents de desar. Vols sortir igualment?')) return;
              onBack();
            }}
            className={`p-2 rounded-xl border transition-colors cursor-pointer shrink-0 ${
              isDark ? 'border-slate-700 hover:bg-slate-800 text-slate-300' : 'border-stone-200 hover:bg-stone-100 text-stone-600'
            }`}
            title="Tornar al llistat de proves"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`font-mono text-xs font-bold px-2 py-0.5 rounded ${
                isDark ? 'bg-amber-500/20 text-amber-300' : 'bg-amber-100 text-amber-900'
              }`}>
                {form.codi || 'TST'}
              </span>
              {hasUnsavedChanges && (
                <span className="text-[11px] font-mono text-amber-500 font-semibold">
                  ● Canvis sense desar
                </span>
              )}
              {saveToast && (
                <span className="text-[11px] font-mono text-emerald-500 font-semibold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Desat a Firestore
                </span>
              )}
            </div>
            <input
              type="text"
              value={form.titol || ''}
              onChange={(e) => updateField('titol', e.target.value)}
              placeholder="Títol de la prova (ex: Comportament del vernís mat en contraxapat de til·ler 3mm)"
              className={`w-full mt-1 font-serif text-lg sm:text-xl font-bold bg-transparent border-b border-transparent focus:border-amber-500 outline-none ${
                isDark ? 'text-white' : 'text-stone-900'
              }`}
            />
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0 w-full lg:w-auto justify-end">
          <select
            value={form.estat || 'planificada'}
            onChange={(e) => updateField('estat', e.target.value)}
            className={`px-3 py-2 rounded-xl border text-xs font-semibold outline-none cursor-pointer ${inputCls}`}
          >
            {TESTING_ESTATS.map(st => (
              <option key={st.id} value={st.id}>{st.label}</option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowReportModal(true)}
            className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              isDark ? 'border-slate-700 hover:bg-slate-800 text-slate-200' : 'border-stone-300 hover:bg-stone-100 text-stone-700'
            }`}
            title="Vista prèvia i exportació a PDF"
          >
            <Printer className="w-4 h-4" />
            <span className="hidden sm:inline">PDF</span>
          </button>

          <button
            type="button"
            onClick={() => handlePersist()}
            disabled={isSaving}
            className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all cursor-pointer disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{isSaving ? 'Desant...' : 'Desar Prova'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (window.confirm(`Segur que vols eliminar definitivament la prova "${form.titol || form.codi}"?`)) {
                onDelete(form.id);
              }
            }}
            className={`p-2 rounded-xl border transition-colors cursor-pointer ${
              isDark ? 'border-rose-900/50 text-rose-400 hover:bg-rose-950/60' : 'border-rose-200 text-rose-600 hover:bg-rose-50'
            }`}
            title="Eliminar prova"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 1. OBJECTIU I CONTEXT ("EL PERQUÈ") */}
      <section className={`p-6 rounded-2xl border space-y-5 shadow-2xs ${cardBg}`}>
        <div className="flex items-center gap-2.5 border-b pb-3 border-current/10">
          <div className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <FlaskConical className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-serif text-lg font-bold">1. Objectiu i Context (El perquè de la prova)</h2>
            <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
              Defineix què vols comprovar, quina àrea del taller implica i quins materials o equips hi intervenen.
            </p>
          </div>
        </div>

        {/* Àrees del taller */}
        <div className="space-y-2">
          <label className="block text-xs font-bold uppercase tracking-wider opacity-70">
            Àrees del taller implicades
          </label>
          <div className="flex flex-wrap gap-2">
            {availableAreas.map((area) => {
              const selected = (form.arees || []).includes(area);
              return (
                <button
                  key={area}
                  type="button"
                  onClick={() => toggleArea(area)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer flex items-center gap-1.5 ${
                    selected
                      ? 'bg-amber-600 text-white border-amber-600 shadow-2xs'
                      : (isDark ? 'bg-slate-800/80 text-slate-300 border-slate-700 hover:border-amber-500/50' : 'bg-stone-100 text-stone-700 border-stone-200 hover:border-amber-500/50')
                  }`}
                >
                  {selected && <Check className="w-3 h-3" />}
                  <span>{area}</span>
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-2 max-w-sm pt-1">
            <input
              type="text"
              value={newCustomArea}
              onChange={(e) => setNewCustomArea(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddCustomArea(); } }}
              placeholder="Afegir una altra àrea personalitzada..."
              className={`flex-1 px-3 py-1.5 rounded-lg border text-xs outline-none ${inputCls}`}
            />
            <button
              type="button"
              onClick={handleAddCustomArea}
              className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                isDark ? 'bg-slate-800 border-slate-700 hover:bg-slate-700' : 'bg-stone-100 border-stone-300 hover:bg-stone-200'
              }`}
            >
              + Afegir
            </button>
          </div>
        </div>

        {/* Dates i Materials */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider opacity-70 mb-1">
              Data d'inici
            </label>
            <input
              type="date"
              value={form.dataInici || ''}
              onChange={(e) => updateField('dataInici', e.target.value)}
              className={`w-full px-3 py-2 rounded-xl border text-xs font-mono outline-none ${inputCls}`}
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider opacity-70 mb-1">
              Data de tancament / revisió
            </label>
            <input
              type="date"
              value={form.dataFi || ''}
              onChange={(e) => updateField('dataFi', e.target.value)}
              className={`w-full px-3 py-2 rounded-xl border text-xs font-mono outline-none ${inputCls}`}
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider opacity-70 mb-1">
              Materials / Equips implicats
            </label>
            <input
              type="text"
              value={form.materials || ''}
              onChange={(e) => updateField('materials', e.target.value)}
              placeholder="Ex: Contraxapat de til·ler 3mm, vernís ecològic mat..."
              className={`w-full px-3 py-2 rounded-xl border text-xs outline-none ${inputCls}`}
            />
          </div>
        </div>

        {/* El perquè / Hipòtesi */}
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider opacity-70 mb-1">
            Motivació, objectiu i hipòtesi inicial
          </label>
          <textarea
            rows={4}
            value={form.objectiu || ''}
            onChange={(e) => updateField('objectiu', e.target.value)}
            placeholder="Explica per què cal fer aquesta prova, quin problema o dubte resol i quin resultat esperes obtenir..."
            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm leading-relaxed outline-none resize-y ${inputCls}`}
          />
        </div>

        {/* Etiquetes */}
        <div className="space-y-2">
          <label className="block text-xs font-bold uppercase tracking-wider opacity-70 flex items-center gap-1.5">
            <Tag className="w-3.5 h-3.5" /> Etiquetes de cerca ràpida
          </label>
          <div className="flex flex-wrap items-center gap-2">
            {(form.etiquetes || []).map(tag => (
              <span
                key={tag}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-mono border ${
                  isDark ? 'bg-slate-800 border-slate-700 text-amber-300' : 'bg-amber-50 border-amber-200 text-amber-900'
                }`}
              >
                #{tag}
                <button type="button" onClick={() => handleRemoveTag(tag)} className="hover:text-rose-500 cursor-pointer">
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={newTagInput}
                onChange={(e) => setNewTagInput(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddTag(); } }}
                placeholder="Nova etiqueta..."
                className={`px-2.5 py-1 rounded-lg border text-xs outline-none w-36 ${inputCls}`}
              />
              <button
                type="button"
                onClick={handleAddTag}
                className={`px-2.5 py-1 rounded-lg border text-xs font-semibold cursor-pointer ${
                  isDark ? 'bg-slate-800 border-slate-700 hover:bg-slate-700' : 'bg-stone-100 border-stone-300 hover:bg-stone-200'
                }`}
              >
                +
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. PROTOCOL / PASSOS A DONAR */}
      <section className={`p-6 rounded-2xl border space-y-5 shadow-2xs ${cardBg}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3 border-current/10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <ListChecks className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-bold">2. Protocol i Passos a seguir</h2>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
                Estableix el mètode pas a pas perquè la prova sigui repetible i ordenada.
              </p>
            </div>
          </div>
          {passos.length > 0 && (
            <span className={`text-xs font-mono font-bold px-3 py-1 rounded-full self-start sm:self-auto ${
              passosCompletats === passos.length
                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                : (isDark ? 'bg-slate-800 text-slate-300' : 'bg-stone-100 text-stone-700')
            }`}>
              {passosCompletats} / {passos.length} passos completats
            </span>
          )}
        </div>

        {/* Llista de passos */}
        {passos.length > 0 && (
          <div className="space-y-2.5">
            {passos.map((pas, idx) => (
              <div
                key={pas.id}
                className={`p-3.5 rounded-xl border flex items-start gap-3 transition-all ${subCardBg} ${
                  pas.completat ? 'opacity-75' : ''
                }`}
              >
                <input
                  type="checkbox"
                  checked={Boolean(pas.completat)}
                  onChange={() => handleTogglePas(pas.id)}
                  className="mt-1 w-4 h-4 accent-amber-600 rounded cursor-pointer shrink-0"
                />
                <span className="font-mono text-xs font-bold opacity-50 mt-0.5 shrink-0">
                  {idx + 1}.
                </span>
                <div className="flex-1 min-w-0 space-y-1">
                  <input
                    type="text"
                    value={pas.titol}
                    onChange={(e) => handleUpdatePas(pas.id, 'titol', e.target.value)}
                    className={`w-full text-sm font-semibold bg-transparent outline-none border-b border-transparent focus:border-amber-500 ${
                      pas.completat ? 'line-through opacity-70' : ''
                    }`}
                  />
                  <textarea
                    rows={1}
                    value={pas.detall || ''}
                    onChange={(e) => handleUpdatePas(pas.id, 'detall', e.target.value)}
                    placeholder="Explicació o detall d'aquest pas..."
                    className={`w-full text-xs bg-transparent outline-none resize-y ${
                      isDark ? 'text-slate-400' : 'text-stone-600'
                    }`}
                  />
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => handleMovePas(idx, -1)}
                    className="p-1 rounded hover:bg-current/10 disabled:opacity-25 cursor-pointer"
                    title="Pujar pas"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === passos.length - 1}
                    onClick={() => handleMovePas(idx, 1)}
                    className="p-1 rounded hover:bg-current/10 disabled:opacity-25 cursor-pointer"
                    title="Baixar pas"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePas(pas.id)}
                    className="p-1 rounded text-rose-500 hover:bg-rose-500/10 cursor-pointer"
                    title="Eliminar pas"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Formulari afegir pas */}
        <form onSubmit={handleAddPas} className={`p-4 rounded-xl border space-y-2.5 ${subCardBg}`}>
          <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
            <input
              type="text"
              value={newPasTitol}
              onChange={(e) => setNewPasTitol(e.target.value)}
              placeholder="Títol del nou pas (ex: Tallar 3 provetes de til·ler de 10x10cm)..."
              className={`md:col-span-5 px-3 py-2 rounded-lg border text-xs font-semibold outline-none ${inputCls}`}
            />
            <input
              type="text"
              value={newPasDetall}
              onChange={(e) => setNewPasDetall(e.target.value)}
              placeholder="Explicació opcional del pas..."
              className={`md:col-span-5 px-3 py-2 rounded-lg border text-xs outline-none ${inputCls}`}
            />
            <button
              type="submit"
              disabled={!newPasTitol.trim()}
              className="md:col-span-2 px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Afegir pas</span>
            </button>
          </div>
        </form>
      </section>

      {/* 3. DIARI D'ITERACIONS I RESULTATS EN EL TEMPS */}
      <section className={`p-6 rounded-2xl border space-y-5 shadow-2xs ${cardBg}`}>
        <div className="flex items-center justify-between border-b pb-3 border-current/10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-sky-500/15 text-sky-600 dark:text-sky-400 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-bold">3. Diari d'Iteracions i Resultats</h2>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
                Anota cada prova, mostra o observació al llarg del temps per recopilar evidències abans d'extreure conclusions.
              </p>
            </div>
          </div>
          <span className="text-xs font-mono opacity-60">{iteracions.length} anotacions</span>
        </div>

        {/* Formulari nova anotació */}
        <form onSubmit={handleAddIteracio} className={`p-4 rounded-xl border space-y-3 ${subCardBg}`}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider opacity-70 mb-1">Data i hora</label>
              <input
                type="datetime-local"
                value={newLogData}
                onChange={(e) => setNewLogData(e.target.value)}
                className={`w-full px-3 py-1.5 rounded-lg border text-xs font-mono outline-none ${inputCls}`}
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider opacity-70 mb-1">Etiqueta / Mostra</label>
              <input
                type="text"
                value={newLogTitol}
                onChange={(e) => setNewLogTitol(e.target.value)}
                placeholder="Ex: Mostra A, Dia 7 d'assecat, Prova #2..."
                className={`w-full px-3 py-1.5 rounded-lg border text-xs outline-none ${inputCls}`}
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold uppercase tracking-wider opacity-70 mb-1">Paràmetres aplicats (opcional)</label>
              <input
                type="text"
                value={newLogParametres}
                onChange={(e) => setNewLogParametres(e.target.value)}
                placeholder="Ex: 65% potència / 220°C / 2 capes..."
                className={`w-full px-3 py-1.5 rounded-lg border text-xs font-mono outline-none ${inputCls}`}
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold uppercase tracking-wider opacity-70 mb-1">Resultats i observacions</label>
            <textarea
              rows={2}
              value={newLogResultat}
              onChange={(e) => setNewLogResultat(e.target.value)}
              placeholder="Anota què ha passat, comportament del material, defectes o encerts observats..."
              className={`w-full px-3 py-2 rounded-lg border text-xs leading-relaxed outline-none resize-y ${inputCls}`}
            />
          </div>

          <div className="flex items-center justify-between flex-wrap gap-3">
            <div className="flex items-center gap-1.5 text-xs">
              <span className="opacity-70 text-[11px] font-semibold">Valoració resultat:</span>
              {[1, 2, 3, 4, 5].map(st => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setNewLogValoracio(newLogValoracio === st ? 0 : st)}
                  className="cursor-pointer p-0.5 transition-transform hover:scale-110"
                >
                  <Star className={`w-4 h-4 ${st <= newLogValoracio ? 'fill-amber-400 text-amber-400' : 'opacity-30'}`} />
                </button>
              ))}
            </div>

            <button
              type="submit"
              disabled={!newLogResultat.trim() && !newLogTitol.trim()}
              className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Registrar anotació</span>
            </button>
          </div>
        </form>

        {/* Llista cronològica d'iteracions */}
        {iteracions.length === 0 ? (
          <p className={`text-xs text-center py-6 italic ${isDark ? 'text-slate-500' : 'text-stone-400'}`}>
            Encara no hi ha cap anotació registrada en aquesta prova.
          </p>
        ) : (
          <div className="space-y-3">
            {iteracions.map((it) => {
              const isEditingThis = editingLogId === it.id && editingLogDraft;
              if (isEditingThis) {
                return (
                  <div key={it.id} className={`p-4 rounded-xl border-2 border-sky-500/60 space-y-3 ${subCardBg}`}>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider opacity-70 mb-1">Data i hora</label>
                        <input
                          type="datetime-local"
                          value={editingLogDraft.data}
                          onChange={(e) => setEditingLogDraft(prev => ({ ...prev, data: e.target.value }))}
                          className={`w-full px-3 py-1.5 rounded-lg border text-xs font-mono outline-none ${inputCls}`}
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider opacity-70 mb-1">Etiqueta / Mostra</label>
                        <input
                          type="text"
                          value={editingLogDraft.titol}
                          onChange={(e) => setEditingLogDraft(prev => ({ ...prev, titol: e.target.value }))}
                          className={`w-full px-3 py-1.5 rounded-lg border text-xs font-semibold outline-none ${inputCls}`}
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase tracking-wider opacity-70 mb-1">Paràmetres aplicats</label>
                        <input
                          type="text"
                          value={editingLogDraft.parametres}
                          onChange={(e) => setEditingLogDraft(prev => ({ ...prev, parametres: e.target.value }))}
                          className={`w-full px-3 py-1.5 rounded-lg border text-xs font-mono outline-none ${inputCls}`}
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider opacity-70 mb-1">Resultats i observacions</label>
                      <textarea
                        rows={4}
                        value={editingLogDraft.resultat}
                        onChange={(e) => setEditingLogDraft(prev => ({ ...prev, resultat: e.target.value }))}
                        className={`w-full px-3 py-2 rounded-lg border text-xs leading-relaxed outline-none resize-y ${inputCls}`}
                      />
                    </div>

                    <div className="flex items-center justify-between flex-wrap gap-3">
                      <div className="flex items-center gap-1.5 text-xs">
                        <span className="opacity-70 text-[11px] font-semibold">Valoració:</span>
                        {[1, 2, 3, 4, 5].map(st => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setEditingLogDraft(prev => ({ ...prev, valoracio: prev.valoracio === st ? 0 : st }))}
                            className="cursor-pointer p-0.5 transition-transform hover:scale-110"
                          >
                            <Star className={`w-4 h-4 ${st <= editingLogDraft.valoracio ? 'fill-amber-400 text-amber-400' : 'opacity-30'}`} />
                          </button>
                        ))}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleCancelEditIteracio}
                          className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${
                            isDark ? 'border-slate-700 hover:bg-slate-800 text-slate-300' : 'border-stone-300 hover:bg-stone-100 text-stone-700'
                          }`}
                        >
                          Cancel·lar
                        </button>
                        <button
                          type="button"
                          onClick={handleSaveEditIteracio}
                          className="px-3.5 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Aplicar canvis</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div key={it.id} className={`p-4 rounded-xl border space-y-2 ${subCardBg}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-sky-500/15 text-sky-600 dark:text-sky-400 font-semibold">
                        {it.data ? it.data.replace('T', ' · ') : ''}
                      </span>
                      <span className="font-bold text-sm">{it.titol}</span>
                      {it.parametres && (
                        <span className={`font-mono text-[11px] px-2 py-0.5 rounded border ${
                          isDark ? 'bg-slate-900 border-slate-700 text-amber-300' : 'bg-white border-stone-200 text-amber-800'
                        }`}>
                          {it.parametres}
                        </span>
                      )}
                      {it.valoracio > 0 && (
                        <span className="inline-flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map(st => (
                            <Star key={st} className={`w-3 h-3 ${st <= it.valoracio ? 'fill-amber-400 text-amber-400' : 'opacity-20'}`} />
                          ))}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleStartEditIteracio(it)}
                        className="p-1 text-sky-600 dark:text-sky-400 hover:bg-sky-500/10 rounded cursor-pointer"
                        title="Editar anotació"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteIteracio(it.id)}
                        className="p-1 text-rose-500 hover:bg-rose-500/10 rounded cursor-pointer"
                        title="Eliminar anotació"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  {it.resultat && (
                    <p className={`text-xs leading-relaxed whitespace-pre-line ${isDark ? 'text-slate-300' : 'text-stone-700'}`}>
                      {it.resultat}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. TAULA DE DADES I GRÀFIQUES */}
      <TestingDataSection
        columns={Array.isArray(form.taulaColumnes) ? form.taulaColumnes : []}
        rows={Array.isArray(form.taulaFiles) ? form.taulaFiles : []}
        chartConfig={form.graficaConfig || {}}
        provaCodi={form.codi}
        isDark={isDark}
        onChangeData={({ taulaColumnes, taulaFiles, graficaConfig }) => {
          setForm(prev => ({
            ...prev,
            taulaColumnes,
            taulaFiles,
            graficaConfig
          }));
          setHasUnsavedChanges(true);
        }}
      />

      {/* 5. GALERIA D'IMATGES I COMPARATIVA VISUAL */}
      <section className={`p-6 rounded-2xl border space-y-5 shadow-2xs ${cardBg}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3 border-current/10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-violet-500/15 text-violet-600 dark:text-violet-400 flex items-center justify-center">
              <ImageIcon className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-bold">5. Galeria d'Imatges i Mostres</h2>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
                Documenta visualment les provetes, detalls d'acabat o evolució i compara dues mostres costat a costat.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {imatges.length >= 2 && (
              <button
                type="button"
                onClick={() => {
                  setCompareMode(!compareMode);
                  setCompareSelection([]);
                }}
                className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all ${
                  compareMode
                    ? 'bg-violet-600 text-white border-violet-600'
                    : (isDark ? 'border-slate-700 hover:bg-slate-800 text-slate-300' : 'border-stone-300 hover:bg-stone-100 text-stone-700')
                }`}
              >
                <Columns2 className="w-3.5 h-3.5" />
                <span>{compareMode ? 'Cancel·lar comparativa' : 'Comparar 2 imatges'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploadingImg}
              className="px-3.5 py-1.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>{uploadingImg ? 'Pujant...' : 'Pujar fotos'}</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileUpload}
              className="hidden"
            />
          </div>
        </div>

        {/* Barra d'ajuda del mode comparativa */}
        {compareMode && (
          <div className="p-3 rounded-xl bg-violet-500/10 border border-violet-500/30 flex items-center justify-between gap-3 flex-wrap text-xs">
            <span className="font-semibold text-violet-700 dark:text-violet-300">
              Selecciona 2 imatges de la galeria per comparar-les costat a costat ({compareSelection.length}/2 seleccionades).
            </span>
            {compareSelection.length === 2 && (
              <button
                type="button"
                onClick={() => setShowCompareModal(true)}
                className="px-3.5 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-bold cursor-pointer"
              >
                Obrir Comparativa
              </button>
            )}
          </div>
        )}

        {/* Afegir imatge per URL o ruta */}
        <div className="flex items-center gap-2 max-w-lg">
          <input
            type="text"
            value={newImgUrl}
            onChange={(e) => setNewImgUrl(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddImageUrl(); } }}
            placeholder="O enganxa una ruta/URL d'imatge existent..."
            className={`flex-1 px-3 py-1.5 rounded-lg border text-xs font-mono outline-none ${inputCls}`}
          />
          <button
            type="button"
            onClick={handleAddImageUrl}
            disabled={!newImgUrl.trim()}
            className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer disabled:opacity-40 ${
              isDark ? 'bg-slate-800 border-slate-700 hover:bg-slate-700' : 'bg-stone-100 border-stone-300 hover:bg-stone-200'
            }`}
          >
            + Afegir URL
          </button>
        </div>

        {/* Graella d'imatges */}
        {imatges.length === 0 ? (
          <p className={`text-xs text-center py-6 italic ${isDark ? 'text-slate-500' : 'text-stone-400'}`}>
            Sense imatges adjuntes. Pots pujar fotografies des de l'ordinador o mòbil.
          </p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {imatges.map((im) => {
              const resolved = resolveTestingImg(im.url);
              const isSelectedCompare = compareSelection.includes(im.id);
              return (
                <div
                  key={im.id}
                  className={`rounded-xl border overflow-hidden transition-all ${subCardBg} ${
                    isSelectedCompare ? 'ring-2 ring-violet-500 border-violet-500' : ''
                  }`}
                >
                  <div
                    onClick={() => compareMode ? toggleCompareSelect(im.id) : setLightboxImg({ ...im, resolved })}
                    className="aspect-[4/3] bg-black/10 relative overflow-hidden cursor-pointer group"
                  >
                    <img
                      src={resolved}
                      alt={im.etiqueta || 'Mostra de prova'}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    {compareMode && (
                      <div className={`absolute top-2 left-2 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shadow ${
                        isSelectedCompare ? 'bg-violet-600 text-white' : 'bg-black/60 text-white'
                      }`}>
                        {isSelectedCompare ? compareSelection.indexOf(im.id) + 1 : '+'}
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); handleDeleteImg(im.id); }}
                      className="absolute top-2 right-2 p-1.5 rounded-full bg-black/65 hover:bg-rose-600 text-white transition-colors cursor-pointer"
                      title="Eliminar imatge"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="p-2.5 space-y-1">
                    <input
                      type="text"
                      value={im.etiqueta || ''}
                      onChange={(e) => handleUpdateImgLabel(im.id, e.target.value)}
                      placeholder="Peu de foto / etiqueta de mostra..."
                      className="w-full text-xs font-medium bg-transparent outline-none border-b border-transparent focus:border-violet-500"
                    />
                    {im.data && (
                      <span className="block text-[10px] font-mono opacity-50">{im.data}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* 6. CONCLUSIÓ FINAL I MODE DE TREBALL ESTABLERT */}
      <section className={`p-6 rounded-2xl border space-y-5 shadow-2xs ${cardBg}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-3 border-current/10">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <Award className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-serif text-lg font-bold">6. Conclusió Final i Mode de Treball</h2>
              <p className={`text-xs ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
                Sintetitza l'aprenentatge final i fixa els paràmetres o procediment aprovat per al futur del taller.
              </p>
            </div>
          </div>

          <select
            value={form.veredicte || 'pendent'}
            onChange={(e) => updateField('veredicte', e.target.value)}
            className={`px-3.5 py-2 rounded-xl border text-xs font-bold outline-none cursor-pointer ${inputCls}`}
          >
            {TESTING_VEREDICTES.map(v => (
              <option key={v.id} value={v.id}>{v.label}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-bold uppercase tracking-wider opacity-70 mb-1">
            Desenvolupament del resultat final i conclusions
          </label>
          <textarea
            rows={4}
            value={form.conclusio || ''}
            onChange={(e) => updateField('conclusio', e.target.value)}
            placeholder="Resum detallat de què s'ha après, què ha funcionat, què cal evitar i raonament del veredicte..."
            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm leading-relaxed outline-none resize-y ${inputCls}`}
          />
        </div>

        <div className={`p-4 rounded-xl border-2 space-y-2 ${
          form.veredicte === 'validat'
            ? (isDark ? 'bg-emerald-950/30 border-emerald-700/60' : 'bg-emerald-50/70 border-emerald-300')
            : subCardBg
        }`}>
          <label className="block text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Paràmetres / Procediment Estàndard Aprovat (Consulta ràpida)</span>
          </label>
          <textarea
            rows={3}
            value={form.estandardAprovat || ''}
            onChange={(e) => updateField('estandardAprovat', e.target.value)}
            placeholder="Escriu aquí la recepta o mode de treball definitiu (ex: Contraxapat til·ler 3mm -> Tall 80% potència / 12 mm/s / 1 passada; polit gra 240 + 2 capes vernís ecològic mat)..."
            className={`w-full px-3.5 py-2.5 rounded-xl border text-sm font-medium leading-relaxed outline-none resize-y ${inputCls}`}
          />
          <p className="text-[11px] opacity-65">
            Quan el veredicte sigui <strong>«Validat com a estàndard»</strong>, aquest quadre apareixerà destacat a la pestanya <em>Estàndards Validats</em> com a manual del taller.
          </p>
        </div>
      </section>

      {/* Lightbox imatge única */}
      {lightboxImg && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[1100] bg-black/90 backdrop-blur-xs flex flex-col items-center justify-center p-4 cursor-zoom-out"
          onClick={() => setLightboxImg(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxImg(null)}
            className="absolute top-4 right-4 p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
          <img
            src={lightboxImg.resolved}
            alt={lightboxImg.etiqueta || ''}
            className="max-h-[82vh] max-w-[92vw] object-contain rounded-xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
          {lightboxImg.etiqueta && (
            <p className="mt-3 text-white/90 text-sm font-medium bg-black/50 px-4 py-1.5 rounded-full">
              {lightboxImg.etiqueta}
            </p>
          )}
        </div>,
        document.body
      )}

      {/* Modal Comparativa 2 imatges */}
      {showCompareModal && compareImgs.length === 2 && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[1100] bg-black/92 backdrop-blur-xs flex flex-col p-4 sm:p-6"
          onClick={() => setShowCompareModal(false)}
        >
          <div className="flex items-center justify-between text-white pb-4 max-w-6xl w-full mx-auto">
            <h3 className="font-serif text-lg font-bold flex items-center gap-2">
              <Columns2 className="w-5 h-5 text-violet-400" />
              <span>Comparativa visual de mostres</span>
            </h3>
            <button
              type="button"
              onClick={() => setShowCompareModal(false)}
              className="p-2 rounded-full bg-white/10 hover:bg-white/20 text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div
            className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-4 max-w-6xl w-full mx-auto min-h-0"
            onClick={(e) => e.stopPropagation()}
          >
            {compareImgs.map((im, i) => (
              <div key={im.id} className="bg-slate-900/90 border border-slate-700 rounded-2xl p-3 flex flex-col min-h-0">
                <div className="flex items-center justify-between text-xs text-slate-300 pb-2">
                  <span className="font-bold text-violet-300">Mostra {i + 1}: {im.etiqueta || 'Sense etiqueta'}</span>
                  <span className="font-mono opacity-60">{im.data || ''}</span>
                </div>
                <div className="flex-1 min-h-0 flex items-center justify-center overflow-hidden rounded-xl bg-black/40">
                  <img
                    src={resolveTestingImg(im.url)}
                    alt={im.etiqueta || ''}
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>,
        document.body
      )}
      {/* Modal Informe PDF / Impressió */}
      {showReportModal && (
        <TestingReportModal
          prova={form}
          onClose={() => setShowReportModal(false)}
        />
      )}
    </div>
  );
}
