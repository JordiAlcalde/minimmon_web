import React, { useState, useEffect, useRef } from 'react';
import {
  Package, Building2, Layers, Cpu, Wrench, Calculator, ShoppingCart,
  Sun, Moon, ArrowLeft, Boxes, Activity, AlertTriangle, CheckCircle, Scale,
  Box, Factory, ClipboardList, ChevronDown, Cloud, Lock, Clock, Share2, Store, Link, Ruler
} from 'lucide-react';

import { db } from '../../firebase';
import {
  collection, doc, onSnapshot, setDoc, deleteDoc, writeBatch
} from 'firebase/firestore';

import MaterialsManager from './MaterialsManager';
import ProveidorsManager from './ProveidorsManager';
import GrupsManager from './GrupsManager';
import MaquinariaManager from './MaquinariaManager';
import LinkGrblManager from './LinkGrblManager';
import EncaixosManager from './EncaixosManager';
import OperacionsManager from './OperacionsManager';
import EscandallsManager from './EscandallsManager';
import CompresManager from './CompresManager';
import UnitatsManager from './UnitatsManager';
import UnitatsCompraManager from './UnitatsCompraManager';
import FabricantsManager from './FabricantsManager';
import OrdresFabricacioManager from './OrdresFabricacioManager';
import EstocProductesManager from './EstocProductesManager';
import EsdevenimentsManager from './EsdevenimentsManager';
import { ControlProduccioManager } from './ProduccioPlaceholders';
import { getScreenTheme, setScreenTheme, THEME_CHANGED_EVENT } from '../../utils/themeUtils';

import {
  INITIAL_GRUPS, INITIAL_UNITATS, INITIAL_UNITATS_COMPRA, INITIAL_FABRICANTS,
  INITIAL_PROVEIDORS, INITIAL_MATERIALS, INITIAL_MAQUINARIA, INITIAL_OPERACIONS,
  INITIAL_ESCANDALLS, INITIAL_COMPRES, INITIAL_ORDRES_FABRICACIO
} from '../../data/produccInitialData';
import { normalizeEntityIds } from '../../utils/produccIdUtils';

// Helper per netejar valors 'undefined' per a Firestore
function sanitizeData(obj) {
  if (obj === null || obj === undefined || typeof obj !== 'object') return obj ?? null;
  if (Array.isArray(obj)) return obj.map(sanitizeData);
  const clean = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      clean[key] = sanitizeData(value);
    }
  }
  return clean;
}

export default function ProduccApp({ setActiveTab }) {
  const [activeGroup, setActiveGroup] = useState(() => {
    try {
      const initSub = sessionStorage.getItem('producc_initial_subtab');
      if (initSub === 'ordres_fabricacio') return 'produccio';
      if (initSub === 'escandalls' || initSub === 'estoc_productes') return 'principal';
    } catch (e) {
      console.warn(e);
    }
    return 'principal';
  });

  const [activeProduccSubtab, setActiveProduccSubtab] = useState(() => {
    try {
      const initSub = sessionStorage.getItem('producc_initial_subtab');
      if (initSub) {
        sessionStorage.removeItem('producc_initial_subtab');
        return initSub;
      }
    } catch (e) {
      console.warn(e);
    }
    return 'materials';
  });
  const [isDark, setIsDark] = useState(() => getScreenTheme('producc') === 'dark');
  const [isSyncing, setIsSyncing] = useState(false);

  // Escolta canvis globals del tema per defecte si no s'ha triat manualment un override en aquesta sessió
  useEffect(() => {
    const handler = (e) => {
      if (!sessionStorage.getItem('theme_override_producc')) {
        setIsDark(e.detail === 'dark');
      }
    };
    window.addEventListener(THEME_CHANGED_EVENT, handler);
    return () => window.removeEventListener(THEME_CHANGED_EVENT, handler);
  }, []);

  const handleToggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    setScreenTheme('producc', next ? 'dark' : 'light');
  };

  // Application Data States (Sincronitzats amb Cloud Firestore)
  const [grups, setGrups] = useState(INITIAL_GRUPS);
  const [unitats, setUnitats] = useState(INITIAL_UNITATS);
  const [unitatsCompra, setUnitatsCompra] = useState(INITIAL_UNITATS_COMPRA);
  const [fabricants, setFabricants] = useState(INITIAL_FABRICANTS);
  const [proveidors, setProveidors] = useState(INITIAL_PROVEIDORS);
  const [materials, setMaterials] = useState(INITIAL_MATERIALS);
  const [maquinaria, setMaquinaria] = useState(INITIAL_MAQUINARIA);
  const [operacions, setOperacions] = useState(INITIAL_OPERACIONS);
  const [escandalls, setEscandalls] = useState(INITIAL_ESCANDALLS);
  const [compres, setCompres] = useState(INITIAL_COMPRES);
  const [ordresFabricacio, setOrdresFabricacio] = useState([]);
  const [esdeveniments, setEsdeveniments] = useState([]);

  // Dades del Catàleg Web per als Escandalls
  const [productes, setProductes] = useState([]);
  const [families, setFamilies] = useState([]);
  const [gammes, setGammes] = useState([]);
  const [projectes, setProjectes] = useState([]);
  const [projeccItems, setProjeccItems] = useState([]);
  const [pressupostos, setPressupostos] = useState([]);
  const [clientsPortals, setClientsPortals] = useState([]);

  // Refs to hold current state without triggering listener re-subscribes
  const stateRefs = useRef({
    grups, unitats, unitatsCompra, fabricants, proveidors,
    materials, maquinaria, operacions, escandalls, compres, ordresFabricacio, productes, esdeveniments
  });

  useEffect(() => {
    stateRefs.current = {
      grups, unitats, unitatsCompra, fabricants, proveidors,
      materials, maquinaria, operacions, escandalls, compres, ordresFabricacio, productes, esdeveniments
    };
  }, [grups, unitats, unitatsCompra, fabricants, proveidors, materials, maquinaria, operacions, escandalls, compres, ordresFabricacio, productes, esdeveniments]);

  // Sincronització en temps real amb Firestore per a cadascuna de les col·leccions
  useEffect(() => {
    const syncCollection = (collName, setLocal, initialData) => {
      return onSnapshot(collection(db, collName), async (snapshot) => {
        if (!snapshot.empty) {
          const docsData = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
          setLocal(docsData);
        } else {
          // Si la col·lecció és buida a Firestore, actualitzar sempre l'estat local a buit
          setLocal([]);

          // Només inicialitzar Firestore si hi ha dades inicials i mai s'ha marcat com a inicialitzat
          if (initialData && initialData.length > 0) {
            const seedKey = `producc_seeded_${collName}`;
            if (localStorage.getItem(seedKey)) {
              // Ja s'havia inicialitzat en el passat; si ara és buida és perquè l'usuari ho ha esborrat voluntàriament
              return;
            }
            try {
              const batch = writeBatch(db);
              initialData.forEach(item => {
                const docRef = doc(db, collName, item.id);
                const { id, ...itemData } = item;
                batch.set(docRef, sanitizeData(itemData));
              });
              await batch.commit();
              localStorage.setItem(seedKey, 'true');
            } catch (e) {
              console.warn(`Inicialització Firestore per ${collName}:`, e);
            }
          }
        }
      }, (error) => {
        console.warn(`Error onSnapshot a ${collName}:`, error);
      });
    };

    const unsubGrups = syncCollection("producc_grups", setGrups, INITIAL_GRUPS);
    const unsubUnitats = syncCollection("producc_unitats", setUnitats, INITIAL_UNITATS);
    const unsubUnitatsCompra = syncCollection("producc_unitats_compra", setUnitatsCompra, INITIAL_UNITATS_COMPRA);
    const unsubFabricants = syncCollection("producc_fabricants", setFabricants, INITIAL_FABRICANTS);
    const unsubProveidors = syncCollection("producc_proveidors", setProveidors, INITIAL_PROVEIDORS);
    const unsubMaterials = syncCollection("producc_materials", setMaterials, INITIAL_MATERIALS);
    const unsubMaquinaria = syncCollection("producc_maquinaria", setMaquinaria, INITIAL_MAQUINARIA);
    const unsubOperacions = syncCollection("producc_operacions", setOperacions, INITIAL_OPERACIONS);
    const unsubEscandalls = syncCollection("producc_escandalls", setEscandalls, INITIAL_ESCANDALLS);
    const unsubCompres = syncCollection("producc_compres", setCompres, null);
    // Ordres de Fabricació: mai repoblar automàticament amb dades de prova si queda buida
    const unsubOF = syncCollection("producc_ordres_fabricacio", setOrdresFabricacio, null);
    const unsubEsdeveniments = syncCollection("producc_esdeveniments", setEsdeveniments, null);

    // Carregar catàleg de la botiga i projectes (productes, famílies, gammes, projectes Món Mínim i Projecc)
    const unsubProductes = onSnapshot(collection(db, "productes"), (snapshot) => {
      setProductes(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (e) => console.warn("Error onSnapshot productes:", e));

    const unsubFamilies = onSnapshot(collection(db, "families"), (snapshot) => {
      setFamilies(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (e) => console.warn("Error onSnapshot families:", e));

    const unsubGammes = onSnapshot(collection(db, "gammes"), (snapshot) => {
      setGammes(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (e) => console.warn("Error onSnapshot gammes:", e));

    const unsubProjectes = onSnapshot(collection(db, "projectes"), (snapshot) => {
      setProjectes(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (e) => console.warn("Error onSnapshot projectes:", e));

    const unsubProjeccItems = onSnapshot(collection(db, "projecc_items"), (snapshot) => {
      setProjeccItems(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (e) => console.warn("Error onSnapshot projecc_items:", e));

    const unsubPressupostos = onSnapshot(collection(db, "pressupostos"), (snapshot) => {
      setPressupostos(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (e) => console.warn("Error onSnapshot pressupostos a ProduccApp:", e));

    const unsubClientsPortals = onSnapshot(collection(db, "clients_portals"), (snapshot) => {
      setClientsPortals(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (e) => console.warn("Error onSnapshot clients_portals a ProduccApp:", e));

    return () => {
      unsubGrups();
      unsubUnitats();
      unsubUnitatsCompra();
      unsubFabricants();
      unsubProveidors();
      unsubMaterials();
      unsubMaquinaria();
      unsubOperacions();
      unsubEscandalls();
      unsubCompres();
      unsubOF();
      unsubEsdeveniments();
      unsubProductes();
      unsubFamilies();
      unsubGammes();
      unsubProjectes();
      unsubProjeccItems();
      unsubPressupostos();
      unsubClientsPortals();
    };
  }, []);

  // Helper universal de canvi d'estat amb gravació immediata a Firestore
  const handleUpdateFirestoreCollection = async (collName, updater, currentList, setLocal) => {
    setIsSyncing(true);
    const nextList = typeof updater === 'function' ? updater(currentList) : updater;
    setLocal(nextList);

    try {
      const currentMap = new Map((currentList || []).map(item => [item.id, item]));
      const nextMap = new Map((nextList || []).map(item => [item.id, item]));

      // 1. Eliminar documents suprimits
      for (const [id] of currentMap) {
        if (!nextMap.has(id)) {
          await deleteDoc(doc(db, collName, id)).catch(e => console.error(`Error deleting from ${collName}:`, e));
        }
      }

      // 2. Afegir o actualitzar documents
      for (const [id, item] of nextMap) {
        const oldItem = currentMap.get(id);
        if (!oldItem || JSON.stringify(oldItem) !== JSON.stringify(item)) {
          const { id: _, ...itemData } = item;
          await setDoc(doc(db, collName, id), sanitizeData(itemData), { merge: true }).catch(e => {
            console.error(`Error saving to ${collName}:`, e);
            alert(`Error en desar a Firestore (${collName}): ${e.message || e}`);
          });
        }
      }
    } catch (e) {
      console.error(`Error de sincronització Firestore (${collName}):`, e);
    } finally {
      setTimeout(() => setIsSyncing(false), 400);
    }
  };

  // Setters vinculats directament a Firestore
  const setGrupsWithFirestore = (updater) => handleUpdateFirestoreCollection("producc_grups", updater, stateRefs.current.grups, setGrups);
  const setUnitatsWithFirestore = (updater) => handleUpdateFirestoreCollection("producc_unitats", updater, stateRefs.current.unitats, setUnitats);
  const setUnitatsCompraWithFirestore = (updater) => handleUpdateFirestoreCollection("producc_unitats_compra", updater, stateRefs.current.unitatsCompra, setUnitatsCompra);
  const setFabricantsWithFirestore = (updater) => handleUpdateFirestoreCollection("producc_fabricants", updater, stateRefs.current.fabricants, setFabricants);
  const setProveidorsWithFirestore = (updater) => handleUpdateFirestoreCollection("producc_proveidors", updater, stateRefs.current.proveidors, setProveidors);
  const setMaterialsWithFirestore = (updater) => handleUpdateFirestoreCollection("producc_materials", updater, stateRefs.current.materials, setMaterials);
  const setMaquinariaWithFirestore = (updater) => handleUpdateFirestoreCollection("producc_maquinaria", updater, stateRefs.current.maquinaria, setMaquinaria);
  const setOperacionsWithFirestore = (updater) => handleUpdateFirestoreCollection("producc_operacions", updater, stateRefs.current.operacions, setOperacions);
  const setEscandallsWithFirestore = (updater) => handleUpdateFirestoreCollection("producc_escandalls", updater, stateRefs.current.escandalls, setEscandalls);
  const setCompresWithFirestore = (updater) => handleUpdateFirestoreCollection("producc_compres", updater, stateRefs.current.compres, setCompres);
  const setOrdresFabricacioWithFirestore = (updater) => handleUpdateFirestoreCollection("producc_ordres_fabricacio", updater, stateRefs.current.ordresFabricacio, setOrdresFabricacio);
  const setEsdevenimentsWithFirestore = (updater) => handleUpdateFirestoreCollection("producc_esdeveniments", updater, stateRefs.current.esdeveniments, setEsdeveniments);
  const setProductesWithFirestore = (updater) => handleUpdateFirestoreCollection("productes", updater, stateRefs.current.productes, setProductes);

  // Auto-normalització de possibles IDs antics amb timestamps llargs cap a IDs seqüencials nets
  useEffect(() => {
    // 1. Normalitzar Unitats de Compra
    const hasLongUcomp = unitatsCompra.some(u => u.id && String(u.id).length > 10);
    if (hasLongUcomp) {
      const { updatedItems: cleanUcomp, idMap: ucompMap } = normalizeEntityIds(unitatsCompra, 'ucomp');
      setUnitatsCompraWithFirestore(cleanUcomp);

      if (ucompMap.size > 0) {
        setMaterialsWithFirestore(prevMaterials => prevMaterials.map(m => {
          let updated = false;
          let newUnitatCompraId = m.unitatCompraId;
          if (m.unitatCompraId && ucompMap.has(m.unitatCompraId)) {
            newUnitatCompraId = ucompMap.get(m.unitatCompraId);
            updated = true;
          }
          let newSupps = m.proveidorsMaterial;
          if (Array.isArray(m.proveidorsMaterial)) {
            newSupps = m.proveidorsMaterial.map(s => {
              if (s.unitatCompraId && ucompMap.has(s.unitatCompraId)) {
                updated = true;
                return { ...s, unitatCompraId: ucompMap.get(s.unitatCompraId) };
              }
              return s;
            });
          }
          return updated ? { ...m, unitatCompraId: newUnitatCompraId, proveidorsMaterial: newSupps } : m;
        }));
      }
    }

    // 2. Normalitzar Grups
    const hasLongGrup = grups.some(g => g.id && String(g.id).length > 10);
    if (hasLongGrup) {
      const { updatedItems: cleanGrups, idMap: grupMap } = normalizeEntityIds(grups, 'grup');
      setGrupsWithFirestore(cleanGrups);
      if (grupMap.size > 0) {
        setMaterialsWithFirestore(prev => prev.map(m => (m.grupId && grupMap.has(m.grupId)) ? { ...m, grupId: grupMap.get(m.grupId) } : m));
      }
    }

    // 3. Normalitzar Fabricants
    const hasLongFab = fabricants.some(f => f.id && String(f.id).length > 10);
    if (hasLongFab) {
      const { updatedItems: cleanFabricants, idMap: fabMap } = normalizeEntityIds(fabricants, 'fab');
      setFabricantsWithFirestore(cleanFabricants);
      if (fabMap.size > 0) {
        setMaterialsWithFirestore(prev => prev.map(m => (m.fabricantId && fabMap.has(m.fabricantId)) ? { ...m, fabricantId: fabMap.get(m.fabricantId) } : m));
      }
    }

    // 4. Normalitzar Proveïdors
    const hasLongProv = proveidors.some(p => p.id && String(p.id).length > 10);
    if (hasLongProv) {
      const { updatedItems: cleanProveidors, idMap: provMap } = normalizeEntityIds(proveidors, 'prov');
      setProveidorsWithFirestore(cleanProveidors);
      if (provMap.size > 0) {
        setMaterialsWithFirestore(prev => prev.map(m => (m.proPrinId && provMap.has(m.proPrinId)) ? { ...m, proPrinId: provMap.get(m.proPrinId) } : m));
      }
    }
  }, [unitatsCompra, grups, unitats, fabricants, proveidors]);

  // Quick stats
  const lowStockCount = materials.filter(m => Number(m.estocActual) <= Number(m.estocMinim)).length;
  const lowStockProductsCount = productes.filter(p => Number(p.estocActual || 0) <= (p.estocMinim !== undefined ? Number(p.estocMinim) : 2)).length;
  const pendingOrdersCount = compres.filter(c => c.estat === 'Pendent' || c.estat === 'Demanat').length;

  // Handle switching navigation group
  const handleSwitchGroup = (groupKey) => {
    setActiveGroup(groupKey);
    if (groupKey === 'principal') {
      setActiveProduccSubtab('materials');
    } else if (groupKey === 'complementaris') {
      setActiveProduccSubtab('grups');
    } else if (groupKey === 'produccio') {
      setActiveProduccSubtab('ordres_fabricacio');
    }
  };

  return (
    <div className={`min-h-screen transition-colors ${isDark ? 'dark bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
      }`}>
      {/* Dedicated Producc Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-[#FAF7F2] shadow-sm backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex items-center justify-between gap-4">

          {/* Left Side: Mínim Món Brand Logo */}
          <div className="flex items-center gap-4">
            <button
              onClick={() => setActiveTab('inici')}
              className="flex items-center gap-2 cursor-pointer focus:outline-none hover:opacity-90 transition-opacity"
              title="Tornar a Mínim Món Web"
            >
              <img
                alt="Mínim Món Logo"
                className="h-10 w-auto object-contain"
                src="https://lh3.googleusercontent.com/aida-public/AB6AXuAS8Jj-lMhj2YQ72t6WLkDSnqRoaVGgnJcBn1mFLA2dz2EbXCcs9lMmNJEzNqnPLgaQFbCFwYRuEyApwh8-QW8HnoTc93LaDdIoaaDu56EYaxyCzQQXCS5N9Ge6zVSpgg10WuYz5av2AKy8LDEC3rc0DMoEuOlnAy2jSCJuEPgLsZKrtQlS9qoL-sy8AQvR8vBKkHGZp1zvLiYEjWDbNE8PqRyExPu8HJUvtp89sPvvci3kmY0aLOuve1WHm7YE8NTqnLg"
              />
            </button>

            <button
              onClick={() => setActiveTab('inici')}
              className="p-2 rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
              title="Tornar al lloc web"
            >
              <ArrowLeft className="w-4 h-4 text-slate-600" />
              <span className="hidden sm:inline">Tornar al Web</span>
            </button>

            <button
              onClick={() => setActiveTab('privat')}
              className="p-2 rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 hover:text-slate-900 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
              title="Tornar a Gestió"
            >
              <Lock className="w-4 h-4 text-slate-600" />
              <span className="hidden sm:inline">Gestió</span>
            </button>

            <button
              onClick={() => setActiveTab('posting')}
              className="p-2 rounded-xl border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
              title="Anar a l'Estudi de Continguts Posting"
            >
              <Share2 className="w-4 h-4 text-amber-700" />
              <span className="hidden sm:inline">Posting</span>
            </button>
          </div>

          {/* Right Side: Header Title & Controls */}
          <div className="flex items-center gap-3">
            {/* Firestore Cloud Sync Badge */}
            <div
              className={`hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold shadow-xs transition-all ${isSyncing
                ? 'bg-amber-50 border-amber-300 text-amber-800'
                : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                }`}
              title="Totes les dades es guarden en temps real a Firebase Firestore"
            >
              <span className={`w-2 h-2 rounded-full ${isSyncing ? 'bg-amber-500 animate-ping' : 'bg-emerald-500 animate-pulse'}`}></span>
              <span>{isSyncing ? 'Desant a Firestore...' : 'Firestore Connectat'}</span>
            </div>

            {/* Quick Badges */}
            {lowStockCount > 0 && (
              <button
                onClick={() => {
                  setActiveGroup('principal');
                  setActiveProduccSubtab('materials');
                }}
                className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold cursor-pointer shadow-xs"
              >
                <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
                <span>{lowStockCount} Estoc Faltant</span>
              </button>
            )}

            {lowStockProductsCount > 0 && (
              <button
                onClick={() => {
                  setActiveGroup('principal');
                  setActiveProduccSubtab('estoc_productes');
                }}
                className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-semibold cursor-pointer shadow-xs"
                title="Productes amb estoc de venda igual o inferior al límit mínim"
              >
                <Boxes className="w-3.5 h-3.5 text-amber-700" />
                <span>{lowStockProductsCount} Prod. Baix Estoc</span>
              </button>
            )}

            {pendingOrdersCount > 0 && (
              <button
                onClick={() => {
                  setActiveGroup('principal');
                  setActiveProduccSubtab('compres');
                }}
                className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold cursor-pointer shadow-xs"
              >
                <ShoppingCart className="w-3.5 h-3.5 text-amber-700" />
                <span>{pendingOrdersCount} Comandes en Curs</span>
              </button>
            )}

            {/* Dark/Light mode toggle */}
            <button
              onClick={handleToggleTheme}
              className="p-2.5 rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 text-xs flex items-center gap-2 transition-all cursor-pointer shadow-xs"
              title={isDark ? "Canviar a Mode Clar de treball" : "Canviar a Mode Fosc de treball"}
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-600" /> : <Moon className="w-4 h-4 text-slate-700" />}
            </button>

            {/* Two Lines Right Title */}
            <div className="text-right border-l border-slate-300/80 pl-4">
              <h1 className="font-serif font-extrabold text-xl tracking-tight text-amber-800 leading-tight">
                Producc
              </h1>
              <p className="text-xs text-slate-500 font-medium leading-none">
                Gestió de la producció
              </p>
            </div>
          </div>
        </div>

        {/* Subtabs & Group Selector Row */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-slate-200/80">
          <div className={`flex flex-col sm:flex-row ${activeGroup === 'complementaris' ? 'sm:items-start justify-start' : 'sm:items-center justify-between'} gap-3 py-2`}>

            {/* 1. Selector Desplegable de Barres a l'Esquerra */}
            <div className={`flex items-center gap-2 shrink-0 ${activeGroup === 'complementaris' ? 'sm:pt-0.5' : ''}`}>
              <div className="relative">
                <select
                  value={activeGroup}
                  onChange={(e) => handleSwitchGroup(e.target.value)}
                  className="appearance-none pl-8 pr-8 py-1.5 rounded-xl text-xs font-bold bg-amber-800 hover:bg-amber-900 text-white border border-amber-900 shadow-sm cursor-pointer outline-none transition-all"
                  title="Seleccionar Barra de Treball"
                >
                  <option value="principal" className="bg-white text-slate-800 font-semibold">Principal</option>
                  <option value="complementaris" className="bg-white text-slate-800 font-semibold">Complementaris</option>
                  <option value="produccio" className="bg-white text-slate-800 font-semibold">Producció</option>
                </select>
                <div className="absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-amber-200">
                  {activeGroup === 'principal' && <Boxes className="w-3.5 h-3.5" />}
                  {activeGroup === 'complementaris' && <Layers className="w-3.5 h-3.5" />}
                  {activeGroup === 'produccio' && <Factory className="w-3.5 h-3.5" />}
                </div>
                <div className="absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none text-amber-200">
                  <ChevronDown className="w-3.5 h-3.5" />
                </div>
              </div>
            </div>

            {/* Separador vertical */}
            <div className="hidden sm:block h-6 w-px bg-slate-300 shrink-0 mx-1" />

            {/* 2. Botons de la Barra Seleccionada */}
            <div className={activeGroup === 'complementaris'
              ? 'flex flex-col gap-1.5 py-0.5 text-xs'
              : 'flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5 text-xs'
            }>

              {/* Barra: PRINCIPAL */}
              {activeGroup === 'principal' && (
                <>
                  <button
                    onClick={() => setActiveProduccSubtab('materials')}
                    className={`px-3.5 py-1.5 rounded-xl font-semibold flex items-center gap-2 transition-all shrink-0 cursor-pointer ${activeProduccSubtab === 'materials'
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                      }`}
                  >
                    <Package className="w-4 h-4" />
                    <span>Materials</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${activeProduccSubtab === 'materials' ? 'bg-amber-700/80 text-white' : 'bg-slate-200 text-slate-600'
                      }`}>
                      {materials.length}
                    </span>
                  </button>

                  <button
                    onClick={() => setActiveProduccSubtab('operacions')}
                    className={`px-3.5 py-1.5 rounded-xl font-semibold flex items-center gap-2 transition-all shrink-0 cursor-pointer ${activeProduccSubtab === 'operacions'
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                      }`}
                  >
                    <Wrench className="w-4 h-4" />
                    <span>Operacions</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${activeProduccSubtab === 'operacions' ? 'bg-amber-700/80 text-white' : 'bg-slate-200 text-slate-600'
                      }`}>
                      {operacions.length}
                    </span>
                  </button>

                  <button
                    onClick={() => setActiveProduccSubtab('escandalls')}
                    className={`px-3.5 py-1.5 rounded-xl font-semibold flex items-center gap-2 transition-all shrink-0 cursor-pointer ${activeProduccSubtab === 'escandalls'
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                      }`}
                  >
                    <Calculator className="w-4 h-4" />
                    <span>Escandalls</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${activeProduccSubtab === 'escandalls' ? 'bg-amber-700/80 text-white' : 'bg-slate-200 text-slate-600'
                      }`}>
                      {escandalls.length}
                    </span>
                  </button>

                  <button
                    onClick={() => setActiveProduccSubtab('compres')}
                    className={`px-3.5 py-1.5 rounded-xl font-semibold flex items-center gap-2 transition-all shrink-0 cursor-pointer ${activeProduccSubtab === 'compres'
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                      }`}
                  >
                    <ShoppingCart className="w-4 h-4" />
                    <span>Compres</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${activeProduccSubtab === 'compres' ? 'bg-amber-700/80 text-white' : 'bg-slate-200 text-slate-600'
                      }`}>
                      {compres.length}
                    </span>
                  </button>

                  <button
                    onClick={() => setActiveProduccSubtab('estoc_productes')}
                    className={`px-3.5 py-1.5 rounded-xl font-semibold flex items-center gap-2 transition-all shrink-0 cursor-pointer ${activeProduccSubtab === 'estoc_productes'
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                      }`}
                  >
                    <Boxes className="w-4 h-4" />
                    <span>Estoc Productes</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${activeProduccSubtab === 'estoc_productes' ? 'bg-amber-700/80 text-white' : 'bg-slate-200 text-slate-600'
                      }`}>
                      {productes.length}
                    </span>
                  </button>
                </>
              )}

              {/* Barra: COMPLEMENTARIS (3 línies de mida uniforme alineades a l'esquerra) */}
              {activeGroup === 'complementaris' && (
                <>
                  {/* Línia 1: Grups / Unitats mesura / Unitats compra */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      onClick={() => setActiveProduccSubtab('grups')}
                      className={`w-44 px-3 py-1.5 rounded-xl font-semibold flex items-center justify-between gap-2 transition-all shrink-0 cursor-pointer ${activeProduccSubtab === 'grups'
                        ? 'bg-amber-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                        }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <Layers className="w-4 h-4 shrink-0" />
                        <span className="truncate">Grups</span>
                      </span>
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full shrink-0 ${activeProduccSubtab === 'grups' ? 'bg-amber-700/80 text-white' : 'bg-slate-200 text-slate-600'
                        }`}>
                        {grups.length}
                      </span>
                    </button>

                    <button
                      onClick={() => setActiveProduccSubtab('unitats')}
                      className={`w-44 px-3 py-1.5 rounded-xl font-semibold flex items-center justify-between gap-2 transition-all shrink-0 cursor-pointer ${activeProduccSubtab === 'unitats'
                        ? 'bg-amber-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                        }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <Scale className="w-4 h-4 shrink-0" />
                        <span className="truncate">Unitats mesura</span>
                      </span>
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full shrink-0 ${activeProduccSubtab === 'unitats' ? 'bg-amber-700/80 text-white' : 'bg-slate-200 text-slate-600'
                        }`}>
                        {unitats.length}
                      </span>
                    </button>

                    <button
                      onClick={() => setActiveProduccSubtab('unitats_compra')}
                      className={`w-44 px-3 py-1.5 rounded-xl font-semibold flex items-center justify-between gap-2 transition-all shrink-0 cursor-pointer ${activeProduccSubtab === 'unitats_compra'
                        ? 'bg-amber-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                        }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <Box className="w-4 h-4 shrink-0" />
                        <span className="truncate">Unitats compra</span>
                      </span>
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full shrink-0 ${activeProduccSubtab === 'unitats_compra' ? 'bg-amber-700/80 text-white' : 'bg-slate-200 text-slate-600'
                        }`}>
                        {unitatsCompra.length}
                      </span>
                    </button>
                  </div>

                  {/* Línia 2: Proveïdors / Fabricants / Maquinària */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      onClick={() => setActiveProduccSubtab('proveidors')}
                      className={`w-44 px-3 py-1.5 rounded-xl font-semibold flex items-center justify-between gap-2 transition-all shrink-0 cursor-pointer ${activeProduccSubtab === 'proveidors'
                        ? 'bg-amber-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                        }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <Building2 className="w-4 h-4 shrink-0" />
                        <span className="truncate">Proveïdors</span>
                      </span>
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full shrink-0 ${activeProduccSubtab === 'proveidors' ? 'bg-amber-700/80 text-white' : 'bg-slate-200 text-slate-600'
                        }`}>
                        {proveidors.length}
                      </span>
                    </button>

                    <button
                      onClick={() => setActiveProduccSubtab('fabricants')}
                      className={`w-44 px-3 py-1.5 rounded-xl font-semibold flex items-center justify-between gap-2 transition-all shrink-0 cursor-pointer ${activeProduccSubtab === 'fabricants'
                        ? 'bg-amber-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                        }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <Factory className="w-4 h-4 shrink-0" />
                        <span className="truncate">Fabricants</span>
                      </span>
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full shrink-0 ${activeProduccSubtab === 'fabricants' ? 'bg-amber-700/80 text-white' : 'bg-slate-200 text-slate-600'
                        }`}>
                        {fabricants.length}
                      </span>
                    </button>

                    <button
                      onClick={() => setActiveProduccSubtab('maquinaria')}
                      className={`w-44 px-3 py-1.5 rounded-xl font-semibold flex items-center justify-between gap-2 transition-all shrink-0 cursor-pointer ${activeProduccSubtab === 'maquinaria'
                        ? 'bg-amber-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                        }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <Cpu className="w-4 h-4 shrink-0" />
                        <span className="truncate">Maquinària</span>
                      </span>
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full shrink-0 ${activeProduccSubtab === 'maquinaria' ? 'bg-amber-700/80 text-white' : 'bg-slate-200 text-slate-600'
                        }`}>
                        {maquinaria.length}
                      </span>
                    </button>
                  </div>

                  {/* Línia 3: Link GRBL / Encaixos */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      onClick={() => setActiveProduccSubtab('link_grbl')}
                      className={`w-44 px-3 py-1.5 rounded-xl font-semibold flex items-center justify-start gap-2 transition-all shrink-0 cursor-pointer ${activeProduccSubtab === 'link_grbl'
                        ? 'bg-amber-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                        }`}
                      title="Enllaçar múltiples fitxers .nc per a LaserGRBL en un únic fitxer"
                    >
                      <Link className="w-4 h-4 shrink-0" />
                      <span className="truncate">Link GRBL</span>
                    </button>

                    <button
                      onClick={() => setActiveProduccSubtab('encaixos')}
                      className={`w-44 px-3 py-1.5 rounded-xl font-semibold flex items-center justify-start gap-2 transition-all shrink-0 cursor-pointer ${activeProduccSubtab === 'encaixos'
                        ? 'bg-amber-600 text-white shadow-sm'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                        }`}
                      title="Calculadora de guies i mesures per a encaixos perpendiculars (Lateral i Tancat)"
                    >
                      <Ruler className="w-4 h-4 shrink-0" />
                      <span className="truncate">Encaixos</span>
                    </button>
                  </div>
                </>
              )}

              {/* Barra: PRODUCCIÓ */}
              {activeGroup === 'produccio' && (
                <>
                  <button
                    onClick={() => setActiveTab && setActiveTab('projecc')}
                    className="px-3.5 py-1.5 rounded-xl font-bold flex items-center gap-2 transition-all shrink-0 cursor-pointer bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 text-white shadow-sm"
                    title="Obrir la mini-aplicació Projecc de control de desenvolupament i cronometratge"
                  >
                    <Clock className="w-4 h-4" />
                    <span>Projecc (Desenvolupament)</span>
                  </button>

                  <button
                    onClick={() => setActiveProduccSubtab('ordres_fabricacio')}
                    className={`px-3.5 py-1.5 rounded-xl font-semibold flex items-center gap-2 transition-all shrink-0 cursor-pointer ${activeProduccSubtab === 'ordres_fabricacio'
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                      }`}
                  >
                    <ClipboardList className="w-4 h-4" />
                    <span>Ordres de Fabricació</span>
                  </button>

                  <button
                    onClick={() => setActiveProduccSubtab('estoc_productes')}
                    className={`px-3.5 py-1.5 rounded-xl font-semibold flex items-center gap-2 transition-all shrink-0 cursor-pointer ${activeProduccSubtab === 'estoc_productes'
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                      }`}
                  >
                    <Boxes className="w-4 h-4" />
                    <span>Estoc Productes</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${activeProduccSubtab === 'estoc_productes' ? 'bg-amber-700/80 text-white' : 'bg-slate-200 text-slate-600'
                      }`}>
                      {productes.length}
                    </span>
                  </button>

                  <button
                    onClick={() => setActiveProduccSubtab('esdeveniments')}
                    className={`px-3.5 py-1.5 rounded-xl font-semibold flex items-center gap-2 transition-all shrink-0 cursor-pointer ${activeProduccSubtab === 'esdeveniments'
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                      }`}
                    title="Gestió d'esdeveniments i fires d'artesans"
                  >
                    <Store className="w-4 h-4" />
                    <span>Esdeveniments</span>
                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${activeProduccSubtab === 'esdeveniments' ? 'bg-amber-700/80 text-white' : 'bg-slate-200 text-slate-600'
                      }`}>
                      {esdeveniments.length}
                    </span>
                  </button>

                  <button
                    onClick={() => setActiveProduccSubtab('control_produccio')}
                    className={`px-3.5 py-1.5 rounded-xl font-semibold flex items-center gap-2 transition-all shrink-0 cursor-pointer ${activeProduccSubtab === 'control_produccio'
                      ? 'bg-amber-600 text-white shadow-sm'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/70'
                      }`}
                  >
                    <Activity className="w-4 h-4" />
                    <span>Control de Producció</span>
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeProduccSubtab === 'materials' && (
          <MaterialsManager
            materials={materials}
            setMaterials={setMaterialsWithFirestore}
            grups={grups}
            setGrups={setGrupsWithFirestore}
            unitats={unitats}
            setUnitats={setUnitatsWithFirestore}
            unitatsCompra={unitatsCompra}
            setUnitatsCompra={setUnitatsCompraWithFirestore}
            fabricants={fabricants}
            setFabricants={setFabricantsWithFirestore}
            proveidors={proveidors}
            setProveidors={setProveidorsWithFirestore}
            compres={compres}
            ordresFabricacio={ordresFabricacio}
            isDark={isDark}
          />
        )}

        {activeProduccSubtab === 'operacions' && (
          <OperacionsManager
            operacions={operacions}
            setOperacions={setOperacionsWithFirestore}
            isDark={isDark}
          />
        )}

        {activeProduccSubtab === 'escandalls' && (
          <EscandallsManager
            escandalls={escandalls}
            setEscandalls={setEscandallsWithFirestore}
            materials={materials}
            setMaterials={setMaterialsWithFirestore}
            ordresFabricacio={ordresFabricacio}
            setOrdresFabricacio={setOrdresFabricacioWithFirestore}
            operacions={operacions}
            maquinaria={maquinaria}
            productes={productes}
            projectes={projectes}
            projeccItems={projeccItems}
            families={families}
            gammes={gammes}
            clientsPortals={clientsPortals}
            isDark={isDark}
          />
        )}

        {activeProduccSubtab === 'compres' && (
          <CompresManager
            compres={compres}
            setCompres={setCompresWithFirestore}
            materials={materials}
            setMaterials={setMaterialsWithFirestore}
            proveidors={proveidors}
            fabricants={fabricants}
            unitatsCompra={unitatsCompra}
            isDark={isDark}
          />
        )}

        {activeProduccSubtab === 'grups' && (
          <GrupsManager
            grups={grups}
            setGrups={setGrupsWithFirestore}
            materials={materials}
            isDark={isDark}
          />
        )}

        {activeProduccSubtab === 'unitats' && (
          <UnitatsManager
            unitats={unitats}
            setUnitats={setUnitatsWithFirestore}
            materials={materials}
            isDark={isDark}
          />
        )}

        {activeProduccSubtab === 'proveidors' && (
          <ProveidorsManager
            proveidors={proveidors}
            setProveidors={setProveidorsWithFirestore}
            isDark={isDark}
          />
        )}

        {activeProduccSubtab === 'fabricants' && (
          <FabricantsManager
            fabricants={fabricants}
            setFabricants={setFabricantsWithFirestore}
            materials={materials}
            isDark={isDark}
          />
        )}

        {activeProduccSubtab === 'unitats_compra' && (
          <UnitatsCompraManager
            unitatsCompra={unitatsCompra}
            setUnitatsCompra={setUnitatsCompraWithFirestore}
            materials={materials}
            isDark={isDark}
          />
        )}

        {activeProduccSubtab === 'maquinaria' && (
          <MaquinariaManager
            maquinaria={maquinaria}
            setMaquinaria={setMaquinariaWithFirestore}
            materials={materials}
            isDark={isDark}
          />
        )}

        {activeProduccSubtab === 'link_grbl' && (
          <LinkGrblManager isDark={isDark} />
        )}

        {activeProduccSubtab === 'encaixos' && (
          <EncaixosManager isDark={isDark} />
        )}

        {activeProduccSubtab === 'ordres_fabricacio' && (
          <OrdresFabricacioManager
            ordresFabricacio={ordresFabricacio}
            setOrdresFabricacio={setOrdresFabricacioWithFirestore}
            materials={materials}
            setMaterials={setMaterialsWithFirestore}
            escandalls={escandalls}
            setEscandalls={setEscandallsWithFirestore}
            compres={compres}
            productes={productes}
            setProductes={setProductesWithFirestore}
            families={families}
            gammes={gammes}
            clientsPortals={clientsPortals}
            maquinaria={maquinaria}
            operacions={operacions}
            esdeveniments={esdeveniments}
            setEsdeveniments={setEsdevenimentsWithFirestore}
            setActiveProduccSubtab={setActiveProduccSubtab}
            isDark={isDark}
          />
        )}

        {activeProduccSubtab === 'estoc_productes' && (
          <EstocProductesManager
            productes={productes}
            setProductes={setProductesWithFirestore}
            families={families}
            gammes={gammes}
            clientsPortals={clientsPortals}
            escandalls={escandalls}
            ordresFabricacio={ordresFabricacio}
            pressupostos={pressupostos}
            setActiveProduccSubtab={setActiveProduccSubtab}
            isDark={isDark}
          />
        )}

        {activeProduccSubtab === 'esdeveniments' && (
          <EsdevenimentsManager
            esdeveniments={esdeveniments}
            setEsdeveniments={setEsdevenimentsWithFirestore}
            productes={productes}
            setProductes={setProductesWithFirestore}
            families={families}
            gammes={gammes}
            clientsPortals={clientsPortals}
            ordresFabricacio={ordresFabricacio}
            setOrdresFabricacio={setOrdresFabricacioWithFirestore}
            escandalls={escandalls}
            materials={materials}
            setMaterials={setMaterialsWithFirestore}
            operacions={operacions}
            setActiveProduccSubtab={setActiveProduccSubtab}
            isDark={isDark}
          />
        )}

        {activeProduccSubtab === 'control_produccio' && (
          <ControlProduccioManager
            isDark={isDark}
          />
        )}
      </main>
    </div>
  );
}
