import React, { useState, useEffect, useMemo } from 'react';
import {
  ArrowLeft, Sun, Moon, FlaskConical, Plus, Search, Award,
  ListChecks, Clock, Image as ImageIcon, CheckCircle2, Sparkles, X, Table2
} from 'lucide-react';
import { db } from '../../firebase';
import { collection, doc, onSnapshot, setDoc, deleteDoc } from 'firebase/firestore';
import { getScreenTheme, setScreenTheme, THEME_CHANGED_EVENT } from '../../utils/themeUtils';
import { resolveMediaUrl } from '../../utils/mediaUtils';
import {
  TESTING_AREES_DEFAULT,
  TESTING_ESTATS,
  TESTING_VEREDICTES,
  generateNextTestingCode,
  getTodayISO,
  sanitizeTestingData
} from './testingConstants';
import TestingDetailView from './TestingDetailView';

export default function TestingApp({ setActiveTab }) {
  const [isDark, setIsDark] = useState(() => getScreenTheme('testing') === 'dark');
  const [proves, setProves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedProvaId, setSelectedProvaId] = useState(null);

  // Filtres del tauler
  const [activeSubTab, setActiveSubTab] = useState('totes'); // 'totes' | 'estandards'
  const [searchQuery, setSearchQuery] = useState('');
  const [filterArea, setFilterArea] = useState('Totes');
  const [filterEstat, setFilterEstat] = useState('tots');

  // Escolta canvis globals de tema
  useEffect(() => {
    const handler = (e) => {
      if (!sessionStorage.getItem('theme_override_testing')) {
        setIsDark(e.detail === 'dark');
      }
    };
    window.addEventListener(THEME_CHANGED_EVENT, handler);
    return () => window.removeEventListener(THEME_CHANGED_EVENT, handler);
  }, []);

  const handleToggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    setScreenTheme('testing', next ? 'dark' : 'light');
  };

  // Sincronització en temps real amb Firestore ('testing_proves')
  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'testing_proves'),
      (snapshot) => {
        const list = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (b.dataModificacio || b.dataCreacio || '').localeCompare(a.dataModificacio || a.dataCreacio || ''));
        setProves(list);
        setLoading(false);
      },
      (err) => {
        console.warn("Error sincronitzant testing_proves:", err);
        setLoading(false);
      }
    );
    return () => unsub();
  }, []);

  // Recollir totes les àrees personalitzades creades en proves existents
  const allAreas = useMemo(() => {
    const set = new Set(TESTING_AREES_DEFAULT);
    proves.forEach(p => {
      (p.arees || []).forEach(a => { if (a) set.add(a); });
    });
    return Array.from(set);
  }, [proves]);

  const selectedProva = useMemo(
    () => proves.find(p => p.id === selectedProvaId) || null,
    [proves, selectedProvaId]
  );

  // Crear nova prova i obrir-la directament
  const handleCreateProva = async () => {
    const newId = `tst-${Date.now()}`;
    const nextCode = generateNextTestingCode(proves);
    const nowIso = new Date().toISOString();
    const novaProva = {
      id: newId,
      codi: nextCode,
      titol: '',
      arees: [],
      estat: 'en_curs',
      veredicte: 'pendent',
      dataInici: getTodayISO(),
      dataFi: '',
      materials: '',
      objectiu: '',
      etiquetes: [],
      passos: [],
      iteracions: [],
      taulaColumnes: [],
      taulaFiles: [],
      graficaConfig: { type: 'line', xColId: '', yColIds: [] },
      imatges: [],
      conclusio: '',
      estandardAprovat: '',
      dataCreacio: nowIso,
      dataModificacio: nowIso
    };

    try {
      const { id, ...payload } = novaProva;
      await setDoc(doc(db, 'testing_proves', newId), sanitizeTestingData(payload));
      setSelectedProvaId(newId);
    } catch (err) {
      alert("No s'ha pogut crear la prova a Firestore: " + err.message);
    }
  };

  const handleSaveProva = async (updatedProva) => {
    const { id, ...payload } = updatedProva;
    await setDoc(doc(db, 'testing_proves', id), sanitizeTestingData(payload), { merge: true });
  };

  const handleDeleteProva = async (provaId) => {
    try {
      await deleteDoc(doc(db, 'testing_proves', provaId));
      if (selectedProvaId === provaId) setSelectedProvaId(null);
    } catch (err) {
      alert("Error eliminant la prova: " + err.message);
    }
  };

  // Estadístiques ràpides
  const stats = useMemo(() => {
    const total = proves.length;
    const actives = proves.filter(p => p.estat === 'en_curs' || p.estat === 'observacio').length;
    const concloses = proves.filter(p => p.estat === 'conclosa').length;
    const estandards = proves.filter(p => p.veredicte === 'validat').length;
    return { total, actives, concloses, estandards };
  }, [proves]);

  // Proves filtrades
  const filteredProves = useMemo(() => {
    return proves.filter(p => {
      if (activeSubTab === 'estandards' && p.veredicte !== 'validat') return false;
      if (filterArea !== 'Totes' && !(p.arees || []).includes(filterArea)) return false;
      if (filterEstat !== 'tots' && (p.estat || 'planificada') !== filterEstat) return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const hay = [
          p.codi,
          p.titol,
          p.objectiu,
          p.materials,
          p.conclusio,
          p.estandardAprovat,
          ...(p.arees || []),
          ...(p.etiquetes || [])
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [proves, activeSubTab, filterArea, filterEstat, searchQuery]);

  const getEstatObj = (id) => TESTING_ESTATS.find(e => e.id === id) || TESTING_ESTATS[0];
  const getVeredicteObj = (id) => TESTING_VEREDICTES.find(v => v.id === id) || TESTING_VEREDICTES[0];

  const resolveThumb = (url) => {
    if (!url) return '';
    if (url.startsWith('data:') || url.startsWith('http://') || url.startsWith('https://')) return url;
    return resolveMediaUrl(url);
  };

  return (
    <div className={`min-h-screen transition-colors ${
      isDark ? 'bg-slate-950 text-slate-100' : 'bg-[#F8F6F2] text-stone-900'
    }`}>
      {/* CAPÇALERA SUPERIOR DE TESTING */}
      <header className={`sticky top-0 z-30 border-b backdrop-blur-md ${
        isDark ? 'bg-slate-900/95 border-slate-800' : 'bg-white/95 border-stone-200'
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setActiveTab('gestio')}
              className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 ${
                isDark
                  ? 'border-slate-700 hover:bg-slate-800 text-slate-300'
                  : 'border-stone-200 hover:bg-stone-100 text-stone-700'
              }`}
              title="Tornar al Panell de Gestió"
            >
              <ArrowLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Gestió</span>
            </button>

            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-700 text-white flex items-center justify-center shadow-sm shrink-0">
                <FlaskConical className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h1 className="font-serif text-lg sm:text-xl font-bold leading-tight truncate">
                  Testing
                </h1>
                <p className={`text-[11px] truncate ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
                  Laboratori de Proves i R+D del Taller
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCreateProva}
              className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Nova Prova</span>
            </button>

            <button
              type="button"
              onClick={handleToggleTheme}
              className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                isDark
                  ? 'border-slate-700 hover:bg-slate-800 text-amber-300'
                  : 'border-stone-200 hover:bg-stone-100 text-stone-700'
              }`}
              title={isDark ? 'Canviar a tema clar' : 'Canviar a tema fosc'}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* COS PRINCIPAL */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6">
        {selectedProva ? (
          <TestingDetailView
            prova={selectedProva}
            onSave={handleSaveProva}
            onDelete={handleDeleteProva}
            onBack={() => setSelectedProvaId(null)}
            isDark={isDark}
            allCustomAreas={allAreas}
          />
        ) : (
          <div className="space-y-6">
            {/* Targetes KPI */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { label: 'Total Proves', val: stats.total, accent: isDark ? 'text-white' : 'text-stone-900' },
                { label: 'En curs / Observació', val: stats.actives, accent: 'text-amber-600 dark:text-amber-400' },
                { label: 'Concloses', val: stats.concloses, accent: 'text-sky-600 dark:text-sky-400' },
                { label: 'Estàndards Validats', val: stats.estandards, accent: 'text-emerald-600 dark:text-emerald-400' }
              ].map((k) => (
                <div
                  key={k.label}
                  className={`p-4 rounded-2xl border shadow-2xs ${
                    isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-stone-200'
                  }`}
                >
                  <span className={`block text-[11px] uppercase font-mono font-bold tracking-wider ${
                    isDark ? 'text-slate-400' : 'text-stone-500'
                  }`}>
                    {k.label}
                  </span>
                  <span className={`block text-2xl font-serif font-bold mt-1 ${k.accent}`}>
                    {k.val}
                  </span>
                </div>
              ))}
            </div>

            {/* Pestanyes de vista + Barra de filtres */}
            <div className={`p-4 rounded-2xl border space-y-4 ${
              isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-stone-200'
            }`}>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                {/* Selector Totes vs Estàndards Validats */}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveSubTab('totes')}
                    className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                      activeSubTab === 'totes'
                        ? 'bg-violet-600 text-white shadow-xs'
                        : (isDark ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-stone-100 text-stone-700 hover:bg-stone-200')
                    }`}
                  >
                    <FlaskConical className="w-3.5 h-3.5" />
                    <span>Totes les Proves ({stats.total})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveSubTab('estandards')}
                    className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                      activeSubTab === 'estandards'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : (isDark ? 'bg-slate-800 text-slate-300 hover:bg-slate-700' : 'bg-stone-100 text-stone-700 hover:bg-stone-200')
                    }`}
                  >
                    <Award className="w-3.5 h-3.5" />
                    <span>Estàndards Validats ({stats.estandards})</span>
                  </button>
                </div>

                {/* Cercador i desplegables */}
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="relative flex-1 sm:flex-initial min-w-[200px]">
                    <Search className="w-4 h-4 absolute left-3 top-2.5 opacity-40" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cercar prova, material, etiqueta..."
                      className={`w-full pl-9 pr-8 py-2 rounded-xl border text-xs outline-none ${
                        isDark
                          ? 'bg-slate-950 border-slate-700 text-slate-100 focus:border-amber-500'
                          : 'bg-stone-50 border-stone-300 text-stone-900 focus:border-amber-600'
                      }`}
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="absolute right-2.5 top-2.5 opacity-60 hover:opacity-100 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <select
                    value={filterArea}
                    onChange={(e) => setFilterArea(e.target.value)}
                    className={`px-3 py-2 rounded-xl border text-xs font-semibold outline-none cursor-pointer ${
                      isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-stone-50 border-stone-300 text-stone-800'
                    }`}
                  >
                    <option value="Totes">Totes les àrees</option>
                    {allAreas.map(a => (
                      <option key={a} value={a}>{a}</option>
                    ))}
                  </select>

                  {activeSubTab === 'totes' && (
                    <select
                      value={filterEstat}
                      onChange={(e) => setFilterEstat(e.target.value)}
                      className={`px-3 py-2 rounded-xl border text-xs font-semibold outline-none cursor-pointer ${
                        isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-stone-50 border-stone-300 text-stone-800'
                      }`}
                    >
                      <option value="tots">Tots els estats</option>
                      {TESTING_ESTATS.map(st => (
                        <option key={st.id} value={st.id}>{st.label}</option>
                      ))}
                    </select>
                  )}
                </div>
              </div>
            </div>

            {/* Llistat de Proves */}
            {loading ? (
              <div className="py-16 text-center text-xs font-mono opacity-60">
                Carregant proves del taller...
              </div>
            ) : filteredProves.length === 0 ? (
              <div className={`p-12 rounded-2xl border text-center space-y-3 ${
                isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-stone-200'
              }`}>
                <div className="w-12 h-12 rounded-2xl bg-violet-500/15 text-violet-600 dark:text-violet-400 mx-auto flex items-center justify-center">
                  <FlaskConical className="w-6 h-6" />
                </div>
                <h3 className="font-serif text-lg font-bold">
                  {proves.length === 0
                    ? 'Encara no hi ha cap prova creada'
                    : (activeSubTab === 'estandards'
                        ? 'Encara no hi ha cap estàndard validat'
                        : 'Cap prova coincideix amb els filtres actuals')}
                </h3>
                <p className={`text-xs max-w-md mx-auto ${isDark ? 'text-slate-400' : 'text-stone-500'}`}>
                  {proves.length === 0
                    ? 'Crea la teva primera prova per documentar el perquè, establir passos, anotar resultats en el temps i fixar estàndards de treball del taller.'
                    : 'Prova de netejar el cercador o crea una nova prova.'}
                </p>
                {proves.length === 0 && (
                  <button
                    type="button"
                    onClick={handleCreateProva}
                    className="mt-2 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Crear Primera Prova</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredProves.map((p) => {
                  const est = getEstatObj(p.estat);
                  const ver = getVeredicteObj(p.veredicte);
                  const passos = p.passos || [];
                  const passosFets = passos.filter(x => x.completat).length;
                  const firstImg = (p.imatges || [])[0];

                  return (
                    <article
                      key={p.id}
                      onClick={() => setSelectedProvaId(p.id)}
                      className={`group rounded-2xl border p-4 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                        isDark
                          ? 'bg-slate-900 border-slate-800 hover:border-amber-500/50'
                          : 'bg-white border-stone-200 hover:border-amber-500/60'
                      }`}
                    >
                      <div className="space-y-3">
                        {/* Capçalera targeta */}
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className={`font-mono text-[11px] font-bold px-2 py-0.5 rounded ${
                            isDark ? 'bg-amber-500/20 text-amber-300' : 'bg-amber-100 text-amber-900'
                          }`}>
                            {p.codi || 'TST'}
                          </span>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full border ${
                              isDark ? est.colorDark : est.colorLight
                            }`}>
                              {est.label}
                            </span>
                            {p.veredicte && p.veredicte !== 'pendent' && (
                              <span className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full border ${
                                isDark ? ver.badgeDark : ver.badgeLight
                              }`}>
                                {ver.label}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Miniatura + Títol */}
                        <div className="flex gap-3 items-start">
                          {firstImg?.url && (
                            <div className="w-16 h-16 rounded-xl overflow-hidden border border-current/10 shrink-0 bg-black/10">
                              <img
                                src={resolveThumb(firstImg.url)}
                                alt=""
                                className="w-full h-full object-cover"
                              />
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <h3 className="font-serif text-base font-bold leading-snug group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors line-clamp-2">
                              {p.titol || 'Prova sense títol'}
                            </h3>
                            {p.objectiu && (
                              <p className={`text-xs mt-1 line-clamp-2 leading-relaxed ${
                                isDark ? 'text-slate-400' : 'text-stone-600'
                              }`}>
                                {p.objectiu}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Àrees */}
                        {(p.arees || []).length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {p.arees.map(a => (
                              <span
                                key={a}
                                className={`text-[10px] font-semibold px-2 py-0.5 rounded-md ${
                                  isDark ? 'bg-slate-800 text-slate-300' : 'bg-stone-100 text-stone-700'
                                }`}
                              >
                                {a}
                              </span>
                            ))}
                          </div>
                        )}

                        {/* Estàndard aprovat destacat (especialment útil a la pestanya Estàndards Validats) */}
                        {p.veredicte === 'validat' && p.estandardAprovat && (
                          <div className={`p-2.5 rounded-xl border text-xs leading-relaxed ${
                            isDark
                              ? 'bg-emerald-950/40 border-emerald-800/60 text-emerald-200'
                              : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          }`}>
                            <span className="font-bold text-[10px] uppercase tracking-wider flex items-center gap-1 mb-0.5 text-emerald-600 dark:text-emerald-400">
                              <Sparkles className="w-3 h-3" /> Mode de treball aprovat
                            </span>
                            <p className="line-clamp-3 whitespace-pre-line">{p.estandardAprovat}</p>
                          </div>
                        )}
                      </div>

                      {/* Peu amb comptadors */}
                      <div className={`pt-2.5 border-t flex items-center justify-between text-[11px] font-mono ${
                        isDark ? 'border-slate-800 text-slate-400' : 'border-stone-100 text-stone-500'
                      }`}>
                        <div className="flex items-center gap-3">
                          <span className="inline-flex items-center gap-1" title="Passos">
                            <ListChecks className="w-3.5 h-3.5" /> {passosFets}/{passos.length}
                          </span>
                          <span className="inline-flex items-center gap-1" title="Anotacions del diari">
                            <Clock className="w-3.5 h-3.5" /> {(p.iteracions || []).length}
                          </span>
                          <span className="inline-flex items-center gap-1" title="Files de dades">
                            <Table2 className="w-3.5 h-3.5" /> {(p.taulaFiles || []).length}
                          </span>
                          <span className="inline-flex items-center gap-1" title="Imatges">
                            <ImageIcon className="w-3.5 h-3.5" /> {(p.imatges || []).length}
                          </span>
                        </div>
                        <span>{p.dataInici || ''}</span>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
