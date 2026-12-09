import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import Footer from './components/Footer';
import IniciSection from './components/IniciSection';
import MonsMinimsSection from './components/MonsMinimsSection';
import RegalsCatalogSection from './components/RegalsCatalogSection';
import ElTallerSection from './components/ElTallerSection';
import ContacteSection from './components/ContacteSection';
import PrivateAreaSection from './components/PrivateAreaSection';
import ProduccApp from './components/producc/ProduccApp';
import ProjeccApp from './components/projecc/ProjeccApp';
import PostingApp from './components/posting/PostingApp';
import PerFerApp from './components/perfer/PerFerApp';
import RetocApp from './components/retoc/RetocApp';
import TestingApp from './components/testing/TestingApp';
import NfcLandingSection from './components/NfcLandingSection';
import ProjectModal from './components/ProjectModal';
import LegalModal from './components/LegalModal';
import OrderTrackingModal from './components/OrderTrackingModal';
import { FloatingWhatsApp } from './components/WhatsAppButton';
import { BudgetProvider } from './context/BudgetContext';
import BudgetDrawer from './components/BudgetDrawer';
import ClientPortalView from './components/ClientPortalView';
import { db } from './firebase';
import { doc, getDoc, onSnapshot, collection, query, where, getDocs } from 'firebase/firestore';
import { STITCH_PROJECTS } from './data/stitchData';
import { THEME_STORAGE_KEY, THEME_CHANGED_EVENT } from './utils/themeUtils';

class GlobalErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error("Error global de renderitzat:", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-surface text-on-surface">
          <div className="max-w-xl w-full bg-surface-container-lowest p-8 rounded-2xl border border-error/30 shadow-xl text-center space-y-4">
            <h2 className="font-serif text-xl font-semibold text-primary">S'ha produït un error de lectura de dades</h2>
            <p className="text-xs text-on-surface-variant">
              Hi ha hagut un detall de dades incompatible al navegar per aquesta secció.
            </p>
            {this.state.error && (
              <div className="text-left bg-error/5 p-4 rounded-xl border border-error/20 space-y-2 overflow-hidden">
                <p className="font-mono text-xs font-bold text-error">{this.state.error.message || String(this.state.error)}</p>
                {this.state.error.stack && (
                  <pre className="font-mono text-[10px] text-error/80 overflow-x-auto max-h-40 whitespace-pre-wrap">
                    {this.state.error.stack}
                  </pre>
                )}
              </div>
            )}
            <button
              onClick={() => {
                this.setState({ hasError: false, error: null });
                window.location.reload();
              }}
              className="px-6 py-2.5 bg-primary text-on-primary rounded-xl text-xs font-semibold hover:bg-primary-container transition-colors cursor-pointer shadow-md"
            >
              Recarregar la pàgina
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

const CLIENT_PORTAL_CACHE_PREFIX = 'minimmon_client_portal_cache_';

function detectInitialRouteFromUrl() {
  if (typeof window === 'undefined') return { tab: 'inici', clientSlug: null, cachedPortal: null };
  try {
    const urlParams = new URLSearchParams(window.location.search);
    const hash = window.location.hash || '';

    let detectedClientSlug = urlParams.get('client');
    if (!detectedClientSlug) {
      const reservedKeys = [
        'projecte', 'producte', 'gamma', 'familia', 'seccio', 'producc', 'projecc', 'posting',
        'perfer', 'retoc', 'testing', 'nfc', 'comanda', 'seguiment', 'lang', 'idioma'
      ];
      for (const key of urlParams.keys()) {
        const k = key.toLowerCase().trim();
        if (k && !reservedKeys.includes(k) && !k.startsWith('utm_') && !k.startsWith('fbclid')) {
          detectedClientSlug = k;
          break;
        }
      }
    }

    if (detectedClientSlug) {
      const cleanSlug = detectedClientSlug.toLowerCase().trim();
      let cachedPortal = null;
      try {
        const raw = localStorage.getItem(`${CLIENT_PORTAL_CACHE_PREFIX}${cleanSlug}`);
        if (raw) cachedPortal = JSON.parse(raw);
      } catch (e) {}
      return { tab: 'client_portal', clientSlug: cleanSlug, cachedPortal };
    }

    const seccioParam = urlParams.get('seccio') || (hash.startsWith('#seccio-') ? hash.replace('#seccio-', '') : null);
    if (urlParams.get('nfc') !== null || seccioParam === 'nfc' || hash === '#nfc' || hash.startsWith('#nfc')) return { tab: 'nfc', clientSlug: null, cachedPortal: null };
    if (urlParams.get('posting') !== null || seccioParam === 'posting' || hash === '#posting') return { tab: 'posting', clientSlug: null, cachedPortal: null };
    if (urlParams.get('perfer') !== null || seccioParam === 'perfer' || hash === '#perfer') return { tab: 'perfer', clientSlug: null, cachedPortal: null };
    if (urlParams.get('retoc') !== null || seccioParam === 'retoc' || hash === '#retoc') return { tab: 'retoc', clientSlug: null, cachedPortal: null };
    if (urlParams.get('projecc') !== null || seccioParam === 'projecc' || hash === '#projecc') return { tab: 'projecc', clientSlug: null, cachedPortal: null };
    if (urlParams.get('producc') !== null || seccioParam === 'producc' || hash === '#producc') return { tab: 'producc', clientSlug: null, cachedPortal: null };
    if (urlParams.get('projecte') || hash.startsWith('#projecte-')) return { tab: 'mons', clientSlug: null, cachedPortal: null };
    if (urlParams.get('producte') || urlParams.get('gamma') || urlParams.get('familia') || hash.startsWith('#producte-') || hash.startsWith('#gamma-')) return { tab: 'regals', clientSlug: null, cachedPortal: null };
    if (seccioParam) return { tab: seccioParam, clientSlug: null, cachedPortal: null };
  } catch (e) {}
  return { tab: 'inici', clientSlug: null, cachedPortal: null };
}

export default function App() {
  const initialRoute = detectInitialRouteFromUrl();
  const [activeTab, setActiveTab] = useState(initialRoute.tab);
  const [catalogResetKey, setCatalogResetKey] = useState(0);
  const [selectedProject, setSelectedProject] = useState(null);
  const [legalTitle, setLegalTitle] = useState(null);
  const [isTrackingOpen, setIsTrackingOpen] = useState(false);
  const [trackingInitialRef, setTrackingInitialRef] = useState('');
  const [activeClientPortal, setActiveClientPortal] = useState(initialRoute.cachedPortal);
  const [showcaseMode, setShowcaseMode] = useState(() => {
    try {
      return localStorage.getItem('minimmon_showcase_mode') === 'true';
    } catch {
      return false;
    }
  });

  // Sincronització en temps real del Mode Aparador (ocultar preus i compres al web públic) des de Firestore
  useEffect(() => {
    const unsub = onSnapshot(doc(db, "config", "storefront"), (snap) => {
      const enabled = snap.exists() ? Boolean(snap.data()?.showcaseMode) : false;
      setShowcaseMode(enabled);
      try {
        localStorage.setItem('minimmon_showcase_mode', enabled ? 'true' : 'false');
      } catch {}
    }, (err) => {
      console.warn("Error llegint configuració de Mode Aparador:", err);
    });
    return () => unsub();
  }, []);

  // Sincronització en temps real del mode per defecte de l'aplicació des de Firestore
  useEffect(() => {
    const unsub = onSnapshot(doc(db, "config", "theme"), (snap) => {
      if (snap.exists()) {
        const val = snap.data()?.defaultTheme;
        if (val === 'light' || val === 'dark') {
          localStorage.setItem(THEME_STORAGE_KEY, val);
          window.dispatchEvent(new CustomEvent(THEME_CHANGED_EVENT, { detail: val }));
        }
      }
    }, (err) => {
      console.warn("Error llegint tema per defecte:", err);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    // Gestió d'enllaços directes per a màrqueting (?projecte=... / ?producte=... / ?seccio=... / ?comanda=...)
    const processDeepLink = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      const hash = window.location.hash;

      // 0. Detecció de Portal de Client Exclusiu (?nom_del_client o ?client=nom_del_client)
      let detectedClientSlug = urlParams.get('client');
      if (!detectedClientSlug) {
        const reservedKeys = [
          'projecte', 'producte', 'gamma', 'familia', 'seccio', 'producc', 'projecc', 'posting', 
          'perfer', 'retoc', 'testing', 'nfc', 'comanda', 'seguiment', 'lang', 'idioma'
        ];
        for (const key of urlParams.keys()) {
          const k = key.toLowerCase().trim();
          if (k && !reservedKeys.includes(k) && !k.startsWith('utm_') && !k.startsWith('fbclid')) {
            detectedClientSlug = k;
            break;
          }
        }
      }

      if (detectedClientSlug) {
        try {
          const qClient = query(collection(db, "clients_portals"), where("slug", "==", detectedClientSlug));
          const snap = await getDocs(qClient);
          if (!snap.empty) {
            const clientData = { id: snap.docs[0].id, ...snap.docs[0].data() };
            if (clientData.actiu !== false) {
              try { localStorage.setItem(`${CLIENT_PORTAL_CACHE_PREFIX}${detectedClientSlug.toLowerCase().trim()}`, JSON.stringify(clientData)); } catch (e) {}
              setActiveClientPortal(clientData);
              setActiveTab('client_portal');
              return;
            }
          }
        } catch (err) {
          console.warn("Error consultant portal de client:", err);
        }
      }

      const projectId = urlParams.get('projecte') || (hash.startsWith('#projecte-') ? hash.replace('#projecte-', '') : null);
      const productId = urlParams.get('producte') || (hash.startsWith('#producte-') ? hash.replace('#producte-', '') : null);
      const gammaParam = urlParams.get('gamma') || (hash.startsWith('#gamma-') ? decodeURIComponent(hash.replace('#gamma-', '')) : null);
      const familiaParam = urlParams.get('familia');
      const seccioParam = urlParams.get('seccio') || (hash.startsWith('#seccio-') ? hash.replace('#seccio-', '') : null);
      const isProduccDirect = urlParams.get('producc') !== null || seccioParam === 'producc' || hash === '#producc';
      const isProjeccDirect = urlParams.get('projecc') !== null || seccioParam === 'projecc' || hash === '#projecc';
      const isPostingDirect = urlParams.get('posting') !== null || seccioParam === 'posting' || hash === '#posting';
      const isPerFerDirect = urlParams.get('perfer') !== null || seccioParam === 'perfer' || hash === '#perfer';
      const isTestingDirect = urlParams.get('testing') !== null || seccioParam === 'testing' || hash === '#testing';
      const isNfcDirect = urlParams.get('nfc') !== null || seccioParam === 'nfc' || hash === '#nfc' || hash.startsWith('#nfc');

      // Enllaç directe a seguiment de comanda (?comanda=REF o #seguiment-REF)
      const comandaParam = urlParams.get('comanda') || urlParams.get('seguiment') || (hash.startsWith('#seguiment-') ? hash.replace('#seguiment-', '') : null);

      if (comandaParam) {
        setTrackingInitialRef(comandaParam);
        setIsTrackingOpen(true);
        if (window.location.hash) {
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }
      } else if (isNfcDirect) {
        setActiveTab('nfc');
        if (window.location.hash) {
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }
      } else if (isPostingDirect) {
        setActiveTab('posting');
        if (window.location.hash) {
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }
      } else if (isPerFerDirect) {
        setActiveTab('perfer');
        if (window.location.hash) {
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }
      } else if (isTestingDirect) {
        setActiveTab('testing');
        if (window.location.hash) {
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }
      } else if (isProjeccDirect) {
        setActiveTab('projecc');
        if (window.location.hash) {
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }
      } else if (isProduccDirect) {
        setActiveTab('producc');
        if (window.location.hash) {
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }
      } else if (projectId) {
        setActiveTab('mons');
        // Netejar hash per evitar que popstate o actualitzacions d'estat posteriors re-executin la navegació
        if (window.location.hash) {
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }
        try {
          const docRef = doc(db, "projectes", projectId);
          const docSnap = await getDoc(docRef);
          if (docSnap.exists()) {
            setSelectedProject({ id: docSnap.id, ...docSnap.data() });
          } else {
            const found = STITCH_PROJECTS.find(p => p.id === projectId);
            if (found) setSelectedProject(found);
          }
        } catch (e) {
          const found = STITCH_PROJECTS.find(p => p.id === projectId);
          if (found) setSelectedProject(found);
        }
      } else if (productId) {
        setActiveTab('regals');
        if (window.location.hash) {
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }
        setTimeout(() => {
          const el = document.getElementById(`producte-${productId}`);
          if (el) {
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
            el.classList.add('ring-4', 'ring-primary/50', 'transition-all');
            setTimeout(() => el.classList.remove('ring-4', 'ring-primary/50'), 3500);
          }
        }, 600);
      } else if (gammaParam || familiaParam) {
        setActiveTab('regals');
        if (window.location.hash) {
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }
      } else if (seccioParam) {
        setActiveTab(seccioParam);
        if (window.location.hash) {
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }
      }
    };

    processDeepLink();
    window.addEventListener('popstate', processDeepLink);
    return () => window.removeEventListener('popstate', processDeepLink);
  }, []);

  // Actualització dinàmica del títol de la pestanya del navegador segons la secció activa
  useEffect(() => {
    if (activeTab === 'gestio' || activeTab === 'privat' || activeTab === 'privada') {
      document.title = 'Mínim Món | Panell de Gestió';
    } else if (activeTab === 'producc') {
      document.title = 'Mínim Món | PRODUCC';
    } else if (activeTab === 'projecc') {
      document.title = 'Mínim Món | PROJECC';
    } else if (activeTab === 'posting') {
      document.title = 'Mínim Món | POSTING';
    } else if (activeTab === 'perfer') {
      document.title = 'Mínim Món | PER FER';
    } else if (activeTab === 'nfc') {
      document.title = 'Mínim Món | Targetes i Productes NFC Intel·ligents';
    } else if (activeTab === 'client_portal' && activeClientPortal) {
      document.title = `${activeClientPortal.nomComercial} | Col·lecció Exclusiva`;
    } else {
      document.title = 'Mínim Món | Essències en Miniatura';
    }
  }, [activeTab]);

  const handleSelectTab = (tabId) => {
    if (window.location.hash) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
    if (tabId === 'regals' && activeTab === 'regals') {
      setCatalogResetKey(prev => prev + 1);
    } else {
      setActiveTab(tabId);
    }
  };

  const [catalogSearchQuery, setCatalogSearchQuery] = useState('');

  return (
    <GlobalErrorBoundary>
      <BudgetProvider>
        <div className="min-h-screen flex flex-col relative bg-surface text-on-surface">
        {/* Texture overlay */}
        <div className="fixed inset-0 wood-texture-overlay z-0 pointer-events-none"></div>

        {/* Header (Amagat quan s'està a l'aplicació Producc, Projecc, Posting, Per Fer, Retoc, Testing o Portal de Client) */}
        {activeTab !== 'producc' && activeTab !== 'projecc' && activeTab !== 'posting' && activeTab !== 'perfer' && activeTab !== 'retoc' && activeTab !== 'testing' && activeTab !== 'client_portal' && (
          <Header 
            activeTab={activeTab} 
            setActiveTab={handleSelectTab} 
            catalogSearchQuery={catalogSearchQuery}
            setCatalogSearchQuery={setCatalogSearchQuery}
            showcaseMode={showcaseMode}
            onOpenTracking={(ref) => {
              if (ref) setTrackingInitialRef(ref);
              setIsTrackingOpen(true);
            }}
          />
        )}

        {/* Main Content Area */}
        <main className="flex-grow z-10">
        {activeTab === 'inici' && (
          <IniciSection 
            setActiveTab={handleSelectTab} 
            onSelectProject={(project, opts) => setSelectedProject(project ? { ...project, ...(opts || {}) } : null)} 
          />
        )}

        {activeTab === 'mons' && (
          <MonsMinimsSection 
            setActiveTab={handleSelectTab}
            onSelectProject={(project, opts) => setSelectedProject(project ? { ...project, ...(opts || {}) } : null)} 
          />
        )}

        {activeTab === 'regals' && (
          <RegalsCatalogSection 
            setActiveTab={handleSelectTab} 
            catalogResetKey={catalogResetKey}
            catalogSearchQuery={catalogSearchQuery}
            setCatalogSearchQuery={setCatalogSearchQuery}
            showcaseMode={showcaseMode}
          />
        )}

        {activeTab === 'taller' && (
          <ElTallerSection 
            setActiveTab={setActiveTab} 
          />
        )}

        {activeTab === 'contacte' && (
          <ContacteSection showcaseMode={showcaseMode} />
        )}

        {(activeTab === 'gestio' || activeTab === 'privat' || activeTab === 'privada') && (
          <PrivateAreaSection setActiveTab={setActiveTab} />
        )}

        {activeTab === 'producc' && (
          <ProduccApp setActiveTab={setActiveTab} />
        )}

        {activeTab === 'projecc' && (
          <ProjeccApp setActiveTab={setActiveTab} />
        )}

        {activeTab === 'posting' && (
          <PostingApp setActiveTab={setActiveTab} />
        )}

        {activeTab === 'perfer' && (
          <PerFerApp setActiveTab={setActiveTab} />
        )}

        {activeTab === 'retoc' && (
          <RetocApp setActiveTab={setActiveTab} />
        )}

        {activeTab === 'testing' && (
          <TestingApp setActiveTab={setActiveTab} />
        )}

        {activeTab === 'nfc' && (
          <NfcLandingSection setActiveTab={handleSelectTab} />
        )}

        {activeTab === 'client_portal' && (activeClientPortal || initialRoute.clientSlug) && (
          activeClientPortal ? <ClientPortalView clientPortal={activeClientPortal} /> : <div className="min-h-screen flex items-center justify-center bg-surface"><div className="w-8 h-8 border-3 border-outline/20 border-t-primary rounded-full animate-spin" /></div>
        )}
        {false && activeTab === 'client_portal' && activeClientPortal && (
          <ClientPortalView clientPortal={activeClientPortal} />
        )}
      </main>

      {/* Footer (Amagat quan s'està a l'aplicació Producc, Projecc, Posting, Per Fer, Retoc, Testing o Portal de Client) */}
      {activeTab !== 'producc' && activeTab !== 'projecc' && activeTab !== 'posting' && activeTab !== 'perfer' && activeTab !== 'retoc' && activeTab !== 'testing' && activeTab !== 'client_portal' && (
        <Footer 
          setActiveTab={setActiveTab} 
          onOpenLegal={(title) => setLegalTitle(title)} 
          showcaseMode={showcaseMode}
        />
      )}

      {/* Modals */}
      <ProjectModal 
        project={selectedProject} 
        onClose={() => setSelectedProject(null)} 
        setActiveTab={setActiveTab}
      />

      <LegalModal 
        title={legalTitle} 
        onClose={() => setLegalTitle(null)} 
      />

      {/* Floating WhatsApp Button */}
      {activeTab !== 'producc' && activeTab !== 'projecc' && activeTab !== 'posting' && activeTab !== 'perfer' && activeTab !== 'retoc' && activeTab !== 'testing' && activeTab !== 'client_portal' && <FloatingWhatsApp />}

      {/* Budget Cart Drawer (actiu al web públic quan no és Mode Aparador, i sempre actiu als Portals Privats de Clients) */}
      {(activeTab === 'client_portal' || !showcaseMode) && (
        <BudgetDrawer 
          onOpenTracking={(ref) => {
            if (ref) setTrackingInitialRef(ref);
            setIsTrackingOpen(true);
          }} 
        />
      )}

      {/* Order Tracking Modal */}
      <OrderTrackingModal 
        isOpen={isTrackingOpen} 
        initialRef={trackingInitialRef} 
        onClose={() => setIsTrackingOpen(false)} 
      />
    </div>
    </BudgetProvider>
    </GlobalErrorBoundary>
  );
}
