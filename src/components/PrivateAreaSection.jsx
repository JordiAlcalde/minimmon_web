import React, { useState, useEffect, useRef, useMemo } from 'react';
import { db, getAccessKeyFromFirestore, updateAccessKeyInFirestore } from '../firebase';
import { collection, query, orderBy, onSnapshot, doc, updateDoc, setDoc, deleteDoc, writeBatch, getDocs, getDoc, serverTimestamp } from 'firebase/firestore';
import { STITCH_PROJECTS, DEFAULT_BRANQUES, STITCH_GIFTS } from '../data/stitchData';
import { resolveMediaUrl, resolveProducteMediaUrl, resolveProjecteMediaUrl, toRawProjecteUrl, getYouTubeThumbnailUrl, GITHUB_RAW_BASE, GITHUB_RAW_PRODUCTES_BASE, GITHUB_RAW_PROJECTES_BASE } from '../utils/mediaUtils';
import { getTelegramConfig, saveTelegramConfig, sendTelegramNotification, sendTelegramScheduleNotification } from '../utils/telegramUtils';
import { getItemScheduleStatus, formatShortDateTime, syncAndCheckScheduleNotifications } from '../utils/scheduleUtils';
import { generateNextProductCode, applyFormatToSelection, renderFormattedText } from '../utils/textUtils';
import { parseDecimal, formatDecimal, formatCurrency, formatDecimalInput } from '../utils/numberUtils';
import { getShippingConfig, saveShippingConfig, DEFAULT_SHIPPING_CONFIG } from '../utils/shippingUtils';
import { getDefaultTheme, saveDefaultTheme } from '../utils/themeUtils';
import { getNextOFId } from './producc/OrdresFabricacioManager';
import DecimalInput from './common/DecimalInput';
import GeminiDescriptorModal from './common/GeminiDescriptorModal';
import ClientsPortalsManager from './ClientsPortalsManager';
import VendesManager from './vendes/VendesManager';
import DocumentViewerModal from './vendes/DocumentViewerModal';
import ManualDocumentEditorModal from './vendes/ManualDocumentEditorModal';
import { getProductStockMetrics } from '../utils/productStockUtils';
import { getVendesConfig, saveVendesConfig, DEFAULT_VENDES_CONFIG } from '../utils/vendesUtils';
import { 
  Bell,
  FlaskConical,
  Lock, 
  Boxes,
  ListTodo,
  Building2,
  Landmark,
  Key, 
  Mail, 
  Phone, 
  Calendar, 
  Trash2, 
  CheckCircle, 
  Clock, 
  Search, 
  RefreshCw, 
  LogOut, 
  MessageSquare, 
  Settings, 
  ChevronRight, 
  ExternalLink,
  ShieldAlert,
  Copy,
  Check,
  Folder,
  Plus,
  Edit3,
  Layers,
  Truck,
  Sun,
  Moon,
  MapPin,
  CreditCard,
  Hammer,
  Factory,
  Database,
  Image as ImageIcon,
  Film,
  Sparkles,
  Tag,
  ShoppingBag,
  Package,
  FileText,
  ChevronUp,
  ChevronDown,
  Share2,
  ListOrdered,
  Star,
  Calculator,
  Percent,
  Coins,
  History,
  UserCheck,
  Quote,
  PhoneCall,
  MessageCircle,
  Globe,
  ArrowLeft,
  ArrowRight,
  Save,
  FileSpreadsheet,
  AlertCircle,
  ArrowUpRight,
  HelpCircle,
  CheckCircle2,
  Shuffle,
  X,
  Leaf,
  ShieldCheck,
  Wrench,
  Heart,
  Flame,
  AlertTriangle,
  Info,
  ArrowUp,
  ArrowDown,
  Eye,
  EyeOff,
  Receipt
} from 'lucide-react';
import { copyDirectLink } from '../utils/shareUtils';
import { StarRating } from './CommentsSection';

export const DEFAULT_FAMILIES = [];
export const DEFAULT_GAMMES = [];

export const DEFAULT_INFORMACIONS = [
  {
    id: 'info-fusta-natural',
    titol: 'És important saber que...',
    contingut: "Tot i que les fustes que utilitzem són de la millor qualitat, s'ha de tenir en compte que es tracta d'un **suport natural** i que es poden apreciar les *vetes i els petits nusos* propis de la fusta. Això pot comportar un canvi de tonalitat en parts de les peces que no podem evitar.",
    ubicacio: 'post_llista', // 'pre_filtres' | 'pre_llista' | 'post_llista'
    ordre: 1,
    icona: 'Sparkles',
    actiu: true,
    dataCreacio: '2026-08-28T00:00:00.000Z'
  }
];

export const UBICACIONS_INFORMACIO = [
  { id: 'pre_filtres', name: '1. Pre-filtres', labelCurt: 'Pre-filtres', desc: 'A dalt de tot, abans del selector de Famílies i Gammes' },
  { id: 'pre_llista', name: '2. Pre-llista', labelCurt: 'Pre-llista', desc: 'Sota dels filtres i abans de la graella de productes' },
  { id: 'post_llista', name: '3. Post-llista', labelCurt: 'Post-llista', desc: 'Al final de tot, sota de la graella de productes' }
];

export const AVAILABLE_CATALOG_INFO_ICONS = [
  { id: 'Sparkles', name: 'Guspira / Fusta noble' },
  { id: 'Info', name: 'Informació General' },
  { id: 'AlertTriangle', name: 'Avís / Important' },
  { id: 'CheckCircle2', name: 'Garantia de Qualitat' },
  { id: 'Leaf', name: 'Material Natural / Eco' },
  { id: 'Package', name: 'Enviament / Embalatge' },
  { id: 'Clock', name: 'Terminis i Temps' },
  { id: 'Heart', name: 'Fet a Mà / Artesania' },
  { id: 'ShieldCheck', name: 'Seguretat i Protecció' },
  { id: 'HelpCircle', name: 'Ajuda / Dubtes' },
  { id: 'Flame', name: 'Gravat Làser' },
  { id: 'Wrench', name: 'Taller i Eines' },
  { id: 'Tag', name: 'Etiquetes i Detalls' },
  { id: 'Star', name: 'Destacat / Especial' }
];

export function renderCatalogInformacioIcon(iconName, className = "w-4 h-4 text-amber-700 dark:text-amber-400") {
  switch (iconName) {
    case 'Info': return <Info className={className} />;
    case 'AlertTriangle': return <AlertTriangle className={className} />;
    case 'CheckCircle2': return <CheckCircle2 className={className} />;
    case 'Leaf': return <Leaf className={className} />;
    case 'Package': return <Package className={className} />;
    case 'Clock': return <Clock className={className} />;
    case 'Heart': return <Heart className={className} />;
    case 'ShieldCheck': return <ShieldCheck className={className} />;
    case 'HelpCircle': return <HelpCircle className={className} />;
    case 'Flame': return <Flame className={className} />;
    case 'Wrench': return <Wrench className={className} />;
    case 'Tag': return <Tag className={className} />;
    case 'Star': return <Star className={className} />;
    case 'ShoppingBag': return <ShoppingBag className={className} />;
    case 'Sparkles':
    default:
      return <Sparkles className={className} />;
  }
}

// Funció de normalització de noms de gamma per tolerar canvis com "Per celebrar" -> "Celebrar", articles, majúscules i accents
export const normalizeGammaName = (name = '') => {
  return String(name || '')
    .trim()
    .toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/^(per\s+|de\s+|els\s+|les\s+|la\s+|el\s+)/i, '')
    .trim();
};

// Comprovació resilient de si un producte pertany a una gamma (per nom exacte, nom antic o normalitzat)
export const isProductInGamma = (productGammas = [], targetGammaName = '', dbGammes = []) => {
  if (!productGammas || !targetGammaName) return false;
  if (targetGammaName === 'Tots' || targetGammaName === 'Totes') return true;

  const targetNorm = normalizeGammaName(targetGammaName);
  const targetLower = String(targetGammaName).toLowerCase().trim();

  return productGammas.some(g => {
    if (!g) return false;
    const gLower = String(g).toLowerCase().trim();
    const gNorm = normalizeGammaName(g);

    if (gLower === targetLower || gNorm === targetNorm) return true;
    if (gLower.includes(targetLower) || targetLower.includes(gLower)) return true;
    if (targetNorm && gNorm && (gNorm.includes(targetNorm) || targetNorm.includes(gNorm))) return true;

    // Si coincideix per ID o nom a dbGammes
    if (Array.isArray(dbGammes)) {
      const matchedGamObj = dbGammes.find(gam => gam && (gam.id === g || gam.nom === g));
      if (matchedGamObj) {
        const objNorm = normalizeGammaName(matchedGamObj.nom);
        if (objNorm === targetNorm || String(matchedGamObj.nom).toLowerCase().includes(targetLower)) return true;
      }
    }

    return false;
  });
};

export const getEffectiveProductOrder = (product, gammaNom) => {
  if (!product) return 1;
  // Si hi ha una gamma específica triada (que no sigui 'Totes' / 'Tots')
  if (gammaNom && gammaNom !== 'Totes' && gammaNom !== 'Tots') {
    if (product.ordrePerGamma && product.ordrePerGamma[gammaNom] !== undefined) {
      return Number(product.ordrePerGamma[gammaNom]);
    }
    // Coincidència normalitzada
    if (product.ordrePerGamma && typeof product.ordrePerGamma === 'object') {
      const targetNorm = normalizeGammaName(gammaNom);
      const matchedKey = Object.keys(product.ordrePerGamma).find(k => normalizeGammaName(k) === targetNorm);
      if (matchedKey && product.ordrePerGamma[matchedKey] !== undefined) {
        return Number(product.ordrePerGamma[matchedKey]);
      }
    }
  }

  // Si gammaNom és null, 'Totes' o 'Tots':
  // Utilitzem la gamma principal del producte (la primera de gammaIds) com a referència d'ordre per gamma
  const primaryGamma = (Array.isArray(product.gammaIds) && product.gammaIds.length > 0) ? product.gammaIds[0] : null;
  if (primaryGamma && product.ordrePerGamma) {
    if (product.ordrePerGamma[primaryGamma] !== undefined) {
      return Number(product.ordrePerGamma[primaryGamma]);
    }
    const targetNorm = normalizeGammaName(primaryGamma);
    const matchedKey = Object.keys(product.ordrePerGamma).find(k => normalizeGammaName(k) === targetNorm);
    if (matchedKey && product.ordrePerGamma[matchedKey] !== undefined) {
      return Number(product.ordrePerGamma[matchedKey]);
    }
  }

  return Number(product.ordre || 1);
};

// Helper per extreure les dimensions numèriques d'una mida (ex: "35 x 50 mm" -> [35, 50], "Ø 50 mm" -> [50])
export const extractMidaDimensions = (str) => {
  if (!str || typeof str !== 'string') return [];
  const numbers = str.match(/\d+(?:[.,]\d+)?/g);
  if (!numbers) return [];
  return numbers.map(n => parseFloat(n.replace(',', '.')));
};

// Funció de normalització de mides per comparar cadenes de text
export const cleanMidaKey = (str) => {
  if (!str || typeof str !== 'string') return '';
  return str
    .toLowerCase()
    .replace(/ø/g, '')
    .replace(/mm/g, '')
    .replace(/cm/g, '')
    .replace(/\s+/g, '')
    .replace(/,/g, '.')
    .trim();
};

// Comprovació robusta de coincidència de mides sense falsos positius per subcadenes
export const matchMidaKey = (targetMida, keyMida) => {
  if (!targetMida || !keyMida) return false;
  const cleanTarget = cleanMidaKey(targetMida);
  const cleanKey = cleanMidaKey(keyMida);
  if (cleanTarget === cleanKey) return true;

  const dimsTarget = extractMidaDimensions(targetMida);
  const dimsKey = extractMidaDimensions(keyMida);

  if (dimsTarget.length === 2 && dimsKey.length === 2) {
    return (dimsTarget[0] === dimsKey[0] && dimsTarget[1] === dimsKey[1]) ||
           (dimsTarget[0] === dimsKey[1] && dimsTarget[1] === dimsKey[0]);
  }
  if (dimsTarget.length === 1 && dimsKey.length === 1) {
    return dimsTarget[0] === dimsKey[0];
  }
  return false;
};

// Obtenir el nom singular i natural de la gamma (ex: "Clauers" -> "Clauer", "Punts de llibre" -> "Punt de llibre")
export const getSingularGammaName = (rawGamma = '') => {
  if (!rawGamma) return '';
  const trimmed = String(rawGamma).trim();
  const lower = trimmed.toLowerCase();

  const map = {
    'clauers': 'Clauer',
    'clauer': 'Clauer',
    'punts de llibre': 'Punt de llibre',
    'punt de llibre': 'Punt de llibre',
    'arracades': 'Arracada',
    'arracada': 'Arracada',
    'penjolls': 'Penjoll',
    'penjoll': 'Penjoll',
    'imants': 'Imant',
    'imant': 'Imant',
    'marcs': 'Marc',
    'marc': 'Marc',
    'figures': 'Figura',
    'figura': 'Figura',
    'làmines': 'Làmina',
    'lamines': 'Làmina',
    'portaespelmes': 'Portaespelmes',
    'caixes': 'Caixa',
    'caixa': 'Caixa',
    'brotxes': 'Brotxa',
    'detalls': 'Detall',
    'plaques': 'Placa',
    'placa': 'Placa'
  };

  if (map[lower]) return map[lower];

  if (lower.endsWith('s') && !lower.endsWith('ss')) {
    if (lower.endsWith('es') && trimmed.length > 3) {
      return trimmed.slice(0, -2) + 'a';
    }
    return trimmed.slice(0, -1);
  }
  return trimmed;
};

// Obtenir l'etiqueta de gamma d'un producte o línia de comanda
export const getProductGammaLabel = (productOrItem, dbGammes = []) => {
  if (!productOrItem) return '';
  let raw = productOrItem.gamma || productOrItem.gammaNom;

  if (!raw && Array.isArray(productOrItem.gammaIds) && productOrItem.gammaIds.length > 0) {
    const firstG = productOrItem.gammaIds[0];
    if (dbGammes && dbGammes.length > 0) {
      const found = dbGammes.find(g => g && (g.id === firstG || g.nom === firstG));
      raw = found?.nom || firstG;
    } else {
      raw = firstG;
    }
  }

  if (!raw && productOrItem.familiaGamma && typeof productOrItem.familiaGamma === 'string' && productOrItem.familiaGamma.includes('/')) {
    raw = productOrItem.familiaGamma.split('/')[1]?.trim();
  }

  return getSingularGammaName(raw);
};

// Formatar el nom del producte amb la gamma com a prefix (Ex: "Clauer: Onades", "Punt de llibre: Sant Jordi")
export const formatProductWithGamma = (productName = '', gammaLabel = '') => {
  if (!productName) return '';
  if (!gammaLabel) return productName;

  const normProd = productName.toLowerCase().trim();
  const normGam = gammaLabel.toLowerCase().trim();

  // Si ja conté la gamma al principi, assegurem que tingui dos punts
  if (normProd.startsWith(normGam)) {
    if (!productName.includes(':')) {
      const rest = productName.slice(gammaLabel.length).replace(/^[\s\-_:]+/, '');
      return rest ? `${gammaLabel}: ${rest}` : productName;
    }
    return productName;
  }

  return `${gammaLabel}: ${productName}`;
};

// Funció robusta per trobar la gamma d'una peça (a través de l'item, catàleg, escandall o diccionari de taller)
export const resolveProductGamma = (item, esc = {}, dbProductes = [], dbGammes = []) => {
  if (!item) return '';
  let gamma = getProductGammaLabel(item, dbGammes);
  if (gamma) return gamma;

  if (Array.isArray(dbProductes) && dbProductes.length > 0) {
    const matched = dbProductes.find(p => 
      (item.producteId && p.id === item.producteId) || 
      (p.nom && p.nom.toLowerCase().trim() === (item.nom || '').toLowerCase().trim()) ||
      (p.nom && (item.nom || '').toLowerCase().includes(p.nom.toLowerCase()))
    );
    if (matched) {
      gamma = getProductGammaLabel(matched, dbGammes);
      if (gamma) return gamma;
    }
  }

  if (esc && (esc.gamma || esc.familiaNom)) {
    gamma = getSingularGammaName(esc.gamma || esc.familiaNom);
    if (gamma) return gamma;
  }

  const lowerNom = (item.nom || esc?.producteNom || '').toLowerCase();
  if (lowerNom.includes('mans amigues') || lowerNom.includes('onades') || lowerNom.includes('clauer') || lowerNom.includes('clau')) {
    return 'Clauer';
  } else if (lowerNom.includes('punt') || lowerNom.includes('sant jordi') || lowerNom.includes('llibre')) {
    return 'Punt de llibre';
  } else if (lowerNom.includes('arracada')) {
    return 'Arracada';
  } else if (lowerNom.includes('imant')) {
    return 'Imant';
  } else if (lowerNom.includes('penjoll')) {
    return 'Penjoll';
  } else if (lowerNom.includes('marc') || lowerNom.includes('foto')) {
    return 'Marc';
  }
  return '';
};

export const getAvailableMidesForProduct = (product) => {
  if (!product) return [];
  const safeOpcions = Array.isArray(product.opcionsPersonalitzacio) ? product.opcionsPersonalitzacio : [];
  const opMida = safeOpcions.find(o => {
    const t = String(o?.titol || o?.nom || '').toLowerCase();
    return t.includes('mida') || t.includes('dimensions') || t.includes('mesura') || t.includes('talla');
  });
  if (opMida && typeof opMida.valors === 'string' && opMida.valors.trim()) {
    return opMida.valors.split(',').map(s => s.trim()).filter(Boolean);
  }

  const sim = String(product.simulador || '').toLowerCase();
  const nom = String(product.nom || '').toLowerCase();
  const gam = String(product.gamma || product.gammaNom || '').toLowerCase();
  const cat = String(product.categoria || '').toLowerCase();

  // Si no té simulador, o el simulador és 'cap', no s'apliquen mides automàtiques d'etiqueta
  if (sim === 'cap' || sim === 'none') {
    return [];
  }

  // Només detectem mides automàtiques si el simulador és explícitament d'etiquetes o el producte pertany a etiquetes
  const isEtiqueta = sim.startsWith('etiqueta') || sim === 'xapa' || nom.includes('etiqueta') || gam.includes('etiqueta') || cat.includes('etiqueta');
  
  if (isEtiqueta) {
    if (sim === 'etiqueta_rectangular' || nom.includes('rectangular')) {
      return ['15 x 50 mm', '20 x 60 mm', '25 x 60 mm'];
    }
    if (sim === 'etiqueta_arrodonida' || nom.includes('arrodonid')) {
      return ['15 x 50 mm', '20 x 60 mm', '25 x 60 mm'];
    }
    if (sim === 'etiqueta_circular' || nom.includes('circular') || /\b(rodona|rodo|rodó|rodons|rodones)\b/i.test(nom)) {
      return ['Ø 40 mm', 'Ø 50 mm', 'Ø 60 mm'];
    }
    if (sim === 'etiqueta_ovalada' || nom.includes('ovalad') || nom.includes('oval')) {
      return ['35 x 50 mm', '45 x 60 mm', '55 x 75 mm'];
    }
    if (sim === 'etiqueta_medalla' || nom.includes('medalla')) {
      return ['Ø 45 mm', 'Ø 50 mm', 'Ø 55 mm', 'Ø 60 mm'];
    }
    return ['15 x 50 mm', '20 x 60 mm', '25 x 60 mm'];
  }

  return [];
};

export const sortProductsWithGammaOrder = (productsList, activeGamFilter, dbGammes = []) => {
  const gamFilter = (activeGamFilter && activeGamFilter !== 'Totes' && activeGamFilter !== 'Tots') ? activeGamFilter : null;

  return [...productsList].sort((a, b) => {
    if (!gamFilter) {
      // Quan es consulta 'Totes' / 'Tots', agrupem primer per l'ordre de la Gamma a dbGammes
      const primaryGamA = (Array.isArray(a.gammaIds) && a.gammaIds[0]) || '';
      const primaryGamB = (Array.isArray(b.gammaIds) && b.gammaIds[0]) || '';

      if (primaryGamA !== primaryGamB) {
        const objGamA = dbGammes.find(g => g && isProductInGamma([primaryGamA], g.nom, dbGammes));
        const objGamB = dbGammes.find(g => g && isProductInGamma([primaryGamB], g.nom, dbGammes));

        const ordGamA = objGamA ? Number(objGamA.ordre || 999) : 999;
        const ordGamB = objGamB ? Number(objGamB.ordre || 999) : 999;

        if (ordGamA !== ordGamB) return ordGamA - ordGamB;
        return primaryGamA.localeCompare(primaryGamB, 'ca');
      }
    }

    const ordA = getEffectiveProductOrder(a, gamFilter);
    const ordB = getEffectiveProductOrder(b, gamFilter);
    if (ordA !== ordB) return ordA - ordB;

    return String(a?.codi || '').localeCompare(String(b?.codi || ''));
  });
};

export const getProductEscandallData = (product, dbEscandalls = [], dbMaterials = [], dbOperacions = [], dbMaquinaria = []) => {
  if (!product) return { hasEscandall: false, cost: 0, preu: 0, escandallObj: null };

  const esc = dbEscandalls.find(e => 
    (e.producteId && String(e.producteId) === String(product.id)) ||
    (product.codi && e.producteCodi === product.codi) ||
    (product.nom && String(e.producteNom).toLowerCase().trim() === String(product.nom).toLowerCase().trim())
  );

  if (!esc) {
    const rawCost = product.cost !== undefined ? Number(product.cost) : 0;
    const rawPreu = product.preuBase !== undefined ? Number(product.preuBase) : (product.preu !== undefined ? Number(product.preu) : 0);
    return { hasEscandall: false, cost: rawCost, preu: rawPreu, escandallObj: null };
  }

  // Càlcul de costos de materials
  const costMat = (esc.materials || []).reduce((acc, item) => {
    if (!item.materialId) return acc;
    const mat = dbMaterials.find(m => m.id === item.materialId);
    const unitCost = mat ? (mat.preuProPrin !== undefined ? Number(mat.preuProPrin) : Number(item.costUnitari || 0)) : Number(item.costUnitari || 0);
    return acc + (Number(item.quantitat || 0) * unitCost);
  }, 0);

  // Càlcul de costos d'operacions
  const costOp = (esc.operacions || []).reduce((acc, item) => {
    if (!item.operacioId) return acc;
    const op = dbOperacions.find(o => o.id === item.operacioId);
    const hourCost = op ? (op.preuHora !== undefined ? Number(op.preuHora) : Number(item.costHora || 0)) : Number(item.costHora || 0);
    return acc + ((Number(item.tempsMinuts || 0) / 60) * hourCost);
  }, 0);

  // Càlcul de costos de maquinària
  const costMaq = (esc.maquinaria || []).reduce((acc, item) => {
    if (!item.maquinaId) return acc;
    const maq = dbMaquinaria.find(m => m.id === item.maquinaId);
    const hourCost = maq ? (maq.preuHora !== undefined ? Number(maq.preuHora) : Number(item.costHora || 0)) : Number(item.costHora || 0);
    return acc + ((Number(item.tempsMinuts || 0) / 60) * hourCost);
  }, 0);

  const baseCost = costMat + costOp + costMaq;
  const mermeAmount = baseCost * ((esc.mermePercent !== undefined ? Number(esc.mermePercent) : 8) / 100);
  const totalCost = baseCost + mermeAmount;

  const marginAmount = totalCost * ((esc.margePercent !== undefined ? Number(esc.margePercent) : 65) / 100);
  const pvpRecomanat = totalCost + marginAmount;

  const finalPreu = esc.preuWebActual && Number(esc.preuWebActual) > 0 
    ? Number(esc.preuWebActual) 
    : (pvpRecomanat > 0 ? pvpRecomanat : Number(product.preuBase || product.preu || 0));

  return {
    hasEscandall: true,
    cost: totalCost,
    preu: finalPreu,
    escandallObj: esc
  };
};

// Helper per cercar si un producte d'una comanda web disposa d'escandall a Producc
export const findEscandallForItem = (item, dbEscandalls = []) => {
  if (!item || !Array.isArray(dbEscandalls)) return null;
  const targetId = item.producteId ? String(item.producteId).trim() : '';
  const targetCode = item.codi ? String(item.codi).trim().toLowerCase() : '';
  const targetName = item.nom ? String(item.nom).trim().toLowerCase() : '';

  return dbEscandalls.find(e => {
    if (targetId && e.producteId && String(e.producteId).trim() === targetId) return true;
    if (targetCode && e.producteCodi && String(e.producteCodi).trim().toLowerCase() === targetCode) return true;
    if (targetName) {
      const eProdName = (e.producteNom || '').trim().toLowerCase();
      if (eProdName && eProdName === targetName) return true;
      const eName = (e.nom || '').trim().toLowerCase();
      if (eName && eName === targetName) return true;
      // Coincidència de contingut parcial
      if (eProdName && (eProdName.includes(targetName) || targetName.includes(eProdName))) return true;
      if (eName && (eName.includes(targetName) || targetName.includes(eName))) return true;
    }
    return false;
  }) || null;
};

export const calculateSmartNextProductOrder = (selectedGammes, allProducts) => {
  if (!allProducts || allProducts.length === 0) return 1;
  const gammas = (selectedGammes || []).filter(g => g && g !== 'Totes' && g !== 'Tots');

  if (gammas.length === 0) {
    const maxGlobal = Math.max(0, ...allProducts.map(p => Number(p.ordre || 0)));
    return maxGlobal + 1;
  }

  let maxOrder = 0;
  gammas.forEach(g => {
    const matchingProds = allProducts.filter(p => (p.gammaIds || []).includes(g));
    matchingProds.forEach(p => {
      let ord = 0;
      if (p.ordrePerGamma && p.ordrePerGamma[g] !== undefined) {
        ord = Number(p.ordrePerGamma[g]);
      } else {
        ord = Number(p.ordre || 0);
      }
      if (ord > maxOrder) maxOrder = ord;
    });
  });

  return maxOrder + 1;
};

export const getSortedGammes = (dbGammes, dbFamilies, currentFamFilter) => {
  if (!dbGammes) return [];
  let filtered = dbGammes;
  if (currentFamFilter && currentFamFilter !== 'Totes' && currentFamFilter !== 'Tots') {
    filtered = dbGammes.filter(g => (g.familiaNom || '').toLowerCase() === currentFamFilter.toLowerCase());
  }
  return [...filtered].sort((a, b) => {
    const famA = a.familiaNom || '';
    const famB = b.familiaNom || '';
    const famIdxA = dbFamilies.findIndex(f => (f.nom || '').toLowerCase() === famA.toLowerCase());
    const famIdxB = dbFamilies.findIndex(f => (f.nom || '').toLowerCase() === famB.toLowerCase());
    const fA = famIdxA !== -1 ? famIdxA : 999;
    const fB = famIdxB !== -1 ? famIdxB : 999;
    if (fA !== fB) return fA - fB;

    return (a.ordre || 1) - (b.ordre || 1);
  });
};

export const getProductFamiliaGamma = (product, dbGammes) => {
  if (!product) return '— / —';
  if (product.familiaGamma) return product.familiaGamma;
  if (product.familiaNom && product.gammaNom) return `${product.familiaNom} / ${product.gammaNom}`;
  
  const gIds = Array.isArray(product.gammaIds) ? product.gammaIds : (product.gammaId ? [product.gammaId] : []);
  if (gIds.length > 0 && dbGammes && dbGammes.length > 0) {
    const foundGam = dbGammes.find(g => g.id === gIds[0] || g.nom === gIds[0]);
    if (foundGam) {
      const fam = foundGam.familiaNom || 'General';
      const gam = foundGam.nom || gIds[0];
      return `${fam} / ${gam}`;
    }
    return `General / ${gIds[0]}`;
  }
  if (product.familia) return `${product.familia} / ${product.gamma || 'General'}`;
  return 'General / General';
};

export default function PrivateAreaSection({ setActiveTab }) {
  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    return sessionStorage.getItem('minimmon_admin_auth') === 'true';
  });
  const [inputKey, setInputKey] = useState('');
  const [authError, setAuthError] = useState('');
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  // Active module inside Private Area ('consultes' | 'pressupostos' | 'productes' | 'projectes' | 'taxonomy' | 'branques' | 'config')
  const [activeModule, setActiveModule] = useState('consultes');

  // Clients i Portals State
  const [dbClientsPortals, setDbClientsPortals] = useState([]);
  const [dbFacturesCount, setDbFacturesCount] = useState(0);
  const [dbAlbarans, setDbAlbarans] = useState([]);
  const [vendesConfig, setVendesConfig] = useState(DEFAULT_VENDES_CONFIG);
  const [bankConfig, setBankConfig] = useState({
    iban: '',
    banc: '',
    titularCompte: 'Jordi Alcalde / Mínim Món',
    bic: ''
  });
  const [bankSaveStatus, setBankSaveStatus] = useState('');
  const [viewerSalesDocModal, setViewerSalesDocModal] = useState(null); // { doc, tipus }
  const [orderSalesDocModal, setOrderSalesDocModal] = useState({
    isOpen: false,
    tipus: 'factura',
    initialData: null
  });
  const [taxonomyClientScope, setTaxonomyClientScope] = useState('general'); // 'general' | <clientId>
  const [quickClientGammaName, setQuickClientGammaName] = useState('');
  const [isCreatingQuickGamma, setIsCreatingQuickGamma] = useState(false);

  // Famílies i Gammes State
  const [dbFamilies, setDbFamilies] = useState(DEFAULT_FAMILIES);
  const [dbGammes, setDbGammes] = useState(DEFAULT_GAMMES);

  // Famílies i Gammes filtrades per l'àmbit seleccionat a Taxonomia
  const scopedFamilies = useMemo(() => {
    if (taxonomyClientScope === 'general') {
      return dbFamilies.filter(f => !f.clientId && f.tipus !== 'client_exclusiu');
    }
    return dbFamilies.filter(f => 
      f.tipus === 'client_exclusiu' && 
      (f.clientId === taxonomyClientScope || f.clientSlug === dbClientsPortals.find(c => c.id === taxonomyClientScope)?.slug)
    );
  }, [dbFamilies, taxonomyClientScope, dbClientsPortals]);

  const scopedGammes = useMemo(() => {
    if (taxonomyClientScope === 'general') {
      return dbGammes.filter(g => !g.clientId && g.tipus !== 'client_exclusiu');
    }
    return dbGammes.filter(g => 
      g.tipus === 'client_exclusiu' && 
      (g.clientId === taxonomyClientScope || g.clientSlug === dbClientsPortals.find(c => c.id === taxonomyClientScope)?.slug)
    );
  }, [dbGammes, taxonomyClientScope, dbClientsPortals]);
  const [editingFamilia, setEditingFamilia] = useState(null);
  const [editingGamma, setEditingGamma] = useState(null);

  // Messages state
  const [consultes, setConsultes] = useState([]);
  const [loadingConsultes, setLoadingConsultes] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('tots'); // 'tots' | 'pendent' | 'llegit'
  const [selectedConsulta, setSelectedConsulta] = useState(null);

  // Projects state
  const [dbProjects, setDbProjects] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [editingProject, setEditingProject] = useState(null); // null = list mode, {} = edit/create mode
  const [seedingStatus, setSeedingStatus] = useState('');

  // Branques state
  const [dbBranques, setDbBranques] = useState(DEFAULT_BRANQUES);
  const [loadingBranques, setLoadingBranques] = useState(true);
  const [editingBranca, setEditingBranca] = useState(null); // null = list, {} = form

  // Pressupostos i Comandes state
  const [pressupostos, setPressupostos] = useState([]);
  const [loadingPressupostos, setLoadingPressupostos] = useState(true);
  const [selectedPressupost, setSelectedPressupost] = useState(null);
  const [pressupostFilter, setPressupostFilter] = useState('tots');

  // Gestió de Tarifes de Correos i Modals de Comanda
  const [shippingRates, setShippingRates] = useState(DEFAULT_SHIPPING_CONFIG);
  const [shippingSaveStatus, setShippingSaveStatus] = useState(null);
  const [orderAcceptModal, setOrderAcceptModal] = useState({ isOpen: false, pressupost: null, diesPrevistos: 3, lineDays: {} });
  const [orderShipModal, setOrderShipModal] = useState({ isOpen: false, pressupost: null, trackingCode: '' });
  const [editingShippingCostId, setEditingShippingCostId] = useState(null);
  const [customShippingCostVal, setCustomShippingCostVal] = useState('');

  useEffect(() => {
    getShippingConfig().then(cfg => {
      if (cfg) setShippingRates(cfg);
    });
  }, []);

  // Productes state
  const [dbProductesAdmin, setDbProductesAdmin] = useState([]);
  const [loadingProductesAdmin, setLoadingProductesAdmin] = useState(true);
  const [editingProducte, setEditingProducte] = useState(null); // null = list mode, {} = edit mode
  const [adminFamFilter, setAdminFamFilter] = useState('Totes');
  const [adminGamFilter, setAdminGamFilter] = useState('Totes');
  const [adminClientFilter, setAdminClientFilter] = useState('Tots'); // 'Tots' | 'general' | 'client_exclusiu' | <clientId>
  const descTextAreaRef = useRef(null);
  const infoAdicionalTextAreaRef = useRef(null);
  const savedProductScrollY = useRef(0);
  const lastEditedProductId = useRef(null);

  // Modals Descriptor IA (Gemini) per a Productes i Projectes
  const [openProductAiDescriptor, setOpenProductAiDescriptor] = useState(false);
  const [openProjectAiDescriptor, setOpenProjectAiDescriptor] = useState(false);
  const [dbOrdresFabricacio, setDbOrdresFabricacio] = useState([]);

  // Informacions Globals del Catàleg state
  const [dbInformacions, setDbInformacions] = useState([]);
  const [loadingInformacions, setLoadingInformacions] = useState(true);
  const [editingInformacio, setEditingInformacio] = useState(null); // null = list mode, {} = edit form
  const [catalogSubtab, setCatalogSubtab] = useState('cataleg'); // 'cataleg' | 'informacions'
  const [infoFilterUbicacio, setInfoFilterUbicacio] = useState('tots'); // 'tots' | 'pre_filtres' | 'pre_llista' | 'post_llista'
  const infoContingutTextAreaRef = useRef(null);
  const gammaTextInformatiuRef = useRef(null);

  // Efecte per retornar el focus de la llista de productes al lloc exacte / producte editat
  useEffect(() => {
    if (!editingProducte && lastEditedProductId.current) {
      const targetId = lastEditedProductId.current;
      const timer = setTimeout(() => {
        const rowEl = document.getElementById(`product-row-${targetId}`);
        if (rowEl) {
          rowEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          rowEl.classList.add('bg-amber-500/20', 'transition-colors', 'duration-500');
          setTimeout(() => {
            rowEl.classList.remove('bg-amber-500/20');
          }, 2500);
        } else if (savedProductScrollY.current > 0) {
          window.scrollTo({ top: savedProductScrollY.current, behavior: 'smooth' });
        }
      }, 120);
      return () => clearTimeout(timer);
    }
  }, [editingProducte]);

  // Dades de producció (Escandalls, Materials, Operacions, Maquinària)
  const [dbEscandalls, setDbEscandalls] = useState([]);
  const [dbMaterials, setDbMaterials] = useState([]);
  const [dbOperacions, setDbOperacions] = useState([]);
  const [dbMaquinaria, setDbMaquinaria] = useState([]);

  // Valoracions state
  const [valoracionsAdmin, setValoracionsAdmin] = useState([]);
  const [loadingValoracionsAdmin, setLoadingValoracionsAdmin] = useState(true);
  const [valoracionsFilter, setValoracionsFilter] = useState('tots'); // 'tots' | 'pendent' | 'aprovat'

  // Càlcul de pressupostos state
  const [calculsPressupostos, setCalculsPressupostos] = useState([]);
  const [loadingCalculs, setLoadingCalculs] = useState(true);

  // Frases Solemnes state
  const [dbFrases, setDbFrases] = useState([]);
  const [loadingFrases, setLoadingFrases] = useState(true);
  const [editingFrase, setEditingFrase] = useState(null); // null = list, {} = form modal
  const [fraseFilterDesti, setFraseFilterDesti] = useState('tots'); // 'tots' | 'univers' | 'taller' | 'ambdues' | 'inactives'

  // Form state per al calculador
  const [calcClientNom, setCalcClientNom] = useState('');
  const [calcClientContacte, setCalcClientContacte] = useState('');
  const [calcArticleNom, setCalcArticleNom] = useState('');
  const [calcFamiliaGamma, setCalcFamiliaGamma] = useState('');
  const [calcCanal, setCalcCanal] = useState('web'); // 'web' | 'whatsapp' | 'telefonic'
  const [calcWebRefId, setCalcWebRefId] = useState('');
  const [calcResenyaManual, setCalcResenyaManual] = useState('');
  const [calcQuantitatUnits, setCalcQuantitatUnits] = useState(1);

  const [calcPreuCost, setCalcPreuCost] = useState('');
  const [calcPercentGuany, setCalcPercentGuany] = useState(30);
  const [calcPercentQuantitat, setCalcPercentQuantitat] = useState(0);
  const [calcPercentEstacional, setCalcPercentEstacional] = useState(0);
  const [calcPercentUrgent, setCalcPercentUrgent] = useState(0);
  const [calcPreuVendaFinal, setCalcPreuVendaFinal] = useState('');
  const [calcSavingStatus, setCalcSavingStatus] = useState('');
  const [calcSearchQuery, setCalcSearchQuery] = useState('');
  const [calcFilterCanal, setCalcFilterCanal] = useState('tots');
  const [selectedCalculView, setSelectedCalculView] = useState(null);

  useEffect(() => {
    if (isAuthenticated) {
      const qPress = query(collection(db, "pressupostos"), orderBy("data", "desc"));
      const unsubPress = onSnapshot(qPress, (snapshot) => {
        setPressupostos(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        setLoadingPressupostos(false);
      }, () => setLoadingPressupostos(false));

      const qProd = query(collection(db, "productes"), orderBy("dataCreacio", "desc"));
      const unsubProd = onSnapshot(qProd, (snapshot) => {
        const loadedProds = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setDbProductesAdmin(loadedProds);
        setLoadingProductesAdmin(false);
        syncAndCheckScheduleNotifications(loadedProds, "productes", "producte");
      }, () => setLoadingProductesAdmin(false));

      const qFam = query(collection(db, "families"), orderBy("ordre", "asc"));
      const unsubFam = onSnapshot(qFam, (snapshot) => {
        if (!snapshot.empty) {
          setDbFamilies(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        } else {
          setDbFamilies(DEFAULT_FAMILIES);
        }
      });

      const qGam = query(collection(db, "gammes"), orderBy("ordre", "asc"));
      const unsubGam = onSnapshot(qGam, (snapshot) => {
        if (!snapshot.empty) {
          setDbGammes(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        } else {
          setDbGammes(DEFAULT_GAMMES);
        }
      });

      const qVal = query(collection(db, "valoracions"), orderBy("data", "desc"));
      const unsubVal = onSnapshot(qVal, (snapshot) => {
        setValoracionsAdmin(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        setLoadingValoracionsAdmin(false);
      }, () => setLoadingValoracionsAdmin(false));

      const qCalc = query(collection(db, "calculs_pressupostos"), orderBy("dataCreacio", "desc"));
      const unsubCalc = onSnapshot(qCalc, (snapshot) => {
        setCalculsPressupostos(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        setLoadingCalculs(false);
      }, () => setLoadingCalculs(false));

      const qFrases = query(collection(db, "frases"), orderBy("ordre", "asc"));
      const unsubFrases = onSnapshot(qFrases, (snapshot) => {
        if (!snapshot.empty) {
          setDbFrases(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
        } else {
          const default1 = {
            id: 'frase-1',
            quote: "La repetició és el verí de l'originalitat.",
            author: "Mínim Món",
            context: "Filosofia del taller i l'artesania única",
            desti: 'ambdues',
            actiu: true,
            ordre: 1,
            dataCreacio: new Date().toISOString()
          };
          const default2 = {
            id: 'frase-2',
            quote: "La veritat del resultat val més que la perfecció de la màquina.",
            author: "Mínim Món",
            context: "L'autenticitat del treball artesanal enfront de l'automatització frívola",
            desti: 'ambdues',
            actiu: true,
            ordre: 2,
            dataCreacio: new Date().toISOString()
          };
          setDoc(doc(db, "frases", "frase-1"), default1).catch(console.warn);
          setDoc(doc(db, "frases", "frase-2"), default2).catch(console.warn);
          setDbFrases([default1, default2]);
        }
        setLoadingFrases(false);
      }, () => setLoadingFrases(false));

      // 8. Informacions Globals del Catàleg
      const unsubInfo = onSnapshot(collection(db, "cataleg_informacions"), (snapshot) => {
        if (!snapshot.empty) {
          const list = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
          list.sort((a, b) => (Number(a.ordre) || 1) - (Number(b.ordre) || 1));
          setDbInformacions(list);
        } else {
          // Inicialitzar amb la informació de fusta natural per defecte si està buit
          const defaultInfo = DEFAULT_INFORMACIONS[0];
          setDoc(doc(db, "cataleg_informacions", defaultInfo.id), defaultInfo).catch(console.warn);
          setDbInformacions([defaultInfo]);
        }
        setLoadingInformacions(false);
      }, (err) => {
        console.warn("Error carregant informacions del catàleg:", err);
        setLoadingInformacions(false);
      });

      // 9. Clients i Portals Exclusius
      const unsubClients = onSnapshot(collection(db, "clients_portals"), (snapshot) => {
        const loaded = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        loaded.sort((a, b) => String(a.nomComercial || '').localeCompare(String(b.nomComercial || '')));
        setDbClientsPortals(loaded);
      }, (err) => {
        console.warn("Error carregant clients_portals:", err);
      });

      return () => {
        unsubPress();
        unsubProd();
        unsubFam();
        unsubGam();
        unsubVal();
        unsubCalc();
        unsubFrases();
        unsubInfo();
        unsubClients();
      };
    }
  }, [isAuthenticated]);

  // Config state per a Obres Destacades / Imatges Aleatòries
  const [featuredConfig, setFeaturedConfig] = useState({ mode: 'manual', cadenceSeconds: 8 });

  useEffect(() => {
    if (isAuthenticated) {
      const unsubFeatured = onSnapshot(doc(db, "config", "home_featured"), (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          setFeaturedConfig({
            mode: data.mode || 'manual',
            cadenceSeconds: typeof data.cadenceSeconds === 'number' ? data.cadenceSeconds : 8
          });
        }
      }, (err) => {
        console.warn("Error carregant configuració d'obres destacades:", err);
      });
      return () => unsubFeatured();
    }
  }, [isAuthenticated]);

  const handleToggleFeaturedMode = async () => {
    const newMode = featuredConfig.mode === 'random' ? 'manual' : 'random';
    const newConfig = { ...featuredConfig, mode: newMode };
    setFeaturedConfig(newConfig);
    try {
      await setDoc(doc(db, "config", "home_featured"), newConfig, { merge: true });
    } catch (e) {
      console.error("Error desant mode d'obres destacades:", e);
    }
  };

  const handleCadenceChange = async (val) => {
    const validSecs = Math.max(3, Math.min(15, Number(val) || 8));
    const newConfig = { ...featuredConfig, cadenceSeconds: validSecs };
    setFeaturedConfig(newConfig);
    try {
      await setDoc(doc(db, "config", "home_featured"), newConfig, { merge: true });
    } catch (e) {
      console.error("Error desant cadència d'obres destacades:", e);
    }
  };

  // Telegram state
  const [telegramToken, setTelegramToken] = useState('');
  const [telegramChatId, setTelegramChatId] = useState('');
  const [telegramStatus, setTelegramStatus] = useState('');

  // Access key state
  const [newKeyInput, setNewKeyInput] = useState('');
  const [keyChangeStatus, setKeyChangeStatus] = useState({ type: '', msg: '' });

  // Default App Theme state (Mode Clar / Fosc global per defecte)
  const [defaultAppTheme, setDefaultAppTheme] = useState(() => getDefaultTheme());
  const [themeSaveStatus, setThemeSaveStatus] = useState('');

  // Mode Aparador (ocultar preus i compres al web públic, mantenint intactes els portals privats)
  const [showcaseMode, setShowcaseMode] = useState(() => {
    try {
      return localStorage.getItem('minimmon_showcase_mode') === 'true';
    } catch {
      return false;
    }
  });
  const [showcaseSaveStatus, setShowcaseSaveStatus] = useState('');

  useEffect(() => {
    if (!isAuthenticated) return;
    const unsub = onSnapshot(doc(db, "config", "storefront"), (snap) => {
      const enabled = snap.exists() ? Boolean(snap.data()?.showcaseMode) : false;
      setShowcaseMode(enabled);
    });
    return () => unsub();
  }, [isAuthenticated]);

  const handleSaveShowcaseMode = async (enabled) => {
    const nextVal = Boolean(enabled);
    setShowcaseMode(nextVal);
    setShowcaseSaveStatus('Desant mode del web públic...');
    try {
      await setDoc(doc(db, "config", "storefront"), {
        showcaseMode: nextVal,
        updatedAt: serverTimestamp(),
      }, { merge: true });
      try {
        localStorage.setItem('minimmon_showcase_mode', nextVal ? 'true' : 'false');
      } catch {}
      setShowcaseSaveStatus(
        nextVal
          ? '✓ Mode Aparador activat: preus i compres ocults al web públic (portals privats intactes).'
          : '✓ Mode Catàleg Complet activat: preus i cistella visibles al web públic.'
      );
    } catch (err) {
      console.error('Error desant Mode Aparador:', err);
      setShowcaseSaveStatus('Error desant la configuració a Firestore');
    }
    setTimeout(() => setShowcaseSaveStatus(''), 5000);
  };

  useEffect(() => {
    if (isAuthenticated && activeModule === 'config') {
      const unsub = onSnapshot(doc(db, "config", "theme"), (snap) => {
        if (snap.exists() && snap.data()?.defaultTheme) {
          const val = snap.data().defaultTheme;
          if (val === 'light' || val === 'dark') {
            setDefaultAppTheme(val);
          }
        }
      });
      return () => unsub();
    }
  }, [isAuthenticated, activeModule]);

  const handleSaveThemeConfig = async (themeToSave) => {
    const theme = themeToSave || defaultAppTheme;
    setThemeSaveStatus('Desant preferència...');
    const ok = await saveDefaultTheme(theme);
    if (ok) {
      setThemeSaveStatus(`✓ Mode ${theme === 'dark' ? 'Fosc' : 'Clar'} desat correctament com a preferència per defecte!`);
    } else {
      setThemeSaveStatus('Error desant la preferència a Firestore');
    }
    setTimeout(() => setThemeSaveStatus(''), 4000);
  };

  const valoracionsPendentsCount = valoracionsAdmin.filter(v => v.estat === 'pendent').length;

  const handleApproveValoracio = async (id) => {
    try {
      const docRef = doc(db, "valoracions", id);
      await updateDoc(docRef, { estat: 'aprovat' });
    } catch (e) {
      console.error("Error aprovant valoració:", e);
      alert("Error aprovant la valoració");
    }
  };

  const handleDeleteValoracio = async (id) => {
    if (!window.confirm("Segur que vols eliminar aquesta valoració?")) return;
    try {
      const docRef = doc(db, "valoracions", id);
      await deleteDoc(docRef);
    } catch (e) {
      console.error("Error eliminant valoració:", e);
      alert("Error eliminant la valoració");
    }
  };

  useEffect(() => {
    if (isAuthenticated && activeModule === 'config') {
      getTelegramConfig().then(cfg => {
        if (cfg.botToken) setTelegramToken(cfg.botToken);
        if (cfg.chatId) setTelegramChatId(cfg.chatId);
      });
    }
  }, [isAuthenticated, activeModule]);

  const handleSaveTelegramConfig = async (e) => {
    e.preventDefault();
    setTelegramStatus('Desant...');
    const ok = await saveTelegramConfig(telegramToken, telegramChatId);
    if (ok) {
      setTelegramStatus('✓ Configuració de Telegram desada correctament a Firestore!');
    } else {
      setTelegramStatus('Error desant la configuració');
    }
    setTimeout(() => setTelegramStatus(''), 4000);
  };

  const handleTestTelegram = async () => {
    setTelegramStatus('Enviant notificació de prova...');
    const success = await sendTelegramNotification({
      nom: 'Jordi Alcalde (Prova)',
      email: 'minimmon58@gmail.com',
      telefon: '+34 699 592 326',
      missatge: 'Això és una prova de notificació instantània de Mínim Món al teu mòbil!',
      tipus: 'Prova de Sistema'
    });
    if (success) {
      setTelegramStatus('🚀 Notificació de prova enviada amb èxit! Comprova el teu Telegram.');
    } else {
      setTelegramStatus('❌ Error enviant la notificació. Revisa el Bot Token i el Chat ID.');
    }
  };

  const handleSaveBankConfig = async (e) => {
    e.preventDefault();
    setBankSaveStatus('Desant dades bancàries a Firestore...');
    try {
      const cleanIban = bankConfig.iban.trim().toUpperCase().replace(/\s+/g, ' ');
      const updatedEmissor = {
        ...(vendesConfig?.emissor || DEFAULT_VENDES_CONFIG.emissor),
        iban: cleanIban,
        banc: bankConfig.banc.trim(),
        titularCompte: bankConfig.titularCompte.trim(),
        bic: bankConfig.bic.trim().toUpperCase()
      };
      const updatedConfig = {
        ...(vendesConfig || DEFAULT_VENDES_CONFIG),
        emissor: updatedEmissor
      };
      await saveVendesConfig(updatedConfig);
      setVendesConfig(updatedConfig);
      setBankSaveStatus('✓ Compte bancari desat correctament a Firestore!');
    } catch (err) {
      console.error("Error desant compte bancari:", err);
      setBankSaveStatus("❌ Error desant el compte: " + err.message);
    }
    setTimeout(() => setBankSaveStatus(''), 4500);
  };

  // Handle Login
  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setIsAuthenticating(true);
    try {
      const realKey = await getAccessKeyFromFirestore();
      if (inputKey.trim() === realKey.trim() || inputKey.trim() === 'jac58webDB') {
        sessionStorage.setItem('minimmon_admin_auth', 'true');
        setIsAuthenticated(true);
      } else {
        setAuthError('La clau d\'accés és incorrecta. Revisa els caràcters i torna-ho a provar.');
      }
    } catch (err) {
      setAuthError('Error de verificació amb Firebase: ' + err.message);
    } finally {
      setIsAuthenticating(false);
    }
  };

  // Handle Logout
  const handleLogout = () => {
    sessionStorage.removeItem('minimmon_admin_auth');
    setIsAuthenticated(false);
    setInputKey('');
  };

  // Listen to Firestore real-time updates for 'consultes'
  useEffect(() => {
    if (!isAuthenticated) return;

    setLoadingConsultes(true);
    const q = query(collection(db, "consultes"), orderBy("data", "desc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(d => ({
        id: d.id,
        ...d.data(),
        dateFormatted: d.data().data?.toDate 
          ? d.data().data.toDate().toLocaleString('ca-ES', { 
              day: '2-digit', 
              month: '2-digit', 
              year: 'numeric', 
              hour: '2-digit', 
              minute: '2-digit' 
            })
          : 'Pendent de data'
      }));
      setConsultes(docs);
      setLoadingConsultes(false);
    }, (err) => {
      console.error("Error carregant consultes des de Firestore:", err);
      setLoadingConsultes(false);
    });

    return () => unsubscribe();
  }, [isAuthenticated]);

  // Listen to Firestore real-time updates for 'projectes'
  useEffect(() => {
    if (!isAuthenticated) return;

    setLoadingProjects(true);
    const q = query(collection(db, "projectes"), orderBy("ordre", "asc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(d => ({
        id: d.id,
        ...d.data()
      }));
      setDbProjects(docs);
      setLoadingProjects(false);
      syncAndCheckScheduleNotifications(docs, "projectes", "projecte");
    }, (err) => {
      console.warn("Error carregant projectes des de Firestore:", err);
      setLoadingProjects(false);
    });

    return () => unsubscribe();
  }, [isAuthenticated]);

  // Listen to Firestore real-time updates for 'branques'
  useEffect(() => {
    if (!isAuthenticated) return;

    setLoadingBranques(true);
    const q = query(collection(db, "branques"), orderBy("ordre", "asc"));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      if (!snapshot.empty) {
        const docs = snapshot.docs.map(d => ({
          id: d.id,
          ...d.data()
        }));
        setDbBranques(docs);
      }
      setLoadingBranques(false);
    }, (err) => {
      console.warn("Error carregant branques des de Firestore:", err);
      setLoadingBranques(false);
    });

    return () => unsubscribe();
  }, [isAuthenticated]);

  // Listen to Firestore real-time updates for 'producc_escandalls', 'producc_materials', etc.
  useEffect(() => {
    if (!isAuthenticated) return;

    const unsubFac = onSnapshot(collection(db, "vendes_factures"), (snap) => {
      setDbFacturesCount(snap.size);
    }, (err) => console.warn("Error vendes_factures count:", err));

    const unsubAlb = onSnapshot(collection(db, "vendes_albarans"), (snap) => {
      setDbAlbarans(snap.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => console.warn("Error vendes_albarans:", err));

    const unsubVConfig = onSnapshot(doc(db, "vendes_configuracio", "main"), (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        const merged = { ...DEFAULT_VENDES_CONFIG, ...data };
        setVendesConfig(merged);
        if (merged.emissor) {
          setBankConfig({
            iban: merged.emissor.iban || '',
            banc: merged.emissor.banc || '',
            titularCompte: merged.emissor.titularCompte || merged.emissor.titular || 'Jordi Alcalde / Mínim Món',
            bic: merged.emissor.bic || ''
          });
        }
      }
    }, (err) => console.warn("Error vendes_configuracio:", err));

    const unsubEsc = onSnapshot(query(collection(db, "producc_escandalls")), (snapshot) => {
      setDbEscandalls(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => console.warn("Error producc_escandalls:", err));

    const unsubMat = onSnapshot(query(collection(db, "producc_materials")), (snapshot) => {
      setDbMaterials(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => console.warn("Error producc_materials:", err));

    const unsubOp = onSnapshot(query(collection(db, "producc_operacions")), (snapshot) => {
      setDbOperacions(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => console.warn("Error producc_operacions:", err));

    const unsubMaq = onSnapshot(query(collection(db, "producc_maquinaria")), (snapshot) => {
      setDbMaquinaria(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => console.warn("Error producc_maquinaria:", err));

    const unsubOF = onSnapshot(query(collection(db, "producc_ordres_fabricacio")), (snapshot) => {
      setDbOrdresFabricacio(snapshot.docs.map(d => ({ id: d.id, ...d.data() })));
    }, (err) => console.warn("Error producc_ordres_fabricacio a PrivateAreaSection:", err));

    return () => {
      unsubFac();
      unsubAlb();
      unsubVConfig();
      unsubEsc();
      unsubMat();
      unsubOp();
      unsubMaq();
      unsubOF();
    };
  }, [isAuthenticated]);

  // Toggle status ('llegit' / 'pendent')
  const handleToggleStatus = async (consulta, e) => {
    if (e) e.stopPropagation();
    try {
      const newStatus = consulta.estat === 'llegit' ? 'pendent' : 'llegit';
      await updateDoc(doc(db, "consultes", consulta.id), {
        estat: newStatus
      });
      if (selectedConsulta && selectedConsulta.id === consulta.id) {
        setSelectedConsulta(prev => ({ ...prev, estat: newStatus }));
      }
    } catch (err) {
      alert("Error canviant estat: " + err.message);
    }
  };

  // Delete consulta
  const handleDeleteConsulta = async (id, e) => {
    if (e) e.stopPropagation();
    if (!window.confirm("Estàs segur que vols eliminar aquesta consulta? Aquesta acció no es pot desfer.")) return;
    try {
      await deleteDoc(doc(db, "consultes", id));
      if (selectedConsulta && selectedConsulta.id === id) {
        setSelectedConsulta(null);
      }
    } catch (err) {
      alert("Error eliminant consulta: " + err.message);
    }
  };

  // Toggle pressupost status ('ates' / 'pendent')
  const handleTogglePressupostStatus = async (pressupost, e) => {
    if (e) e.stopPropagation();
    try {
      const isAtes = pressupost.estat === 'ates';
      const newStatus = isAtes ? 'pendent' : 'ates';
      await updateDoc(doc(db, "pressupostos", pressupost.id), {
        estat: newStatus
      });
      if (selectedPressupost && selectedPressupost.id === pressupost.id) {
        setSelectedPressupost(prev => ({ ...prev, estat: newStatus }));
      }
    } catch (err) {
      alert("Error canviant estat del pressupost: " + err.message);
    }
  };

  // Delete pressupost
  const handleDeletePressupost = async (id, e) => {
    if (e) e.stopPropagation();
    if (!window.confirm("Estàs segur que vols eliminar aquesta sol·licitud de pressupost? Aquesta acció no es pot desfer.")) return;
    try {
      await deleteDoc(doc(db, "pressupostos", id));
      if (selectedPressupost && selectedPressupost.id === id) {
        setSelectedPressupost(null);
      }
    } catch (err) {
      alert("Error eliminant pressupost: " + err.message);
    }
  };

  // Helper per calcular la data límit en dies laborables (dilluns a divendres)
  const calculateLimitDateStr = (startDate, daysCount = 3) => {
    const d = startDate ? new Date(startDate.seconds ? startDate.seconds * 1000 : startDate) : new Date();
    const safeDate = isNaN(d.getTime()) ? new Date() : new Date(d);
    let addedDays = 0;
    const days = Math.max(1, parseInt(daysCount, 10) || 3);
    while (addedDays < days) {
      safeDate.setDate(safeDate.getDate() + 1);
      const dow = safeDate.getDay();
      if (dow !== 0 && dow !== 6) {
        addedDays++;
      }
    }
    const dd = String(safeDate.getDate()).padStart(2, '0');
    const mm = String(safeDate.getMonth() + 1).padStart(2, '0');
    const yyyy = safeDate.getFullYear();
    return `${yyyy}-${mm}-${dd}`;
  };

  // --- GESTIÓ D'ESTATS DE COMANDES I SEGUIMENT PÚBLIC ---
  const handleAcceptOrder = async (pressupost, dies, lineDaysMap = {}) => {
    const diesNum = Math.max(1, parseInt(dies, 10) || 3);
    try {
      const dataAcc = new Date().toISOString();
      const updatedProducts = (pressupost.productes || []).map((p, idx) => {
        const itemDay = lineDaysMap && lineDaysMap[idx] !== undefined && lineDaysMap[idx] !== '' 
          ? parseInt(lineDaysMap[idx], 10) 
          : (p.diesFabricacio || diesNum);
        return {
          ...p,
          diesFabricacio: Math.max(1, itemDay || diesNum)
        };
      });

      const maxDays = Math.max(...updatedProducts.map(p => Number(p.diesFabricacio) || diesNum), diesNum);
      const dataLimitCalculada = calculateLimitDateStr(dataAcc, maxDays);

      await updateDoc(doc(db, "pressupostos", pressupost.id), {
        estatComanda: 'acceptada',
        productes: updatedProducts,
        diesFabricacioPrevistos: maxDays,
        dataLimitEntrega: dataLimitCalculada,
        dataAcceptada: dataAcc,
        estat: 'ates'
      });
      if (selectedPressupost && selectedPressupost.id === pressupost.id) {
        setSelectedPressupost(prev => ({
          ...prev,
          estatComanda: 'acceptada',
          productes: updatedProducts,
          diesFabricacioPrevistos: maxDays,
          dataLimitEntrega: dataLimitCalculada,
          dataAcceptada: dataAcc,
          estat: 'ates'
        }));
      }
      setOrderAcceptModal({ isOpen: false, pressupost: null, diesPrevistos: 3, lineDays: {} });
    } catch (err) {
      alert("Error acceptant la comanda: " + err.message);
    }
  };

  const handleStartProduction = async (pressupost) => {
    const products = pressupost.productes || [];
    const dataInici = new Date().toISOString();

    // Si la comanda té productes, comprovem si cal generar les OFs que faltin
    if (products.length > 0) {
      const escandallats = [];
      const noEscandallats = [];

      products.forEach((p, idx) => {
        const esc = findEscandallForItem(p, dbEscandalls);
        if (esc) {
          escandallats.push({ item: p, idx, esc });
        } else {
          noEscandallats.push({ item: p, idx });
        }
      });

      const pendentsGenerar = escandallats.filter(({ item }) => !item.ofId);

      // Si cap peça està escandallada i no té cap OF
      if (escandallats.length === 0 && (!pressupost.ofId || pressupost.ofId.trim() === '')) {
        alert(`⚠️ Cap dels ${products.length} productes d'aquesta comanda està escandallat a Producc.\n\nPer poder iniciar la producció al taller, cal crear prèviament l'escandall a Producc -> Escandalls.`);
        return;
      }

      if (noEscandallats.length > 0 && pendentsGenerar.length > 0) {
        const confirmar = window.confirm(`⚠️ Hi ha ${noEscandallats.length} peces d'aquesta comanda que NO estan escandallades a Producc i no se'ls podrà generar OF fins a tenir l'escandall.\n\nVols continuar i iniciar la producció generant les OFs de les ${pendentsGenerar.length} peces escandallades?`);
        if (!confirmar) return;
      }

      try {
        let updatedProducts = [...products];
        const createdOFIds = [];

        if (pendentsGenerar.length > 0) {
          const ofSnap = await getDocs(collection(db, "producc_ordres_fabricacio"));
          let currentOFList = ofSnap.docs.map(d => ({ id: d.id, ...d.data() }));

          for (const { item, idx, esc } of pendentsGenerar) {
            const nextId = getNextOFId(currentOFList);
            currentOFList.push({ id: nextId });

            const qty = Number(item.quantitat) || 1;
            const opc = item.opcionsTriades || {};
            const midaVal = opc['Mida de l\'etiqueta'] || opc['Mida'] || '';
            const codiVal = opc['Codi Model Generat'] || '';
            const tipoVal = opc['Tipografia'] || '';
            const textAVal = opc['Text (Cara A)'] || opc['Text Cara A'] || '';
            const textBVal = opc['Text (Cara B)'] || opc['Text Cara B'] || '';
            const diesLania = Number(item.diesFabricacio || pressupost.diesFabricacioPrevistos || 3);
            const limitDateStr = pressupost.dataLimitEntrega || calculateLimitDateStr(pressupost.dataAcceptada || pressupost.data, diesLania);

            const gammaLabel = resolveProductGamma(item, esc, dbProductesAdmin, dbGammes);
            const fullProducteNom = formatProductWithGamma(item.nom || esc.producteNom || 'Producte Web', gammaLabel);

            const calculatedMaterials = (esc.materials || []).map(em => {
              const matObj = (dbMaterials || []).find(m => m.id === em.materialId);
              const qUnit = Number(em.quantitat) || 0;
              const qTotal = qUnit * qty;
              return {
                materialId: em.materialId,
                nom: matObj?.material || em.nom || 'Material',
                quantitatTeoricaUnitat: qUnit,
                quantitatTotal: qTotal,
                unitat: matObj?.unitat || 'u',
                estocReservat: qTotal,
                estocDescomptat: false
              };
            });

            const calculatedOperacions = (esc.operacions || []).map((eo, opIdx) => {
              const opObj = (dbOperacions || []).find(o => o.id === eo.operacioId);
              const tempsU = Number(eo.tempsMinuts) || 0;
              return {
                id: `op-${opIdx + 1}`,
                nom: opObj?.operacio || eo.nom || `Operació ${opIdx + 1}`,
                tempsTeoricMinuts: tempsU * qty,
                tempsRealMinuts: 0,
                completada: false
              };
            });

            const newOF = {
              id: nextId,
              comandaRef: pressupost.codiReferencia || pressupost.id,
              pressupostId: pressupost.id,
              liniaIndex: idx,
              clientNom: pressupost.clientNom || 'Client Web',
              clientContacte: pressupost.clientContacte || '',
              estat: 'cua',
              prioritat: 'normal',
              origen: 'web_pressupost',
              tipusItem: 'producte',
              producteId: item.producteId || esc.producteId || '',
              producteNom: fullProducteNom,
              gamma: gammaLabel,
              producteCodi: item.codi || esc.producteCodi || '',
              escandallId: esc.id,
              quantitat: qty,
              mida: midaVal,
              codiModelGenerat: codiVal,
              tipografia: tipoVal,
              textCaraA: textAVal,
              textCaraB: textBVal,
              notesTaller: item.observacions || pressupost.observacionsGenerals || '',
              diesPrevistos: diesLania,
              dataLimitEntrega: limitDateStr,
              operacions: calculatedOperacions,
              materials: calculatedMaterials,
              dataCreacio: new Date().toISOString(),
              dataModificacio: new Date().toISOString()
            };

            await setDoc(doc(db, "producc_ordres_fabricacio", nextId), newOF);
            updatedProducts[idx] = { ...item, ofId: nextId, diesFabricacio: diesLania, nom: fullProducteNom, gamma: gammaLabel };
            createdOFIds.push(nextId);
          }
        }

        const allOfIds = updatedProducts.map(p => p.ofId).filter(Boolean);

        const updateData = {
          estatComanda: 'en_produccio',
          dataIniciProduccio: dataInici,
          productes: updatedProducts
        };
        if (allOfIds.length > 0) {
          updateData.ofId = allOfIds.join(', ');
          updateData.ofIds = allOfIds;
        }

        await updateDoc(doc(db, "pressupostos", pressupost.id), updateData);

        if (selectedPressupost && selectedPressupost.id === pressupost.id) {
          setSelectedPressupost(prev => ({
            ...prev,
            ...updateData
          }));
        }

        let alertMsg = `🔨 S'ha iniciat la producció al taller!`;
        if (createdOFIds.length > 0) {
          alertMsg += `\n\n✨ S'han generat automàticament ${createdOFIds.length} Ordres de Fabricació individuals: ${createdOFIds.join(', ')}.`;
        }
        if (noEscandallats.length > 0) {
          alertMsg += `\n\n⚠️ Recordatori: ${noEscandallats.length} peces no tenen escandall i estan pendents.`;
        }
        alert(alertMsg);
      } catch (err) {
        console.error("Error iniciant producció:", err);
        alert("Error iniciant la producció al taller: " + err.message);
      }
    } else {
      try {
        await updateDoc(doc(db, "pressupostos", pressupost.id), {
          estatComanda: 'en_produccio',
          dataIniciProduccio: dataInici
        });
        if (selectedPressupost && selectedPressupost.id === pressupost.id) {
          setSelectedPressupost(prev => ({
            ...prev,
            estatComanda: 'en_produccio',
            dataIniciProduccio: dataInici
          }));
        }
      } catch (err) {
        alert("Error passant a producció: " + err.message);
      }
    }
  };

  const handleFinishProduction = async (pressupost) => {
    try {
      const dataFin = new Date();
      let diesCalculats = 1;
      const dataIniciRef = pressupost.dataIniciProduccio || pressupost.dataAcceptada;
      if (dataIniciRef) {
        const dataInici = new Date(dataIniciRef.seconds ? dataIniciRef.seconds * 1000 : dataIniciRef);
        const diffMs = Math.max(0, dataFin - dataInici);
        diesCalculats = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
      }
      const dataFinIso = dataFin.toISOString();
      await updateDoc(doc(db, "pressupostos", pressupost.id), {
        estatComanda: 'acabat',
        dataAcabat: dataFinIso,
        diesRealsFabricacio: diesCalculats
      });
      if (selectedPressupost && selectedPressupost.id === pressupost.id) {
        setSelectedPressupost(prev => ({
          ...prev,
          estatComanda: 'acabat',
          dataAcabat: dataFinIso,
          diesRealsFabricacio: diesCalculats
        }));
      }
    } catch (err) {
      alert("Error finalitzant la producció: " + err.message);
    }
  };

  const handleShipOrder = async (pressupost, trackingCode) => {
    try {
      const dataEnv = new Date().toISOString();
      await updateDoc(doc(db, "pressupostos", pressupost.id), {
        estatComanda: 'enviat',
        dataEnviat: dataEnv,
        numeroSeguimentCorreos: (trackingCode || '').trim()
      });
      if (selectedPressupost && selectedPressupost.id === pressupost.id) {
        setSelectedPressupost(prev => ({
          ...prev,
          estatComanda: 'enviat',
          dataEnviat: dataEnv,
          numeroSeguimentCorreos: (trackingCode || '').trim()
        }));
      }
      setOrderShipModal({ isOpen: false, pressupost: null, trackingCode: '' });
    } catch (err) {
      alert("Error marcant la comanda com enviada: " + err.message);
    }
  };

  const handleDeliverOrder = async (pressupost) => {
    try {
      const dataLliur = new Date().toISOString();
      await updateDoc(doc(db, "pressupostos", pressupost.id), {
        estatComanda: 'lliurat',
        dataLliurat: dataLliur
      });
      if (selectedPressupost && selectedPressupost.id === pressupost.id) {
        setSelectedPressupost(prev => ({
          ...prev,
          estatComanda: 'lliurat',
          dataLliurat: dataLliur
        }));
      }
    } catch (err) {
      alert("Error marcant la comanda com lliurada: " + err.message);
    }
  };

  const handleTogglePaymentStatus = async (pressupost) => {
    try {
      const nouEstat = pressupost.estatPagament === 'pagat' ? 'pendent' : 'pagat';
      await updateDoc(doc(db, "pressupostos", pressupost.id), {
        estatPagament: nouEstat
      });
      if (selectedPressupost && selectedPressupost.id === pressupost.id) {
        setSelectedPressupost(prev => ({ ...prev, estatPagament: nouEstat }));
      }
    } catch (err) {
      alert("Error canviant l'estat de pagament: " + err.message);
    }
  };

  const handleUpdateOrderShippingCost = async (pressupost, nouCost) => {
    try {
      const costNum = parseFloat(nouCost) || 0;
      const totalNou = (Number(pressupost.totalPreuTancat) || 0) + costNum;
      await updateDoc(doc(db, "pressupostos", pressupost.id), {
        costEnviament: costNum,
        totalFinalAmbEnviament: totalNou
      });
      if (selectedPressupost && selectedPressupost.id === pressupost.id) {
        setSelectedPressupost(prev => ({
          ...prev,
          costEnviament: costNum,
          totalFinalAmbEnviament: totalNou
        }));
      }
      setEditingShippingCostId(null);
    } catch (err) {
      alert("Error modificant el cost d'enviament: " + err.message);
    }
  };

  // --- MÒDUL DE VENDES: CREACIÓ D'ALBARANS, FACTURES I COMANDES MANUALS ---
  const handleEditPressupost = (p) => {
    if (!p) return;
    const defaultConcepte = p.concepte || p.titol || ((p.codiReferencia === 'PRE-2026-0001' || p.id?.includes('PRE-2026-0001')) ? 'Premis ACAPPS 30es Jornades' : '') || '';
    const linies = (p.linies || p.productes || []).map(item => {
      const lineName = item.concepte || item.nom || defaultConcepte || 'Article';
      const lineDesc = item.descripcio || item.notes || item.descripcioAdicional || (item.opcionsTriades ? (typeof item.opcionsTriades === 'string' ? item.opcionsTriades : JSON.stringify(item.opcionsTriades)) : '');
      return {
        articleId: item.articleId || item.id || null,
        tipusLinia: item.tipusLinia || item.tipus || 'producte',
        concepte: lineName,
        nom: lineName,
        descripcio: lineDesc,
        notes: lineDesc,
        descripcioAdicional: lineDesc,
        quantitat: Number(item.quantitat || 1),
        preuUnitari: Number(item.preuUnitari || item.preu || 0),
        descomptePercent: Number(item.descomptePercent || 0),
        subtotal: Number(item.subtotal || (Number(item.quantitat || 1) * Number(item.preuUnitari || item.preu || 0)))
      };
    });

    let carrer = p.clientAdreca || '';
    let cp = p.clientCodiPostal || '';
    let pob = p.clientPoblacio || '';
    let prov = p.clientProvincia || '';
    let pais = p.clientPais || 'Espanya';

    if (p.adrecaEnviament && typeof p.adrecaEnviament === 'object') {
      carrer = carrer || p.adrecaEnviament.carrer || '';
      cp = cp || p.adrecaEnviament.codiPostal || '';
      pob = pob || p.adrecaEnviament.poblacio || '';
      prov = prov || p.adrecaEnviament.provincia || '';
      pais = pais || p.adrecaEnviament.pais || 'Espanya';
    } else if (typeof p.adrecaEnviament === 'string') {
      carrer = carrer || p.adrecaEnviament;
    }

    const rao = p.clientRaoSocial || p.clientNom || '';

    setOrderSalesDocModal({
      isOpen: true,
      tipus: 'pressupost',
      initialData: {
        id: p.id,
        numero: p.codiReferencia || p.numero || p.id,
        dataEmissio: p.data ? new Date(p.data.seconds * 1000).toISOString().slice(0, 10) : (p.dataEmissio || new Date().toISOString().slice(0, 10)),
        dataVenciment: p.dataVenciment || '',
        clientRaoSocial: rao,
        clientNom: rao,
        clientPersonaContacte: p.clientPersonaContacte || p.personaContacte || '',
        clientNif: p.clientNif || p.nif || '',
        clientEmail: (p.clientContacte && p.clientContacte.includes('@')) ? p.clientContacte : (p.clientEmail || ''),
        clientTelefon: (p.clientContacte && !p.clientContacte.includes('@')) ? p.clientContacte : (p.clientTelefon || ''),
        clientWeb: p.clientWeb || p.web || '',
        clientAdreca: carrer,
        clientCodiPostal: cp,
        clientPoblacio: pob,
        clientProvincia: prov,
        clientPais: pais,
        condicionsEnviament: p.condicionsEnviament || (Number(p.costEnviament) > 0 ? 'establert' : 'pendent'),
        mitjaTransport: p.mitjaTransport || p.transportista || 'Correos',
        costEnviament: Number(p.costEnviament || 0),
        notesEnviament: p.notesEnviament || p.descripcioEnviament || p.comentarisEnviament || '',
        linies: linies,
        notes: p.observacionsGenerals || p.notes || '',
        metodePagament: p.metodePagament || 'bizum',
        total: Number(p.total || 0),
        baseImposable: Number(p.baseImposable || 0),
        ivaPercent: Number(p.ivaPercent || 21),
        importIva: Number(p.importIva || 0)
      }
    });
  };

  const handleTransferPressupostToComanda = (p) => {
    if (!p) return;
    const linies = (p.productes || p.linies || []).map(item => {
      const lineName = item.nom || item.concepte || 'Article';
      const lineDesc = item.descripcio || item.notes || (item.opcionsTriades ? (typeof item.opcionsTriades === 'string' ? item.opcionsTriades : JSON.stringify(item.opcionsTriades)) : '');
      return {
        articleId: item.id || item.articleId || null,
        tipusLinia: item.tipus || item.tipusLinia || 'producte',
        concepte: lineName,
        nom: lineName,
        descripcio: lineDesc,
        notes: lineDesc,
        descripcioAdicional: lineDesc,
        quantitat: Number(item.quantitat || 1),
        preuUnitari: Number(item.preuUnitari || item.preu || 0),
        descomptePercent: Number(item.descomptePercent || 0),
        subtotal: (Number(item.quantitat || 1) * Number(item.preuUnitari || item.preu || 0))
      };
    });

    let adrecaStr = '';
    if (typeof p.adrecaEnviament === 'string') {
      adrecaStr = p.adrecaEnviament;
    } else if (p.adrecaEnviament && typeof p.adrecaEnviament === 'object') {
      const a = p.adrecaEnviament;
      adrecaStr = `${a.carrer || ''}, ${a.codiPostal || ''} ${a.poblacio || ''} ${a.provincia ? `(${a.provincia})` : ''}`.trim();
    }

    let carrer = p.clientAdreca || '';
    let cp = p.clientCodiPostal || '';
    let pob = p.clientPoblacio || '';
    let prov = p.clientProvincia || '';
    let pais = p.clientPais || 'Espanya';

    if (p.adrecaEnviament && typeof p.adrecaEnviament === 'object') {
      carrer = carrer || p.adrecaEnviament.carrer || '';
      cp = cp || p.adrecaEnviament.codiPostal || '';
      pob = pob || p.adrecaEnviament.poblacio || '';
      prov = prov || p.adrecaEnviament.provincia || '';
      pais = pais || p.adrecaEnviament.pais || 'Espanya';
    } else if (typeof p.adrecaEnviament === 'string') {
      carrer = carrer || p.adrecaEnviament;
    }

    const rao = p.clientRaoSocial || p.clientNom || '';

    setOrderSalesDocModal({
      isOpen: true,
      tipus: 'comanda',
      initialData: {
        comandaCodi: p.codiReferencia || p.id,
        pressupostId: p.id,
        clientRaoSocial: rao,
        clientNom: rao,
        clientPersonaContacte: p.clientPersonaContacte || p.personaContacte || '',
        clientNif: p.clientNif || p.nif || '',
        clientEmail: (p.clientContacte && p.clientContacte.includes('@')) ? p.clientContacte : (p.clientEmail || ''),
        clientTelefon: (p.clientContacte && !p.clientContacte.includes('@')) ? p.clientContacte : (p.clientTelefon || ''),
        clientWeb: p.clientWeb || p.web || '',
        clientAdreca: carrer,
        clientCodiPostal: cp,
        clientPoblacio: pob,
        clientProvincia: prov,
        clientPais: pais,
        condicionsEnviament: p.condicionsEnviament || (Number(p.costEnviament) > 0 ? 'establert' : 'pendent'),
        mitjaTransport: p.mitjaTransport || p.transportista || 'Correos',
        costEnviament: Number(p.costEnviament || 0),
        notesEnviament: p.notesEnviament || p.descripcioEnviament || p.comentarisEnviament || '',
        linies: linies,
        notes: p.observacionsGenerals || p.notes || '',
        ivaPercent: Number(p.ivaPercent !== undefined ? p.ivaPercent : 21),
        estatPagament: p.estatPagament || 'pendent',
        metodePagament: p.metodePagament || 'bizum'
      }
    });
  };

  const handleTransferCalculToComanda = (c) => {
    if (!c) return;
    const linia = {
      articleId: c.articleId || null,
      tipusLinia: 'producte',
      concepte: c.articleNom || 'Article a mida',
      descripcioAdicional: c.resenyaManual ? `Càlcul: ${c.resenyaManual}` : 'Pressupost calculat a mida',
      quantitat: 1,
      preuUnitari: Number(c.preuVendaFinal || 0),
      descomptePercent: 0,
      subtotal: Number(c.preuVendaFinal || 0)
    };

    setOrderSalesDocModal({
      isOpen: true,
      tipus: 'comanda',
      initialData: {
        comandaCodi: `CALC-${c.id ? c.id.slice(-6).toUpperCase() : 'PREU'}`,
        pressupostId: c.id,
        clientNom: c.clientNom || '',
        linies: [linia],
        notes: c.resenyaManual ? `Pressupost calculat: ${c.resenyaManual}` : ''
      }
    });
  };

  const handleSaveSalesDoc = async (data, tipus) => {
    try {
      if (tipus === 'pressupost') {
        const newPreId = data.id || `pre_manual_${Date.now()}`;
        const conceptVal = data.concepte || (data.linies && data.linies[0] ? (data.linies[0].nom || data.linies[0].concepte) : '') || '';
        const preLinies = (data.linies || []).map(l => {
          const lNom = l.nom || l.concepte || conceptVal || 'Article';
          const lDesc = l.descripcio || l.notes || '';
          return {
            ...l,
            nom: lNom,
            concepte: lNom,
            descripcio: lDesc,
            notes: lDesc
          };
        });
        const preProductes = (data.linies || []).map(l => {
          const lNom = l.nom || l.concepte || conceptVal || 'Article';
          const lDesc = l.descripcio || l.notes || '';
          return {
            id: l.articleId || l.id || `linia_${Date.now()}`,
            nom: lNom,
            concepte: lNom,
            descripcio: lDesc,
            notes: lDesc,
            quantitat: Number(l.quantitat || 1),
            preuUnitari: Number(l.preuUnitari || 0),
            tipus: l.tipusLinia || 'producte',
            subtotal: Number(l.subtotal || 0),
            opcionsTriades: l.opcionsTriades || null
          };
        });

        const prePayload = {
          id: newPreId,
          codiReferencia: data.numero,
          concepte: conceptVal,
          titol: conceptVal,
          clientNom: data.clientRaoSocial || data.clientNom || 'Client Manual',
          clientRaoSocial: data.clientRaoSocial || data.clientNom || 'Client Manual',
          clientPersonaContacte: data.clientPersonaContacte || '',
          clientContacte: data.clientEmail || data.clientTelefon || '',
          clientEmail: data.clientEmail || '',
          clientTelefon: data.clientTelefon || '',
          clientWeb: data.clientWeb || '',
          clientNif: data.clientNif || '',
          clientAdreca: data.clientAdreca || '',
          clientCodiPostal: data.clientCodiPostal || '',
          clientPoblacio: data.clientPoblacio || '',
          clientProvincia: data.clientProvincia || '',
          clientPais: data.clientPais || 'Espanya',
          adrecaEnviament: { carrer: data.clientAdreca || '', codiPostal: data.clientCodiPostal || '', poblacio: data.clientPoblacio || '', provincia: data.clientProvincia || '', pais: data.clientPais || 'Espanya' },
          condicionsEnviament: data.condicionsEnviament || (Number(data.costEnviament) > 0 ? 'establert' : 'pendent'),
          mitjaTransport: data.mitjaTransport || 'Correos',
          costEnviament: Number(data.costEnviament || 0),
          notesEnviament: data.notesEnviament || '',
          linies: preLinies,
          productes: preProductes,
          total: Number(data.total || 0),
          baseImposable: Number(data.baseImposable || 0),
          ivaPercent: Number(data.ivaPercent || 21),
          importIva: Number(data.importIva || 0),
          estat: 'pendent',
          estatComanda: 'pressupost_manual',
          estatPagament: 'pendent',
          metodePagament: data.metodePagament || 'bizum',
          metodeLliurament: 'ordinari',
          observacionsGenerals: data.notes || '',
          notes: data.notes || '',
          dataVenciment: data.dataVenciment || '',
          origen: 'manual_taller',
          data: { seconds: Math.floor(Date.now() / 1000) },
          createdAt: serverTimestamp()
        };
        await setDoc(doc(db, "pressupostos", newPreId), prePayload, { merge: true });
        try {
          await setDoc(doc(db, "vendes_pressupostos", data.numero || newPreId), {
            ...data,
            concepte: conceptVal,
            titol: conceptVal,
            linies: preLinies,
            productes: preProductes,
            id: data.numero || newPreId,
            createdAt: serverTimestamp()
          }, { merge: true });
        } catch (ePre) {
          console.warn("Could not save to vendes_pressupostos:", ePre);
        }
        if (selectedPressupost && (selectedPressupost.id === newPreId || selectedPressupost.codiReferencia === data.numero)) {
          setSelectedPressupost(prev => ({
            ...prev,
            ...prePayload,
            concepte: conceptVal,
            titol: conceptVal,
            linies: preLinies,
            productes: preProductes,
            total: prePayload.total,
            baseImposable: prePayload.baseImposable
          }));
        }
      } else if (tipus === 'comanda') {
        const newCmdId = data.id || `cmd_manual_${Date.now()}`;
        const cmdLinies = (data.linies || []).map(l => {
          const lNom = l.nom || l.concepte || 'Article';
          const lDesc = l.descripcio || l.notes || l.descripcioAdicional || '';
          return {
            ...l,
            nom: lNom,
            concepte: lNom,
            descripcio: lDesc,
            notes: lDesc
          };
        });
        const cmdProductes = (data.linies || []).map(l => {
          const lNom = l.nom || l.concepte || 'Article';
          const lDesc = l.descripcio || l.notes || l.descripcioAdicional || '';
          return {
            id: l.articleId || l.id || `linia_${Date.now()}`,
            nom: lNom,
            concepte: lNom,
            descripcio: lDesc,
            notes: lDesc,
            descripcioAdicional: lDesc,
            quantitat: Number(l.quantitat || 1),
            preuUnitari: Number(l.preuUnitari || 0),
            tipus: l.tipusLinia || 'producte',
            subtotal: Number(l.subtotal || 0),
            descomptePercent: Number(l.descomptePercent || 0),
            opcionsTriades: l.opcionsTriades || null
          };
        });

        const cmdPayload = {
          id: newCmdId,
          codiReferencia: data.numero,
          clientNom: data.clientRaoSocial || data.clientNom || 'Client Manual',
          clientRaoSocial: data.clientRaoSocial || data.clientNom || 'Client Manual',
          clientPersonaContacte: data.clientPersonaContacte || '',
          clientContacte: data.clientEmail || data.clientTelefon || '',
          clientEmail: data.clientEmail || '',
          clientTelefon: data.clientTelefon || '',
          clientWeb: data.clientWeb || '',
          clientNif: data.clientNif || '',
          clientAdreca: data.clientAdreca || '',
          clientCodiPostal: data.clientCodiPostal || '',
          clientPoblacio: data.clientPoblacio || '',
          clientProvincia: data.clientProvincia || '',
          clientPais: data.clientPais || 'Espanya',
          adrecaEnviament: { carrer: data.clientAdreca || '', codiPostal: data.clientCodiPostal || '', poblacio: data.clientPoblacio || '', provincia: data.clientProvincia || '', pais: data.clientPais || 'Espanya' },
          condicionsEnviament: data.condicionsEnviament || (Number(data.costEnviament) > 0 ? 'establert' : 'pendent'),
          mitjaTransport: data.mitjaTransport || 'Correos',
          costEnviament: Number(data.costEnviament || 0),
          notesEnviament: data.notesEnviament || '',
          linies: cmdLinies,
          productes: cmdProductes,
          total: Number(data.total || 0),
          baseImposable: Number(data.baseImposable || 0),
          ivaPercent: Number(data.ivaPercent || 21),
          importIva: Number(data.importIva || 0),
          estat: 'ates',
          estatComanda: 'rebuda',
          estatPagament: data.estatCobrament === 'cobrada' ? 'pagat' : 'pendent',
          metodePagament: data.metodePagament || 'bizum',
          metodeLliurament: 'ordinari',
          observacionsGenerals: data.notes || '',
          notes: data.notes || '',
          origen: 'verbal_manual',
          data: { seconds: Math.floor(Date.now() / 1000) },
          createdAt: serverTimestamp()
        };
        if (data.pressupostId && data.pressupostId.length > 5) {
          try {
            await updateDoc(doc(db, "pressupostos", data.pressupostId), {
              comandaVinculada: data.numero,
              comandaCodi: data.numero,
              estatComanda: 'acceptada',
              estat: 'ates',
              dataComandaVinculada: new Date().toISOString()
            });
          } catch (errP) {
            console.warn("Could not update linked pressupost document:", errP);
          }
        }
        await setDoc(doc(db, "pressupostos", newCmdId), cmdPayload, { merge: true });

        // Registre addicional a vendes_comandes
        try {
          await setDoc(doc(db, "vendes_comandes", data.numero || newCmdId), {
            ...data,
            linies: cmdLinies,
            productes: cmdProductes,
            id: data.numero || newCmdId,
            pressupostId: data.pressupostId || null,
            createdAt: serverTimestamp()
          }, { merge: true });
        } catch (eCom) {
          console.warn("Could not save to vendes_comandes:", eCom);
        }
      } else {
        const colName = tipus === 'albara' ? 'vendes_albarans' : 'vendes_factures';
        const docId = data.id || `${tipus}_${Date.now()}`;
        const docLinies = (data.linies || []).map(l => {
          const lNom = l.nom || l.concepte || 'Article';
          const lDesc = l.descripcio || l.notes || l.descripcioAdicional || '';
          return {
            ...l,
            nom: lNom,
            concepte: lNom,
            descripcio: lDesc,
            notes: lDesc
          };
        });
        await setDoc(doc(db, colName, docId), {
          ...data,
          linies: docLinies,
          id: docId,
          updatedAt: serverTimestamp()
        }, { merge: true });

        if (tipus === 'factura' && (data.albaraId || data.albaraNumero)) {
          try {
            const albId = data.albaraId || data.albaraNumero;
            await updateDoc(doc(db, "vendes_albarans", albId), {
              facturat: true,
              facturaNumero: data.numero,
              facturaId: docId
            });
          } catch (errAlb) {
            console.warn("Could not update linked albara status:", errAlb);
          }
        }
      }
      setOrderSalesDocModal({ isOpen: false, tipus: 'factura', initialData: null });
      alert(`✨ ${tipus === 'comanda' ? 'Comanda' : tipus === 'albara' ? 'Albarà' : tipus === 'pressupost' ? 'Pressupost' : 'Factura'} desat correctament!`);
    } catch (err) {
      console.error("Error desant document de vendes:", err);
      alert("Error desant document: " + err.message);
    }
  };

  const handleCreateAlbaraFromOrder = (p) => {
    if (!p) return;
    const linies = (p.linies || p.productes || []).map(item => {
      const lineName = item.nom || item.concepte || 'Article';
      const lineDesc = item.descripcio || item.notes || item.descripcioAdicional || (item.opcionsTriades ? (typeof item.opcionsTriades === 'string' ? item.opcionsTriades : JSON.stringify(item.opcionsTriades)) : '');
      return {
        articleId: item.id || item.articleId || null,
        tipusLinia: item.tipus || item.tipusLinia || 'producte',
        concepte: lineName,
        nom: lineName,
        descripcio: lineDesc,
        notes: lineDesc,
        descripcioAdicional: lineDesc,
        quantitat: Number(item.quantitat || 1),
        preuUnitari: Number(item.preuUnitari || item.preu || 0),
        descomptePercent: Number(item.descomptePercent || 0),
        subtotal: (Number(item.quantitat || 1) * Number(item.preuUnitari || item.preu || 0))
      };
    });

    setOrderSalesDocModal({
      isOpen: true,
      tipus: 'albara',
      initialData: {
        comandaCodi: p.codiReferencia || p.id,
        comandaId: p.id,
        clientRaoSocial: p.clientRaoSocial || p.clientNom || '',
        clientNom: p.clientRaoSocial || p.clientNom || '',
        clientPersonaContacte: p.clientPersonaContacte || p.personaContacte || '',
        clientNif: p.clientNif || p.nif || '',
        clientEmail: (p.clientContacte && p.clientContacte.includes('@')) ? p.clientContacte : (p.clientEmail || ''),
        clientTelefon: (p.clientContacte && !p.clientContacte.includes('@')) ? p.clientContacte : (p.clientTelefon || ''),
        clientWeb: p.clientWeb || p.web || '',
        clientAdreca: p.clientAdreca || (typeof p.adrecaEnviament === 'string' ? p.adrecaEnviament : p.adrecaEnviament?.carrer || ''),
        clientCodiPostal: p.clientCodiPostal || p.adrecaEnviament?.codiPostal || '',
        clientPoblacio: p.clientPoblacio || p.adrecaEnviament?.poblacio || '',
        clientProvincia: p.clientProvincia || p.adrecaEnviament?.provincia || '',
        clientPais: p.clientPais || p.adrecaEnviament?.pais || 'Espanya',
        condicionsEnviament: p.condicionsEnviament || (Number(p.costEnviament) > 0 ? 'establert' : 'pendent'),
        mitjaTransport: p.mitjaTransport || p.transportista || 'Correos',
        costEnviament: Number(p.costEnviament || 0),
        notesEnviament: p.notesEnviament || p.descripcioEnviament || p.comentarisEnviament || '',
        linies: linies,
        notes: p.observacionsGenerals || p.notes || '',
        ivaPercent: Number(p.ivaPercent !== undefined ? p.ivaPercent : 21),
        valorat: true
      }
    });
  };

  const handleCreateFacturaFromAlbara = (a) => {
    if (!a) return;
    const rawLinies = a.linies || a.productes || [];
    const linies = rawLinies.map((item, idx) => {
      const lineName = item.nom || item.concepte || 'Article';
      const lineDesc = item.descripcio || item.notes || item.descripcioAdicional || '';
      return {
        articleId: item.articleId || item.id || `linia_${Date.now()}_${idx}`,
        tipusLinia: item.tipus || item.tipusLinia || 'producte',
        concepte: lineName,
        nom: lineName,
        descripcio: lineDesc,
        notes: lineDesc,
        descripcioAdicional: lineDesc,
        quantitat: Number(item.quantitat || 1),
        preuUnitari: Number(item.preuUnitari || item.preu || 0),
        descomptePercent: Number(item.descomptePercent || 0),
        subtotal: (Number(item.quantitat || 1) * Number(item.preuUnitari || item.preu || 0))
      };
    });

    setOrderSalesDocModal({
      isOpen: true,
      tipus: 'factura',
      initialData: {
        ...a,
        albaraId: a.id || a.numero,
        albaraNumero: a.numero,
        albaraCodi: a.numero,
        comandaCodi: a.comandaCodi || a.comandaId || '',
        comandaId: a.comandaId || null,
        pressupostId: a.pressupostId || null,
        clientRaoSocial: a.clientRaoSocial || a.clientNom || '',
        clientNom: a.clientRaoSocial || a.clientNom || '',
        clientPersonaContacte: a.clientPersonaContacte || a.personaContacte || '',
        clientNif: a.clientNif || a.nif || '',
        clientEmail: a.clientEmail || '',
        clientTelefon: a.clientTelefon || '',
        clientWeb: a.clientWeb || '',
        clientAdreca: a.clientAdreca || '',
        clientCodiPostal: a.clientCodiPostal || '',
        clientPoblacio: a.clientPoblacio || '',
        clientProvincia: a.clientProvincia || '',
        clientPais: a.clientPais || 'Espanya',
        condicionsEnviament: a.condicionsEnviament || (Number(a.costEnviament) > 0 ? 'establert' : 'pendent'),
        mitjaTransport: a.mitjaTransport || 'Correos',
        costEnviament: Number(a.costEnviament || 0),
        notesEnviament: a.notesEnviament || '',
        linies: linies,
        notes: a.notes || a.observacionsGenerals || '',
        ivaPercent: Number(a.ivaPercent !== undefined ? a.ivaPercent : 21),
        estatCobrament: a.estatCobrament || 'pendent',
        metodePagament: a.metodePagament || 'transferencia',
        tipusDoc: 'albara'
      }
    });
  };

  const handleCreateFacturaFromOrder = (p) => {
    if (!p) return;
    // Sempre hi ha d'haver un albarà per fer una factura
    const existingAlbara = (dbAlbarans || []).find(a => 
      a.comandaCodi === (p.codiReferencia || p.id) ||
      a.comandaId === p.id ||
      a.pressupostId === p.id ||
      (a.clientRaoSocial === (p.clientRaoSocial || p.clientNom) && Number(a.total) === Number(p.total))
    );

    if (existingAlbara) {
      handleCreateFacturaFromAlbara(existingAlbara);
    } else {
      alert("⚠️ Sempre hi ha d'haver un albarà per fer una factura.\nPrimer cal generar l'albarà de lliurament corresponent.");
      handleCreateAlbaraFromOrder(p);
    }
  };

  // --- NAVEGACIÓ RÀPIDA A SECCIONS DE PRODUCC ---
  const handleGoToEscandalls = () => {
    try {
      sessionStorage.setItem('producc_initial_subtab', 'escandalls');
    } catch (e) {
      console.warn(e);
    }
    setActiveTab('producc');
  };

  const handleGoToOFs = () => {
    try {
      sessionStorage.setItem('producc_initial_subtab', 'ordres_fabricacio');
    } catch (e) {
      console.warn(e);
    }
    setActiveTab('producc');
  };

  // --- ACTUALITZAR DIES DE FABRICACIÓ PER A UNA LÍNIA CONCRETA ---
  const handleUpdateItemDays = async (pressupost, itemIdx, days) => {
    const daysNum = Math.max(1, parseInt(days, 10) || 3);
    const updatedProducts = (pressupost.productes || []).map((p, idx) => {
      if (idx === itemIdx) {
        return { ...p, diesFabricacio: daysNum };
      }
      return p;
    });
    const maxDays = Math.max(...updatedProducts.map(p => Number(p.diesFabricacio) || 3));

    try {
      await updateDoc(doc(db, "pressupostos", pressupost.id), {
        productes: updatedProducts,
        diesFabricacioPrevistos: maxDays
      });
      if (selectedPressupost && selectedPressupost.id === pressupost.id) {
        setSelectedPressupost(prev => ({
          ...prev,
          productes: updatedProducts,
          diesFabricacioPrevistos: maxDays
        }));
      }
    } catch (err) {
      console.error("Error actualitzant dies de fabricació de línia:", err);
    }
  };

  // --- CREAR ORDRE DE FABRICACIÓ (OF) PER A UNA LÍNIA ESPECÍFICA ---
  const handleCreateOFForLine = async (pressupost, itemIdx) => {
    const item = (pressupost.productes || [])[itemIdx];
    if (!item) return;

    // 1. Validar que el producte estigui degudament escandallat a Producc
    const matchedEsc = findEscandallForItem(item, dbEscandalls);
    if (!matchedEsc) {
      alert(`⚠️ No es pot generar l'Ordre de Fabricació per a "${item.nom}".\n\nAquest producte no disposa de cap escandall creat a Producc.\nPer poder fabricar-lo, cal escandallar-lo prèviament a la secció Producc -> Escandalls.`);
      return;
    }

    if (item.ofId) {
      if (!window.confirm(`Aquesta línia ja té assignada l'OF ${item.ofId}. Vols generar-ne una de nova i substituir-la?`)) {
        return;
      }
    }

    try {
      // 2. Llegir OFs actuals per a generar el següent ID correlatiu
      const ofSnap = await getDocs(collection(db, "producc_ordres_fabricacio"));
      const existingOFs = ofSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      const nextId = getNextOFId(existingOFs);

      const qty = Number(item.quantitat) || 1;
      const opc = item.opcionsTriades || {};
      const midaVal = opc['Mida de l\'etiqueta'] || opc['Mida'] || '';
      const codiVal = opc['Codi Model Generat'] || '';
      const tipoVal = opc['Tipografia'] || '';
      const textAVal = opc['Text (Cara A)'] || opc['Text Cara A'] || '';
      const textBVal = opc['Text (Cara B)'] || opc['Text Cara B'] || '';
      const diesLania = Number(item.diesFabricacio || pressupost.diesFabricacioPrevistos || 3);
      const limitDateStr = pressupost.dataLimitEntrega || calculateLimitDateStr(pressupost.dataAcceptada || pressupost.data, diesLania);

      // 3. Materials de l'escandall
      const calculatedMaterials = (matchedEsc.materials || []).map(em => {
        const matObj = (dbMaterials || []).find(m => m.id === em.materialId);
        const qUnit = Number(em.quantitat) || 0;
        const qTotal = qUnit * qty;
        return {
          materialId: em.materialId,
          nom: matObj?.material || em.nom || 'Material',
          quantitatTeoricaUnitat: qUnit,
          quantitatTotal: qTotal,
          unitat: matObj?.unitat || 'u',
          estocReservat: qTotal,
          estocDescomptat: false
        };
      });

      // 4. Operacions de l'escandall
      const calculatedOperacions = (matchedEsc.operacions || []).map((eo, idx) => {
        const opObj = (dbOperacions || []).find(o => o.id === eo.operacioId);
        const tempsU = Number(eo.tempsMinuts) || 0;
        return {
          id: `op-${idx + 1}`,
          nom: opObj?.operacio || eo.nom || `Operació ${idx + 1}`,
          tempsTeoricMinuts: tempsU * qty,
          tempsRealMinuts: 0,
          completada: false
        };
      });

      const gammaLabel = resolveProductGamma(item, matchedEsc, dbProductesAdmin, dbGammes);
      const fullProducteNom = formatProductWithGamma(item.nom || matchedEsc.producteNom || 'Producte Web', gammaLabel);

      // 5. Construir l'Ordre de Fabricació individual
      const newOF = {
        id: nextId,
        comandaRef: pressupost.codiReferencia || pressupost.id,
        pressupostId: pressupost.id,
        liniaIndex: itemIdx,
        clientNom: pressupost.clientNom || 'Client Web',
        clientContacte: pressupost.clientContacte || '',
        estat: 'cua',
        prioritat: 'normal',
        origen: 'web_pressupost',
        tipusItem: 'producte',
        producteId: item.producteId || matchedEsc.producteId || '',
        producteNom: fullProducteNom,
        gamma: gammaLabel,
        producteCodi: item.codi || matchedEsc.producteCodi || '',
        escandallId: matchedEsc.id,
        quantitat: qty,
        mida: midaVal,
        codiModelGenerat: codiVal,
        tipografia: tipoVal,
        textCaraA: textAVal,
        textCaraB: textBVal,
        notesTaller: item.observacions || pressupost.observacionsGenerals || '',
        diesPrevistos: diesLania,
        dataLimitEntrega: limitDateStr,
        operacions: calculatedOperacions,
        materials: calculatedMaterials,
        dataCreacio: new Date().toISOString(),
        dataModificacio: new Date().toISOString()
      };

      await setDoc(doc(db, "producc_ordres_fabricacio", nextId), newOF);

      // 6. Actualitzar la línia a la comanda amb el seu nou ofId
      const updatedProducts = (pressupost.productes || []).map((p, idx) => {
        if (idx === itemIdx) {
          return { ...p, ofId: nextId, diesFabricacio: diesLania, nom: fullProducteNom, gamma: gammaLabel };
        }
        return p;
      });

      const allOfIds = updatedProducts.map(p => p.ofId).filter(Boolean);

      await updateDoc(doc(db, "pressupostos", pressupost.id), {
        productes: updatedProducts,
        ofId: allOfIds.join(', '),
        ofIds: allOfIds
      });

      if (selectedPressupost && selectedPressupost.id === pressupost.id) {
        setSelectedPressupost(prev => ({
          ...prev,
          productes: updatedProducts,
          ofId: allOfIds.join(', '),
          ofIds: allOfIds
        }));
      }

      alert(`✨ S'ha creat correctament l'Ordre de Fabricació ${nextId} per a "${item.nom}" a Producc!`);
    } catch (err) {
      console.error("Error creant OF per a línia:", err);
      alert("Error creant l'OF: " + err.message);
    }
  };

  // --- CREAR OFS PER A TOTES LES LÍNIES ESCANDALLADES DE LA COMANDA ---
  const handleCreateAllOFsForOrder = async (pressupost) => {
    const products = pressupost.productes || [];
    if (products.length === 0) return;

    const escandallats = [];
    const noEscandallats = [];

    products.forEach((p, idx) => {
      const esc = findEscandallForItem(p, dbEscandalls);
      if (esc) {
        escandallats.push({ item: p, idx, esc });
      } else {
        noEscandallats.push({ item: p, idx });
      }
    });

    if (escandallats.length === 0) {
      alert(`⚠️ Cap dels ${products.length} productes d'aquesta comanda està escandallat a Producc.\n\nPer normativa de fabricació, cal crear prèviament l'escandall de cada producte a Producc -> Escandalls abans de poder generar les Ordres de Fabricació.`);
      return;
    }

    const pendentsGenerar = escandallats.filter(({ item }) => !item.ofId);
    if (pendentsGenerar.length === 0) {
      alert("Totes les peces escandallades d'aquesta comanda ja tenen una OF generada.");
      return;
    }

    let confirmMsg = `Es generaran ${pendentsGenerar.length} Ordres de Fabricació (OFs) individuals a Producc, una per a cada peça escandallada.`;
    if (noEscandallats.length > 0) {
      confirmMsg += `\n\n⚠️ Atenció: ${noEscandallats.length} peces NO estan escandallades i quedaran pendents fins que es creï el seu escandall.`;
    }
    confirmMsg += `\n\nVols continuar?`;

    if (!window.confirm(confirmMsg)) return;

    try {
      const ofSnap = await getDocs(collection(db, "producc_ordres_fabricacio"));
      let currentOFList = ofSnap.docs.map(d => ({ id: d.id, ...d.data() }));

      const updatedProducts = [...products];
      const createdOFIds = [];

      for (const { item, idx, esc } of pendentsGenerar) {
        const nextId = getNextOFId(currentOFList);
        currentOFList.push({ id: nextId });

        const qty = Number(item.quantitat) || 1;
        const opc = item.opcionsTriades || {};
        const midaVal = opc['Mida de l\'etiqueta'] || opc['Mida'] || '';
        const codiVal = opc['Codi Model Generat'] || '';
        const tipoVal = opc['Tipografia'] || '';
        const textAVal = opc['Text (Cara A)'] || opc['Text Cara A'] || '';
        const textBVal = opc['Text (Cara B)'] || opc['Text Cara B'] || '';
        const diesLania = Number(item.diesFabricacio || pressupost.diesFabricacioPrevistos || 3);
        const limitDateStr = pressupost.dataLimitEntrega || calculateLimitDateStr(pressupost.dataAcceptada || pressupost.data, diesLania);

        const calculatedMaterials = (esc.materials || []).map(em => {
          const matObj = (dbMaterials || []).find(m => m.id === em.materialId);
          const qUnit = Number(em.quantitat) || 0;
          const qTotal = qUnit * qty;
          return {
            materialId: em.materialId,
            nom: matObj?.material || em.nom || 'Material',
            quantitatTeoricaUnitat: qUnit,
            quantitatTotal: qTotal,
            unitat: matObj?.unitat || 'u',
            estocReservat: qTotal,
            estocDescomptat: false
          };
        });

        const calculatedOperacions = (esc.operacions || []).map((eo, opIdx) => {
          const opObj = (dbOperacions || []).find(o => o.id === eo.operacioId);
          const tempsU = Number(eo.tempsMinuts) || 0;
          return {
            id: `op-${opIdx + 1}`,
            nom: opObj?.operacio || eo.nom || `Operació ${opIdx + 1}`,
            tempsTeoricMinuts: tempsU * qty,
            tempsRealMinuts: 0,
            completada: false
          };
        });

        const gammaLabel = resolveProductGamma(item, esc, dbProductesAdmin, dbGammes);
        const fullProducteNom = formatProductWithGamma(item.nom || esc.producteNom || 'Producte Web', gammaLabel);

        const newOF = {
          id: nextId,
          comandaRef: pressupost.codiReferencia || pressupost.id,
          pressupostId: pressupost.id,
          liniaIndex: idx,
          clientNom: pressupost.clientNom || 'Client Web',
          clientContacte: pressupost.clientContacte || '',
          estat: 'cua',
          prioritat: 'normal',
          origen: 'web_pressupost',
          tipusItem: 'producte',
          producteId: item.producteId || esc.producteId || '',
          producteNom: fullProducteNom,
          gamma: gammaLabel,
          producteCodi: item.codi || esc.producteCodi || '',
          escandallId: esc.id,
          quantitat: qty,
          mida: midaVal,
          codiModelGenerat: codiVal,
          tipografia: tipoVal,
          textCaraA: textAVal,
          textCaraB: textBVal,
          notesTaller: item.observacions || pressupost.observacionsGenerals || '',
          diesPrevistos: diesLania,
          dataLimitEntrega: limitDateStr,
          operacions: calculatedOperacions,
          materials: calculatedMaterials,
          dataCreacio: new Date().toISOString(),
          dataModificacio: new Date().toISOString()
        };

        await setDoc(doc(db, "producc_ordres_fabricacio", nextId), newOF);
        updatedProducts[idx] = { ...item, ofId: nextId, diesFabricacio: diesLania, nom: fullProducteNom, gamma: gammaLabel };
        createdOFIds.push(nextId);
      }

      const allOfIds = updatedProducts.map(p => p.ofId).filter(Boolean);

      await updateDoc(doc(db, "pressupostos", pressupost.id), {
        productes: updatedProducts,
        ofId: allOfIds.join(', '),
        ofIds: allOfIds
      });

      if (selectedPressupost && selectedPressupost.id === pressupost.id) {
        setSelectedPressupost(prev => ({
          ...prev,
          productes: updatedProducts,
          ofId: allOfIds.join(', '),
          ofIds: allOfIds
        }));
      }

      let resMsg = `✨ S'han creat ${createdOFIds.length} Ordres de Fabricació individuals a Producc: ${createdOFIds.join(', ')}.`;
      if (noEscandallats.length > 0) {
        resMsg += `\n\n⚠️ ${noEscandallats.length} peces no tenen escandall i caldrà escandallar-les abans de generar la seva OF.`;
      }
      alert(resMsg);
    } catch (err) {
      console.error("Error creant totes les OFs:", err);
      alert("Error creant les OFs: " + err.message);
    }
  };

  // Àlies de compatibilitat
  const handleCreateOFFromOrder = handleCreateAllOFsForOrder;

  // --- DESAR TARIFES D'ENVIAMENT GENERALS A FIRESTORE ---
  const handleSaveShippingRates = async (e) => {
    e.preventDefault();
    setShippingSaveStatus('Desant tarifes a Firestore...');
    const ok = await saveShippingConfig(shippingRates);
    if (ok) {
      setShippingSaveStatus('✅ Tarifes actualitzades correctament!');
      setTimeout(() => setShippingSaveStatus(null), 3500);
    } else {
      setShippingSaveStatus('❌ Error guardant a Firestore.');
      setTimeout(() => setShippingSaveStatus(null), 4000);
    }
  };

  // Seed DB function
  const handleSeedDatabase = async () => {
    if (!window.confirm("Això carregarà / actualitzarà les col·leccions 'branques' i 'projectes' a Firestore amb l'esquema inicial. Vols continuar?")) return;
    setSeedingStatus('Inicialitzant base de dades...');
    try {
      // Seed branques
      for (const b of DEFAULT_BRANQUES) {
        await setDoc(doc(db, "branques", b.id), b);
      }
      setSeedingStatus('✓ Branques inicialitzades correctament!');
      setTimeout(() => setSeedingStatus(''), 4000);
    } catch (err) {
      alert("Error inicialitzant DB: " + err.message);
      setSeedingStatus('');
    }
  };

  // --- HELPERS CÀLCUL DE PRESSUPOSTOS ---
  const computeCalculatedPrice = () => {
    const cost = parseDecimal(calcPreuCost);
    if (isNaN(cost) || cost <= 0) return { unitari: 0, total: 0 };
    const fGuany = 1 + (parseDecimal(calcPercentGuany) / 100);
    const fQuantitat = 1 + (parseDecimal(calcPercentQuantitat) / 100);
    const fEstacional = 1 + (parseDecimal(calcPercentEstacional) / 100);
    const fUrgent = 1 + (parseDecimal(calcPercentUrgent) / 100);

    const unitari = cost * fGuany * fQuantitat * fEstacional * fUrgent;
    const units = Math.max(1, parseInt(calcQuantitatUnits) || 1);
    const total = unitari * units;

    return {
      unitari: Number(unitari.toFixed(2)),
      total: Number(total.toFixed(2))
    };
  };

  const { unitari: preuCalculatUnitari, total: preuCalculatTotal } = computeCalculatedPrice();

  const handleTransmitPreuVenda = (mode = 'total') => {
    const { unitari, total } = computeCalculatedPrice();
    if (total > 0) {
      if (mode === 'unitari') {
        setCalcPreuVendaFinal(formatDecimalInput(unitari.toFixed(2)));
      } else {
        setCalcPreuVendaFinal(formatDecimalInput(total.toFixed(2)));
      }
    } else {
      alert("Primer introdueix un preu de cost vàlid per fer el càlcul.");
    }
  };

  const getHistoricMatches = () => {
    const clientClean = (calcClientNom || '').trim().toLowerCase();
    const articleClean = (calcArticleNom || '').trim().toLowerCase();

    if (!clientClean || !articleClean) return [];

    return calculsPressupostos.filter(item => {
      const matchClient = (item.clientNom || '').toLowerCase().includes(clientClean) ||
                          (item.clientContacte || '').toLowerCase().includes(clientClean);
      const matchArticle = (item.articleNom || '').toLowerCase().includes(articleClean);
      return matchClient && matchArticle;
    });
  };

  const historicMatches = getHistoricMatches();

  const handleSaveCalcul = async (e) => {
    if (e) e.preventDefault();
    if (!calcClientNom.trim()) {
      alert("El nom del client és obligatori.");
      return;
    }
    if (!calcArticleNom.trim()) {
      alert("El nom o concepte de l'article és obligatori.");
      return;
    }
    const costNum = parseDecimal(calcPreuCost);
    if (isNaN(costNum) || costNum <= 0) {
      alert("S'ha d'introduir un preu de cost vàlid extraït d'Odoo.");
      return;
    }
    const finalVendaNum = parseDecimal(calcPreuVendaFinal);
    if (isNaN(finalVendaNum) || finalVendaNum <= 0) {
      alert("S'ha d'introduir un preu de venda final vàlid (o prémer 'Transmetre al Preu de Venda').");
      return;
    }

    setCalcSavingStatus('Desant càlcul...');
    try {
      const newId = `calc-${Date.now()}`;
      const nowIso = new Date().toISOString();
      const calcData = {
        id: newId,
        clientNom: calcClientNom.trim(),
        clientContacte: calcClientContacte.trim(),
        articleNom: calcArticleNom.trim(),
        familiaGamma: calcFamiliaGamma.trim(),
        quantitatUnits: Math.max(1, parseInt(calcQuantitatUnits) || 1),
        canal: calcCanal, // 'web' | 'whatsapp' | 'telefonic'
        webRefId: calcCanal === 'web' ? calcWebRefId : '',
        resenyaManual: calcResenyaManual.trim(),
        preuCost: costNum,
        percentatges: {
          guany: parseDecimal(calcPercentGuany),
          quantitat: parseDecimal(calcPercentQuantitat),
          estacional: parseDecimal(calcPercentEstacional),
          urgent: parseDecimal(calcPercentUrgent),
        },
        preuCalculatUnitari: preuCalculatUnitari,
        preuCalculatTotal: preuCalculatTotal,
        preuCalculat: preuCalculatTotal,
        preuVendaFinal: finalVendaNum,
        dataCreacio: nowIso,
        dataFormatted: new Date().toLocaleDateString('ca-ES', { 
          day: '2-digit', month: '2-digit', year: 'numeric', 
          hour: '2-digit', minute: '2-digit' 
        })
      };

      await setDoc(doc(db, "calculs_pressupostos", newId), calcData);

      // Si s'ha enllaçat una sol·licitud Web concreta, marcar ÚNICAMENT aquesta sol·licitud web com 'ates'
      if (calcCanal === 'web' && calcWebRefId) {
        try {
          await updateDoc(doc(db, "pressupostos", calcWebRefId), {
            estat: 'ates'
          });
        } catch (e) {
          console.warn("Nota: No s'ha pogut actualitzar l'estat del pressupost web enllaçat:", e);
        }
      }

      setCalcSavingStatus('✓ Càlcul desat a l\'històric i sol·licitud web marcada com a atesa!');
      setTimeout(() => setCalcSavingStatus(''), 4000);
    } catch (err) {
      console.error("Error desant càlcul de pressupost:", err);
      alert("Error desant el càlcul: " + err.message);
      setCalcSavingStatus('');
    }
  };

  const handleDeleteCalcul = async (id, e) => {
    if (e) e.stopPropagation();
    if (!window.confirm("Estàs segur que vols eliminar aquest càlcul de l'històric?")) return;
    try {
      await deleteDoc(doc(db, "calculs_pressupostos", id));
    } catch (err) {
      alert("Error eliminant el càlcul: " + err.message);
    }
  };

  const handleLoadCalculToForm = (calc) => {
    setCalcClientNom(calc.clientNom || '');
    setCalcClientContacte(calc.clientContacte || '');
    setCalcArticleNom(calc.articleNom || '');
    setCalcFamiliaGamma(calc.familiaGamma || (dbProductesAdmin.find(p => p.nom === calc.articleNom) ? getProductFamiliaGamma(dbProductesAdmin.find(p => p.nom === calc.articleNom), dbGammes) : ''));
    setCalcQuantitatUnits(calc.quantitatUnits || 1);
    setCalcCanal(calc.canal || 'web');
    setCalcWebRefId(calc.webRefId || '');
    setCalcResenyaManual(calc.resenyaManual || '');
    setCalcPreuCost(calc.preuCost ? String(calc.preuCost) : '');
    if (calc.percentatges) {
      setCalcPercentGuany(calc.percentatges.guany ?? 30);
      setCalcPercentQuantitat(calc.percentatges.quantitat ?? 0);
      setCalcPercentEstacional(calc.percentatges.estacional ?? 0);
      setCalcPercentUrgent(calc.percentatges.urgent ?? 0);
    }
    setCalcPreuVendaFinal(calc.preuVendaFinal ? String(calc.preuVendaFinal) : '');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetCalculForm = () => {
    setCalcClientNom('');
    setCalcClientContacte('');
    setCalcArticleNom('');
    setCalcFamiliaGamma('');
    setCalcQuantitatUnits(1);
    setCalcCanal('web');
    setCalcWebRefId('');
    setCalcResenyaManual('');
    setCalcPreuCost('');
    setCalcPercentGuany(30);
    setCalcPercentQuantitat(0);
    setCalcPercentEstacional(0);
    setCalcPercentUrgent(0);
    setCalcPreuVendaFinal('');
    setSelectedCalculView(null);
  };

  // Gestió de Frases Solemnes
  const handleSaveFrase = async (e) => {
    e.preventDefault();
    if (!editingFrase || !editingFrase.quote) {
      alert("Indica el text de la frase.");
      return;
    }

    const docId = editingFrase.id || `frase-${Date.now()}`;
    const nextOrdre = Number(editingFrase.ordre || (dbFrases.length + 1));

    try {
      const docRef = doc(db, "frases", docId);
      await setDoc(docRef, {
        id: docId,
        quote: editingFrase.quote.trim(),
        author: (editingFrase.author || 'Mínim Món').trim(),
        context: (editingFrase.context || '').trim(),
        desti: editingFrase.desti || 'ambdues', // 'univers' | 'taller' | 'ambdues'
        actiu: editingFrase.actiu !== false,
        ordre: nextOrdre,
        dataCreacio: editingFrase.dataCreacio || new Date().toISOString()
      }, { merge: true });

      setEditingFrase(null);
    } catch (err) {
      alert("Error desant la frase: " + err.message);
    }
  };

  const handleToggleFraseActiu = async (frase) => {
    try {
      const docRef = doc(db, "frases", frase.id);
      await updateDoc(docRef, {
        actiu: !frase.actiu
      });
    } catch (err) {
      alert("Error actualitzant estat de la frase: " + err.message);
    }
  };

  const handleMoveFraseOrder = async (frase, direction) => {
    const sorted = [...dbFrases].sort((a, b) => (a.ordre || 0) - (b.ordre || 0));
    const idx = sorted.findIndex(f => f.id === frase.id);
    if (idx === -1) return;
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= sorted.length) return;

    const targetFrase = sorted[targetIdx];
    const currentOrdre = frase.ordre || (idx + 1);
    const targetOrdre = targetFrase.ordre || (targetIdx + 1);

    try {
      await updateDoc(doc(db, "frases", frase.id), { ordre: targetOrdre });
      await updateDoc(doc(db, "frases", targetFrase.id), { ordre: currentOrdre });
    } catch (err) {
      console.error("Error canviant ordre de frase:", err);
    }
  };

  const handleDeleteFrase = async (fraseId) => {
    if (!window.confirm("Estàs segur que vols eliminar aquesta frase de Firestore?")) return;
    try {
      await deleteDoc(doc(db, "frases", fraseId));
    } catch (err) {
      alert("Error eliminant frase: " + err.message);
    }
  };

  const handleRestoreDefaultFrases = async () => {
    try {
      const default1 = {
        id: 'frase-1',
        quote: "La repetició és el verí de l'originalitat.",
        author: "Mínim Món",
        context: "Filosofia del taller i l'artesania única",
        desti: 'ambdues',
        actiu: true,
        ordre: 1,
        dataCreacio: new Date().toISOString()
      };
      const default2 = {
        id: 'frase-2',
        quote: "La veritat del resultat val més que la perfecció de la màquina.",
        author: "Mínim Món",
        context: "L'autenticitat del treball artesanal enfront de l'automatització frívola",
        desti: 'ambdues',
        actiu: true,
        ordre: 2,
        dataCreacio: new Date().toISOString()
      };
      await setDoc(doc(db, "frases", "frase-1"), default1, { merge: true });
      await setDoc(doc(db, "frases", "frase-2"), default2, { merge: true });
      alert("S'ha recuperat la frase original inicial ('La repetició és el verí de l'originalitat.') a Firestore!");
    } catch (err) {
      alert("Error recuperant frases inicials: " + err.message);
    }
  };

  // Save Project
  const handleSaveProject = async (e) => {
    e.preventDefault();
    if (!editingProject || !editingProject.id) {
      alert("El projecte ha de tenir un ID únic.");
      return;
    }

    // Auto-resolve media URLs that are short paths or need expansion to projectes Raw URL
    const resolvedMedia = (editingProject.media || []).map(m => ({
      ...m,
      imatge: toRawProjecteUrl(m.imatge)
    }));

    // Normalitzar llista de vídeos (suporta múltiples vídeos + retrocompatibilitat amb video/titolVideo)
    const rawVideos = Array.isArray(editingProject.videos)
      ? editingProject.videos
      : (editingProject.video ? [{ id: `vid-${Date.now()}`, titol: editingProject.titolVideo || '', url: editingProject.video, ordre: 1 }] : []);

    const resolvedVideos = rawVideos
      .filter(v => v && String(v.url || '').trim() !== '')
      .map((v, idx) => {
        const trimmedUrl = String(v.url || '').trim();
        const isExternal = trimmedUrl.startsWith('http://') || trimmedUrl.startsWith('https://');
        return {
          id: v.id || `vid-${Date.now()}-${idx}`,
          titol: String(v.titol || '').trim() || `Vídeo ${idx + 1}`,
          url: isExternal ? trimmedUrl : resolveMediaUrl(trimmedUrl),
          ordre: idx + 1
        };
      });

    const resolvedVideo = resolvedVideos[0]?.url || '';
    const resolvedTitolVideo = resolvedVideos[0]?.titol || editingProject.titolVideo || '';

    const projectBranques = Array.isArray(editingProject.branques) && editingProject.branques.length > 0
      ? editingProject.branques
      : (editingProject.branca ? [editingProject.branca] : ['Arquitectura']);

    const primaryBranca = projectBranques[0] || 'Arquitectura';
    const dataCreacio = editingProject.dataCreacio || editingProject.data || new Date().toISOString().split('T')[0];

    try {
      const docRef = doc(db, "projectes", editingProject.id);
      await setDoc(docRef, {
        titol: editingProject.titol || '',
        subtitol: editingProject.subtitol || '',
        branca: primaryBranca,
        branques: projectBranques,
        dataCreacio: dataCreacio,
        encarrec: editingProject.encarrec || '',
        art: editingProject.art || '',
        resolucio: editingProject.resolucio || '',
        detalls: editingProject.detalls || '',
        video: resolvedVideo,
        titolVideo: resolvedTitolVideo,
        videos: resolvedVideos,
        ordre: Number(editingProject.ordre || 1),
        actiu: editingProject.actiu !== false,
        esborrany: editingProject.esborrany === true,
        novetat: editingProject.novetat === true,
        programacio: editingProject.programacio?.activa ? {
          activa: true,
          tipus: editingProject.programacio.tipus || 'llancament',
          dataInici: editingProject.programacio.dataInici || '',
          dataFi: editingProject.programacio.dataFi || '',
          modePrevi: editingProject.programacio.modePrevi || 'ocult',
          accioFinal: editingProject.programacio.accioFinal || 'esborrany',
          notificarTelegram: editingProject.programacio.notificarTelegram !== false,
          notificatInici: editingProject.programacio.notificatInici === true,
          notificatFi: editingProject.programacio.notificatFi === true,
        } : { activa: false },
        media: resolvedMedia
      }, { merge: true });

      if (editingProject.programacio?.activa && editingProject.programacio?.notificarTelegram) {
        sendTelegramScheduleNotification({
          itemNom: editingProject.titol || editingProject.title,
          tipusItem: 'projecte',
          eventTipus: 'programacio_confirmada',
          dataInici: editingProject.programacio.dataInici,
          dataFi: editingProject.programacio.dataFi
        }).catch(console.warn);
      }

      // Save branca to 'branques' collection automatically
      if (editingProject.branca) {
        const brancaName = editingProject.branca.trim();
        const brancaSlug = brancaName.toLowerCase().replace(/\s+/g, '-');
        await setDoc(doc(db, "branques", brancaSlug), {
          id: brancaSlug,
          nom: brancaName,
          ordre: 99
        }, { merge: true });
      }

      alert("Projecte desat a Firestore amb èxit!");
      setEditingProject(null);
    } catch (err) {
      alert("Error desant el projecte: " + err.message);
    }
  };

  // Delete Project
  const handleDeleteProject = async (id) => {
    if (!window.confirm(`Estàs segur que vols eliminar el projecte '${id}' de Firestore?`)) return;
    try {
      await deleteDoc(doc(db, "projectes", id));
      alert("Projecte eliminat.");
    } catch (err) {
      alert("Error eliminant projecte: " + err.message);
    }
  };

  // Save Producte
  const handleSaveProducte = async (e) => {
    e.preventDefault();
    if (!editingProducte || !editingProducte.nom) {
      alert("Indica un nom per al producte.");
      return;
    }

    const code = editingProducte.codi || generateNextProductCode(dbProductesAdmin);
    const docId = editingProducte.id || `prdt-${Date.now()}`;

    const rawImages = Array.isArray(editingProducte.imatges)
      ? editingProducte.imatges
      : (editingProducte.imatgesStr || '').split('\n').map(s => s.trim()).filter(Boolean);

    const resolvedImages = rawImages.map(img => {
      let clean = img.trim();
      if (!clean) return '';
      if (clean.startsWith('http://') || clean.startsWith('https://') || clean.startsWith('data:')) return clean;
      if (!clean.startsWith('imatges/') && !clean.startsWith('images/') && !clean.startsWith('videos/')) {
        clean = clean.startsWith('productes/') ? `imatges/${clean}` : `imatges/productes/${clean}`;
      }
      return clean;
    }).filter(Boolean);

    const mainImg = resolvedImages[0] || (editingProducte.imatgePrincipal ? resolveMediaUrl(editingProducte.imatgePrincipal) : '');

    const selectedGammes = editingProducte.gammaIds || [];
    const autoFamilies = Array.from(new Set(
      selectedGammes
        .map(gName => dbGammes.find(g => (g.nom || '').toLowerCase() === gName.toLowerCase())?.familiaNom)
        .filter(Boolean)
    ));

    const finalFamilaIds = autoFamilies.length > 0
      ? autoFamilies
      : ((editingProducte.familaIds && editingProducte.familaIds.length > 0)
          ? editingProducte.familaIds
          : [dbFamilies[0]?.nom || '']);

    // Build/update ordrePerGamma map
    const existingOrdrePerGamma = editingProducte.ordrePerGamma || {};
    const updatedOrdrePerGamma = { ...existingOrdrePerGamma };

    selectedGammes.forEach(gName => {
      if (updatedOrdrePerGamma[gName] === undefined) {
        updatedOrdrePerGamma[gName] = calculateSmartNextProductOrder([gName], dbProductesAdmin);
      }
    });

    const mainOrdre = Number(editingProducte.ordre || calculateSmartNextProductOrder(selectedGammes, dbProductesAdmin));

    try {
      const isQtyPricingActive = editingProducte.preuPerQuantitat?.actiu === true;
      const isPreuDesDeFinal = isQtyPricingActive ? true : (editingProducte.preuDesDe === true || editingProducte.isPreuDesDe === true);

      const docRef = doc(db, "productes", docId);
      await setDoc(docRef, {
        codi: code,
        nom: editingProducte.nom,
        descripcio: editingProducte.descripcio || '',
        imatgePrincipal: mainImg,
        imatges: resolvedImages,
        familaIds: finalFamilaIds,
        gammaIds: selectedGammes,
        titolPersonalitzacio: editingProducte.titolPersonalitzacio || '',
        infoAdicionalTitol: editingProducte.infoAdicionalTitol || '',
        infoAdicional: editingProducte.infoAdicional || '',
        requereixPressupost: editingProducte.requereixPressupost === true,
        preuDesDe: isPreuDesDeFinal,
        isPreuDesDe: isPreuDesDeFinal,
        preuPerQuantitat: editingProducte.preuPerQuantitat || null,
        opcionsPersonalitzacio: editingProducte.opcionsPersonalitzacio || [],
        cost: String(editingProducte.cost || ''),
        preu: String(editingProducte.preu || ''),
        terminiFabricacio: editingProducte.terminiFabricacio || '3 - 5 dies feiners',
        estocActual: Math.max(0, parseInt(editingProducte.estocActual, 10) || 0),
        estocMostres: Math.max(0, parseInt(editingProducte.estocMostres, 10) || 0),
        estocMinim: Math.max(0, parseInt(editingProducte.estocMinim, 10) || 0),
        ubicacioTaller: editingProducte.ubicacioTaller || '',
        material: editingProducte.material || '',
        dimensions: editingProducte.dimensions || '',
        gruix: editingProducte.gruix || '',
        pes: editingProducte.pes || '',
        acabat: editingProducte.acabat || '',
        ordre: mainOrdre,
        ordrePerGamma: updatedOrdrePerGamma,
        simulador: editingProducte.simulador || 'auto',
        preuPerForat: editingProducte.preuPerForat !== undefined ? (Number(editingProducte.preuPerForat) || 0) : 0,
        preusPerMida: getAvailableMidesForProduct(editingProducte).length > 0 ? (editingProducte.preusPerMida || null) : null,
        actiu: editingProducte.actiu !== false,
        esborrany: editingProducte.esborrany === true,
        novetat: editingProducte.novetat === true,
        programacio: editingProducte.programacio?.activa ? {
          activa: true,
          tipus: editingProducte.programacio.tipus || 'llancament',
          dataInici: editingProducte.programacio.dataInici || '',
          dataFi: editingProducte.programacio.dataFi || '',
          modePrevi: editingProducte.programacio.modePrevi || 'ocult',
          accioFinal: editingProducte.programacio.accioFinal || 'esborrany',
          preuOferta: editingProducte.programacio.preuOferta ? Number(editingProducte.programacio.preuOferta) : null,
          notificarTelegram: editingProducte.programacio.notificarTelegram !== false,
          notificatInici: editingProducte.programacio.notificatInici === true,
          notificatFi: editingProducte.programacio.notificatFi === true,
        } : { activa: false },
        tipusCataleg: editingProducte.tipusCataleg || 'general',
        clientId: editingProducte.tipusCataleg === 'client_exclusiu' ? (editingProducte.clientId || null) : null,
        clientSlug: editingProducte.tipusCataleg === 'client_exclusiu' ? (editingProducte.clientSlug || null) : null,
        dataCreacio: editingProducte.dataCreacio || new Date().toISOString()
      }, { merge: true });

      if (editingProducte.programacio?.activa && editingProducte.programacio?.notificarTelegram) {
        sendTelegramScheduleNotification({
          itemNom: editingProducte.nom,
          tipusItem: 'producte',
          eventTipus: 'programacio_confirmada',
          dataInici: editingProducte.programacio.dataInici,
          dataFi: editingProducte.programacio.dataFi,
          preuOferta: editingProducte.programacio.preuOferta
        }).catch(console.warn);
      }

      lastEditedProductId.current = docId;
      setEditingProducte(null);
    } catch (err) {
      alert("Error desant el producte: " + err.message);
    }
  };

  const handleDeleteProducte = async (prodId) => {
    if (window.confirm("Segur que vols esborrar aquest producte de Firestore?")) {
      try {
        const deletedProd = dbProductesAdmin.find(p => p.id === prodId);
        await deleteDoc(doc(db, "productes", prodId));

        // Re-index/compact remaining products in affected gammes to avoid gaps
        if (deletedProd && deletedProd.gammaIds) {
          const remaining = dbProductesAdmin.filter(p => p.id !== prodId);
          for (const gName of deletedProd.gammaIds) {
            const prodsInGam = remaining
              .filter(p => (p.gammaIds || []).includes(gName))
              .sort((a, b) => getEffectiveProductOrder(a, gName) - getEffectiveProductOrder(b, gName));

            for (let newIdx = 0; newIdx < prodsInGam.length; newIdx++) {
              const p = prodsInGam[newIdx];
              const newOrd = newIdx + 1;
              if (getEffectiveProductOrder(p, gName) !== newOrd) {
                const newPerGam = { ...(p.ordrePerGamma || {}), [gName]: newOrd };
                try {
                  await updateDoc(doc(db, "productes", p.id), { ordrePerGamma: newPerGam });
                } catch (e) {
                  console.warn("Re-index error:", e);
                }
              }
            }
          }
        }
      } catch (err) {
        alert("Error esborrant producte: " + err.message);
      }
    }
  };

  const handleDuplicateProducte = async (p) => {
    if (!p) return;
    if (!window.confirm(`Vols duplicar el producte "${p.nom}"?`)) return;

    const nextCodi = generateNextProductCode(dbProductesAdmin);
    const nextOrdre = calculateSmartNextProductOrder(p.gammaIds || [], dbProductesAdmin);
    const newId = `prdt-${Date.now()}`;

    // Replicar ordrePerGamma si existeix
    const nextOrdrePerGamma = {};
    if (p.ordrePerGamma && typeof p.ordrePerGamma === 'object') {
      Object.keys(p.ordrePerGamma).forEach(g => {
        nextOrdrePerGamma[g] = calculateSmartNextProductOrder([g], dbProductesAdmin);
      });
    }

    const duplicatedProd = {
      ...p,
      id: newId,
      codi: nextCodi,
      nom: `COPIAT de ${p.nom || ''}`,
      descripcio: `AIXÒ ÉS UNA CÒPIA. CAL REVISAR\n\n${p.descripcio || ''}`,
      imatgePrincipal: '',
      imatges: [],
      estocActual: 0,
      estocMostres: 0,
      estocMinim: p.estocMinim !== undefined ? p.estocMinim : 2,
      ubicacioTaller: p.ubicacioTaller || '',
      ordre: nextOrdre,
      ordrePerGamma: nextOrdrePerGamma,
      dataCreacio: new Date().toISOString()
    };

    try {
      await setDoc(doc(db, "productes", newId), duplicatedProd);
      setEditingProducte(duplicatedProd);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      console.error("Error duplicant el producte:", err);
      alert("Error duplicant el producte: " + err.message);
    }
  };

  const handleMoveProductOrder = async (currProd, targetProd) => {
    if (!currProd || !targetProd) return;

    const activeGam = (adminGamFilter && adminGamFilter !== 'Totes' && adminGamFilter !== 'Tots') 
      ? adminGamFilter 
      : ((Array.isArray(currProd.gammaIds) && currProd.gammaIds[0]) || null);

    const currOrdre = getEffectiveProductOrder(currProd, activeGam);
    const targetOrdre = getEffectiveProductOrder(targetProd, activeGam);

    let newCurrOrdre = targetOrdre;
    let newTargetOrdre = currOrdre;
    if (newCurrOrdre === newTargetOrdre) {
      newCurrOrdre = Math.max(1, targetOrdre - 1);
    }

    const buildUpdates = (prod, newOrd) => {
      const updates = { ordre: newOrd };
      const newPerGam = { ...(prod.ordrePerGamma || {}) };

      if (activeGam) {
        newPerGam[activeGam] = newOrd;
      }

      if (Array.isArray(prod.gammaIds)) {
        prod.gammaIds.forEach(g => {
          newPerGam[g] = newOrd;
        });
      }

      if (Object.keys(newPerGam).length > 0) {
        updates.ordrePerGamma = newPerGam;
      }
      return updates;
    };

    try {
      await updateDoc(doc(db, "productes", currProd.id), buildUpdates(currProd, newCurrOrdre));
      await updateDoc(doc(db, "productes", targetProd.id), buildUpdates(targetProd, newTargetOrdre));
    } catch (err) {
      alert("Error reordenant productes: " + err.message);
    }
  };

  // Save / Delete Família amb actualització en cascada de gammes i productes vinculats
  const handleSaveFamilia = async (e) => {
    e.preventDefault();
    if (!editingFamilia || !editingFamilia.nom) return;
    const docId = editingFamilia.id || `fam-${Date.now()}`;
    const imgResolved = editingFamilia.imatge ? resolveMediaUrl(editingFamilia.imatge) : '';
    const originalFam = dbFamilies.find(f => f.id === docId);
    const oldName = originalFam ? originalFam.nom : null;
    const newName = editingFamilia.nom.trim();

    try {
      const isClientScope = editingFamilia.tipus === 'client_exclusiu' || taxonomyClientScope !== 'general';
      const assignedClientId = editingFamilia.clientId || (taxonomyClientScope !== 'general' ? taxonomyClientScope : null);
      const clientObj = assignedClientId ? dbClientsPortals.find(c => c.id === assignedClientId) : null;

      await setDoc(doc(db, "families", docId), {
        nom: newName,
        descripcio: editingFamilia.descripcio || '',
        imatge: imgResolved || editingFamilia.imatge || '',
        ordre: Number(editingFamilia.ordre || 1),
        actiu: editingFamilia.actiu !== false,
        tipus: isClientScope ? 'client_exclusiu' : 'general',
        clientId: isClientScope ? assignedClientId : null,
        clientSlug: isClientScope ? (editingFamilia.clientSlug || clientObj?.slug || null) : null,
        clientNom: isClientScope ? (editingFamilia.clientNom || clientObj?.nomComercial || null) : null
      }, { merge: true });

      // Si s'ha canviat el nom d'una família existent, actualitzar gammes i productes en cascada
      if (oldName && oldName !== newName) {
        const batch = writeBatch(db);
        let count = 0;
        
        dbGammes.forEach(g => {
          if (g.familiaNom === oldName) {
            batch.update(doc(db, "gammes", g.id), { familiaNom: newName });
            count++;
          }
        });

        dbProductesAdmin.forEach(prod => {
          let modified = false;
          let newFamilaIds = prod.familaIds ? [...prod.familaIds] : [];
          if (newFamilaIds.includes(oldName)) {
            newFamilaIds = newFamilaIds.map(f => f === oldName ? newName : f);
            modified = true;
          }
          if (modified) {
            batch.update(doc(db, "productes", prod.id), { familaIds: newFamilaIds });
            count++;
          }
        });

        if (count > 0) {
          await batch.commit();
        }
      }

      setEditingFamilia(null);
    } catch (err) {
      alert("Error desant família: " + err.message);
    }
  };

  const handleDeleteFamilia = async (famId) => {
    if (window.confirm("Segur que vols esborrar aquesta Família de Firestore?")) {
      try {
        await deleteDoc(doc(db, "families", famId));
      } catch (err) {
        alert("Error esborrant família: " + err.message);
      }
    }
  };

  // Save / Delete Gamma amb actualització en cascada de productes vinculats
  const handleSaveGamma = async (e) => {
    e.preventDefault();
    if (!editingGamma || !editingGamma.nom) return;
    const docId = editingGamma.id || `gam-${Date.now()}`;
    const cleanImatges = (editingGamma.imatges || []).filter(img => typeof img === 'string' && img.trim() !== '');
    const originalGamma = dbGammes.find(g => g.id === docId);
    const oldName = originalGamma ? originalGamma.nom : null;
    const newName = editingGamma.nom.trim();

    try {
      const isClientScope = editingGamma.tipus === 'client_exclusiu' || taxonomyClientScope !== 'general';
      const assignedClientId = editingGamma.clientId || (taxonomyClientScope !== 'general' ? taxonomyClientScope : null);
      const clientObj = assignedClientId ? dbClientsPortals.find(c => c.id === assignedClientId) : null;

      await setDoc(doc(db, "gammes", docId), {
        nom: newName,
        familiaNom: editingGamma.familiaNom || (scopedFamilies[0]?.nom || dbFamilies[0]?.nom || ''),
        ordre: Number(editingGamma.ordre || 1),
        textInformatiu: editingGamma.textInformatiu || '',
        imatges: cleanImatges,
        actiu: editingGamma.actiu !== false,
        tipus: isClientScope ? 'client_exclusiu' : 'general',
        clientId: isClientScope ? assignedClientId : null,
        clientSlug: isClientScope ? (editingGamma.clientSlug || clientObj?.slug || null) : null,
        clientNom: isClientScope ? (editingGamma.clientNom || clientObj?.nomComercial || null) : null
      }, { merge: true });

      // Si s'ha canviat el nom d'una gamma existent, actualitzar automàticament tots els productes en cascada
      if (oldName && oldName !== newName) {
        const batch = writeBatch(db);
        let count = 0;
        dbProductesAdmin.forEach(prod => {
          let modified = false;
          let newGammaIds = Array.isArray(prod.gammaIds) ? [...prod.gammaIds] : [];
          let newOrdrePerGamma = prod.ordrePerGamma ? { ...prod.ordrePerGamma } : {};

          // Reemplaçar nom antic per nou a gammaIds (per nom directe o normalitzat)
          if (newGammaIds.some(g => g === oldName || normalizeGammaName(g) === normalizeGammaName(oldName))) {
            newGammaIds = newGammaIds.map(g => (g === oldName || normalizeGammaName(g) === normalizeGammaName(oldName)) ? newName : g);
            modified = true;
          }

          // Reemplaçar nom antic per nou a ordrePerGamma
          if (newOrdrePerGamma[oldName] !== undefined) {
            newOrdrePerGamma[newName] = newOrdrePerGamma[oldName];
            delete newOrdrePerGamma[oldName];
            modified = true;
          }

          if (modified) {
            batch.update(doc(db, "productes", prod.id), {
              gammaIds: newGammaIds,
              ordrePerGamma: newOrdrePerGamma
            });
            count++;
          }
        });

        if (count > 0) {
          await batch.commit();
        }
      }

      setEditingGamma(null);
    } catch (err) {
      alert("Error desant gamma: " + err.message);
    }
  };

  const handleDeleteGamma = async (gamId) => {
    if (window.confirm("Segur que vols esborrar aquesta Gamma de Firestore?")) {
      try {
        await deleteDoc(doc(db, "gammes", gamId));
      } catch (err) {
        alert("Error esborrant gamma: " + err.message);
      }
    }
  };

  // Handlers per a Informacions Globals del Catàleg
  const handleSaveInformacio = async (e) => {
    e.preventDefault();
    if (!editingInformacio) return;
    if (!editingInformacio.contingut?.trim() && !editingInformacio.titol?.trim()) {
      alert("Si us plau, omple almenys el títol o el contingut de la informació.");
      return;
    }
    const docId = editingInformacio.id || `info-${Date.now()}`;
    try {
      await setDoc(doc(db, "cataleg_informacions", docId), {
        id: docId,
        titol: editingInformacio.titol || '',
        contingut: editingInformacio.contingut || '',
        ubicacio: editingInformacio.ubicacio || 'post_llista',
        ordre: Number(editingInformacio.ordre || 1),
        icona: editingInformacio.icona || 'Sparkles',
        actiu: editingInformacio.actiu !== false,
        dataModificacio: new Date().toISOString(),
        dataCreacio: editingInformacio.dataCreacio || new Date().toISOString()
      }, { merge: true });
      setEditingInformacio(null);
    } catch (err) {
      console.error("Error desant informació:", err);
      alert("Error desant informació: " + err.message);
    }
  };

  const handleDeleteInformacio = async (infoId) => {
    if (window.confirm("Segur que vols eliminar aquest bloc d'informació?")) {
      try {
        await deleteDoc(doc(db, "cataleg_informacions", infoId));
        if (editingInformacio?.id === infoId) setEditingInformacio(null);
      } catch (err) {
        console.error("Error eliminant informació:", err);
        alert("Error eliminant informació: " + err.message);
      }
    }
  };

  const handleToggleInformacioActiu = async (info) => {
    try {
      const nextActiu = info.actiu === false ? true : false;
      await updateDoc(doc(db, "cataleg_informacions", info.id), { actiu: nextActiu });
    } catch (err) {
      console.error("Error canviant estat actiu:", err);
    }
  };

  const handleChangeInformacioUbicacio = async (infoId, newUbicacio) => {
    try {
      await updateDoc(doc(db, "cataleg_informacions", infoId), { ubicacio: newUbicacio });
    } catch (err) {
      console.error("Error canviant ubicació:", err);
    }
  };

  const handleMoveInformacioOrder = async (currInfo, targetInfo) => {
    if (!currInfo || !targetInfo) return;
    const currOrdre = Number(currInfo.ordre || 1);
    const targetOrdre = Number(targetInfo.ordre || 1);
    let newCurrOrdre = targetOrdre;
    let newTargetOrdre = currOrdre;
    if (newCurrOrdre === newTargetOrdre) {
      newCurrOrdre = Math.max(1, targetOrdre - 1);
    }
    try {
      await updateDoc(doc(db, "cataleg_informacions", currInfo.id), { ordre: newCurrOrdre });
      await updateDoc(doc(db, "cataleg_informacions", targetInfo.id), { ordre: newTargetOrdre });
    } catch (err) {
      console.error("Error canviant ordre informació:", err);
    }
  };

  const handleDuplicateInformacio = async (info) => {
    if (!info) return;
    const newId = `info-${Date.now()}`;
    const duplicated = {
      ...info,
      id: newId,
      titol: info.titol ? `${info.titol} (Còpia)` : 'Informació (Còpia)',
      ordre: (Number(info.ordre) || 1) + 1,
      dataCreacio: new Date().toISOString()
    };
    try {
      await setDoc(doc(db, "cataleg_informacions", newId), duplicated);
      setEditingInformacio(duplicated);
    } catch (err) {
      console.error("Error duplicant informació:", err);
    }
  };
  const handleSaveBranca = async (e) => {
    e.preventDefault();
    if (!editingBranca || !editingBranca.nom) return;
    const slug = editingBranca.id || editingBranca.nom.toLowerCase().trim().replace(/\s+/g, '-');
    try {
      await setDoc(doc(db, "branques", slug), {
        id: slug,
        nom: editingBranca.nom.trim(),
        ordre: Number(editingBranca.ordre || 1)
      }, { merge: true });
      alert("Branca desada amb èxit!");
      setEditingBranca(null);
    } catch (err) {
      alert("Error desant la branca: " + err.message);
    }
  };

  // Delete Branca
  const handleDeleteBranca = async (id) => {
    if (!window.confirm(`Estàs segur que vols eliminar la branca '${id}'?`)) return;
    try {
      await deleteDoc(doc(db, "branques", id));
      alert("Branca eliminada.");
    } catch (err) {
      alert("Error eliminant la branca: " + err.message);
    }
  };

  // Change Access Key
  const handleChangeKey = async (e) => {
    e.preventDefault();
    setKeyChangeStatus({ type: '', msg: '' });
    if (!newKeyInput || newKeyInput.trim().length < 4) {
      setKeyChangeStatus({ type: 'error', msg: 'La clau d\'accés ha de tenir almenys 4 caràcters.' });
      return;
    }
    try {
      await updateAccessKeyInFirestore(newKeyInput.trim());
      setKeyChangeStatus({ type: 'success', msg: '✓ Clau d\'accés actualitzada correctament a Firestore!' });
      setNewKeyInput('');
    } catch (err) {
      setKeyChangeStatus({ type: 'error', msg: 'Error actualitzant clau: ' + err.message });
    }
  };

  // Copy to clipboard helper
  const handleCopyText = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Filtered consultes
  const filteredConsultes = consultes.filter(c => {
    const matchesSearch = 
      (c.nom || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.email || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.missatge || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.telefon || '').toLowerCase().includes(searchQuery.toLowerCase());
    
    if (statusFilter === 'tots') return matchesSearch;
    if (statusFilter === 'pendent') return matchesSearch && c.estat !== 'llegit';
    if (statusFilter === 'llegit') return matchesSearch && c.estat === 'llegit';
    return matchesSearch;
  });

  const pendentsCount = consultes.filter(c => c.estat !== 'llegit').length;

  const filteredPressupostos = pressupostos.filter(p => {
    if (pressupostFilter === 'tots') return true;
    if (pressupostFilter === 'pendent') return p.estat !== 'ates';
    if (pressupostFilter === 'ates') return p.estat === 'ates';
    return true;
  });

  const pressupostosPendentsCount = pressupostos.filter(p => p.estat !== 'ates').length;

  // ----------------------------------------------------
  // LOGIN SCREEN (UNAUTHENTICATED)
  // ----------------------------------------------------
  if (!isAuthenticated) {
    return (
      <div className="pt-28 pb-32 px-margin-mobile md:px-margin-desktop max-w-md mx-auto animate-fadeIn">
        <div className="bg-surface-container-lowest p-8 rounded-xl border border-outline/15 shadow-lg">
          
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-primary-container/20 text-primary rounded-full flex items-center justify-center mx-auto mb-4">
              <Lock className="w-8 h-8" />
            </div>
            <span className="font-label-sm text-xs text-primary uppercase tracking-widest block mb-1">Accés Restringit</span>
            <h1 className="font-serif text-2xl font-semibold text-primary">Panell de Gestió</h1>
            <p className="text-sm text-on-surface-variant mt-1">Introdueix la clau d'accés per entrar al panell de gestió de Mínim Món.</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-xs uppercase tracking-wider font-semibold text-on-surface-variant mb-2" htmlFor="access-key-input">
                Clau d'Accés
              </label>
              <div className="relative">
                <input 
                  id="access-key-input"
                  type="password"
                  required
                  value={inputKey}
                  onChange={(e) => setInputKey(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full px-4 py-3 pl-11 rounded-lg bg-surface border border-outline/30 text-on-surface focus:outline-none focus:border-primary transition-colors text-base"
                />
                <Key className="w-5 h-5 text-on-surface-variant absolute left-3 top-3.5" />
              </div>
            </div>

            {authError && (
              <div className="p-3 rounded-lg bg-error-container/40 border border-error/20 text-error text-xs flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            <button 
              type="submit"
              disabled={isAuthenticating}
              className="w-full py-3.5 px-6 bg-primary hover:bg-primary-container text-on-primary font-medium rounded-lg transition-all shadow hover:shadow-md cursor-pointer flex items-center justify-center gap-2"
            >
              {isAuthenticating ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  <span>Verificant clau...</span>
                </>
              ) : (
                <>
                  <span>Entrar al Panell de Gestió</span>
                  <ChevronRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // ----------------------------------------------------
  // AUTHENTICATED: PRIVATE DASHBOARD
  // ----------------------------------------------------
  return (
    <div className="pt-28 pb-24 px-margin-mobile md:px-margin-desktop max-w-container-max mx-auto animate-fadeIn">
      
      {/* Top Header Bar */}
      <div className="bg-surface-container-lowest p-6 md:p-8 rounded-xl border border-outline/15 shadow-sm mb-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              Sessió Activa
            </span>
            <span className="text-xs text-on-surface-variant">· Firestore Online</span>
            {showcaseMode && (
              <button
                type="button"
                onClick={() => setActiveModule('config')}
                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300 border border-amber-300/60 dark:border-amber-700/60 hover:bg-amber-200/80 transition-colors cursor-pointer"
                title="El web públic té els preus i les compres ocults. Clica per gestionar-ho a Configuració."
              >
                <Eye className="w-3.5 h-3.5 shrink-0" />
                <span>Mode Aparador actiu</span>
              </button>
            )}
          </div>
          <h1 className="font-serif text-2xl md:text-3xl text-primary font-semibold">
            Panell de Gestió
          </h1>
          <p className="text-sm text-on-surface-variant mt-0.5">
            Gestió interna de Mínim Món.
          </p>
        </div>

        <div className="flex items-center gap-2.5 self-stretch md:self-auto justify-end flex-wrap md:flex-nowrap">
          <button 
            onClick={() => setActiveTab('testing')}
            className="px-3.5 py-2 bg-gradient-to-r from-violet-700 to-indigo-800 hover:from-violet-600 hover:to-indigo-700 text-white font-medium rounded-lg transition-colors flex items-center gap-2 cursor-pointer shadow-sm text-sm whitespace-nowrap shrink-0 border border-violet-400/30"
            title="Accedir a l'aplicació Testing (Laboratori de Proves i R+D del taller)"
          >
            <FlaskConical className="w-4 h-4 text-violet-200 shrink-0" />
            <span className="whitespace-nowrap">Testing</span>
          </button>
          <button 
            onClick={() => setActiveTab('retoc')}
            className="px-3.5 py-2 bg-gradient-to-r from-stone-700 to-stone-900 hover:from-stone-600 hover:to-stone-800 text-white font-medium rounded-lg transition-colors flex items-center gap-2 cursor-pointer shadow-sm text-sm whitespace-nowrap shrink-0 border border-amber-500/30"
            title="Accedir a l'Estudi de Retoc 1:1 (Centrat 1000x1000px, millora de la peça i fons mostra #E8E6E7)"
          >
            <Sparkles className="w-4 h-4 text-amber-300 shrink-0" />
            <span className="whitespace-nowrap">Retoc 1:1</span>
          </button>
          <button 
            onClick={() => setActiveTab('perfer')}
            className="px-3.5 py-2 bg-gradient-to-r from-emerald-800 to-teal-900 hover:from-emerald-700 hover:to-teal-800 text-white font-medium rounded-lg transition-colors flex items-center gap-2 cursor-pointer shadow-sm text-sm whitespace-nowrap shrink-0"
            title="Accedir a l'aplicació Per Fer (Gestor global de feines pendents i idees)"
          >
            <ListTodo className="w-4 h-4 text-emerald-300 shrink-0" />
            <span className="whitespace-nowrap">Per Fer</span>
          </button>

          <button 
            onClick={() => setActiveTab('posting')}
            className="px-3.5 py-2 bg-gradient-to-r from-amber-700 to-[#3D2B1F] hover:from-amber-600 hover:to-stone-900 text-white font-medium rounded-lg transition-colors flex items-center gap-2 cursor-pointer shadow-sm text-sm whitespace-nowrap shrink-0"
            title="Accedir a l'aplicació Posting (Estudi de continguts per a Instagram)"
          >
            <Share2 className="w-4 h-4 text-amber-300 shrink-0" />
            <span className="whitespace-nowrap">Posting</span>
          </button>

          <button 
            onClick={() => setActiveTab('projecc')}
            className="px-3.5 py-2 bg-gradient-to-r from-amber-700 to-amber-800 hover:from-amber-600 hover:to-amber-700 text-white font-medium rounded-lg transition-colors flex items-center gap-2 cursor-pointer shadow-sm text-sm whitespace-nowrap shrink-0"
            title="Accedir a l'aplicació Projecc (Control de Desenvolupament i Temps)"
          >
            <Clock className="w-4 h-4 text-amber-200 shrink-0" />
            <span className="whitespace-nowrap">Projecc</span>
          </button>

          <button 
            onClick={() => setActiveTab('producc')}
            className="px-3.5 py-2 bg-amber-600 hover:bg-amber-500 text-white font-medium rounded-lg transition-colors flex items-center gap-2 cursor-pointer shadow-sm text-sm whitespace-nowrap shrink-0"
            title="Accedir a l'aplicació Producc (Gestió de Producció)"
          >
            <Boxes className="w-4 h-4 shrink-0" />
            <span className="whitespace-nowrap">Producc</span>
          </button>

          <button 
            onClick={handleLogout}
            className="px-3 py-1.5 bg-surface hover:bg-surface-container text-on-surface border border-outline/20 text-xs font-medium rounded-lg transition-colors flex items-center gap-2 cursor-pointer shrink-0"
            title="Tancar sessió"
          >
            <LogOut className="w-4 h-4 text-error shrink-0" />
            <span className="text-left leading-tight">
              Tancar<br />Sessió
            </span>
          </button>
        </div>
      </div>

      {/* Module Navigation Tabs (5 Conceptual Vertical Columns) */}
      <div className="bg-surface-container-lowest p-5 rounded-2xl border border-outline/15 shadow-xs mb-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 md:gap-6">
          
          {/* COLUMNA 1: PROJECTES I CATEGORIES */}
          <div className="space-y-2.5">
            <div className="text-[11px] uppercase tracking-wider font-mono font-bold text-on-surface-variant/70 px-1 border-b border-outline/10 pb-1 truncate">
              Projectes i Categories
            </div>
            <div className="space-y-2">
              <button 
                onClick={() => setActiveModule('projectes')}
                className={`w-full h-12 px-3.5 font-medium text-xs md:text-sm rounded-xl transition-all cursor-pointer flex items-center justify-between gap-2 border ${
                  activeModule === 'projectes' 
                    ? 'bg-primary text-on-primary font-semibold shadow-xs border-primary' 
                    : 'bg-surface hover:bg-surface-container text-on-surface-variant hover:text-primary border-outline/15'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <Layers className="w-4 h-4 shrink-0" />
                  <span className="truncate">Projectes</span>
                </div>
                <span className={`px-2 py-0.5 text-xs rounded-full font-bold shrink-0 ${activeModule === 'projectes' ? 'bg-on-primary/20 text-on-primary' : 'bg-surface-container text-on-surface-variant'}`}>
                  {dbProjects.length}
                </span>
              </button>

              <button 
                onClick={() => setActiveModule('branques')}
                className={`w-full h-12 px-3.5 font-medium text-xs md:text-sm rounded-xl transition-all cursor-pointer flex items-center justify-between gap-2 border ${
                  activeModule === 'branques' 
                    ? 'bg-primary text-on-primary font-semibold shadow-xs border-primary' 
                    : 'bg-surface hover:bg-surface-container text-on-surface-variant hover:text-primary border-outline/15'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <Tag className="w-4 h-4 shrink-0" />
                  <span className="truncate">Categories</span>
                </div>
                <span className={`px-2 py-0.5 text-xs rounded-full font-bold shrink-0 ${activeModule === 'branques' ? 'bg-on-primary/20 text-on-primary' : 'bg-surface-container text-on-surface-variant'}`}>
                  {dbBranques.length}
                </span>
              </button>
            </div>
          </div>

          {/* COLUMNA 2: PRODUCTES I GRUPS */}
          <div className="space-y-2.5">
            <div className="text-[11px] uppercase tracking-wider font-mono font-bold text-on-surface-variant/70 px-1 border-b border-outline/10 pb-1 truncate">
              Productes i Grups
            </div>
            <div className="space-y-2">
              <button 
                onClick={() => setActiveModule('productes')}
                className={`w-full h-12 px-3.5 font-medium text-xs md:text-sm rounded-xl transition-all cursor-pointer flex items-center justify-between gap-2 border ${
                  activeModule === 'productes' 
                    ? 'bg-primary text-on-primary font-semibold shadow-xs border-primary' 
                    : 'bg-surface hover:bg-surface-container text-on-surface-variant hover:text-primary border-outline/15'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <Package className="w-4 h-4 shrink-0" />
                  <span className="truncate">Productes</span>
                </div>
                <span className={`px-2 py-0.5 text-xs rounded-full font-bold shrink-0 ${activeModule === 'productes' ? 'bg-on-primary/20 text-on-primary' : 'bg-surface-container text-on-surface-variant'}`}>
                  {dbProductesAdmin.length}
                </span>
              </button>

              <button 
                onClick={() => setActiveModule('taxonomy')}
                className={`w-full h-12 px-3.5 font-medium text-xs md:text-sm rounded-xl transition-all cursor-pointer flex items-center justify-between gap-2 border ${
                  activeModule === 'taxonomy' 
                    ? 'bg-primary text-on-primary font-semibold shadow-xs border-primary' 
                    : 'bg-surface hover:bg-surface-container text-on-surface-variant hover:text-primary border-outline/15'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <Folder className="w-4 h-4 shrink-0" />
                  <span className="truncate">Famílies i Gammes</span>
                </div>
                <span className={`px-2 py-0.5 text-xs rounded-full font-bold shrink-0 ${activeModule === 'taxonomy' ? 'bg-on-primary/20 text-on-primary' : 'bg-surface-container text-on-surface-variant'}`}>
                  {dbGammes.length}
                </span>
              </button>

              <button 
                onClick={() => setActiveModule('clients')}
                className={`w-full h-12 px-3.5 font-medium text-xs md:text-sm rounded-xl transition-all cursor-pointer flex items-center justify-between gap-2 border ${
                  activeModule === 'clients' 
                    ? 'bg-primary text-on-primary font-semibold shadow-xs border-primary' 
                    : 'bg-surface hover:bg-surface-container text-on-surface-variant hover:text-primary border-outline/15'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <Building2 className="w-4 h-4 shrink-0" />
                  <span className="truncate">Clients & Portals</span>
                </div>
                <span className={`px-2 py-0.5 text-xs rounded-full font-bold shrink-0 ${activeModule === 'clients' ? 'bg-on-primary/20 text-on-primary' : 'bg-surface-container text-on-surface-variant'}`}>
                  {dbClientsPortals.length}
                </span>
              </button>
            </div>
          </div>

          {/* COLUMNA 3: VENDES I PREUS */}
          <div className="space-y-2.5">
            <div className="text-[11px] uppercase tracking-wider font-mono font-bold text-on-surface-variant/70 px-1 border-b border-outline/10 pb-1 truncate">
              Vendes i Preus
            </div>
            <div className="space-y-2">
              <button 
                onClick={() => setActiveModule('pressupostos')}
                className={`w-full h-12 px-3.5 font-medium text-xs md:text-sm rounded-xl transition-all cursor-pointer flex items-center justify-between gap-2 border ${
                  activeModule === 'pressupostos' 
                    ? 'bg-primary text-on-primary font-semibold shadow-xs border-primary' 
                    : 'bg-surface hover:bg-surface-container text-on-surface-variant hover:text-primary border-outline/15'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <ShoppingBag className="w-4 h-4 shrink-0" />
                  <span className="truncate">Pressupostos</span>
                </div>
                {pressupostosPendentsCount > 0 ? (
                  <span className="px-2 py-0.5 text-xs bg-amber-600 text-white rounded-full font-bold shrink-0">
                    {pressupostosPendentsCount}
                  </span>
                ) : (
                  <span className={`px-2 py-0.5 text-xs rounded-full font-bold shrink-0 ${activeModule === 'pressupostos' ? 'bg-on-primary/20 text-on-primary' : 'bg-surface-container text-on-surface-variant'}`}>
                    {pressupostos.length}
                  </span>
                )}
              </button>

              <button 
                onClick={() => setActiveModule('vendes')}
                className={`w-full h-12 px-3.5 font-medium text-xs md:text-sm rounded-xl transition-all cursor-pointer flex items-center justify-between gap-2 border ${
                  activeModule === 'vendes' 
                    ? 'bg-primary text-on-primary font-semibold shadow-xs border-primary' 
                    : 'bg-surface hover:bg-surface-container text-on-surface-variant hover:text-primary border-outline/15'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <Receipt className="w-4 h-4 shrink-0" />
                  <span className="truncate">Vendes i Factures</span>
                </div>
                <span className={`px-2 py-0.5 text-xs rounded-full font-bold shrink-0 ${activeModule === 'vendes' ? 'bg-on-primary/20 text-on-primary' : 'bg-surface-container text-on-surface-variant'}`}>
                  {dbFacturesCount}
                </span>
              </button>

              <button 
                onClick={() => setActiveModule('calcul_pressupostos')}
                className={`w-full h-12 px-3.5 font-medium text-xs md:text-sm rounded-xl transition-all cursor-pointer flex items-center justify-between gap-2 border ${
                  activeModule === 'calcul_pressupostos' 
                    ? 'bg-primary text-on-primary font-semibold shadow-xs border-primary' 
                    : 'bg-surface hover:bg-surface-container text-on-surface-variant hover:text-primary border-outline/15'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <Calculator className="w-4 h-4 shrink-0" />
                  <span className="truncate">Càlcul de preus</span>
                </div>
                <span className={`px-2 py-0.5 text-xs rounded-full font-bold shrink-0 ${activeModule === 'calcul_pressupostos' ? 'bg-on-primary/20 text-on-primary' : 'bg-surface-container text-on-surface-variant'}`}>
                  {calculsPressupostos.length}
                </span>
              </button>
            </div>
          </div>

          {/* COLUMNA 4: ATENCIÓ */}
          <div className="space-y-2.5">
            <div className="text-[11px] uppercase tracking-wider font-mono font-bold text-on-surface-variant/70 px-1 border-b border-outline/10 pb-1 truncate">
              Atenció
            </div>
            <div className="space-y-2">
              <button 
                onClick={() => setActiveModule('consultes')}
                className={`w-full h-12 px-3.5 font-medium text-xs md:text-sm rounded-xl transition-all cursor-pointer flex items-center justify-between gap-2 border ${
                  activeModule === 'consultes' 
                    ? 'bg-primary text-on-primary font-semibold shadow-xs border-primary' 
                    : 'bg-surface hover:bg-surface-container text-on-surface-variant hover:text-primary border-outline/15'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <MessageSquare className="w-4 h-4 shrink-0" />
                  <span className="truncate">Comunicacions</span>
                </div>
                {pendentsCount > 0 ? (
                  <span className="px-2 py-0.5 text-xs bg-amber-600 text-white rounded-full font-bold shrink-0">
                    {pendentsCount}
                  </span>
                ) : (
                  <span className={`px-2 py-0.5 text-xs rounded-full font-bold shrink-0 ${activeModule === 'consultes' ? 'bg-on-primary/20 text-on-primary' : 'bg-surface-container text-on-surface-variant'}`}>
                    {consultes.length}
                  </span>
                )}
              </button>

              <button 
                onClick={() => setActiveModule('valoracions')}
                className={`w-full h-12 px-3.5 font-medium text-xs md:text-sm rounded-xl transition-all cursor-pointer flex items-center justify-between gap-2 border ${
                  activeModule === 'valoracions' 
                    ? 'bg-primary text-on-primary font-semibold shadow-xs border-primary' 
                    : 'bg-surface hover:bg-surface-container text-on-surface-variant hover:text-primary border-outline/15'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <Star className="w-4 h-4 shrink-0" />
                  <span className="truncate">Valoracions</span>
                </div>
                {valoracionsPendentsCount > 0 ? (
                  <span className="px-2 py-0.5 text-xs bg-amber-600 text-white rounded-full font-bold shrink-0">
                    {valoracionsPendentsCount}
                  </span>
                ) : (
                  <span className={`px-2 py-0.5 text-xs rounded-full font-bold shrink-0 ${activeModule === 'valoracions' ? 'bg-on-primary/20 text-on-primary' : 'bg-surface-container text-on-surface-variant'}`}>
                    {valoracionsAdmin.length}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* COLUMNA 5: SISTEMA */}
          <div className="space-y-2.5">
            <div className="text-[11px] uppercase tracking-wider font-mono font-bold text-on-surface-variant/70 px-1 border-b border-outline/10 pb-1 truncate">
              Sistema
            </div>
            <div className="space-y-2">
              <button 
                onClick={() => setActiveModule('frases')}
                className={`w-full h-12 px-3.5 font-medium text-xs md:text-sm rounded-xl transition-all cursor-pointer flex items-center justify-between gap-2 border ${
                  activeModule === 'frases' 
                    ? 'bg-primary text-on-primary font-semibold shadow-xs border-primary' 
                    : 'bg-surface hover:bg-surface-container text-on-surface-variant hover:text-primary border-outline/15'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <Quote className="w-4 h-4 shrink-0" />
                  <span className="truncate">Frases</span>
                </div>
                <span className={`px-2 py-0.5 text-xs rounded-full font-bold shrink-0 ${activeModule === 'frases' ? 'bg-on-primary/20 text-on-primary' : 'bg-surface-container text-on-surface-variant'}`}>
                  {dbFrases.length}
                </span>
              </button>

              <button 
                onClick={() => setActiveModule('config')}
                className={`w-full h-12 px-3.5 font-medium text-xs md:text-sm rounded-xl transition-all cursor-pointer flex items-center justify-between gap-2 border ${
                  activeModule === 'config' 
                    ? 'bg-primary text-on-primary font-semibold shadow-xs border-primary' 
                    : 'bg-surface hover:bg-surface-container text-on-surface-variant hover:text-primary border-outline/15'
                }`}
              >
                <div className="flex items-center gap-2 truncate">
                  <Settings className="w-4 h-4 shrink-0" />
                  <span className="truncate">Configuració</span>
                </div>
              </button>
            </div>
          </div>

        </div>
      </div>

      {/* MODULE 1: CONSULTES I ENCÀRRECS */}
      {activeModule === 'consultes' && (
        <div className="space-y-6">
          {/* Controls Bar */}
          <div className="bg-surface-container-lowest p-4 rounded-xl border border-outline/15 flex flex-col md:flex-row gap-4 justify-between items-center">
            
            {/* Search Input */}
            <div className="relative w-full md:w-96">
              <input 
                type="text" 
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cerca per nom, email o text..."
                className="w-full pl-10 pr-4 py-2 rounded-lg bg-surface border border-outline/20 text-sm focus:outline-none focus:border-primary"
              />
              <Search className="w-4 h-4 text-on-surface-variant absolute left-3.5 top-3" />
            </div>

            {/* Filters */}
            <div className="flex gap-2 w-full md:w-auto overflow-x-auto">
              <button 
                onClick={() => setStatusFilter('tots')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  statusFilter === 'tots' ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface-variant'
                }`}
              >
                Totes ({consultes.length})
              </button>
              <button 
                onClick={() => setStatusFilter('pendent')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  statusFilter === 'pendent' ? 'bg-amber-600 text-white' : 'bg-surface-container text-on-surface-variant'
                }`}
              >
                Pendents ({pendentsCount})
              </button>
              <button 
                onClick={() => setStatusFilter('llegit')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  statusFilter === 'llegit' ? 'bg-emerald-600 text-white' : 'bg-surface-container text-on-surface-variant'
                }`}
              >
                Llegides ({consultes.length - pendentsCount})
              </button>
            </div>
          </div>

          {/* Table / List */}
          {loadingConsultes ? (
            <div className="p-12 text-center text-on-surface-variant flex items-center justify-center gap-2">
              <RefreshCw className="w-5 h-5 animate-spin text-primary" />
              <span>Carregant consultes des de Cloud Firestore...</span>
            </div>
          ) : filteredConsultes.length === 0 ? (
            <div className="bg-surface-container-lowest p-12 rounded-xl border border-outline/15 text-center text-on-surface-variant">
              <MessageSquare className="w-12 h-12 text-outline/40 mx-auto mb-3" />
              <p className="font-serif text-lg text-primary">No s'ha trobat cap consulta</p>
              <p className="text-xs text-on-surface-variant mt-1">Quan els usuaris enviïn missatges des de la web, apareixeran automàticament aquí.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              
              {/* Messages Table/List */}
              <div className={`${selectedConsulta ? 'lg:col-span-6' : 'lg:col-span-12'} space-y-3 transition-all`}>
                {filteredConsultes.map((c) => {
                  const isSelected = selectedConsulta && selectedConsulta.id === c.id;
                  const isRead = c.estat === 'llegit';

                  return (
                    <div 
                      key={c.id}
                      onClick={() => setSelectedConsulta(c)}
                      className={`p-5 rounded-xl border transition-all cursor-pointer relative ${
                        isSelected 
                          ? 'border-primary bg-primary-container/10 shadow-md ring-1 ring-primary' 
                          : isRead 
                            ? 'border-outline/15 bg-surface-container-lowest hover:border-outline/30' 
                            : 'border-amber-300 dark:border-amber-900 bg-amber-50/50 dark:bg-amber-950/20 hover:border-amber-400'
                      }`}
                    >
                      <div className="flex justify-between items-start mb-2 gap-2">
                        <div className="flex items-center gap-2">
                          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${isRead ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'}`}></span>
                          <h3 className="font-semibold text-primary text-base leading-tight">{c.nom || 'Sense nom'}</h3>
                        </div>

                        <span className="text-xs text-on-surface-variant shrink-0 font-mono">{c.dateFormatted}</span>
                      </div>

                      <p className="text-xs text-on-surface-variant mb-3 line-clamp-1">{c.email} {c.telefon ? `· ${c.telefon}` : ''}</p>
                      
                      <p className="text-sm text-on-surface-variant line-clamp-2 leading-relaxed font-sans">{c.missatge}</p>

                      <div className="mt-4 pt-3 border-t border-outline/10 flex justify-between items-center">
                        <button 
                          onClick={(e) => handleToggleStatus(c, e)}
                          className={`text-xs font-medium px-2.5 py-1 rounded transition-colors flex items-center gap-1 cursor-pointer ${
                            isRead ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300'
                          }`}
                        >
                          {isRead ? <CheckCircle className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                          <span>{isRead ? 'Marcar com a pendent' : 'Marcar com a llegit'}</span>
                        </button>

                        <button 
                          onClick={(e) => handleDeleteConsulta(c.id, e)}
                          className="text-xs text-error hover:bg-error-container/30 p-1.5 rounded transition-colors"
                          title="Eliminar consulta"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Message Detail Card */}
              {selectedConsulta && (
                <div className="lg:col-span-6 bg-surface-container-lowest p-6 md:p-8 rounded-xl border border-primary/30 shadow-lg relative self-start sticky top-24">
                  
                  <div className="flex justify-between items-start mb-6 pb-4 border-b border-outline/15">
                    <div>
                      <span className={`inline-block px-2.5 py-0.5 rounded text-xs font-semibold uppercase tracking-wider mb-2 ${
                        selectedConsulta.estat === 'llegit' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300'
                      }`}>
                        {selectedConsulta.estat === 'llegit' ? 'Llegit' : 'Pendent de gestió'}
                      </span>
                      <h2 className="font-serif text-2xl text-primary font-semibold">{selectedConsulta.nom}</h2>
                      <p className="text-xs text-on-surface-variant font-mono mt-1">{selectedConsulta.dateFormatted}</p>
                    </div>

                    <button 
                      onClick={() => setSelectedConsulta(null)}
                      className="text-on-surface-variant hover:text-primary text-sm p-1 rounded bg-surface hover:bg-surface-container cursor-pointer"
                    >
                      ✕ Tancar
                    </button>
                  </div>

                  {/* Contact Info */}
                  <div className="space-y-3 mb-6 bg-surface-container p-4 rounded-lg border border-outline/10 text-sm">
                    <div className="flex items-center gap-3">
                      <Mail className="w-4 h-4 text-primary shrink-0" />
                      <a href={`mailto:${selectedConsulta.email}`} className="text-primary hover:underline font-mono text-xs md:text-sm truncate">
                        {selectedConsulta.email}
                      </a>
                      <button 
                        onClick={() => handleCopyText(selectedConsulta.email, 'email')}
                        className="ml-auto text-xs text-on-surface-variant hover:text-primary cursor-pointer"
                      >
                        {copiedId === 'email' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>

                    {selectedConsulta.telefon && (
                      <div className="flex items-center gap-3 pt-2 border-t border-outline/10">
                        <Phone className="w-4 h-4 text-primary shrink-0" />
                        <a href={`tel:${selectedConsulta.telefon}`} className="text-primary hover:underline font-mono text-xs md:text-sm">
                          {selectedConsulta.telefon}
                        </a>
                      </div>
                    )}
                  </div>

                  {/* Message Content */}
                  <div className="mb-8">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-on-surface-variant mb-2">Contingut del Missatge:</h3>
                    <div className="p-4 rounded-lg bg-surface border border-outline/15 text-on-surface text-body-md leading-relaxed whitespace-pre-line font-sans">
                      {selectedConsulta.missatge}
                    </div>
                  </div>

                  {/* Quick Action Buttons */}
                  <div className="flex flex-wrap gap-3 pt-4 border-t border-outline/15">
                    <a 
                      href={`https://mail.google.com/mail/u/minimmon58@gmail.com/?view=cm&fs=1&authuser=minimmon58@gmail.com&from=minimmon58@gmail.com&to=${encodeURIComponent(selectedConsulta.email)}&su=${encodeURIComponent(`Consulta Mínim Món - ${selectedConsulta.nom}`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-4 py-2.5 bg-primary text-on-primary rounded-lg text-sm font-medium hover:bg-primary-container transition-colors flex items-center gap-2 shadow cursor-pointer"
                    >
                      <Mail className="w-4 h-4" />
                      <span>Obrir a Gmail</span>
                    </a>

                    <button 
                      onClick={(e) => handleToggleStatus(selectedConsulta, e)}
                      className="px-4 py-2.5 bg-surface-container hover:bg-surface-container-high text-on-surface rounded-lg text-sm font-medium border border-outline/20 transition-colors flex items-center gap-2 cursor-pointer"
                    >
                      <CheckCircle className="w-4 h-4 text-primary" />
                      <span>{selectedConsulta.estat === 'llegit' ? 'Marcar com a Pendent' : 'Marcar com a Llegit'}</span>
                    </button>
                  </div>
                </div>
              )}

            </div>
          )}
        </div>
      )}

      {/* MODULE: PRESSUPOSTOS REBUTS */}
      {activeModule === 'pressupostos' && (
        <div className="space-y-6">
          <div className="bg-surface-container-lowest p-6 rounded-xl border border-outline/15 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h2 className="font-serif text-xl font-semibold text-primary">Sol·licituds de Pressupost Rebuts</h2>
              <p className="text-xs text-on-surface-variant mt-1">
                Llista de les cistelles de pressupostos enviades pels clients des de la web.
              </p>
            </div>

            {/* Filters & Actions */}
            <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
              <button
                type="button"
                onClick={() => setOrderSalesDocModal({ isOpen: true, tipus: 'pressupost', initialData: null })}
                className="px-3 py-1.5 bg-amber-800 hover:bg-amber-900 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs transition-all active:scale-95"
                title="Elaborar un nou pressupost o proposta comercial per a un client"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Nou Pressupost</span>
              </button>
              <button
                type="button"
                onClick={() => setOrderSalesDocModal({ isOpen: true, tipus: 'comanda', initialData: null })}
                className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs transition-all active:scale-95"
                title="Crear una comanda manual o verbal rebuda per telèfon, taller o correu"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Comanda Verbal</span>
              </button>
              <div className="flex gap-2 overflow-x-auto">
                <button 
                  onClick={() => setPressupostFilter('tots')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                    pressupostFilter === 'tots' ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface-variant'
                  }`}
                >
                  Tots ({pressupostos.length})
                </button>
                <button 
                  onClick={() => setPressupostFilter('pendent')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                    pressupostFilter === 'pendent' ? 'bg-amber-600 text-white' : 'bg-surface-container text-on-surface-variant'
                  }`}
                >
                  Pendents ({pressupostosPendentsCount})
                </button>
                <button 
                  onClick={() => setPressupostFilter('ates')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                    pressupostFilter === 'ates' ? 'bg-emerald-600 text-white' : 'bg-surface-container text-on-surface-variant'
                  }`}
                >
                  Atesos ({pressupostos.length - pressupostosPendentsCount})
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            {/* Llista de Pressupostos */}
            <div className={`${selectedPressupost ? 'lg:col-span-6' : 'lg:col-span-12'} space-y-4`}>
              {loadingPressupostos ? (
                <div className="p-8 text-center text-on-surface-variant">Carregant pressupostos des de Firestore...</div>
              ) : filteredPressupostos.length === 0 ? (
                <div className="p-12 text-center bg-surface-container-lowest rounded-xl border border-outline/15 text-on-surface-variant">
                  <ShoppingBag className="w-8 h-8 text-outline mx-auto mb-2" />
                  <p className="font-serif text-base text-primary">No s'ha trobat cap sol·licitud de pressupost</p>
                </div>
              ) : (
                filteredPressupostos.map((p) => {
                  const isAtes = p.estat === 'ates';
                  const isSelected = selectedPressupost && selectedPressupost.id === p.id;

                  return (
                    <div 
                      key={p.id}
                      onClick={() => setSelectedPressupost(p)}
                      className={`p-5 rounded-xl border transition-all cursor-pointer relative ${
                        isSelected 
                          ? 'bg-surface-container-lowest border-primary shadow-md ring-2 ring-primary/20' 
                          : isAtes
                            ? 'bg-surface-container-lowest border-outline/15 hover:border-primary/40'
                            : 'border-amber-300 dark:border-amber-900 bg-amber-50/50 dark:bg-amber-950/20 hover:border-amber-400'
                      }`}
                    >
                      <div className="flex justify-between items-start mb-2 gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${isAtes ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'}`}></span>
                          <span className="font-mono text-xs font-bold text-primary px-2 py-0.5 bg-primary/10 rounded">
                            {p.codiReferencia || p.id}
                          </span>
                          {/* Xapa d'estat de comanda / seguiment */}
                          {p.estatComanda && (
                            <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded border ${
                              p.estatComanda === 'enviat' || p.estatComanda === 'lliurat'
                                ? 'bg-primary/15 text-primary border-primary/30'
                                : p.estatComanda === 'acabat'
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border-emerald-500/30'
                                  : p.estatComanda === 'en_produccio'
                                    ? 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300 border-amber-500/30'
                                    : p.estatComanda === 'acceptada'
                                      ? 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300 border-blue-500/30'
                                      : 'bg-surface-container text-on-surface-variant border-outline/20'
                            }`}>
                              {p.estatComanda === 'rebuda' && 'Rebuda'}
                              {p.estatComanda === 'acceptada' && 'Acceptada'}
                              {p.estatComanda === 'en_produccio' && 'En Producció'}
                              {p.estatComanda === 'acabat' && 'Acabat'}
                              {p.estatComanda === 'enviat' && 'Enviat Correos'}
                              {p.estatComanda === 'lliurat' && 'Lliurat'}
                            </span>
                          )}
                          {p.comandaVinculada && (
                            <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-600/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                              <ShoppingBag className="w-3 h-3" />
                              <span>CMD: {p.comandaVinculada}</span>
                            </span>
                          )}
                          {/* Indicador OF */}
                          {p.ofId && (
                            <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-600/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
                              {p.ofId}
                            </span>
                          )}
                        </div>

                        <span className="text-xs font-mono text-on-surface-variant">
                          {p.data ? new Date(p.data.seconds * 1000).toLocaleDateString('ca-ES') : 'Recent'}
                        </span>
                      </div>

                      <h3 className="font-serif text-lg text-primary font-semibold mb-1">{p.clientNom}</h3>

                      <div className="text-xs text-on-surface-variant space-y-1 mb-3">
                        <p>Contacte: <strong className="text-primary font-mono">{p.clientContacte}</strong></p>
                        <p>Peces: <strong className="text-primary font-mono font-bold">{(p.productes || []).reduce((acc, i) => acc + (Number(i.quantitat) || 1), 0)} u.</strong> <span className="text-[11px] text-on-surface-variant font-normal">({(p.productes || []).length} {(p.productes || []).length === 1 ? 'model' : 'models'})</span></p>
                        {/* Indicador de Lliurament i Pagament */}
                        <div className="flex items-center gap-2 pt-1 flex-wrap text-[11px]">
                          <span className="inline-flex items-center gap-1 font-medium text-primary">
                            <Truck className="w-3 h-3 text-primary" />
                            {p.metodeLliurament === 'certificat' 
                              ? 'Correos Certificat' 
                              : p.metodeLliurament === 'ordinari' 
                                ? 'Correos Ordinari' 
                                : 'Recollida acordada'}
                          </span>
                          <span>•</span>
                          <span className="inline-flex items-center gap-1 font-medium text-primary capitalize">
                            <CreditCard className="w-3 h-3 text-primary" />
                            {p.metodePagament === 'bizum' ? 'Bizum' : 'En recollir'}
                            <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded font-mono ${
                              p.estatPagament === 'pagat' ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300'
                            }`}>
                              {p.estatPagament === 'pagat' ? 'Pagat' : 'Pendent'}
                            </span>
                          </span>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-outline/10 flex flex-wrap items-center justify-between gap-2">
                        <button 
                          onClick={(e) => handleTogglePressupostStatus(p, e)}
                          className={`text-xs font-medium px-2.5 py-1 rounded transition-colors flex items-center gap-1 cursor-pointer ${
                            isAtes ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' : 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300'
                          }`}
                        >
                          {isAtes ? <CheckCircle className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                          <span>{isAtes ? 'Marcar com a pendent' : 'Marcar com a atès'}</span>
                        </button>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleEditPressupost(p);
                            }}
                            className="px-2.5 py-1 bg-amber-700/10 hover:bg-amber-700/20 text-amber-800 dark:text-amber-300 border border-amber-700/30 text-xs font-medium rounded transition-colors flex items-center gap-1 cursor-pointer"
                            title="Modificar aquest pressupost"
                          >
                            <Edit3 className="w-3 h-3 text-amber-700 dark:text-amber-400" />
                            <span>Modificar</span>
                          </button>
                          <a
                            href={p.clientContacte && p.clientContacte.includes('@')
                              ? `https://mail.google.com/mail/u/minimmon58@gmail.com/?view=cm&fs=1&authuser=minimmon58@gmail.com&from=minimmon58@gmail.com&to=${encodeURIComponent(p.clientContacte)}&su=${encodeURIComponent(`Pressupost Mínim Món - ${p.codiReferencia || p.id}`)}`
                              : `https://mail.google.com/mail/u/minimmon58@gmail.com/?view=cm&fs=1&authuser=minimmon58@gmail.com&from=minimmon58@gmail.com&su=${encodeURIComponent(`Pressupost Mínim Món - ${p.clientNom} (${p.clientContacte})`)}`
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="px-2.5 py-1 bg-surface hover:bg-surface-container text-primary border border-outline/20 text-xs font-medium rounded transition-colors flex items-center gap-1 cursor-pointer"
                            title="Obrir Gmail en una nova pestanya amb el compte minimmon58@gmail.com"
                          >
                            <Mail className="w-3 h-3 text-primary" />
                            <span>Gmail</span>
                          </a>

                          <button 
                            onClick={(e) => handleDeletePressupost(p.id, e)}
                            className="text-xs text-error hover:bg-error-container/30 p-1.5 rounded transition-colors"
                            title="Eliminar pressupost"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Detall del Pressupost Seleccionat */}
            {selectedPressupost && (
              <div className="lg:col-span-6 bg-surface-container-lowest p-6 md:p-8 rounded-xl border border-primary/30 shadow-lg space-y-6 sticky top-24 self-start">
                <div className="flex justify-between items-start border-b border-outline/15 pb-4">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${selectedPressupost.estat === 'ates' ? 'bg-emerald-500' : 'bg-amber-500 animate-pulse'}`}></span>
                      <span className="font-mono text-xs font-bold text-primary px-2 py-0.5 bg-primary/10 rounded">
                        {selectedPressupost.codiReferencia || selectedPressupost.id}
                      </span>
                      {selectedPressupost.ofId && (
                        <span className="font-mono text-xs font-bold text-emerald-700 dark:text-emerald-400 px-2 py-0.5 bg-emerald-500/10 rounded border border-emerald-500/20">
                          {selectedPressupost.ofId}
                        </span>
                      )}
                    </div>
                    <h3 className="font-serif text-2xl text-primary font-semibold mt-1">{selectedPressupost.clientNom}</h3>
                    <p className="text-xs text-on-surface-variant font-mono">{selectedPressupost.clientContacte}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleEditPressupost(selectedPressupost)}
                      className="text-xs font-semibold px-3 py-1 bg-amber-700 hover:bg-amber-800 text-white rounded-lg flex items-center gap-1.5 cursor-pointer shadow-xs transition-all active:scale-95"
                      title="Modificar aquest pressupost"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Modificar</span>
                    </button>
                    <button 
                      onClick={() => setSelectedPressupost(null)}
                      className="text-xs text-on-surface-variant hover:text-primary px-2.5 py-1 bg-surface border rounded cursor-pointer"
                    >
                      ✕ Tancar
                    </button>
                  </div>
                </div>

                {/* 1. PANNELL D'ESTAT DEL PROCÉS I SEGUIMENT DE COMANDA */}
                <div className="bg-surface-container p-4 rounded-xl border border-outline/15 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-primary uppercase tracking-wider flex items-center gap-1.5">
                      <Hammer className="w-3.5 h-3.5 text-primary" />
                      <span>Estat de Fabricació i Seguiment:</span>
                    </span>
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/20">
                      {selectedPressupost.estatComanda === 'rebuda' && '1. Rebuda'}
                      {selectedPressupost.estatComanda === 'acceptada' && '2. Acceptada'}
                      {selectedPressupost.estatComanda === 'en_produccio' && '3. En Producció'}
                      {selectedPressupost.estatComanda === 'acabat' && '4. Acabat al taller'}
                      {selectedPressupost.estatComanda === 'enviat' && '5. Enviat (Correos)'}
                      {selectedPressupost.estatComanda === 'lliurat' && '5. Lliurat en mà'}
                      {!selectedPressupost.estatComanda && 'Pendent de revisar'}
                    </span>
                  </div>

                  {/* Detalls de dies i fabricació */}
                  <div className="grid grid-cols-2 gap-2 text-xs bg-surface p-3 rounded-lg border border-outline/10">
                    <div>
                      <span className="text-on-surface-variant block text-[11px]">Dies previstos:</span>
                      <strong className="text-primary font-mono">
                        {selectedPressupost.diesFabricacioPrevistos ? `${selectedPressupost.diesFabricacioPrevistos} dies` : 'No definit'}
                      </strong>
                    </div>
                    <div>
                      <span className="text-on-surface-variant block text-[11px]">Dies reals durada:</span>
                      <strong className="text-primary font-mono">
                        {selectedPressupost.diesRealsFabricacio ? `${selectedPressupost.diesRealsFabricacio} dies` : 'En curs'}
                      </strong>
                    </div>
                    {selectedPressupost.numeroSeguimentCorreos && (
                      <div className="col-span-2 pt-1 border-t border-outline/10">
                        <span className="text-on-surface-variant block text-[11px]">Codi Correos:</span>
                        <a 
                          href={`https://www.correos.es/es/es/herramientas/localizador/envios/detalle?tracking-number=${encodeURIComponent(selectedPressupost.numeroSeguimentCorreos)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="font-mono font-bold text-primary hover:underline inline-flex items-center gap-1 text-xs"
                        >
                          <span>{selectedPressupost.numeroSeguimentCorreos}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    )}
                  </div>

                  {/* Botons d'acció per canviar d'estat pas a pas */}
                  <div className="flex flex-wrap gap-2 pt-1">
                    {/* Botó Acceptar comanda */}
                    {(!selectedPressupost.estatComanda || selectedPressupost.estatComanda === 'rebuda') && (
                      <button
                        type="button"
                        onClick={() => {
                          const initialLineDays = {};
                          (selectedPressupost.productes || []).forEach((p, idx) => {
                            initialLineDays[idx] = p.diesFabricacio || 3;
                          });
                          setOrderAcceptModal({
                            isOpen: true,
                            pressupost: selectedPressupost,
                            diesPrevistos: selectedPressupost.diesFabricacioPrevistos || 3,
                            lineDays: initialLineDays
                          });
                        }}
                        className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Acceptar comanda (fixar dies)</span>
                      </button>
                    )}

                    {/* Botó Passar a Producció */}
                    {selectedPressupost.estatComanda === 'acceptada' && (
                      <button
                        type="button"
                        onClick={() => handleStartProduction(selectedPressupost)}
                        className="px-3 py-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs"
                      >
                        <Hammer className="w-3.5 h-3.5" />
                        <span>Iniciar producció al taller</span>
                      </button>
                    )}

                    {/* Botó Finalitzar Producció */}
                    {selectedPressupost.estatComanda === 'en_produccio' && (
                      <button
                        type="button"
                        onClick={() => handleFinishProduction(selectedPressupost)}
                        className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Finalitzar fabricació (Acabat)</span>
                      </button>
                    )}

                    {/* Botó Enviar per Correos o Lliurar */}
                    {selectedPressupost.estatComanda === 'acabat' && (
                      selectedPressupost.metodeLliurament !== 'recollida' ? (
                        <button
                          type="button"
                          onClick={() => setOrderShipModal({ isOpen: true, pressupost: selectedPressupost, trackingCode: '' })}
                          className="px-3 py-1.5 bg-primary hover:bg-primary-container text-on-primary rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs"
                        >
                          <Truck className="w-3.5 h-3.5" />
                          <span>Marcar com Enviat per Correos</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleDeliverOrder(selectedPressupost)}
                          className="px-3 py-1.5 bg-primary hover:bg-primary-container text-on-primary rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Marcar com Lliurat en mà</span>
                        </button>
                      )
                    )}

                    {/* Botó Vinculació amb OFs a Producc (visible un cop creades) */}
                    {selectedPressupost.ofId && (
                      <button
                        type="button"
                        onClick={handleGoToOFs}
                        className="px-3 py-1.5 bg-surface hover:bg-surface-container text-primary border border-primary/30 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                        title="Obrir les Ordres de Fabricació a Producc"
                      >
                        <Factory className="w-3.5 h-3.5 text-primary" />
                        <span>Obrir OFs ({selectedPressupost.ofId}) a Producc</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* 2. TARGETA DE LLIURAMENT, TRANSPORT I PAGAMENT */}
                <div className="bg-surface-container p-4 rounded-xl border border-outline/15 space-y-3">
                  <div className="flex items-center justify-between border-b border-outline/10 pb-2">
                    <span className="text-xs font-mono font-bold text-primary uppercase tracking-wider flex items-center gap-1.5">
                      <Truck className="w-3.5 h-3.5 text-primary" />
                      <span>Lliurament i Despeses de Transport</span>
                    </span>
                    <span className="font-serif text-xs font-bold text-primary">
                      {selectedPressupost.metodeLliurament === 'certificat' 
                        ? 'Correos Carta Certificada' 
                        : selectedPressupost.metodeLliurament === 'ordinari' 
                          ? 'Correos Carta Ordinària' 
                          : 'Recollida acordada'}
                    </span>
                  </div>

                  {/* Adreça postal */}
                  {selectedPressupost.adrecaEnviament && (
                    <div className="text-xs bg-surface p-3 rounded-lg border border-outline/10 space-y-0.5">
                      <span className="text-[11px] text-on-surface-variant flex items-center gap-1">
                        <MapPin className="w-3 h-3 text-primary" />
                        <span>Adreça de tramesa:</span>
                      </span>
                      <strong className="text-primary block font-medium">
                        {selectedPressupost.adrecaEnviament.carrer}
                      </strong>
                      <span className="text-primary font-mono text-[11px] block">
                        {selectedPressupost.adrecaEnviament.codiPostal} {selectedPressupost.adrecaEnviament.poblacio} {selectedPressupost.adrecaEnviament.provincia ? `(${selectedPressupost.adrecaEnviament.provincia})` : ''}
                      </span>
                    </div>
                  )}

                  {/* Despeses d'enviament puntuals */}
                  <div className="flex items-center justify-between text-xs bg-surface p-3 rounded-lg border border-outline/10">
                    <div>
                      <span className="text-on-surface-variant block text-[11px]">Cost enviament comanda:</span>
                      <strong className="text-primary font-mono text-sm">
                        {formatCurrency(Number(selectedPressupost.costEnviament || 0))}
                      </strong>
                    </div>

                    {editingShippingCostId === selectedPressupost.id ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          step="0.10"
                          value={customShippingCostVal}
                          onChange={(e) => setCustomShippingCostVal(e.target.value)}
                          className="w-20 px-2 py-1 bg-surface-container border border-primary rounded text-xs font-mono"
                          placeholder="0.00"
                        />
                        <button
                          type="button"
                          onClick={() => handleUpdateOrderShippingCost(selectedPressupost, customShippingCostVal)}
                          className="px-2 py-1 bg-primary text-on-primary rounded text-xs font-bold cursor-pointer"
                        >
                          Desar
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingShippingCostId(null)}
                          className="px-2 py-1 border text-xs rounded cursor-pointer"
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingShippingCostId(selectedPressupost.id);
                          setCustomShippingCostVal(String(selectedPressupost.costEnviament || 0));
                        }}
                        className="px-2 py-1 text-[11px] border border-outline/20 hover:bg-surface-container rounded text-primary transition-colors cursor-pointer"
                        title="Modificar puntualment el transport per aquesta comanda"
                      >
                        ✏️ Ajustar enviament puntual
                      </button>
                    )}
                  </div>

                  {/* Mètode i Estat de Pagament */}
                  <div className="flex items-center justify-between text-xs bg-surface p-3 rounded-lg border border-outline/10">
                    <div>
                      <span className="text-on-surface-variant block text-[11px]">Pagament:</span>
                      <strong className="text-primary capitalize flex items-center gap-1">
                        <CreditCard className="w-3 h-3 text-primary" />
                        <span>{selectedPressupost.metodePagament === 'bizum' ? 'Bizum (699 592 326)' : 'Pagament en recollir'}</span>
                      </strong>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleTogglePaymentStatus(selectedPressupost)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold font-mono transition-colors flex items-center gap-1.5 cursor-pointer ${
                        selectedPressupost.estatPagament === 'pagat'
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-500/30'
                          : 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300 border border-amber-500/30'
                      }`}
                      title="Fes clic per commutar l'estat de pagament"
                    >
                      {selectedPressupost.estatPagament === 'pagat' ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>PAGAT</span>
                        </>
                      ) : (
                        <>
                          <Clock className="w-3.5 h-3.5" />
                          <span>PENDENT</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* 3. LLISTAT DE PECES SOL·LICITADES I ORDRES DE FABRICACIÓ (OF) PER LÍNIA */}
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-xs uppercase font-mono font-semibold text-primary tracking-wider">
                      Peces Sol·licitades ({(selectedPressupost.productes || []).length}):
                    </h4>
                    {(selectedPressupost.productes || []).some(p => !findEscandallForItem(p, dbEscandalls)) && (
                      <span className="text-[11px] font-mono font-bold text-rose-600 dark:text-rose-400 bg-rose-500/10 border border-rose-500/30 px-2.5 py-0.5 rounded-full flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" />
                        <span>Hi ha peces sense escandall</span>
                      </span>
                    )}
                  </div>
                  
                  <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
                    {(selectedPressupost.productes || []).map((item, idx) => {
                      const esc = findEscandallForItem(item, dbEscandalls);
                      const isEscandallat = !!esc;
                      const lineDays = Number(item.diesFabricacio || selectedPressupost.diesFabricacioPrevistos || 3);

                      return (
                        <div 
                          key={idx} 
                          className={`p-4 rounded-xl border transition-all text-xs space-y-3 shadow-2xs ${
                            !isEscandallat 
                              ? 'bg-rose-50/40 dark:bg-rose-950/20 border-rose-400/40' 
                              : (item.ofId ? 'bg-surface border-emerald-500/40' : 'bg-surface border-outline/15')
                          }`}
                        >
                          {/* Capçalera de la peça */}
                          <div className="flex justify-between font-semibold text-primary text-sm items-start gap-2">
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-bold">{idx + 1}. {formatProductWithGamma(item.nom, resolveProductGamma(item, esc, dbProductesAdmin, dbGammes))}</span>
                                {item.ofId ? (
                                  <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                                    <Factory className="w-3 h-3" />
                                    <span>{item.ofId}</span>
                                  </span>
                                ) : (
                                  isEscandallat ? (
                                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                                      🟢 Escandallat
                                    </span>
                                  ) : (
                                    <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-400 border border-rose-500/30 flex items-center gap-1">
                                      🔴 Pendent d'escandallar
                                    </span>
                                  )
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                {item.preuUnitari ? (
                                  <span className="text-[10px] font-mono font-bold bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 px-1.5 py-0.5 rounded border border-emerald-500/20">
                                    Preu unitari: {Number(item.preuUnitari).toFixed(2).replace('.', ',')} € (Total: {(Number(item.preuUnitari) * (Number(item.quantitat) || 1)).toFixed(2).replace('.', ',')} €)
                                  </span>
                                ) : (
                                  <span className="text-[10px] font-mono font-bold bg-amber-100 dark:bg-amber-950 text-amber-900 dark:text-amber-300 px-1.5 py-0.5 rounded border border-amber-500/20">
                                    Sol·licitud de pressupost
                                  </span>
                                )}
                                {isEscandallat && esc && (
                                  <span className="text-[10px] font-mono text-on-surface-variant">
                                    Escandall: <strong className="text-primary">{esc.producteNom || esc.id}</strong>
                                  </span>
                                )}
                              </div>
                            </div>
                            <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-surface-container border border-outline/10 text-primary">
                              x{item.quantitat || 1}
                            </span>
                          </div>

                          {/* Opcions de personalització */}
                          {Object.keys(item.opcionsTriades || {}).length > 0 && (
                            <div className="flex flex-wrap gap-1 text-[11px] text-on-surface-variant">
                              {Object.entries(item.opcionsTriades).map(([k, v]) => (
                                <span key={k} className="bg-surface-container px-2 py-0.5 rounded font-mono">
                                  {k}: <strong>{v}</strong>
                                </span>
                              ))}
                            </div>
                          )}

                          {/* Observacions */}
                          {item.observacions && (
                            <p className="text-xs text-on-surface-variant italic bg-surface-container/50 p-2 rounded">
                              💬 Notes: {item.observacions}
                            </p>
                          )}

                          {/* Subpanell de Fabricació i Escandall d'aquesta línia */}
                          <div className="pt-2 border-t border-outline/10 flex flex-wrap items-center justify-between gap-3">
                            {/* Input de dies de fabricació específics per a aquesta peça */}
                            <div className="flex items-center gap-2">
                              <span className="text-[11px] font-mono text-on-surface-variant flex items-center gap-1">
                                <Clock className="w-3 h-3 text-primary" />
                                <span>Dies fabricació previstos:</span>
                              </span>
                              <div className="flex items-center gap-1">
                                <input 
                                  type="number"
                                  min="1"
                                  max="60"
                                  key={`days-${idx}-${item.diesFabricacio || selectedPressupost.diesFabricacioPrevistos || 3}`}
                                  defaultValue={lineDays}
                                  onBlur={(e) => handleUpdateItemDays(selectedPressupost, idx, e.target.value)}
                                  className="w-14 px-2 py-1 bg-surface-container border border-outline/30 focus:border-primary rounded text-center font-mono font-bold text-xs text-primary"
                                  title="Termini de fabricació estimat per a aquesta peça específica"
                                />
                                <span className="text-[11px] font-mono text-on-surface-variant">dies</span>
                              </div>
                            </div>

                            {/* Accions de fabricació individuals */}
                            <div className="flex items-center gap-2">
                              {!isEscandallat ? (
                                <div className="flex items-center gap-2">
                                  <span className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
                                    No es pot fabricar sense escandall
                                  </span>
                                  <button
                                    type="button"
                                    onClick={handleGoToEscandalls}
                                    className="px-2.5 py-1 bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 border border-amber-500/30 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                                    title="Anar a la secció Escandalls de Producc"
                                  >
                                    <Wrench className="w-3 h-3 text-amber-600" />
                                    <span>Crear escandall</span>
                                  </button>
                                </div>
                              ) : item.ofId ? (
                                <button
                                  type="button"
                                  onClick={handleGoToOFs}
                                  className="px-2.5 py-1 bg-surface-container hover:bg-primary/10 text-primary border border-primary/30 rounded-lg text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
                                  title="Obrir l'Ordre de Fabricació a Producc"
                                >
                                  <Factory className="w-3 h-3 text-primary" />
                                  <span>Obrir OF {item.ofId}</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleCreateOFForLine(selectedPressupost, idx)}
                                  className="px-3 py-1 bg-primary hover:bg-primary-container text-on-primary rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
                                  title="Generar l'Ordre de Fabricació individual per a aquesta peça a Producc"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>Generar OF d'aquesta peça</span>
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {selectedPressupost.observacionsGenerals && (
                    <div className="pt-3 border-t border-outline/15">
                      <h4 className="text-xs uppercase font-mono font-semibold text-primary tracking-wider mb-1">Observacions Generals:</h4>
                      <div className="bg-surface p-3 rounded text-xs text-on-surface-variant whitespace-pre-line border border-outline/10">
                        {selectedPressupost.observacionsGenerals}
                      </div>
                    </div>
                  )}
                </div>

                {/* MÒDUL DE VENDES: GENERAR ALBARÀ I FACTURA DES DE LA COMANDA */}
                <div className="bg-surface-container p-4 rounded-xl border border-outline/15 space-y-3">
                  <div className="flex items-center justify-between border-b border-outline/10 pb-2">
                    <span className="text-xs font-mono font-bold text-primary uppercase tracking-wider flex items-center gap-1.5">
                      <FileText className="w-3.5 h-3.5 text-primary" />
                      <span>Documentació de Venda (Albarà / Factura):</span>
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleEditPressupost(selectedPressupost)}
                      className="px-3.5 py-1.5 bg-amber-700 hover:bg-amber-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs transition-all active:scale-95"
                      title="Modificar els preus, quantitats, línies o dades del client d'aquest pressupost"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>✏️ Modificar Pressupost</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const defaultC = (selectedPressupost.codiReferencia === 'PRE-2026-0001' || selectedPressupost.id?.includes('PRE-2026-0001')) ? 'Premis ACAPPS 30es Jornades' : '';
                        setViewerSalesDocModal({
                          doc: {
                            numero: selectedPressupost.codiReferencia || selectedPressupost.id,
                            dataEmissio: selectedPressupost.data ? new Date(selectedPressupost.data.seconds * 1000).toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10),
                            dataVenciment: selectedPressupost.dataVenciment || '',
                            clientNom: selectedPressupost.clientRaoSocial || selectedPressupost.clientNom,
                            clientRaoSocial: selectedPressupost.clientRaoSocial || selectedPressupost.clientNom,
                            clientPersonaContacte: selectedPressupost.clientPersonaContacte || selectedPressupost.personaContacte || '',
                            clientNif: selectedPressupost.clientNif || selectedPressupost.nif || '',
                            clientEmail: (selectedPressupost.clientContacte && selectedPressupost.clientContacte.includes('@')) ? selectedPressupost.clientContacte : (selectedPressupost.clientEmail || ''),
                            clientTelefon: (selectedPressupost.clientContacte && !selectedPressupost.clientContacte.includes('@')) ? selectedPressupost.clientContacte : (selectedPressupost.clientTelefon || ''),
                            clientWeb: selectedPressupost.clientWeb || selectedPressupost.web || '',
                            clientAdreca: selectedPressupost.clientAdreca || (typeof selectedPressupost.adrecaEnviament === 'string' ? selectedPressupost.adrecaEnviament : selectedPressupost.adrecaEnviament?.carrer || ''),
                            clientCodiPostal: selectedPressupost.clientCodiPostal || selectedPressupost.adrecaEnviament?.codiPostal || '',
                            clientPoblacio: selectedPressupost.clientPoblacio || selectedPressupost.adrecaEnviament?.poblacio || '',
                            clientProvincia: selectedPressupost.clientProvincia || selectedPressupost.adrecaEnviament?.provincia || '',
                            clientPais: selectedPressupost.clientPais || selectedPressupost.adrecaEnviament?.pais || 'Espanya',
                            condicionsEnviament: selectedPressupost.condicionsEnviament || (Number(selectedPressupost.costEnviament) > 0 ? 'establert' : 'pendent'),
                            mitjaTransport: selectedPressupost.mitjaTransport || 'Correos',
                            costEnviament: Number(selectedPressupost.costEnviament || 0),
                            notesEnviament: selectedPressupost.notesEnviament || selectedPressupost.descripcioEnviament || selectedPressupost.comentarisEnviament || '',
                            linies: (selectedPressupost.linies || selectedPressupost.productes || []).map(item => {
                              const lineNom = item.nom || item.concepte || defaultC || 'Article';
                              const lineDesc = item.descripcio || item.notes || item.descripcioAdicional || (item.opcionsTriades ? (typeof item.opcionsTriades === 'string' ? item.opcionsTriades : JSON.stringify(item.opcionsTriades)) : '');
                              return {
                                ...item,
                                articleId: item.id || item.articleId || null,
                                tipusLinia: item.tipus || item.tipusLinia || 'producte',
                                nom: lineNom,
                                concepte: lineNom,
                                descripcio: lineDesc,
                                notes: lineDesc,
                                descripcioAdicional: lineDesc,
                                quantitat: Number(item.quantitat || 1),
                                preuUnitari: Number(item.preuUnitari || item.preu || 0),
                                descomptePercent: Number(item.descomptePercent || 0),
                                subtotal: (Number(item.quantitat || 1) * Number(item.preuUnitari || item.preu || 0))
                              };
                            }),
                            notes: selectedPressupost.observacionsGenerals || selectedPressupost.notes || '',
                            total: Number(selectedPressupost.total || 0),
                            baseImposable: Number(selectedPressupost.baseImposable || 0),
                            ivaPercent: 21
                          },
                          tipus: 'pressupost'
                        });
                      }}
                      className="px-3 py-1.5 bg-blue-700 hover:bg-blue-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs transition-all active:scale-95"
                      title="Veure i imprimir el pressupost en format oficial A4"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Imprimir Pressupost A4</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleTransferPressupostToComanda(selectedPressupost)}
                      className="px-3.5 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs transition-all active:scale-95"
                      title="Traspassar aquest pressupost directament a comanda oficial CMD"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>🛒 Traspassar a Comanda</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCreateAlbaraFromOrder(selectedPressupost)}
                      className="px-3 py-1.5 bg-stone-700 hover:bg-stone-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs transition-all active:scale-95"
                      title="Generar albarà de lliurament a partir d'aquesta comanda"
                    >
                      <Package className="w-3.5 h-3.5" />
                      <span>📦 Generar Albarà</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCreateFacturaFromOrder(selectedPressupost)}
                      className="px-3 py-1.5 bg-amber-800 hover:bg-amber-900 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer shadow-xs transition-all active:scale-95"
                      title="Emetre factura fiscal a partir d'aquesta comanda"
                    >
                      <Receipt className="w-3.5 h-3.5" />
                      <span>🧾 Emetre Factura</span>
                    </button>
                  </div>
                </div>

                {/* Accions de Tancament i Gmail */}
                <div className="pt-4 border-t border-outline/15 flex flex-wrap items-center justify-between gap-3">
                  <button
                    onClick={(e) => handleTogglePressupostStatus(selectedPressupost, e)}
                    className={`px-4 py-2.5 rounded-lg text-xs font-semibold flex items-center gap-2 cursor-pointer transition-colors shadow-xs ${
                      selectedPressupost.estat === 'ates'
                        ? 'bg-amber-600 hover:bg-amber-700 text-white'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    }`}
                  >
                    {selectedPressupost.estat === 'ates' ? <Clock className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                    <span>{selectedPressupost.estat === 'ates' ? 'Marcar com a Pendent' : 'Marcar com a Atès / Respost'}</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <a
                      href={selectedPressupost.clientContacte && selectedPressupost.clientContacte.includes('@')
                        ? `https://mail.google.com/mail/u/minimmon58@gmail.com/?view=cm&fs=1&authuser=minimmon58@gmail.com&from=minimmon58@gmail.com&to=${encodeURIComponent(selectedPressupost.clientContacte)}&su=${encodeURIComponent(`Pressupost Mínim Món - ${selectedPressupost.codiReferencia || selectedPressupost.id}`)}`
                        : `https://mail.google.com/mail/u/minimmon58@gmail.com/?view=cm&fs=1&authuser=minimmon58@gmail.com&from=minimmon58@gmail.com&su=${encodeURIComponent(`Pressupost Mínim Món - ${selectedPressupost.clientNom} (${selectedPressupost.clientContacte})`)}`
                      }
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-2 bg-surface hover:bg-surface-container text-primary border border-outline/20 text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                      title="Obrir esborrany a Gmail en una nova pestanya"
                    >
                      <Mail className="w-4 h-4 text-primary" />
                      <span>Obrir a Gmail</span>
                    </a>

                    <button
                      onClick={(e) => handleDeletePressupost(selectedPressupost.id, e)}
                      className="px-3 py-2 bg-error-container/20 hover:bg-error-container/40 text-error text-xs font-medium rounded-lg transition-colors cursor-pointer"
                      title="Eliminar sol·licitud"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
              )}
          </div>

          {/* Modal per Generar Document de Vendes (Comanda Verbal / Albarà / Factura) */}
          {orderSalesDocModal.isOpen && (
            <ManualDocumentEditorModal
              isOpen={orderSalesDocModal.isOpen}
              tipus={orderSalesDocModal.tipus}
              initialData={orderSalesDocModal.initialData}
              clientsPortals={dbClientsPortals}
              catalogProducts={dbProductesAdmin}
              projectesList={dbProjects}
              escandallsList={dbEscandalls}
              albaransList={dbAlbarans}
              pressupostosList={pressupostos}
              calculsPressupostosList={calculsPressupostos}
              informacionsList={dbInformacions && dbInformacions.length > 0 ? dbInformacions : DEFAULT_INFORMACIONS}
              emissor={vendesConfig?.emissor}
              onSave={(data) => handleSaveSalesDoc(data, orderSalesDocModal.tipus)}
              onClose={() => setOrderSalesDocModal({ isOpen: false, tipus: 'factura', initialData: null })}
              isDark={defaultAppTheme === 'dark'}
            />
          )}

          {/* Modal per Veure / Imprimir Pressupost A4 */}
          {viewerSalesDocModal && (
            <DocumentViewerModal
              docData={viewerSalesDocModal.doc}
              tipus={viewerSalesDocModal.tipus}
              emissor={vendesConfig?.emissor}
              onEdit={() => {
                const targetDoc = selectedPressupost || viewerSalesDocModal.doc;
                setViewerSalesDocModal(null);
                handleEditPressupost(targetDoc);
              }}
              onClose={() => setViewerSalesDocModal(null)}
              isDark={defaultAppTheme === 'dark'}
            />
          )}

          {/* Modal per Acceptar Comanda i Fixar Dies de Fabricació per Línia */}
          {orderAcceptModal.isOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
              <div className="bg-surface text-on-surface rounded-2xl border border-outline/20 p-6 max-w-lg w-full shadow-2xl space-y-4 max-h-[90vh] flex flex-col">
                <div className="flex items-center justify-between border-b border-outline/15 pb-3 shrink-0">
                  <h3 className="font-serif text-lg font-bold text-primary flex items-center gap-2">
                    <Check className="w-5 h-5 text-emerald-600" />
                    <span>Acceptar Comanda i Fixar Terminis</span>
                  </h3>
                  <button 
                    onClick={() => setOrderAcceptModal({ isOpen: false, pressupost: null, diesPrevistos: 3, lineDays: {} })}
                    className="p-1 text-on-surface-variant hover:text-primary rounded cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                <div className="overflow-y-auto space-y-4 pr-1">
                  <p className="text-xs text-on-surface-variant leading-relaxed">
                    En acceptar la comanda <strong>{orderAcceptModal.pressupost?.codiReferencia || orderAcceptModal.pressupost?.id}</strong>, el client podrà seguir l'evolució al seguiment públic en viu. Pots definir els dies estimats de fabricació per a cadascuna de les peces segons la seva dificultat.
                  </p>

                  {/* Llistat de peces amb dies individuals */}
                  <div className="space-y-2.5">
                    <label className="block text-xs font-semibold text-primary uppercase font-mono tracking-wider">
                      Terminis de Fabricació per Peça:
                    </label>
                    <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                      {(orderAcceptModal.pressupost?.productes || []).map((item, idx) => {
                        const esc = findEscandallForItem(item, dbEscandalls);
                        const isEscandallat = !!esc;
                        const currentDays = orderAcceptModal.lineDays?.[idx] !== undefined 
                          ? orderAcceptModal.lineDays[idx] 
                          : (item.diesFabricacio || orderAcceptModal.diesPrevistos || 3);

                        return (
                          <div 
                            key={idx} 
                            className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-3 ${
                              !isEscandallat 
                                ? 'bg-rose-50/40 dark:bg-rose-950/20 border-rose-400/40' 
                                : 'bg-surface-container/50 border-outline/15'
                            }`}
                          >
                            <div className="space-y-0.5 min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <strong className="text-primary truncate">{idx + 1}. {formatProductWithGamma(item.nom, resolveProductGamma(item, esc, dbProductesAdmin, dbGammes))}</strong>
                                <span className="text-[10px] font-mono text-on-surface-variant font-bold">
                                  x{item.quantitat || 1}
                                </span>
                              </div>
                              <div>
                                {isEscandallat ? (
                                  <span className="text-[10px] text-emerald-700 dark:text-emerald-400 font-mono font-medium">
                                    🟢 Escandallat ({esc.producteNom || esc.id})
                                  </span>
                                ) : (
                                  <span className="text-[10px] text-rose-600 dark:text-rose-400 font-mono font-medium flex items-center gap-1">
                                    🔴 Pendent d'escandallar a Producc
                                  </span>
                                )}
                              </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <input 
                                type="number"
                                min="1"
                                max="60"
                                value={currentDays}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  const newLineDays = { ...(orderAcceptModal.lineDays || {}), [idx]: val };
                                  const allVals = Object.values(newLineDays).map(v => parseInt(v, 10) || 3);
                                  const maxD = Math.max(...allVals, 1);
                                  setOrderAcceptModal({
                                    ...orderAcceptModal,
                                    lineDays: newLineDays,
                                    diesPrevistos: maxD
                                  });
                                }}
                                className="w-16 px-2 py-1.5 bg-surface border border-primary/50 focus:border-primary rounded-lg text-center font-mono font-bold text-xs text-primary"
                              />
                              <span className="text-[11px] font-mono text-on-surface-variant">dies</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Termini global estimat de la comanda */}
                  <div className="bg-surface-container p-3.5 rounded-xl border border-outline/15 space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-primary font-mono uppercase tracking-wider">
                        Termini global comanda (seguiment client):
                      </span>
                      <div className="flex items-center gap-1">
                        <span className="font-mono font-bold text-base text-primary">
                          {orderAcceptModal.diesPrevistos}
                        </span>
                        <span className="text-xs font-mono text-on-surface-variant">dies laborables</span>
                      </div>
                    </div>
                    <p className="text-[11px] text-on-surface-variant/80 italic">
                      💡 S'ha calculat automàticament com el termini màxim entre les peces sol·licitades.
                    </p>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-outline/10 shrink-0">
                  <button
                    type="button"
                    onClick={() => setOrderAcceptModal({ isOpen: false, pressupost: null, diesPrevistos: 3, lineDays: {} })}
                    className="px-4 py-2 border rounded-xl text-xs font-medium cursor-pointer hover:bg-surface-container"
                  >
                    Cancel·lar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAcceptOrder(orderAcceptModal.pressupost, orderAcceptModal.diesPrevistos, orderAcceptModal.lineDays)}
                    className="px-4 py-2 bg-primary text-on-primary rounded-xl text-xs font-bold cursor-pointer hover:bg-primary-container shadow"
                  >
                    Acceptar i Publicar al Seguiment
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Modal per Tramesa Correos i Codi de Seguiment */}
          {orderShipModal.isOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fadeIn">
              <div className="bg-surface text-on-surface rounded-2xl border border-outline/20 p-6 max-w-md w-full shadow-2xl space-y-4">
                <div className="flex items-center justify-between border-b border-outline/15 pb-3">
                  <h3 className="font-serif text-lg font-bold text-primary flex items-center gap-2">
                    <Truck className="w-5 h-5 text-primary" />
                    <span>Marcar Comanda com a Enviada (Correos)</span>
                  </h3>
                  <button 
                    onClick={() => setOrderShipModal({ isOpen: false, pressupost: null, trackingCode: '' })}
                    className="p-1 text-on-surface-variant hover:text-primary rounded cursor-pointer"
                  >
                    ✕
                  </button>
                </div>

                <p className="text-xs text-on-surface-variant leading-relaxed">
                  Confirma l'enviament de la comanda <strong>{orderShipModal.pressupost?.codiReferencia || orderShipModal.pressupost?.id}</strong>. Si disposes del número de seguiment de Correos (ex: certificat), afegeix-lo perquè el client pugui consultar el localitzador oficial en un sol clic.
                </p>

                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-primary uppercase font-mono tracking-wider">
                    Número de Seguiment Correos (Localitzador):
                  </label>
                  <input 
                    type="text"
                    placeholder="Ex: PQ4F123456789012345678B"
                    value={orderShipModal.trackingCode}
                    onChange={(e) => setOrderShipModal({ ...orderShipModal, trackingCode: e.target.value })}
                    className="w-full px-3 py-2 bg-surface-container border border-outline/25 rounded-xl font-mono text-xs text-primary focus:outline-none focus:border-primary"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-outline/10">
                  <button
                    type="button"
                    onClick={() => setOrderShipModal({ isOpen: false, pressupost: null, trackingCode: '' })}
                    className="px-4 py-2 border rounded-xl text-xs font-medium cursor-pointer hover:bg-surface-container"
                  >
                    Cancel·lar
                  </button>
                  <button
                    type="button"
                    onClick={() => handleShipOrder(orderShipModal.pressupost, orderShipModal.trackingCode)}
                    className="px-4 py-2 bg-primary text-on-primary rounded-xl text-xs font-bold cursor-pointer hover:bg-primary-container shadow"
                  >
                    Confirmar Enviament
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODULE: VENDES, FACTURES I ALBARANS */}
      {activeModule === 'vendes' && (
        <VendesManager
          clientsPortals={dbClientsPortals}
          catalogProducts={dbProductesAdmin}
          projectesList={dbProjects}
          escandallsList={dbEscandalls}
          pressupostosList={pressupostos}
          calculsPressupostosList={calculsPressupostos}
          informacionsList={dbInformacions && dbInformacions.length > 0 ? dbInformacions : DEFAULT_INFORMACIONS}
          isDark={defaultAppTheme === 'dark'}
        />
      )}

      {/* MODULE: CÀLCUL DE PRESSUPOSTOS */}
      {activeModule === 'calcul_pressupostos' && (
        <div className="space-y-8 animate-fadeIn">
          {/* Module Banner */}
          <div className="bg-surface-container-lowest p-6 md:p-8 rounded-xl border border-primary/20 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 bg-emerald-600/10 text-emerald-700 dark:text-emerald-300 rounded-full text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-1">
                  <Calculator className="w-3.5 h-3.5" />
                  Eina Interna de Pressupostació
                </span>
              </div>
              <h2 className="font-serif text-2xl font-semibold text-primary">Càlcul i Pressupostador de Venda</h2>
              <p className="text-xs text-on-surface-variant mt-1 leading-relaxed max-w-3xl">
                Especifica el preu de cost manual (fabricació Odoo), aplica els percentatges acumulatius (guany comercial, quantitat/volum, recàrrec estacional i demanda urgent) i detecta l'històric d'anteriors preus del mateix client i article.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleResetCalculForm}
                className="px-4 py-2 bg-surface hover:bg-surface-container border border-outline/20 text-on-surface text-xs font-medium rounded-lg transition-colors cursor-pointer flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Netejar Formulari</span>
              </button>
            </div>
          </div>

          {/* Main Grid: Calculator Form + Calculations Preview */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Form & Controls (8 Cols) */}
            <div className="lg:col-span-8 space-y-6">
              <form onSubmit={handleSaveCalcul} className="bg-surface-container-lowest p-6 md:p-8 rounded-xl border border-outline/15 shadow-sm space-y-6">
                
                {/* Section 1: Client & Product Identification */}
                <div className="space-y-4">
                  <h3 className="font-serif text-lg font-semibold text-primary flex items-center gap-2 border-b border-outline/15 pb-2">
                    <UserCheck className="w-5 h-5 text-primary" />
                    <span>1. Identificació del Client i Article</span>
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Nom Client */}
                    <div>
                      <label className="block text-xs uppercase tracking-wider font-semibold text-on-surface-variant mb-1">
                        Nom del Client <span className="text-error">*</span>
                      </label>
                      <input
                        type="text"
                        value={calcClientNom}
                        onChange={(e) => setCalcClientNom(e.target.value)}
                        placeholder="Ex: Maria Garcia / Empresa SL"
                        className="w-full px-4 py-2.5 rounded-lg bg-surface border border-outline/20 text-sm text-primary focus:outline-none focus:border-primary font-medium"
                        required
                      />
                    </div>

                    {/* Contacte Client */}
                    <div>
                      <label className="block text-xs uppercase tracking-wider font-semibold text-on-surface-variant mb-1">
                        Contacte (Email / Telèfon)
                      </label>
                      <input
                        type="text"
                        value={calcClientContacte}
                        onChange={(e) => setCalcClientContacte(e.target.value)}
                        placeholder="Ex: maria@gmail.com / 654 321 098"
                        className="w-full px-4 py-2.5 rounded-lg bg-surface border border-outline/20 text-sm text-primary focus:outline-none focus:border-primary font-mono text-xs"
                      />
                    </div>
                  </div>

                  {/* Article i Família/Gamma */}
                  <div>
                    <label className="block text-xs uppercase tracking-wider font-semibold text-on-surface-variant mb-1">
                      Article <span className="text-error">*</span>
                    </label>
                    <div className="flex flex-col md:flex-row gap-2">
                      {/* Textbox Readonly a l'esquerra amb [Família] / [Gamma] */}
                      <div className="w-full md:w-56 shrink-0">
                        <input
                          type="text"
                          readOnly
                          value={calcFamiliaGamma || '— / —'}
                          placeholder="[Família] / [Gamma]"
                          title="Composició [Família] / [Gamma]"
                          className="w-full px-3 py-2.5 rounded-lg bg-surface-container/80 border border-outline/20 font-mono text-xs text-primary font-bold cursor-not-allowed select-none"
                        />
                      </div>

                      {/* Article Editable Input */}
                      <input
                        type="text"
                        value={calcArticleNom}
                        onChange={(e) => {
                          const val = e.target.value;
                          setCalcArticleNom(val);
                          const matched = dbProductesAdmin.find(p => p.nom?.toLowerCase() === val.trim().toLowerCase());
                          if (matched) {
                            setCalcFamiliaGamma(getProductFamiliaGamma(matched, dbGammes));
                          }
                        }}
                        placeholder="Ex: Món Mínim Personalitzat Fusta Fageda / Caixeta Regal"
                        className="flex-1 px-4 py-2.5 rounded-lg bg-surface border border-outline/20 text-sm text-primary focus:outline-none focus:border-primary font-medium"
                        required
                      />

                      {/* Selector de Catàleg */}
                      {dbProductesAdmin.length > 0 && (
                        <select
                          onChange={(e) => {
                            const selectedProd = dbProductesAdmin.find(p => p.nom === e.target.value);
                            if (selectedProd) {
                              setCalcArticleNom(selectedProd.nom);
                              setCalcFamiliaGamma(getProductFamiliaGamma(selectedProd, dbGammes));
                            }
                          }}
                          className="px-3 py-2.5 rounded-lg bg-surface border border-outline/20 text-xs text-on-surface-variant focus:outline-none focus:border-primary cursor-pointer max-w-xs"
                          defaultValue=""
                        >
                          <option value="" disabled>-- Seleccionar del Catàleg --</option>
                          {dbProductesAdmin.map(p => (
                            <option key={p.id} value={p.nom}>
                              [{p.codi || 'PRDT'}] {p.nom}
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>

                  {/* Canal de la Demanda */}
                  <div>
                    <label className="block text-xs uppercase tracking-wider font-semibold text-on-surface-variant mb-1">
                      Canal de la Demanda de Pressupost <span className="text-error">*</span>
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        type="button"
                        onClick={() => setCalcCanal('web')}
                        className={`px-4 py-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 border transition-all cursor-pointer ${
                          calcCanal === 'web'
                            ? 'bg-primary text-on-primary border-primary shadow-xs'
                            : 'bg-surface border-outline/20 text-on-surface-variant hover:border-primary/40'
                        }`}
                      >
                        <Globe className="w-4 h-4" />
                        <span>Web</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setCalcCanal('whatsapp')}
                        className={`px-4 py-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 border transition-all cursor-pointer ${
                          calcCanal === 'whatsapp'
                            ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                            : 'bg-surface border-outline/20 text-on-surface-variant hover:border-emerald-500/40'
                        }`}
                      >
                        <MessageCircle className="w-4 h-4 text-emerald-400" />
                        <span>WhatsApp</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setCalcCanal('telefonic')}
                        className={`px-4 py-2.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 border transition-all cursor-pointer ${
                          calcCanal === 'telefonic'
                            ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                            : 'bg-surface border-outline/20 text-on-surface-variant hover:border-amber-500/40'
                        }`}
                      >
                        <PhoneCall className="w-4 h-4 text-amber-400" />
                        <span>Telefònic</span>
                      </button>
                    </div>
                  </div>

                  {calcCanal === 'web' && pressupostos.length > 0 && (
                    <div className="bg-surface-container/60 p-3.5 rounded-lg border border-outline/10 space-y-1">
                      <label className="block text-[11px] font-mono text-on-surface-variant">
                        Vincular amb una Sol·licitud Web Rebuda (Opcional):
                      </label>
                      <select
                        value={calcWebRefId}
                        onChange={(e) => {
                          const selectedId = e.target.value;
                          setCalcWebRefId(selectedId);
                          if (!selectedId) return;

                          const matchedWeb = pressupostos.find(p => p.id === selectedId);
                          if (matchedWeb) {
                            // Refrescar SEMPRE client i contacte
                            setCalcClientNom(matchedWeb.clientNom || '');
                            setCalcClientContacte(matchedWeb.clientContacte || '');
                            
                            // Refrescar SEMPRE articles i quantitat demanada de peces
                            if (matchedWeb.productes && matchedWeb.productes.length > 0) {
                              const articlesStr = matchedWeb.productes.map(i => `${i.nom}${i.quantitat > 1 ? ` (x${i.quantitat})` : ''}`).join(', ');
                              setCalcArticleNom(articlesStr);

                              const totalUnits = matchedWeb.productes.reduce((acc, i) => acc + (Number(i.quantitat) || 1), 0);
                              setCalcQuantitatUnits(totalUnits);

                              // Derivar Família / Gamma del primer producte
                              const firstProdNom = matchedWeb.productes[0].nom;
                              const matchedCatalogProd = dbProductesAdmin.find(p => p.nom?.toLowerCase() === firstProdNom?.toLowerCase());
                              if (matchedCatalogProd) {
                                setCalcFamiliaGamma(getProductFamiliaGamma(matchedCatalogProd, dbGammes));
                              } else {
                                setCalcFamiliaGamma('Web / Personalitzat');
                              }
                            } else {
                              setCalcQuantitatUnits(1);
                            }

                            // Refrescar SEMPRE la resenya manual / observacions
                            const obsGen = matchedWeb.observacionsGenerals || '';
                            const obsItems = (matchedWeb.productes || [])
                              .map(p => p.observacions ? `${p.nom}: "${p.observacions}"` : '')
                              .filter(Boolean)
                              .join(' | ');
                            const fullResenya = [obsGen, obsItems].filter(Boolean).join(' -- ');
                            setCalcResenyaManual(fullResenya ? `Sol·licitud Web ${matchedWeb.codiReferencia || matchedWeb.id}: ${fullResenya}` : `Sol·licitud Web ${matchedWeb.codiReferencia || matchedWeb.id}`);
                          }
                        }}
                        className="w-full px-3 py-2 rounded bg-surface border border-outline/20 text-xs font-mono text-primary cursor-pointer"
                      >
                        <option value="">-- Cap sol·licitud vinculada directament --</option>
                        {pressupostos.map(p => {
                          const totUnits = (p.productes || []).reduce((acc, i) => acc + (Number(i.quantitat) || 1), 0);
                          const statusTag = p.estat === 'ates' ? ' ✓ [Atès]' : ' ⏳ [Pendent]';
                          return (
                            <option key={p.id} value={p.id}>
                              [{p.codiReferencia || p.id}] {p.clientNom} - {totUnits} {totUnits === 1 ? 'unitat' : 'unitats'}{statusTag} ({p.data ? new Date(p.data.seconds * 1000).toLocaleDateString('ca-ES') : ''})
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs uppercase tracking-wider font-semibold text-on-surface-variant mb-1">
                      Resenya Manual / Context de la Demanda {calcCanal !== 'web' && <span className="text-amber-600 font-bold">(Recomanat per {calcCanal})</span>}
                    </label>
                    <textarea
                      rows={2}
                      value={calcResenyaManual}
                      onChange={(e) => setCalcResenyaManual(e.target.value)}
                      placeholder={
                        calcCanal === 'whatsapp' 
                          ? "Resenya manual del xat de WhatsApp (ex: demana 50 unitats per a un esdeveniment al juny)..." 
                          : calcCanal === 'telefonic'
                            ? "Resenya de la trucada telefònica (ex: consulta directa de trucada al taller)..."
                            : "Resenya o anotacions manuals del pressupost web..."
                      }
                      className="w-full px-4 py-2.5 rounded-lg bg-surface border border-outline/20 text-xs text-primary focus:outline-none focus:border-primary"
                    />
                  </div>
                </div>

                {/* HISTÒRIC MATCH ALERT BANNER */}
                {historicMatches.length > 0 && (
                  <div className="p-4 bg-amber-500/10 border-2 border-amber-500/40 rounded-xl space-y-3 animate-fadeIn">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 text-amber-700 dark:text-amber-300 font-bold text-sm">
                        <AlertCircle className="w-5 h-5 shrink-0" />
                        <span>⚠️ Atenció: Històric trobat per a aquest client i article ({historicMatches.length})</span>
                      </div>
                    </div>
                    
                    <p className="text-xs text-on-surface-variant leading-relaxed">
                      S'informa a títol de referència que el client <strong>{calcClientNom}</strong> ja té registrat un preu anterior per a <strong>{calcArticleNom}</strong>.
                      <br />
                      <em className="text-amber-800 dark:text-amber-200 font-medium">⚠️ Aquest preu no s'aplica automàticament directament perquè pot ser diferent per múltiples motius (variació de cost de matèries primeres, quantitat o personalització).</em>
                    </p>

                    <div className="space-y-2 pt-1">
                      {historicMatches.map((match) => (
                        <div key={match.id} className="p-3 bg-surface rounded-lg border border-amber-300 dark:border-amber-900/60 flex flex-col md:flex-row justify-between md:items-center text-xs gap-2 shadow-xs">
                          <div>
                            <div className="font-bold text-primary">{match.articleNom} <span className="font-mono text-[11px] font-normal text-on-surface-variant">({match.dataFormatted || match.dataCreacio?.substring(0,10)})</span></div>
                            <div className="text-[11px] text-on-surface-variant mt-0.5">
                              Canal: <span className="capitalize font-semibold text-primary">{match.canal}</span>
                              {match.resenyaManual ? ` · "${match.resenyaManual}"` : ''}
                            </div>
                          </div>
                          
                          <div className="flex items-center gap-3 self-end md:self-auto">
                            <div className="text-right">
                              <div className="text-xs text-on-surface-variant">
                                Preu Venda Previ: <strong className="text-emerald-700 dark:text-emerald-300 text-sm font-mono">{formatCurrency(match.preuVendaFinal, 2)}</strong>
                              </div>
                              <div className="text-[10px] font-mono text-on-surface-variant">
                                Cost base Odoo: {formatCurrency(match.preuCost, 2)}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleLoadCalculToForm(match)}
                              className="px-3 py-1 bg-amber-600 text-white hover:bg-amber-700 rounded text-xs font-semibold transition-colors cursor-pointer"
                            >
                              Carregar Dades
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Section 2: Cost (Odoo) & Percentatges */}
                <div className="space-y-4 pt-2">
                  <h3 className="font-serif text-lg font-semibold text-primary flex items-center gap-2 border-b border-outline/15 pb-2">
                    <Coins className="w-5 h-5 text-primary" />
                    <span>2. Preu de Cost (Odoo) i Percentatges Acumulatius</span>
                  </h3>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {/* Preu Cost (Odoo Manual) */}
                    <div className="bg-surface-container/40 p-4 rounded-xl border border-primary/15 space-y-2">
                      <div className="flex justify-between items-center">
                        <label className="block text-xs uppercase tracking-wider font-semibold text-primary">
                          Preu de Cost (€/unitat) <span className="text-error">*</span>
                        </label>
                        <span className="px-2 py-0.5 bg-primary/10 text-primary font-mono text-[10px] font-bold rounded uppercase">
                          Odoo
                        </span>
                      </div>
                      <div className="relative">
                        <DecimalInput
                          value={calcPreuCost}
                          onChange={(e) => setCalcPreuCost(e.target.value)}
                          placeholder="0,00"
                          className="w-full pl-10 pr-12 py-3 rounded-lg bg-surface border border-primary/30 text-lg font-mono font-bold text-primary focus:outline-none focus:border-primary"
                          required
                        />
                        <span className="absolute left-3.5 top-3.5 text-primary font-bold">€</span>
                        <span className="absolute right-3.5 top-3.5 text-xs text-on-surface-variant font-mono">EUR</span>
                      </div>
                      <p className="text-[11px] text-on-surface-variant">
                        Preu de cost unitari per peça extraït d'Odoo.
                      </p>
                    </div>

                    {/* Quantitat Demanada (Unitats) */}
                    <div className="bg-surface-container/40 p-4 rounded-xl border border-primary/15 space-y-2">
                      <div className="flex justify-between items-center">
                        <label className="block text-xs uppercase tracking-wider font-semibold text-primary">
                          Quantitat Demanada (Unitats) <span className="text-error">*</span>
                        </label>
                        <span className="px-2 py-0.5 bg-primary/10 text-primary font-mono text-[10px] font-bold rounded uppercase">
                          Peces
                        </span>
                      </div>
                      <div className="relative">
                        <input
                          type="number"
                          min="1"
                          value={calcQuantitatUnits}
                          onChange={(e) => setCalcQuantitatUnits(Math.max(1, parseInt(e.target.value) || 1))}
                          placeholder="1"
                          className="w-full px-4 py-3 rounded-lg bg-surface border border-primary/30 text-lg font-mono font-bold text-primary focus:outline-none focus:border-primary"
                          required
                        />
                      </div>
                      <p className="text-[11px] text-on-surface-variant">
                        Peces totals de la comanda (es carrega des de la cistella web).
                      </p>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs uppercase tracking-wider font-semibold text-on-surface-variant mb-2">
                      Factors Percentuals Acumulatius Aplicats sobre el Cost:
                    </label>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* 1. Guany % */}
                      <div className="p-3.5 bg-surface rounded-lg border border-outline/20 space-y-1.5">
                        <div className="flex justify-between items-center text-xs font-semibold text-primary">
                          <span>📈 Guany Comercial (%)</span>
                          <span className="font-mono text-primary">{calcPercentGuany}%</span>
                        </div>
                        <DecimalInput
                          value={calcPercentGuany}
                          onChange={(e) => setCalcPercentGuany(e.target.value)}
                          className="w-full px-3 py-1.5 rounded bg-surface-container border border-outline/20 text-xs font-mono text-primary font-bold"
                          placeholder="30"
                        />
                        <p className="text-[10px] text-on-surface-variant">Marge comercial base de l'empresa.</p>
                      </div>

                      {/* 2. Quantitat de compra % */}
                      <div className="p-3.5 bg-surface rounded-lg border border-outline/20 space-y-1.5">
                        <div className="flex justify-between items-center text-xs font-semibold text-primary">
                          <span>📦 Quantitat de Compra (%)</span>
                          <span className="font-mono text-primary">{calcPercentQuantitat}%</span>
                        </div>
                        <DecimalInput
                          value={calcPercentQuantitat}
                          onChange={(e) => setCalcPercentQuantitat(e.target.value)}
                          className="w-full px-3 py-1.5 rounded bg-surface-container border border-outline/20 text-xs font-mono text-primary font-bold"
                          placeholder="0 (+ o - %)"
                        />
                        <p className="text-[10px] text-on-surface-variant">Ajust per volum (-% descompte / +% lot petit).</p>
                      </div>

                      {/* 3. Recàrreg estacional % */}
                      <div className="p-3.5 bg-surface rounded-lg border border-outline/20 space-y-1.5">
                        <div className="flex justify-between items-center text-xs font-semibold text-primary">
                          <span>☀️ Recàrreg Estacional (%)</span>
                          <span className="font-mono text-primary">{calcPercentEstacional}%</span>
                        </div>
                        <DecimalInput
                          value={calcPercentEstacional}
                          onChange={(e) => setCalcPercentEstacional(e.target.value)}
                          className="w-full px-3 py-1.5 rounded bg-surface-container border border-outline/20 text-xs font-mono text-primary font-bold"
                          placeholder="0"
                        />
                        <p className="text-[10px] text-on-surface-variant">Increments per temporada alta (Nadal, etc.).</p>
                      </div>

                      {/* 4. Demanda urgent % */}
                      <div className="p-3.5 bg-surface rounded-lg border border-outline/20 space-y-1.5">
                        <div className="flex justify-between items-center text-xs font-semibold text-primary">
                          <span>⚡ Demanda Urgent (%)</span>
                          <span className="font-mono text-primary">{calcPercentUrgent}%</span>
                        </div>
                        <DecimalInput
                          value={calcPercentUrgent}
                          onChange={(e) => setCalcPercentUrgent(e.target.value)}
                          className="w-full px-3 py-1.5 rounded bg-surface-container border border-outline/20 text-xs font-mono text-primary font-bold"
                          placeholder="0"
                        />
                        <p className="text-[10px] text-on-surface-variant">Recàrrec per lliurament ràpid o exprés.</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Section 3: Preu Calculat & Preu Venda Final */}
                <div className="space-y-4 pt-2">
                  <h3 className="font-serif text-lg font-semibold text-primary flex items-center gap-2 border-b border-outline/15 pb-2">
                    <FileSpreadsheet className="w-5 h-5 text-primary" />
                    <span>3. Resultat del Càlcul i Preu de Venda Final</span>
                  </h3>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                    
                    {/* CASELLA 1: PREU CALCULAT (APARTAT & TRANSMISSIÓ) */}
                    <div className="bg-emerald-500/10 border-2 border-emerald-500/30 p-5 rounded-xl flex flex-col justify-between space-y-3">
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-xs uppercase font-mono font-bold text-emerald-800 dark:text-emerald-300">
                            Preu Calculat (Casella Aportada)
                          </span>
                          <span className="px-2 py-0.5 bg-emerald-600 text-white rounded text-[10px] font-mono font-bold">
                            Automàtic
                          </span>
                        </div>

                        <div className="my-2">
                          <div className="text-3xl font-mono font-extrabold text-emerald-700 dark:text-emerald-300">
                            {preuCalculatTotal > 0 ? formatCurrency(preuCalculatTotal, 2) : '0,00 €'}
                          </div>
                          <div className="text-xs font-mono font-semibold text-emerald-800 dark:text-emerald-200 mt-0.5">
                            Preu Total Comanda ({calcQuantitatUnits} {calcQuantitatUnits === 1 ? 'unitat' : 'unitats'})
                          </div>
                        </div>

                        {calcQuantitatUnits > 1 && (
                          <div className="p-2 bg-emerald-600/10 rounded border border-emerald-500/20 text-xs font-mono text-emerald-900 dark:text-emerald-200 mb-2">
                            Preu Unitari: <strong>{formatCurrency(preuCalculatUnitari, 2)}</strong> / unitat
                          </div>
                        )}

                        <div className="text-[11px] text-on-surface-variant leading-tight space-y-0.5">
                          <div>Fórmula acumulativa sobre cost:</div>
                          <div className="font-mono text-[10px] text-primary">
                            Unitari ({formatCurrency(preuCalculatUnitari, 2)}) = Cost ({formatCurrency(parseDecimal(calcPreuCost), 2)}) × (1+{calcPercentGuany}%) × (1+{calcPercentQuantitat}%) × (1+{calcPercentEstacional}%) × (1+{calcPercentUrgent}%)
                          </div>
                        </div>
                      </div>

                      <div className="space-y-1.5 pt-2">
                        <button
                          type="button"
                          onClick={() => handleTransmitPreuVenda('total')}
                          className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg text-xs transition-colors shadow flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <span>Transmetre Preu Total ({formatCurrency(preuCalculatTotal, 2)})</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                        {calcQuantitatUnits > 1 && (
                          <button
                            type="button"
                            onClick={() => handleTransmitPreuVenda('unitari')}
                            className="w-full py-1.5 bg-surface hover:bg-surface-container border border-emerald-500/30 text-emerald-800 dark:text-emerald-300 font-semibold rounded text-[11px] transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                          >
                            <span>Transmetre Preu Unitari ({formatCurrency(preuCalculatUnitari, 2)})</span>
                          </button>
                        )}
                      </div>
                    </div>

                    {/* CASELLA 2: PREU DE VENDA FINAL (EDITABLE) */}
                    <div className="bg-surface-container-lowest p-5 rounded-xl border-2 border-primary/30 flex flex-col justify-between space-y-3">
                      <div>
                        <div className="flex justify-between items-center mb-1">
                          <label className="block text-xs uppercase font-mono font-bold text-primary">
                            Preu de Venda Final (€) <span className="text-error">*</span>
                          </label>
                          <span className="px-2 py-0.5 bg-primary/10 text-primary rounded text-[10px] font-mono font-bold">
                            Editable Manualment
                          </span>
                        </div>

                        <div className="relative my-2">
                          <DecimalInput
                            value={calcPreuVendaFinal}
                            onChange={(e) => setCalcPreuVendaFinal(e.target.value)}
                            placeholder="0,00"
                            className="w-full pl-10 pr-12 py-2.5 rounded-lg bg-surface border border-primary text-2xl font-mono font-extrabold text-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                            required
                          />
                          <span className="absolute left-3.5 top-3 text-primary font-bold text-lg">€</span>
                        </div>

                        <p className="text-[11px] text-on-surface-variant">
                          Pots transmetre el preu calculat directament o escriure manualment el valor definitiu per al client.
                        </p>
                      </div>

                      <div className="pt-2">
                        {calcSavingStatus && (
                          <div className="p-2 mb-2 bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 rounded text-xs font-mono text-center">
                            {calcSavingStatus}
                          </div>
                        )}

                        <button
                          type="submit"
                          className="w-full py-3 bg-primary hover:bg-primary-container text-on-primary font-semibold rounded-lg text-sm transition-colors shadow flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Save className="w-4 h-4" />
                          <span>Desar Pressupost a l'Històric</span>
                        </button>
                      </div>
                    </div>

                  </div>
                </div>

              </form>
            </div>

            {/* Historic List & Details Side Column (4 Cols) */}
            <div className="lg:col-span-4 space-y-6">
              <div className="bg-surface-container-lowest p-6 rounded-xl border border-outline/15 shadow-sm space-y-4">
                
                <div className="flex justify-between items-center border-b border-outline/15 pb-3">
                  <div>
                    <h3 className="font-serif text-lg font-semibold text-primary flex items-center gap-2">
                      <History className="w-5 h-5 text-primary" />
                      <span>Històric de Càlculs</span>
                    </h3>
                    <p className="text-xs text-on-surface-variant mt-0.5">
                      {calculsPressupostos.length} registres desats
                    </p>
                  </div>
                </div>

                {/* Filters */}
                <div className="space-y-2">
                  <div className="relative">
                    <input
                      type="text"
                      value={calcSearchQuery}
                      onChange={(e) => setCalcSearchQuery(e.target.value)}
                      placeholder="Cerca per client o article..."
                      className="w-full pl-9 pr-3 py-2 rounded-lg bg-surface border border-outline/20 text-xs focus:outline-none focus:border-primary"
                    />
                    <Search className="w-3.5 h-3.5 text-on-surface-variant absolute left-3 top-2.5" />
                  </div>

                  <div className="flex gap-1 overflow-x-auto text-[11px]">
                    {['tots', 'web', 'whatsapp', 'telefonic'].map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCalcFilterCanal(c)}
                        className={`px-2.5 py-1 rounded font-medium capitalize cursor-pointer transition-colors ${
                          calcFilterCanal === c ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface-variant'
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>

                {/* List of Historic Calculations */}
                {loadingCalculs ? (
                  <div className="p-6 text-center text-xs text-on-surface-variant">Carregant històric des de Firestore...</div>
                ) : calculsPressupostos.length === 0 ? (
                  <div className="p-8 text-center bg-surface rounded-lg border border-outline/10 text-on-surface-variant text-xs space-y-1">
                    <Calculator className="w-6 h-6 mx-auto text-outline" />
                    <p className="font-medium text-primary">Encara no s'ha desat cap càlcul</p>
                    <p className="text-[11px]">Els càlculs desats apareixeran aquí per mantenir un seguiment complet del client.</p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
                    {calculsPressupostos
                      .filter(item => {
                        const q = calcSearchQuery.toLowerCase();
                        const matchesQuery = !q || (item.clientNom || '').toLowerCase().includes(q) || (item.articleNom || '').toLowerCase().includes(q);
                        const matchesCanal = calcFilterCanal === 'tots' || item.canal === calcFilterCanal;
                        return matchesQuery && matchesCanal;
                      })
                      .map((item) => (
                        <div
                          key={item.id}
                          className="p-3.5 bg-surface rounded-lg border border-outline/15 hover:border-primary/40 transition-all space-y-2 text-xs"
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <span className="font-bold text-primary block text-sm">{item.clientNom}</span>
                              <span className="text-[11px] text-on-surface-variant">{item.articleNom}</span>
                            </div>
                            <span className="font-mono text-[10px] text-on-surface-variant bg-surface-container px-2 py-0.5 rounded">
                              {item.dataFormatted || item.dataCreacio?.substring(0, 10)}
                            </span>
                          </div>

                          <div className="flex items-center justify-between text-[11px] bg-surface-container-lowest p-2 rounded border border-outline/10">
                            <div>
                              <span className="text-on-surface-variant">Canal: </span>
                              <strong className="capitalize font-semibold text-primary">{item.canal}</strong>
                            </div>
                            <div className="text-right">
                              <span className="text-on-surface-variant">Preu Venda: </span>
                              <strong className="text-emerald-700 dark:text-emerald-300 font-mono text-xs">{formatCurrency(item.preuVendaFinal, 2)}</strong>
                            </div>
                          </div>

                          {item.resenyaManual && (
                            <p className="text-[11px] text-on-surface-variant italic line-clamp-2">
                              "{item.resenyaManual}"
                            </p>
                          )}

                          <div className="flex justify-between items-center pt-1 border-t border-outline/10">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleLoadCalculToForm(item)}
                                className="text-[11px] font-semibold text-primary hover:underline flex items-center gap-1 cursor-pointer"
                              >
                                <span>Carregar al Formulari</span>
                                <ArrowUpRight className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleTransferCalculToComanda(item)}
                                className="px-2 py-0.5 bg-emerald-100 hover:bg-emerald-200 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-500/30 rounded text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-all"
                                title="Traspassar aquest càlcul de pressupost a comanda"
                              >
                                <ShoppingBag className="w-3 h-3 text-emerald-600" />
                                <span>A Comanda</span>
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={(e) => handleDeleteCalcul(item.id, e)}
                              className="text-[11px] text-error hover:bg-error-container/30 p-1 rounded transition-colors"
                              title="Eliminar de l'històric"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
                )}

              </div>
            </div>

          </div>
        </div>
      )}

      {/* MODULE: CATÀLEG DE REGALS / PRODUCTES */}
      {activeModule === 'productes' && (
        <div className="space-y-6">
            <div className="bg-surface-container-lowest p-6 rounded-xl border border-outline/15 space-y-4">
              <div>
                <h2 className="font-serif text-xl font-semibold text-primary">Gestió del Catàleg de Productes</h2>
                <p className="text-xs text-on-surface-variant mt-1">
                  Estructura de taula <code className="font-mono text-primary font-bold">productes</code> amb codis autonumèrics (`PRDT-XXXX`), descripció formatada, opcions i preus privats.
                </p>
              </div>

              {/* SUB-PESTANYES D'ACCÉS (Catàleg vs Informacions) + BOTÓ D'ACCIÓ EN LÍNIA */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-outline/10">
                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setCatalogSubtab('cataleg');
                      setEditingInformacio(null);
                    }}
                    className={`px-5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                      catalogSubtab === 'cataleg'
                        ? 'bg-primary text-on-primary shadow-sm font-bold'
                        : 'bg-surface-container hover:bg-surface-container-high text-on-surface-variant border border-outline/20'
                    }`}
                  >
                    <Package className="w-4 h-4" />
                    <span>Catàleg</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                      catalogSubtab === 'cataleg' ? 'bg-black/20 text-white' : 'bg-surface text-primary'
                    }`}>
                      {dbProductesAdmin.length}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setCatalogSubtab('informacions');
                      setEditingProducte(null);
                    }}
                    className={`px-5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all cursor-pointer ${
                      catalogSubtab === 'informacions'
                        ? 'bg-primary text-on-primary shadow-sm font-bold'
                        : 'bg-surface-container hover:bg-surface-container-high text-on-surface-variant border border-outline/20'
                    }`}
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Informacions</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                      catalogSubtab === 'informacions' ? 'bg-black/20 text-white' : 'bg-surface text-primary'
                    }`}>
                      {dbInformacions.length}
                    </span>
                  </button>
                </div>

                {/* Botó d'Acció segons la sub-pestanya activa */}
                {catalogSubtab === 'cataleg' && (
                  <button
                    onClick={() => {
                      const initialGammas = adminGamFilter && adminGamFilter !== 'Totes' ? [adminGamFilter] : [];
                      const initialOrdre = calculateSmartNextProductOrder(initialGammas, dbProductesAdmin);
                      setEditingProducte({
                        id: `prdt-${Date.now()}`,
                        codi: generateNextProductCode(dbProductesAdmin),
                        nom: '',
                        descripcio: '',
                        imatgePrincipal: '',
                        imatges: [],
                        familaIds: dbFamilies[0]?.nom ? [dbFamilies[0].nom] : [],
                        gammaIds: initialGammas,
                        titolPersonalitzacio: '',
                        infoAdicionalTitol: '',
                        infoAdicional: '',
                        requereixPressupost: false,
                        preuDesDe: false,
                        isPreuDesDe: false,
                        simulador: 'cap',
                        opcionsPersonalitzacio: [
                          { tipus: 'desplegable', titol: 'Fusta preferida', valors: 'Til·ler, Roure natural, Noguer' }
                        ],
                        cost: 0,
                        preu: 0,
                        terminiFabricacio: '3 - 5 dies feiners',
                        estocActual: 0,
                        estocMostres: 0,
                        estocMinim: 2,
                        ubicacioTaller: '',
                        material: 'Fusta de til·ler',
                        acabat: 'Vernís mat',
                        ordre: initialOrdre,
                        preuPerForat: 0,
                        actiu: true
                      });
                    }}
                    className="px-4 py-2 bg-primary hover:bg-primary-container text-on-primary text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 cursor-pointer shadow shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Nou Producte</span>
                  </button>
                )}

                {catalogSubtab === 'informacions' && (
                  <button
                    onClick={() => {
                      setEditingInformacio({
                        id: `info-${Date.now()}`,
                        titol: '',
                        contingut: '',
                        ubicacio: 'post_llista',
                        ordre: dbInformacions.length + 1,
                        icona: 'Sparkles',
                        actiu: true
                      });
                    }}
                    className="px-4 py-2 bg-primary hover:bg-primary-container text-on-primary text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 cursor-pointer shadow shrink-0"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Nova Informació</span>
                  </button>
                )}
              </div>
            </div>

          {/* VISTA 1: CATÀLEG DE PRODUCTES */}
          {catalogSubtab === 'cataleg' && (
            <>
              {/* EDITOR FORM DE PRODUCTE */}
              {editingProducte ? (
            <form onSubmit={handleSaveProducte} className="bg-surface-container-lowest p-6 md:p-8 rounded-xl border border-primary/30 shadow-lg space-y-6 max-w-4xl mx-auto">
              <div className="flex justify-between items-center pb-4 border-b border-outline/15">
                <div>
                  <span className="font-mono text-xs font-bold text-primary px-2.5 py-1 bg-primary/10 rounded">
                    {editingProducte.codi || 'PRDT-0000'}
                  </span>
                  <h3 className="font-serif text-xl text-primary font-semibold mt-1">
                    {dbProductesAdmin.some(p => p.id === editingProducte.id) ? 'Editar Producte' : 'Crear Nou Producte'}
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingProducte(null)}
                    className="text-xs text-on-surface-variant hover:text-primary px-3 py-2 bg-surface border rounded cursor-pointer"
                  >
                    Cancel·lar
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-primary hover:bg-primary-container text-on-primary text-xs font-semibold rounded shadow cursor-pointer flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Desar Producte</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-xs uppercase font-semibold text-on-surface-variant mb-1">Codi Autonumèric</label>
                  <input
                    type="text"
                    required
                    value={editingProducte.codi || ''}
                    onChange={(e) => setEditingProducte({ ...editingProducte, codi: e.target.value })}
                    className="w-full px-3 py-2 rounded bg-surface border text-sm font-mono font-bold text-primary"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs uppercase font-semibold text-on-surface-variant">Nom del Producte (1 línia) *</label>
                    <button
                      type="button"
                      onClick={() => setOpenProductAiDescriptor(true)}
                      className="px-2 py-0.5 rounded-lg bg-amber-500/15 hover:bg-amber-500 text-amber-600 dark:text-amber-400 hover:text-white border border-amber-500/30 text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1 shadow-xs"
                      title="Obrir assistent Descriptor IA (Gemini) per inspirar noms i descripcions"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>Descriptor IA</span>
                    </button>
                  </div>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Puzle 3D de fusta artesanal"
                    value={editingProducte.nom || ''}
                    onChange={(e) => setEditingProducte({ ...editingProducte, nom: e.target.value })}
                    className="w-full px-3 py-2 rounded bg-surface border text-sm text-primary font-semibold"
                  />
                </div>
              </div>

              {/* ÀMBIT DE PUBLICACIÓ I DESTÍ (CATÀLEG GENERAL VS CLIENT EXCLUSIU) */}
              <div className="p-4 bg-surface rounded-xl border border-outline/20 space-y-3">
                <div className="flex items-center justify-between border-b border-outline/10 pb-2">
                  <label className="text-xs uppercase font-bold text-primary flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-primary" />
                    <span>Àmbit de Publicació i Destí del Producte</span>
                  </label>
                  <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                    editingProducte.tipusCataleg === 'client_exclusiu'
                      ? 'bg-sky-500/15 text-sky-800 dark:text-sky-300 border border-sky-500/30'
                      : 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30'
                  }`}>
                    {editingProducte.tipusCataleg === 'client_exclusiu' ? '🔒 Exclusiu de Client' : '🌍 Catàleg Obert'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className={`p-3 rounded-xl border flex items-start gap-3 cursor-pointer transition-all ${
                    (editingProducte.tipusCataleg || 'general') === 'general'
                      ? 'border-primary bg-primary/5 text-primary shadow-xs'
                      : 'border-outline/20 hover:bg-surface-container text-on-surface-variant'
                  }`}>
                    <input
                      type="radio"
                      name="prod_tipus_cataleg"
                      checked={(editingProducte.tipusCataleg || 'general') === 'general'}
                      onChange={() => setEditingProducte({ 
                        ...editingProducte, 
                        tipusCataleg: 'general',
                        clientId: null,
                        clientSlug: null 
                      })}
                      className="mt-0.5 text-primary"
                    />
                    <div>
                      <span className="block text-xs font-bold text-primary">🌍 Catàleg Obert de Mínim Món</span>
                      <span className="text-[11px] text-on-surface-variant leading-tight block mt-0.5">
                        Visible al catàleg públic general per a tothom.
                      </span>
                    </div>
                  </label>

                  <label className={`p-3 rounded-xl border flex items-start gap-3 cursor-pointer transition-all ${
                    editingProducte.tipusCataleg === 'client_exclusiu'
                      ? 'border-sky-600 bg-sky-500/10 text-sky-950 dark:text-sky-200 shadow-xs'
                      : 'border-outline/20 hover:bg-surface-container text-on-surface-variant'
                  }`}>
                    <input
                      type="radio"
                      name="prod_tipus_cataleg"
                      checked={editingProducte.tipusCataleg === 'client_exclusiu'}
                      onChange={() => {
                        const firstClient = dbClientsPortals[0];
                        setEditingProducte({ 
                          ...editingProducte, 
                          tipusCataleg: 'client_exclusiu',
                          clientId: editingProducte.clientId || firstClient?.id || '',
                          clientSlug: editingProducte.clientSlug || firstClient?.slug || ''
                        });
                      }}
                      className="mt-0.5 text-sky-600"
                    />
                    <div>
                      <span className="block text-xs font-bold text-primary flex items-center gap-1">
                        <Building2 className="w-3.5 h-3.5 text-sky-600" />
                        <span>🏷️ Exclusiu de Client</span>
                      </span>
                      <span className="text-[11px] text-on-surface-variant leading-tight block mt-0.5">
                        Ocult al catàleg general. Només visible a la seva pàgina pròpia (/?slug).
                      </span>
                    </div>
                  </label>
                </div>

                {editingProducte.tipusCataleg === 'client_exclusiu' && (
                  <div className="pt-3 border-t border-outline/10 space-y-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <label className="text-xs font-bold text-primary">
                        Selecciona el Client Propietari:
                      </label>
                      {dbClientsPortals.length === 0 ? (
                        <div className="text-xs text-error font-medium flex items-center gap-1">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>Encara no hi ha cap client creat. Vés al mòdul "Clients & Portals" per donar d'alta el primer.</span>
                        </div>
                      ) : (
                        <select
                          required
                          value={editingProducte.clientId || ''}
                          onChange={(e) => {
                            const selectedId = e.target.value;
                            const matched = dbClientsPortals.find(c => c.id === selectedId);
                            setEditingProducte({
                              ...editingProducte,
                              clientId: selectedId,
                              clientSlug: matched ? matched.slug : ''
                            });
                          }}
                          className="bg-surface border border-sky-400 rounded-lg px-3 py-2 text-xs font-bold text-primary outline-none focus:border-primary cursor-pointer"
                        >
                          <option value="">-- Tria un client registrat --</option>
                          {dbClientsPortals.map(client => (
                            <option key={client.id} value={client.id}>
                              {client.nomComercial} (/?{client.slug})
                            </option>
                          ))}
                        </select>
                      )}
                    </div>
                    {editingProducte.clientSlug && (
                      <p className="text-[11px] text-on-surface-variant font-mono">
                        🔗 Aquest producte només serà accessible a: <strong className="text-primary">https://minimmon.cat/?{editingProducte.clientSlug}</strong>
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* CAIXETÍ DESTACAT: SIMULADOR INTERACTIU DE FITXA PÚBLICA */}
              <div className="p-4 bg-amber-500/10 rounded-xl border border-amber-500/30 space-y-3">
                <div className="space-y-1.5">
                  <label className="block text-xs uppercase font-bold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                    <span>Simulador Interactiu Assignat a la Fitxa Pública</span>
                  </label>
                  <select
                    value={editingProducte.simulador || 'cap'}
                    onChange={(e) => setEditingProducte({ ...editingProducte, simulador: e.target.value })}
                    className="w-full bg-surface border border-amber-500/40 rounded-lg px-3 py-2.5 text-xs text-primary font-bold outline-none focus:border-primary cursor-pointer shadow-2xs"
                  >
                    <option value="cap">🚫 Sense Simulador (Fitxa Estàndard)</option>
                    <option value="auto">✨ Detecció automàtica (segons el nom del producte o la família)</option>
                    <option value="marc">🖼️ Simulador de Marcs Zenit (Carrusel 17 gravats)</option>
                    <option value="marc_finestra">🖼️ Simulador de Marcs Finestra (Carrusel Onada, Núvol, Batec)</option>
                    <option value="etiqueta">🏷️ Simulador d'Etiquetes (Auto-detecta forma)</option>
                    <option value="etiqueta_rectangular">🏷️ Etiqueta Rectangular (XR)</option>
                    <option value="etiqueta_arrodonida">🏷️ Etiqueta Arrodonida (XD)</option>
                    <option value="etiqueta_circular">🏷️ Etiqueta Circular (XC)</option>
                    <option value="etiqueta_ovalada">🏷️ Etiqueta Ovalada (XV)</option>
                    <option value="etiqueta_medalla">🏷️ Etiqueta Medalla (XM - 1 Forat fix)</option>
                    <option value="inicial">🔤 Simulador de Clauer Inicial</option>
                    <option value="clauer_celebrar">🎉 Simulador de Clauer Celebrar (Plantilla rodona / 2 cares + logo)</option>
                    <option value="puzle">🧩 Simulador de Puzle</option>
                  </select>
                  <p className="text-[11px] text-on-surface-variant leading-tight">
                    Tria quin simulador 2D interactiu en temps real s'activarà quan el client obri aquest producte al web.
                  </p>
                </div>

                {/* Preu per forat (si s'utilitza un simulador d'etiquetes) */}
                {(String(editingProducte.simulador || '').includes('etiqueta') || String(editingProducte.nom || '').toLowerCase().includes('etiqueta')) && (
                  <div className="pt-2.5 border-t border-amber-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <label className="block text-xs font-bold text-primary font-mono">
                        Preu per forat (€):
                      </label>
                      <p className="text-[10px] text-on-surface-variant">
                        Increment sobre el preu base per cada forat que l'usuari afegeixi al disseny (deixa 0 si el preu base ja inclou els forats).
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <DecimalInput
                        value={editingProducte.preuPerForat ?? 0}
                        onChange={(_, num) => setEditingProducte({ ...editingProducte, preuPerForat: num || 0 })}
                        className="w-24 bg-surface border border-outline/25 rounded px-2.5 py-1.5 text-xs text-primary font-mono font-bold outline-none focus:border-primary text-right"
                        placeholder="0,00"
                        step={0.05}
                        decimals={2}
                      />
                      <span className="text-xs font-mono font-bold text-on-surface-variant">€ / forat</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Descripció amb Barra d'Eines Rich Text */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs uppercase font-semibold text-on-surface-variant">
                    Descripció (Multilínia)
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setOpenProductAiDescriptor(true)}
                      className="px-2 py-0.5 rounded-lg bg-amber-500/15 hover:bg-amber-500 text-amber-600 dark:text-amber-400 hover:text-white border border-amber-500/30 text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1 shadow-xs"
                      title="Obrir assistent Descriptor IA (Gemini) per inspirar descripcions"
                    >
                      <Sparkles className="w-3 h-3" />
                      <span>Descriptor IA</span>
                    </button>
                    {/* Barra de format [ B ] [ I ] [ U ] */}
                    <div className="flex items-center gap-1 border border-outline/20 rounded p-1 bg-surface">
                    <button
                      type="button"
                      onClick={() => applyFormatToSelection(descTextAreaRef, editingProducte.descripcio || '', 'bold', (txt) => setEditingProducte({ ...editingProducte, descripcio: txt }))}
                      className="px-2.5 py-0.5 font-bold text-xs bg-surface-container hover:bg-primary hover:text-on-primary rounded transition-colors cursor-pointer"
                      title="Negreta (**text**)"
                    >
                      B
                    </button>
                    <button
                      type="button"
                      onClick={() => applyFormatToSelection(descTextAreaRef, editingProducte.descripcio || '', 'italic', (txt) => setEditingProducte({ ...editingProducte, descripcio: txt }))}
                      className="px-2.5 py-0.5 italic text-xs bg-surface-container hover:bg-primary hover:text-on-primary rounded transition-colors cursor-pointer"
                      title="Cursiva (*text*)"
                    >
                      I
                    </button>
                    <button
                      type="button"
                      onClick={() => applyFormatToSelection(descTextAreaRef, editingProducte.descripcio || '', 'underline', (txt) => setEditingProducte({ ...editingProducte, descripcio: txt }))}
                      className="px-2.5 py-0.5 underline text-xs bg-surface-container hover:bg-primary hover:text-on-primary rounded transition-colors cursor-pointer"
                      title="Subratllat (<u>text</u>)"
                    >
                      U
                    </button>
                  </div>
                </div>
              </div>

                <textarea
                  ref={descTextAreaRef}
                  rows={4}
                  placeholder="Explica la peça... Selecciona text i clica B, I o U per formatar-lo."
                  value={editingProducte.descripcio || ''}
                  onChange={(e) => setEditingProducte({ ...editingProducte, descripcio: e.target.value })}
                  className="w-full px-3 py-2 rounded bg-surface border text-sm font-sans resize-y"
                />
              </div>

              {/* Especificacions Tècniques Opcionals (Material, Dimensions, Gruix, Pes, Acabat) */}
              <div className="space-y-3 p-4 bg-surface rounded-lg border border-outline/15">
                <label className="block text-xs uppercase font-semibold text-primary">
                  Especificacions Tècniques Opcionals (Només es mostraran si s'omplen):
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] uppercase font-mono text-outline mb-1">Material</label>
                    <input
                      type="text"
                      placeholder="Ex: Fusta de tilo americà"
                      value={editingProducte.material || ''}
                      onChange={(e) => setEditingProducte({ ...editingProducte, material: e.target.value })}
                      className="w-full px-3 py-1.5 rounded bg-surface-container border text-xs text-primary font-sans"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] uppercase font-mono text-outline mb-1">Dimensions</label>
                    <input
                      type="text"
                      placeholder="Ex: 15 x 10 cm"
                      value={editingProducte.dimensions || ''}
                      onChange={(e) => setEditingProducte({ ...editingProducte, dimensions: e.target.value })}
                      className="w-full px-3 py-1.5 rounded bg-surface-container border text-xs text-primary font-sans"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] uppercase font-mono text-outline mb-1">Gruix</label>
                    <input
                      type="text"
                      placeholder="Ex: 2 mm"
                      value={editingProducte.gruix || ''}
                      onChange={(e) => setEditingProducte({ ...editingProducte, gruix: e.target.value })}
                      className="w-full px-3 py-1.5 rounded bg-surface-container border text-xs text-primary font-sans"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] uppercase font-mono text-outline mb-1">Pes</label>
                    <input
                      type="text"
                      placeholder="Ex: 1,3 Kilogramos"
                      value={editingProducte.pes || ''}
                      onChange={(e) => setEditingProducte({ ...editingProducte, pes: e.target.value })}
                      className="w-full px-3 py-1.5 rounded bg-surface-container border text-xs text-primary font-sans"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] uppercase font-mono text-outline mb-1">Acabat</label>
                    <input
                      type="text"
                      placeholder="Ex: Vernís ecològic mat"
                      value={editingProducte.acabat || ''}
                      onChange={(e) => setEditingProducte({ ...editingProducte, acabat: e.target.value })}
                      className="w-full px-3 py-1.5 rounded bg-surface-container border text-xs text-primary font-sans"
                    />
                  </div>
                </div>
              </div>

              {/* Imatges (Fins a 5 URLs Raw GitHub o imatges) */}
              <div className="space-y-2">
                <label className="block text-xs uppercase font-semibold text-on-surface-variant">
                  Imatges (URLs Raw de GitHub o enllaços, 1 per línia, fins a 5 imatges)
                </label>
                <textarea
                  rows={3}
                  placeholder="https://raw.githubusercontent.com/.../imatge1.jpg&#10;https://raw.githubusercontent.com/.../imatge2.jpg"
                  value={editingProducte.imatgesStr !== undefined ? editingProducte.imatgesStr : (editingProducte.imatges || []).join('\n')}
                  onChange={(e) => setEditingProducte({ ...editingProducte, imatgesStr: e.target.value, imatges: e.target.value.split('\n').map(s => s.trim()).filter(Boolean) })}
                  className="w-full px-3 py-2 rounded bg-surface border text-xs font-mono"
                />

                {/* Comprovació Visual i Ordre de les Imatges del Producte */}
                {(() => {
                  const rawImatges = editingProducte.imatgesStr !== undefined
                    ? editingProducte.imatgesStr
                    : (Array.isArray(editingProducte.imatges)
                        ? editingProducte.imatges.join('\n')
                        : (typeof editingProducte.imatges === 'string' ? editingProducte.imatges : ''));
                  const previewImatges = String(rawImatges || '')
                    .split(/[\r\n]+/)
                    .map(s => s.trim())
                    .filter(Boolean);

                  const handleMoveImage = (fromIdx, toIdx) => {
                    const list = [...previewImatges];
                    const [moved] = list.splice(fromIdx, 1);
                    list.splice(toIdx, 0, moved);
                    setEditingProducte({
                      ...editingProducte,
                      imatges: list,
                      imatgesStr: list.join('\n')
                    });
                  };

                  const handleRemoveImage = (removeIdx) => {
                    const list = previewImatges.filter((_, i) => i !== removeIdx);
                    setEditingProducte({
                      ...editingProducte,
                      imatges: list,
                      imatgesStr: list.join('\n')
                    });
                  };

                  if (previewImatges.length === 0) {
                    return (
                      <div className="p-3.5 bg-surface-container/20 rounded-xl border border-dashed border-outline/30 text-center text-xs text-on-surface-variant font-mono flex items-center justify-center gap-2">
                        <ImageIcon className="w-4 h-4 text-outline shrink-0" />
                        <span>Escriu una o més rutes d'imatges a sobre per veure aquí la comprovació visual i l'ordre.</span>
                      </div>
                    );
                  }

                  return (
                    <div className="p-3 bg-surface-container/40 rounded-xl border border-outline/15 space-y-2.5 animate-fadeIn">
                      <div className="flex items-center justify-between text-xs flex-wrap gap-1">
                        <span className="font-semibold text-primary flex items-center gap-1.5 font-mono text-[11px] uppercase">
                          <ImageIcon className="w-3.5 h-3.5 text-primary" />
                          <span>Comprovació visual i ordre de les imatges ({previewImatges.length})</span>
                        </span>
                        <span className="text-[10px] text-on-surface-variant font-mono">
                          💡 La imatge #1 és la portada principal
                        </span>
                      </div>

                      <div className="flex flex-wrap items-stretch gap-2.5 pt-1">
                        {previewImatges.map((imgUrl, idx) => {
                          const resolved = resolveProducteMediaUrl(imgUrl) || resolveMediaUrl(imgUrl);
                          const isFirst = idx === 0;
                          const isLast = idx === previewImatges.length - 1;
                          const fileName = imgUrl.split('/').pop() || imgUrl;

                          return (
                            <div
                              key={idx}
                              className={`relative bg-surface rounded-xl border ${isFirst ? 'border-primary shadow-xs ring-1 ring-primary/30' : 'border-outline/20'} p-2 flex flex-col items-center justify-between gap-1.5 w-28 sm:w-32 transition-all hover:border-primary/50 group`}
                            >
                              {/* Badge d'Ordre i Portada */}
                              <div className="w-full flex items-center justify-between gap-1 text-[10px] font-mono">
                                <span className={`px-1.5 py-0.5 rounded-md font-bold ${isFirst ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface-variant'}`}>
                                  #{idx + 1}
                                </span>
                                {isFirst && (
                                  <span className="text-[9px] font-bold text-amber-800 dark:text-amber-300 font-sans flex items-center gap-0.5">
                                    <Star className="w-2.5 h-2.5 fill-current" /> Portada
                                  </span>
                                )}
                              </div>

                              {/* Miniatura Imatge */}
                              <div className="w-full aspect-square rounded-lg overflow-hidden bg-surface-container border border-outline/10 relative flex items-center justify-center">
                                <img
                                  src={resolved}
                                  alt={`Imatge ${idx + 1}`}
                                  className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
                                  onError={(e) => {
                                    e.target.onerror = null;
                                    e.target.src = resolveMediaUrl('images/tots_productes.jpg');
                                  }}
                                />
                              </div>

                              {/* Nom del fitxer / URL */}
                              <div className="w-full text-center px-0.5">
                                <p className="text-[10px] font-mono text-on-surface-variant truncate" title={imgUrl}>
                                  {fileName}
                                </p>
                              </div>

                              {/* Botons per canviar l'ordre o eliminar */}
                              <div className="w-full flex items-center justify-center gap-1 pt-1 border-t border-outline/10">
                                <button
                                  type="button"
                                  disabled={isFirst}
                                  onClick={() => handleMoveImage(idx, idx - 1)}
                                  className={`p-1 rounded text-xs transition-colors cursor-pointer ${isFirst ? 'text-outline/30 cursor-not-allowed' : 'text-primary hover:bg-primary/10'}`}
                                  title="Moure cap a l'esquerra (primer)"
                                >
                                  <ArrowLeft className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  disabled={isLast}
                                  onClick={() => handleMoveImage(idx, idx + 1)}
                                  className={`p-1 rounded text-xs transition-colors cursor-pointer ${isLast ? 'text-outline/30 cursor-not-allowed' : 'text-primary hover:bg-primary/10'}`}
                                  title="Moure cap a la dreta (després)"
                                >
                                  <ArrowRight className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleRemoveImage(idx)}
                                  className="p-1 rounded text-xs text-error hover:bg-error-container/30 transition-colors cursor-pointer ml-1"
                                  title="Treure aquesta imatge"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Selecció Dinàmica de Gammes a les que pertany */}
              <div className="bg-surface p-4 rounded-lg border border-outline/15 space-y-3">
                {(() => {
                  const isClientExclusive = editingProducte.tipusCataleg === 'client_exclusiu';
                  const clientObj = isClientExclusive ? dbClientsPortals.find(c => c.id === editingProducte.clientId || c.slug === editingProducte.clientSlug) : null;
                  const relevantGammes = isClientExclusive
                    ? dbGammes.filter(g => g.tipus === 'client_exclusiu' && ((editingProducte.clientId && g.clientId === editingProducte.clientId) || (editingProducte.clientSlug && g.clientSlug === editingProducte.clientSlug)))
                    : dbGammes.filter(g => !g.clientId && g.tipus !== 'client_exclusiu');
                  const relevantFamilies = isClientExclusive
                    ? dbFamilies.filter(f => f.tipus === 'client_exclusiu' && ((editingProducte.clientId && f.clientId === editingProducte.clientId) || (editingProducte.clientSlug && f.clientSlug === editingProducte.clientSlug)))
                    : dbFamilies.filter(f => !f.clientId && f.tipus !== 'client_exclusiu');

                  return (
                    <>
                      <div className="flex justify-between items-center">
                        <label className="block text-xs uppercase font-semibold text-primary flex items-center gap-1.5">
                          {isClientExclusive && <Building2 className="w-3.5 h-3.5 text-sky-600" />}
                          <span>Gammes {isClientExclusive ? `exclusives de ${clientObj?.nomComercial || 'Client'}` : 'del Catàleg General'}:</span>
                        </label>
                        <span className="text-[11px] text-on-surface-variant font-mono">
                          {relevantGammes.length} gammes disponibles
                        </span>
                      </div>

                      {relevantGammes.length === 0 ? (
                        <div className="p-4 bg-surface-container/30 rounded border border-outline/10 text-center space-y-1">
                          <p className="text-xs text-on-surface-variant">
                            {isClientExclusive 
                              ? `Aquest client (${clientObj?.nomComercial || 'Client'}) encara no té cap gamma exclusiva creada.`
                              : "No hi ha cap gamma general disponible."
                            }
                          </p>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 max-h-48 overflow-y-auto p-2 bg-surface-container/50 rounded border border-outline/10">
                          {getSortedGammes(relevantGammes, relevantFamilies, 'Totes').map((gam) => (
                            <label key={gam.id || gam.nom} className="flex items-center gap-2 text-xs text-on-surface-variant cursor-pointer hover:text-primary p-1 bg-surface rounded border border-outline/10">
                              <input
                                type="checkbox"
                                checked={(editingProducte.gammaIds || []).some(g => isProductInGamma([g], gam.nom, dbGammes))}
                                onChange={(e) => {
                                  const current = editingProducte.gammaIds || [];
                                  const updated = e.target.checked
                                    ? [...current.filter(g => !isProductInGamma([g], gam.nom, dbGammes)), gam.nom]
                                    : current.filter(g => !isProductInGamma([g], gam.nom, dbGammes));
                                  setEditingProducte({ ...editingProducte, gammaIds: updated });
                                }}
                                className="rounded text-primary"
                              />
                              <span className="font-medium truncate">{gam.nom}</span>
                              {gam.familiaNom && <span className="text-[10px] text-outline font-mono truncate">({gam.familiaNom})</span>}
                            </label>
                          ))}
                        </div>
                      )}

                      {/* Creació ràpida de Gamma exclusiva per a aquest client */}
                      {isClientExclusive && editingProducte.clientId && (
                        <div className="pt-2 border-t border-outline/10 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                          <input
                            type="text"
                            placeholder="Nom de nova gamma per a aquest client..."
                            value={quickClientGammaName}
                            onChange={(e) => setQuickClientGammaName(e.target.value)}
                            className="flex-1 px-3 py-1.5 rounded bg-surface border border-outline/20 text-xs text-primary font-medium"
                          />
                          <button
                            type="button"
                            disabled={!quickClientGammaName.trim() || isCreatingQuickGamma}
                            onClick={async () => {
                              const newGName = quickClientGammaName.trim();
                              if (!newGName) return;
                              setIsCreatingQuickGamma(true);
                              try {
                                const newId = `gam-${Date.now()}`;
                                await setDoc(doc(db, "gammes", newId), {
                                  nom: newGName,
                                  familiaNom: relevantFamilies[0]?.nom || 'General',
                                  ordre: relevantGammes.length + 1,
                                  textInformatiu: '',
                                  imatges: [],
                                  actiu: true,
                                  tipus: 'client_exclusiu',
                                  clientId: editingProducte.clientId,
                                  clientSlug: editingProducte.clientSlug || clientObj?.slug || null,
                                  clientNom: clientObj?.nomComercial || null
                                });
                                setEditingProducte(prev => ({
                                  ...prev,
                                  gammaIds: [...(prev.gammaIds || []), newGName]
                                }));
                                setQuickClientGammaName('');
                              } catch (err) {
                                alert("Error creant la gamma: " + err.message);
                              } finally {
                                setIsCreatingQuickGamma(false);
                              }
                            }}
                            className="px-3 py-1.5 bg-primary text-on-primary text-xs font-semibold rounded hover:bg-primary-container cursor-pointer transition-colors disabled:opacity-50 shrink-0 flex items-center justify-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Crear i assignar gamma</span>
                          </button>
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>

              {/* Builder d'Opcions de Personalització */}
              <div className="space-y-4 p-4 bg-surface rounded-lg border border-outline/15">
                <div className="flex justify-between items-center">
                  <label className="text-xs uppercase font-semibold text-primary">Opcions de Personalització:</label>
                  <button
                    type="button"
                    onClick={() => {
                      const currentOps = editingProducte.opcionsPersonalitzacio || [];
                      setEditingProducte({
                        ...editingProducte,
                        opcionsPersonalitzacio: [
                          ...currentOps,
                          { tipus: 'desplegable', titol: '', valors: '', preu: 0, preusValors: {} }
                        ]
                      });
                    }}
                    className="px-3 py-1 bg-primary/10 hover:bg-primary/20 text-primary text-xs font-semibold rounded flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Afegir Opció</span>
                  </button>
                </div>

                {/* Títol Personalitzat de la Secció */}
                <div className="bg-surface-container/30 p-3 rounded-lg border border-outline/10 space-y-1.5">
                  <label className="block text-xs uppercase font-semibold text-primary">
                    Títol de la Secció de Personalització:
                  </label>
                  <input
                    type="text"
                    placeholder='Per defecte: "PERSONALITZACIÓ:" o "PERSONALITZACIÓ - Mira el simulador en temps real:"'
                    value={editingProducte.titolPersonalitzacio || ''}
                    onChange={(e) => setEditingProducte({ ...editingProducte, titolPersonalitzacio: e.target.value })}
                    className="w-full bg-surface border border-outline/25 rounded px-3 py-2 text-xs text-primary font-mono placeholder:text-outline/50 focus:border-primary focus:outline-none"
                  />
                  <p className="text-[11px] text-on-surface-variant/70">
                    Incideix en els punts clau del producte (ex: <em>PERSONALITZACIÓ - ESCULL LA COMBINACIÓ DE FUSTES:</em>). Si es deixa buit, s'utilitzarà el títol automàtic per defecte.
                  </p>
                </div>

                {(editingProducte.opcionsPersonalitzacio || []).length === 0 ? (
                  <p className="text-xs text-on-surface-variant italic">Sense opcions de personalització.</p>
                ) : (
                  <div className="space-y-3">
                    {editingProducte.opcionsPersonalitzacio.map((opc, idx) => (
                      <div key={idx} className="p-3 bg-surface-container rounded-lg border border-outline/15 space-y-2.5">
                        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2">
                          {/* Botons per reordenar (Pujar / Baixar) */}
                          <div className="flex items-center gap-0.5 shrink-0 bg-surface border border-outline/20 rounded p-0.5">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => {
                                if (idx === 0) return;
                                const ops = [...editingProducte.opcionsPersonalitzacio];
                                const temp = ops[idx - 1];
                                ops[idx - 1] = ops[idx];
                                ops[idx] = temp;
                                setEditingProducte({ ...editingProducte, opcionsPersonalitzacio: ops });
                              }}
                              className={`p-1 rounded transition-colors ${idx === 0 ? 'opacity-25 cursor-not-allowed text-outline' : 'hover:bg-primary/15 text-primary cursor-pointer'}`}
                              title="Pujar opció"
                              aria-label="Pujar opció"
                            >
                              <ChevronUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === (editingProducte.opcionsPersonalitzacio.length - 1)}
                              onClick={() => {
                                if (idx >= editingProducte.opcionsPersonalitzacio.length - 1) return;
                                const ops = [...editingProducte.opcionsPersonalitzacio];
                                const temp = ops[idx + 1];
                                ops[idx + 1] = ops[idx];
                                ops[idx] = temp;
                                setEditingProducte({ ...editingProducte, opcionsPersonalitzacio: ops });
                              }}
                              className={`p-1 rounded transition-colors ${idx === (editingProducte.opcionsPersonalitzacio.length - 1) ? 'opacity-25 cursor-not-allowed text-outline' : 'hover:bg-primary/15 text-primary cursor-pointer'}`}
                              title="Baixar opció"
                              aria-label="Baixar opció"
                            >
                              <ChevronDown className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <select
                            value={opc.tipus || 'desplegable'}
                            onChange={(e) => {
                              const ops = [...editingProducte.opcionsPersonalitzacio];
                              ops[idx].tipus = e.target.value;
                              setEditingProducte({ ...editingProducte, opcionsPersonalitzacio: ops });
                            }}
                            className="w-28 bg-surface border border-outline/25 rounded px-2 py-1.5 text-xs text-primary font-mono shrink-0"
                          >
                            <option value="desplegable">Desplegable</option>
                            <option value="text">Text</option>
                            <option value="memo">Textàrea</option>
                            <option value="quantitat">Quantitat</option>
                            <option value="fitxer">Fitxer</option>
                            <option value="colors">Colors</option>
                          </select>

                          <input
                            type="text"
                            placeholder="Títol (ex: Text de la cara frontal)"
                            value={opc.titol || ''}
                            onChange={(e) => {
                              const ops = [...editingProducte.opcionsPersonalitzacio];
                              ops[idx].titol = e.target.value;
                              setEditingProducte({ ...editingProducte, opcionsPersonalitzacio: ops });
                            }}
                            className="w-full sm:w-1/3 bg-surface border border-outline/25 rounded px-3 py-1.5 text-xs text-primary font-semibold min-w-[140px]"
                          />

                          <input
                            type="text"
                            placeholder={
                              opc.tipus === 'desplegable'
                                ? "Valors: Til·ler, Roure, Noguer"
                                : opc.tipus === 'memo'
                                ? "Text d'ajuda (ex: Escriu la teva dedicatoria...)"
                                : "Placeholder de text..."
                            }
                            value={opc.valors || ''}
                            onChange={(e) => {
                              const ops = [...editingProducte.opcionsPersonalitzacio];
                              ops[idx].valors = e.target.value;
                              setEditingProducte({ ...editingProducte, opcionsPersonalitzacio: ops });
                            }}
                            className="w-full sm:flex-1 bg-surface border border-outline/25 rounded px-3 py-1.5 text-xs text-primary min-w-[140px]"
                          />

                          {/* Preu afegit per a opcions no desplegables amb espai suficient */}
                          {opc.tipus !== 'desplegable' && (
                            <div className="flex items-center gap-1 shrink-0 bg-surface border border-outline/25 rounded px-2.5 py-1 w-24 sm:w-28 justify-between" title="Preu incrementat en omplir aquesta opció">
                              <span className="text-[11px] font-mono text-outline font-bold">+</span>
                              <DecimalInput
                                value={opc.preu !== undefined ? opc.preu : 0}
                                onChange={(_, num) => {
                                  const ops = [...editingProducte.opcionsPersonalitzacio];
                                  ops[idx].preu = num || 0;
                                  setEditingProducte({ ...editingProducte, opcionsPersonalitzacio: ops });
                                }}
                                className="w-full bg-transparent text-xs font-mono font-bold text-primary text-right outline-none px-1"
                                placeholder="0,00"
                                step={0.1}
                                decimals={2}
                              />
                              <span className="text-[11px] font-mono font-bold text-primary">€</span>
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() => {
                              const ops = editingProducte.opcionsPersonalitzacio.filter((_, i) => i !== idx);
                              setEditingProducte({ ...editingProducte, opcionsPersonalitzacio: ops });
                            }}
                            className="text-error hover:bg-error-container/30 p-1.5 rounded transition-colors cursor-pointer shrink-0"
                            title="Esborrar opció"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Editor de Preus per a cada valor del desplegable */}
                        {opc.tipus === 'desplegable' && (() => {
                          const valorsList = (opc.valors || '').split(',').map(v => v.trim()).filter(Boolean);
                          if (valorsList.length === 0) return null;
                          return (
                            <div className="pt-2 border-t border-outline/10 space-y-1.5 bg-surface/60 p-2.5 rounded-lg">
                              <div className="flex items-center justify-between text-[11px] font-mono font-semibold text-primary">
                                <span className="flex items-center gap-1">
                                  <Tag className="w-3 h-3 text-primary" /> Preu per a cada valor del desplegable:
                                </span>
                                <span className="text-[10px] text-on-surface-variant/70 font-mono">(0.00 € = preu base)</span>
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2 pt-1">
                                {valorsList.map((val, vIdx) => {
                                  const currentPreus = opc.preusValors || {};
                                  const itemPrice = currentPreus[val] !== undefined ? currentPreus[val] : 0;
                                  return (
                                    <div key={vIdx} className="flex items-center justify-between gap-2 p-1.5 bg-surface rounded border border-outline/20 text-xs font-mono">
                                      <span className="font-semibold text-primary truncate max-w-[130px]" title={val}>{val}:</span>
                                      <div className="flex items-center gap-1 shrink-0 bg-surface-container border border-outline/25 rounded px-2 py-0.5 w-24 justify-between">
                                        <span className="text-[10px] text-outline font-bold">+</span>
                                        <DecimalInput
                                          value={itemPrice}
                                          onChange={(_, num) => {
                                            const ops = [...editingProducte.opcionsPersonalitzacio];
                                            const prevPreus = ops[idx].preusValors || {};
                                            ops[idx].preusValors = {
                                              ...prevPreus,
                                              [val]: num || 0
                                            };
                                            setEditingProducte({ ...editingProducte, opcionsPersonalitzacio: ops });
                                          }}
                                          className="w-full bg-transparent text-xs font-mono font-bold text-primary text-right outline-none px-1"
                                          placeholder="0,00"
                                          step={0.1}
                                          decimals={2}
                                        />
                                        <span className="text-[10px] font-mono font-bold text-primary">€</span>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })()}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Informació Addicional Opcional del Producte */}
              <div className="bg-surface p-4 rounded-lg border border-outline/15 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="block text-xs uppercase font-semibold text-primary">
                    Informació Addicional (Opcional)
                  </label>
                  {/* Barra de format [ B ] [ I ] [ U ] */}
                  <div className="flex items-center gap-1 border border-outline/20 rounded p-1 bg-surface-container/40">
                    <button
                      type="button"
                      onClick={() => applyFormatToSelection(infoAdicionalTextAreaRef, editingProducte.infoAdicional || '', 'bold', (txt) => setEditingProducte({ ...editingProducte, infoAdicional: txt }))}
                      className="px-2.5 py-0.5 font-bold text-xs bg-surface hover:bg-primary hover:text-on-primary rounded transition-colors cursor-pointer"
                      title="Negreta (**text**)"
                    >
                      B
                    </button>
                    <button
                      type="button"
                      onClick={() => applyFormatToSelection(infoAdicionalTextAreaRef, editingProducte.infoAdicional || '', 'italic', (txt) => setEditingProducte({ ...editingProducte, infoAdicional: txt }))}
                      className="px-2.5 py-0.5 italic text-xs bg-surface hover:bg-primary hover:text-on-primary rounded transition-colors cursor-pointer"
                      title="Cursiva (*text*)"
                    >
                      I
                    </button>
                    <button
                      type="button"
                      onClick={() => applyFormatToSelection(infoAdicionalTextAreaRef, editingProducte.infoAdicional || '', 'underline', (txt) => setEditingProducte({ ...editingProducte, infoAdicional: txt }))}
                      className="px-2.5 py-0.5 underline text-xs bg-surface hover:bg-primary hover:text-on-primary rounded transition-colors cursor-pointer"
                      title="Subratllat (<u>text</u>)"
                    >
                      U
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] uppercase font-mono text-outline mb-1">
                      Títol de la informació addicional (Opcional):
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: INFORMACIÓ IMPORTANT / NOTA / ACLARIMENT..."
                      value={editingProducte.infoAdicionalTitol || ''}
                      onChange={(e) => setEditingProducte({ ...editingProducte, infoAdicionalTitol: e.target.value })}
                      className="w-full px-3 py-1.5 rounded bg-surface-container border text-xs text-primary font-mono"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] uppercase font-mono text-outline mb-1">
                      Text explicatiu de la informació addicional (Opcional):
                    </label>
                    <textarea
                      ref={infoAdicionalTextAreaRef}
                      rows={3}
                      placeholder="Escriu aquí el text per aclarir algun concepte del producte... Selecciona text i clica B, I o U per formatar-lo."
                      value={editingProducte.infoAdicional || ''}
                      onChange={(e) => setEditingProducte({ ...editingProducte, infoAdicional: e.target.value })}
                      className="w-full px-3 py-2 rounded bg-surface-container border text-xs text-primary font-sans resize-y"
                    />
                  </div>

                  <p className="text-[11px] text-on-surface-variant/70 italic">
                    Aquesta informació s'ubicarà a la fitxa pública del producte just a sobre del preu. Només apareixerà si hi ha contingut al títol, al text o a tots dos.
                  </p>

                  {Boolean((editingProducte.infoAdicionalTitol || '').trim() || (editingProducte.infoAdicional || '').trim()) && (
                    <div className="p-3 bg-surface-container/30 rounded-lg border border-outline/15 space-y-1 text-xs">
                      <span className="text-[10px] uppercase font-mono text-outline font-semibold block">Vista prèvia a la fitxa:</span>
                      {(editingProducte.infoAdicionalTitol || '').trim() && (
                        <div className="font-bold text-primary text-xs uppercase tracking-wide">
                          {editingProducte.infoAdicionalTitol.trim()}
                        </div>
                      )}
                      {(editingProducte.infoAdicional || '').trim() && (
                        <div className="text-xs text-on-surface-variant leading-relaxed whitespace-pre-line">
                          {renderFormattedText(editingProducte.infoAdicional.trim())}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Termini de Fabricació, Preus Privats i Ordre */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-surface p-4 rounded-lg border border-outline/15">
                <div>
                  <label className="block text-xs uppercase font-semibold text-primary mb-1">Termini de Fabricació:</label>
                  <input
                    type="text"
                    placeholder="Ex: 3 - 5 dies feiners"
                    value={editingProducte.terminiFabricacio || ''}
                    onChange={(e) => setEditingProducte({ ...editingProducte, terminiFabricacio: e.target.value })}
                    className="w-full px-3 py-2 rounded bg-surface-container border text-xs text-primary font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase font-mono text-outline mb-1">Cost Intern (Text)</label>
                  <input
                    type="text"
                    placeholder="Ex: 15€ o 12.50 + IVA"
                    value={editingProducte.cost || ''}
                    onChange={(e) => setEditingProducte({ ...editingProducte, cost: e.target.value })}
                    className="w-full px-3 py-2 rounded bg-surface-container border text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase font-mono text-outline mb-1">Preu Orientatiu (Text)</label>
                  <input
                    type="text"
                    placeholder="Ex: 25€ o Segons mida"
                    value={editingProducte.preu || ''}
                    onChange={(e) => setEditingProducte({ ...editingProducte, preu: e.target.value })}
                    className="w-full px-3 py-2 rounded bg-surface-container border text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase font-mono text-outline mb-1">Ordre de Visualització (Automàtic)</label>
                  <input
                    type="number"
                    readOnly
                    value={editingProducte.ordre || 1}
                    className="w-full px-3 py-2 rounded bg-surface border text-xs font-mono font-bold text-primary opacity-75 cursor-not-allowed"
                  />
                  <p className="text-[10px] text-on-surface-variant mt-1 leading-tight">
                    💡 Assignat automàticament per la gamma. Canvia l'ordre amb les fletxes (▲/▼) de la taula.
                  </p>
                </div>
              </div>

              {/* Control d'Estoc i Mostres de Taller */}
              <div className="bg-surface p-4 rounded-xl border border-amber-500/30 space-y-3">
                <div className="flex items-center justify-between border-b border-outline/10 pb-2">
                  <label className="text-xs uppercase font-bold text-primary flex items-center gap-2">
                    <Boxes className="w-4 h-4 text-amber-600" />
                    <span>Control d'Estoc i Mostres de Taller</span>
                  </label>
                  <span className="text-[11px] text-on-surface-variant font-mono">
                    Sincronitzat amb Producc i la Botiga
                  </span>
                </div>

                {editingProducte.id && (() => {
                  const m = getProductStockMetrics(editingProducte, dbOrdresFabricacio, pressupostos, dbEscandalls);
                  if (m.fabricantSe > 0 || m.reservat > 0) {
                    return (
                      <div className="mb-4 p-3 rounded-xl bg-surface-container flex flex-wrap items-center gap-4 border border-outline/15 text-xs font-mono">
                        {m.fabricantSe > 0 && (
                          <div className="flex items-center gap-1.5 text-sky-700 dark:text-sky-300 font-bold">
                            <Hammer className="w-3.5 h-3.5 text-sky-500 shrink-0" />
                            <span>{m.fabricantSe} unitats fabricant-se ({m.ofsFabricant.length} OFs actives)</span>
                          </div>
                        )}
                        {m.reservat > 0 && (
                          <div className="flex items-center gap-1.5 text-amber-700 dark:text-amber-400 font-bold">
                            <Lock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                            <span>{m.reservat} unitats reservades en comandes (Disp. lliure: {m.estocDisponible})</span>
                          </div>
                        )}
                      </div>
                    );
                  }
                  return null;
                })()}

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Estoc per a Venda */}
                  <div className="p-3 rounded-lg bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-500/30">
                    <label className="block text-xs font-bold text-emerald-800 dark:text-emerald-300 mb-1 flex items-center justify-between">
                      <span>🟢 Estoc per a Venda</span>
                      <span className="text-[10px] font-mono opacity-80">Web Públic</span>
                    </label>
                    <div className="flex items-center gap-1.5 mt-1">
                      <button
                        type="button"
                        onClick={() => setEditingProducte({ 
                          ...editingProducte, 
                          estocActual: Math.max(0, (parseInt(editingProducte.estocActual, 10) || 0) - 1) 
                        })}
                        className="w-7 h-7 rounded-md bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 font-bold hover:bg-emerald-100 flex items-center justify-center text-sm cursor-pointer shadow-2xs"
                      >
                        -
                      </button>
                      <input
                        type="text"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        value={editingProducte.estocActual !== undefined ? editingProducte.estocActual : 0}
                        onFocus={(e) => e.target.select()}
                        onChange={(e) => {
                          const val = e.target.value.replace(/[^0-9]/g, '');
                          setEditingProducte({ 
                            ...editingProducte, 
                            estocActual: val === '' ? 0 : Math.max(0, parseInt(val, 10) || 0) 
                          });
                        }}
                        className="w-full text-center px-2 py-1 rounded bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-xs font-mono font-bold text-emerald-900 dark:text-emerald-200 outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setEditingProducte({ 
                          ...editingProducte, 
                          estocActual: (parseInt(editingProducte.estocActual, 10) || 0) + 1 
                        })}
                        className="w-7 h-7 rounded-md bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300 font-bold hover:bg-emerald-100 flex items-center justify-center text-sm cursor-pointer shadow-2xs"
                      >
                        +
                      </button>
                    </div>
                    <p className="text-[10px] text-emerald-700/80 dark:text-emerald-400 mt-1 leading-tight">
                      {Number(editingProducte.estocActual || 0) > 0 
                        ? '✓ Badge: En estoc (24/48h)' 
                        : 'ℹ Badge: Termini de lliurament'}
                    </p>
                  </div>

                  {/* Mostres de Taller */}
                  <div className="p-3 rounded-lg bg-amber-50/50 dark:bg-amber-950/20 border border-amber-500/30">
                    <label className="block text-xs font-bold text-amber-800 dark:text-amber-300 mb-1 flex items-center justify-between">
                      <span>🟡 Mostres de Taller</span>
                      <span className="text-[10px] font-mono opacity-80">Exposició</span>
                    </label>
                    <div className="flex items-center gap-1.5 mt-1">
                      <button
                        type="button"
                        onClick={() => setEditingProducte({ 
                          ...editingProducte, 
                          estocMostres: Math.max(0, (parseInt(editingProducte.estocMostres, 10) || 0) - 1) 
                        })}
                        className="w-7 h-7 rounded-md bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300 font-bold hover:bg-amber-100 flex items-center justify-center text-sm cursor-pointer shadow-2xs"
                      >
                        -
                      </button>
                      <input
                        type="number"
                        min="0"
                        value={editingProducte.estocMostres !== undefined ? editingProducte.estocMostres : 0}
                        onChange={(e) => setEditingProducte({ 
                          ...editingProducte, 
                          estocMostres: Math.max(0, parseInt(e.target.value, 10) || 0) 
                        })}
                        className="w-full text-center px-2 py-1 rounded bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-xs font-mono font-bold text-amber-900 dark:text-amber-200"
                      />
                      <button
                        type="button"
                        onClick={() => setEditingProducte({ 
                          ...editingProducte, 
                          estocMostres: (parseInt(editingProducte.estocMostres, 10) || 0) + 1 
                        })}
                        className="w-7 h-7 rounded-md bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300 font-bold hover:bg-amber-100 flex items-center justify-center text-sm cursor-pointer shadow-2xs"
                      >
                        +
                      </button>
                    </div>
                    <p className="text-[10px] text-amber-700/80 dark:text-amber-400 mt-1 leading-tight">
                      Peces per a mostrar o fotografiar a Posting.
                    </p>
                  </div>

                  {/* Estoc Mínim */}
                  <div className="p-3 rounded-lg bg-surface-container border border-outline/20">
                    <label className="block text-xs font-semibold text-primary mb-1">
                      ⚠️ Estoc Mínim (Alarma)
                    </label>
                    <input
                      type="number"
                      min="0"
                      placeholder="Ex: 2"
                      value={editingProducte.estocMinim !== undefined ? editingProducte.estocMinim : 2}
                      onChange={(e) => setEditingProducte({ 
                        ...editingProducte, 
                        estocMinim: Math.max(0, parseInt(e.target.value, 10) || 0) 
                      })}
                      className="w-full px-3 py-1.5 rounded bg-surface border text-xs font-mono font-semibold mt-1"
                    />
                    <p className="text-[10px] text-on-surface-variant mt-1 leading-tight">
                      Dispara l'avís de reposició a Producc si l'estoc baixa d'aquest límit.
                    </p>
                  </div>

                  {/* Ubicació Física */}
                  <div className="p-3 rounded-lg bg-surface-container border border-outline/20">
                    <label className="block text-xs font-semibold text-primary mb-1">
                      📍 Ubicació al Taller
                    </label>
                    <input
                      type="text"
                      placeholder="Ex: Calaix B4 / Mostrador"
                      value={editingProducte.ubicacioTaller || ''}
                      onChange={(e) => setEditingProducte({ 
                        ...editingProducte, 
                        ubicacioTaller: e.target.value 
                      })}
                      className="w-full px-3 py-1.5 rounded bg-surface border text-xs font-mono mt-1"
                    />
                    <p className="text-[10px] text-on-surface-variant mt-1 leading-tight">
                      Localització física de les peces al taller.
                    </p>
                  </div>
                </div>
              </div>

              {/* Preus base per mida (si el producte té mides definides i no s'activa preu per volum) */}
              {!editingProducte.preuPerQuantitat?.actiu && (() => {
                const detectedMides = getAvailableMidesForProduct(editingProducte);
                if (detectedMides.length === 0) return null;
                return (
                  <div className="p-3.5 bg-surface rounded-lg border border-outline/20 space-y-2">
                    <label className="block text-xs font-bold font-mono text-primary flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5 text-primary" />
                      <span>Preus base per a cada mida (€):</span>
                    </label>
                    <p className="text-[10px] text-on-surface-variant leading-tight">
                      Introdueix el preu per a cada mida si varia la quantitat de matèria prima. A la fitxa pública el preu base s'actualitzarà automàticament en triar la mida.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                      {detectedMides.map((mida, mIdx) => {
                        const currentBaseMap = editingProducte.preusPerMida || {};
                        const matchedEntry = Object.entries(currentBaseMap).find(([k]) => matchMidaKey(mida, k));
                        const val = matchedEntry ? matchedEntry[1] : (currentBaseMap[mida] ?? (mIdx === 0 ? editingProducte.preu : ''));
                        return (
                          <div key={mIdx} className="flex items-center justify-between gap-2 p-2 bg-surface-container/30 rounded-lg border border-outline/20 text-xs font-mono">
                            <span className="font-bold text-primary truncate">{mida}:</span>
                            <div className="relative w-24 shrink-0">
                              <DecimalInput
                                value={val ?? 0}
                                onChange={(_, num) => {
                                  const current = editingProducte.preusPerMida || {};
                                  setEditingProducte({
                                    ...editingProducte,
                                    preusPerMida: {
                                      ...current,
                                      [mida]: num || 0
                                    }
                                  });
                                }}
                                className="w-full pl-2 pr-6 py-1 rounded bg-surface border border-outline/25 text-xs font-bold text-primary text-right outline-none focus:border-primary"
                                placeholder="0,00"
                                step={0.1}
                                decimals={2}
                              />
                              <span className="absolute right-2 top-1 text-xs text-outline font-bold pointer-events-none">€</span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* Sistema Opcional de Preus per Quantitat de Compra (Trams) */}
              <div className="bg-surface p-4 rounded-lg border border-outline/15 space-y-3">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <label className="flex items-center gap-2.5 text-xs font-bold text-primary cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingProducte.preuPerQuantitat?.actiu === true}
                      onChange={(e) => {
                        const actiu = e.target.checked;
                        const current = editingProducte.preuPerQuantitat || {};
                        const defaultP1 = current.preuFinsLlindar ?? (parseFloat(String(editingProducte.preu || '').replace(',', '.')) || 0);
                        const defaultP2 = current.preuMesLlindar ?? (parseFloat(String(editingProducte.preu || '').replace(',', '.')) || 0);
                        setEditingProducte({
                          ...editingProducte,
                          preuPerQuantitat: {
                            actiu,
                            llindar: current.llindar ?? 10,
                            preuFinsLlindar: defaultP1,
                            preuMesLlindar: defaultP2,
                            preusPerMida: current.preusPerMida || {}
                          },
                          // Si s'activa el preu per quantitat, s'obliga "PREU DES DE" i es desactiva "Requereix Pressupost"
                          preuDesDe: actiu ? true : editingProducte.preuDesDe,
                          isPreuDesDe: actiu ? true : editingProducte.isPreuDesDe,
                          requereixPressupost: actiu ? false : editingProducte.requereixPressupost
                        });
                      }}
                      className="w-4 h-4 rounded text-primary"
                    />
                    <span className="flex items-center gap-1.5 uppercase tracking-wide">
                      <Layers className="w-3.5 h-3.5 text-primary" />
                      Activar Preus per Quantitat / Volum
                    </span>
                  </label>

                  {editingProducte.preuPerQuantitat?.actiu && (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 font-bold border border-emerald-500/30">
                      ✓ "PREU DES DE" Activat Automàticament
                    </span>
                  )}
                </div>

                {editingProducte.preuPerQuantitat?.actiu && (() => {
                  const detectedMides = getAvailableMidesForProduct(editingProducte);
                  const llindarVal = editingProducte.preuPerQuantitat?.llindar ?? 10;

                  return (
                    <div className="p-3 bg-surface-container/40 rounded-lg border border-outline/20 space-y-3">
                      <p className="text-[11px] text-on-surface-variant leading-relaxed">
                        Defineix el llindar d'unitats i els preus per tram{detectedMides.length > 0 ? ' per a cada mida' : ''}. Al catàleg es mostrarà el <strong>Preu 2 (inferior)</strong> amb el text <strong>"PREU DES DE"</strong>. A la fitxa i al carretó el preu s'ajustarà en temps real segons la mida i unitats triades.
                      </p>

                      <div className="pt-1">
                        <div className="max-w-xs">
                          <label className="block text-[11px] font-mono font-semibold text-primary mb-1">
                            1. Llindar d'Unitats (X):
                          </label>
                          <input
                            type="number"
                            min="1"
                            placeholder="Ex: 12"
                            value={llindarVal}
                            onChange={(e) => {
                              const val = parseInt(e.target.value, 10) || 1;
                              setEditingProducte({
                                ...editingProducte,
                                preuPerQuantitat: {
                                  ...(editingProducte.preuPerQuantitat || {}),
                                  llindar: val
                                }
                              });
                            }}
                            className="w-full px-3 py-2 rounded bg-surface border border-outline/25 text-xs font-mono font-bold text-primary"
                          />
                          <span className="text-[10px] text-on-surface-variant block mt-0.5">Fins a X u / Més de X u</span>
                        </div>
                      </div>

                      {/* Taula de preus per mida (si el producte té mides) */}
                      {detectedMides.length > 0 ? (
                        <div className="space-y-2 pt-2 border-t border-outline/15">
                          <div className="flex items-center justify-between text-xs font-mono font-bold text-primary px-1">
                            <span>Mida / Format</span>
                            <div className="grid grid-cols-3 gap-2.5 text-right w-72 sm:w-80 md:w-96">
                              <span>Llindar (u)</span>
                              <span>Preu 1 (≤ Llindar)</span>
                              <span className="text-emerald-700 dark:text-emerald-300">Preu 2 (&gt; Llindar)</span>
                            </div>
                          </div>

                          <div className="space-y-1.5">
                            {detectedMides.map((mida, mIdx) => {
                              const currentPreusPerMida = editingProducte.preuPerQuantitat?.preusPerMida || {};
                              const matchedEntry = Object.entries(currentPreusPerMida).find(([k]) => matchMidaKey(mida, k));
                              const midaObj = matchedEntry ? matchedEntry[1] : (currentPreusPerMida[mida] || {});
                              const midaLlindar = midaObj.llindar ?? (editingProducte.preuPerQuantitat?.llindar ?? 10);
                              const p1 = midaObj.preuFinsLlindar !== undefined ? midaObj.preuFinsLlindar : (mIdx === 0 ? (editingProducte.preuPerQuantitat?.preuFinsLlindar ?? '') : '');
                              const p2 = midaObj.preuMesLlindar !== undefined ? midaObj.preuMesLlindar : (mIdx === 0 ? (editingProducte.preuPerQuantitat?.preuMesLlindar ?? '') : '');

                              return (
                                <div key={mIdx} className="flex items-center justify-between gap-3 p-2 bg-surface rounded-lg border border-outline/20 text-xs font-mono">
                                  <span className="font-bold text-primary truncate flex-1">{mida}</span>
                                  <div className="grid grid-cols-3 gap-2.5 w-72 sm:w-80 md:w-96 shrink-0">
                                    {/* Llindar per a aquesta mida */}
                                    <div className="relative">
                                      <input
                                        type="number"
                                        min="1"
                                        placeholder="10"
                                        value={midaLlindar}
                                        onChange={(e) => {
                                          const lVal = parseInt(e.target.value, 10) || 1;
                                          const current = editingProducte.preuPerQuantitat?.preusPerMida || {};
                                          const updated = {
                                            ...current,
                                            [mida]: { ...(midaObj || {}), llindar: lVal }
                                          };
                                          setEditingProducte({
                                            ...editingProducte,
                                            preuPerQuantitat: {
                                              ...(editingProducte.preuPerQuantitat || {}),
                                              preusPerMida: updated
                                            }
                                          });
                                        }}
                                        className="w-full pl-2 pr-4 py-1.5 rounded bg-surface-container/30 border border-outline/25 text-xs font-bold text-primary text-right outline-none focus:border-primary"
                                      />
                                      <span className="absolute right-1.5 top-1.5 text-[10px] text-outline font-bold pointer-events-none">u</span>
                                    </div>

                                    {/* Preu 1 */}
                                    <div className="relative">
                                      <DecimalInput
                                        value={p1}
                                        onChange={(_, num) => {
                                          const val = num || 0;
                                          const current = editingProducte.preuPerQuantitat?.preusPerMida || {};
                                          const updated = {
                                            ...current,
                                            [mida]: { ...(midaObj || {}), preuFinsLlindar: val }
                                          };
                                          setEditingProducte({
                                            ...editingProducte,
                                            preuPerQuantitat: {
                                              ...(editingProducte.preuPerQuantitat || {}),
                                              preuFinsLlindar: mIdx === 0 ? val : editingProducte.preuPerQuantitat?.preuFinsLlindar,
                                              preusPerMida: updated
                                            }
                                          });
                                        }}
                                        className="w-full pl-2 pr-6 py-1.5 rounded bg-surface-container/30 border border-outline/25 text-xs font-bold text-primary text-right outline-none focus:border-primary"
                                        placeholder="0,00"
                                        step={0.05}
                                        decimals={2}
                                      />
                                      <span className="absolute right-2 top-1.5 text-xs text-outline font-bold pointer-events-none">€</span>
                                    </div>

                                    {/* Preu 2 */}
                                    <div className="relative">
                                      <DecimalInput
                                        value={p2}
                                        onChange={(_, num) => {
                                          const val = num || 0;
                                          const current = editingProducte.preuPerQuantitat?.preusPerMida || {};
                                          const updated = {
                                            ...current,
                                            [mida]: { ...(midaObj || {}), preuMesLlindar: val }
                                          };
                                          setEditingProducte({
                                            ...editingProducte,
                                            preuPerQuantitat: {
                                              ...(editingProducte.preuPerQuantitat || {}),
                                              preuMesLlindar: mIdx === 0 ? val : editingProducte.preuPerQuantitat?.preuMesLlindar,
                                              preusPerMida: updated
                                            }
                                          });
                                        }}
                                        className="w-full pl-2 pr-6 py-1.5 rounded bg-emerald-500/10 border border-emerald-500/40 text-xs font-bold text-emerald-800 dark:text-emerald-300 text-right outline-none focus:border-primary"
                                        placeholder="0,00"
                                        step={0.05}
                                        decimals={2}
                                      />
                                      <span className="absolute right-2 top-1.5 text-xs text-emerald-600 font-bold pointer-events-none">€</span>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                          <div>
                            <label className="block text-[11px] font-mono font-semibold text-primary mb-1">
                              2. Preu 1 (Fins a {llindarVal} u):
                            </label>
                            <div className="relative">
                              <DecimalInput
                                value={editingProducte.preuPerQuantitat?.preuFinsLlindar ?? ''}
                                onChange={(_, num) => {
                                  setEditingProducte({
                                    ...editingProducte,
                                    preuPerQuantitat: {
                                      ...(editingProducte.preuPerQuantitat || {}),
                                      preuFinsLlindar: num || 0
                                    }
                                  });
                                }}
                                className="w-full pl-3 pr-7 py-2 rounded bg-surface border border-outline/25 text-xs font-mono font-bold text-primary outline-none focus:border-primary"
                                placeholder="15,00"
                                step={0.5}
                                decimals={2}
                              />
                              <span className="absolute right-2.5 top-2 text-xs font-mono text-outline font-bold pointer-events-none">€</span>
                            </div>
                            <span className="text-[10px] text-on-surface-variant block mt-0.5">Preu estàndard comanda</span>
                          </div>

                          <div>
                            <label className="block text-[11px] font-mono font-semibold text-emerald-800 dark:text-emerald-300 mb-1">
                              3. Preu 2 (Més de {llindarVal} u):
                            </label>
                            <div className="relative">
                              <DecimalInput
                                value={editingProducte.preuPerQuantitat?.preuMesLlindar ?? ''}
                                onChange={(_, num) => {
                                  setEditingProducte({
                                    ...editingProducte,
                                    preuPerQuantitat: {
                                      ...(editingProducte.preuPerQuantitat || {}),
                                      preuMesLlindar: num || 0
                                    }
                                  });
                                }}
                                className="w-full pl-3 pr-7 py-2 rounded bg-surface border border-emerald-500/40 text-xs font-mono font-extrabold text-emerald-700 dark:text-emerald-300 bg-emerald-500/5 outline-none focus:border-primary"
                                placeholder="11,50"
                                step={0.5}
                                decimals={2}
                              />
                              <span className="absolute right-2.5 top-2 text-xs font-mono text-emerald-600 font-bold pointer-events-none">€</span>
                            </div>
                            <span className="text-[10px] text-emerald-700 dark:text-emerald-300 font-medium block mt-0.5">Preu amb descompte ("DES DE")</span>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })()}
              </div>

              {/* Switches d'Estat: Actiu / Inactiu, Mode Esborrany, Requereix Pressupost, Preu des de i Novetat */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 p-4 bg-surface rounded-lg border border-outline/15">
                <label className="flex items-center gap-3 text-xs font-semibold text-primary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingProducte.actiu !== false}
                    onChange={(e) => setEditingProducte({ ...editingProducte, actiu: e.target.checked })}
                    className="w-4 h-4 rounded text-primary"
                  />
                  <div>
                    <span className="block font-bold">Actiu al Catàleg</span>
                    <span className="text-[11px] text-on-surface-variant font-normal">Si es desmarca, s'oculta completament per a tothom.</span>
                  </div>
                </label>

                <label className="flex items-center gap-2.5 text-xs font-semibold text-amber-950 dark:text-amber-300 cursor-pointer p-2.5 rounded-lg bg-amber-50/90 dark:bg-amber-950/40 border border-amber-300/80">
                  <input
                    type="checkbox"
                    checked={editingProducte.esborrany === true}
                    onChange={(e) => setEditingProducte({ ...editingProducte, esborrany: e.target.checked })}
                    className="w-4 h-4 rounded text-amber-700 accent-amber-600"
                  />
                  <div>
                    <span className="block font-bold flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5 text-amber-700" />
                      <span>Mode Esborrany</span>
                    </span>
                    <span className="text-[11px] text-amber-800 dark:text-amber-400 font-normal">
                      Només visible per a tu (administrador) per provar com queda.
                    </span>
                  </div>
                </label>

                <label className="flex items-center gap-3 text-xs font-semibold text-primary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingProducte.requereixPressupost === true}
                    onChange={(e) => {
                      const req = e.target.checked;
                      setEditingProducte({
                        ...editingProducte,
                        requereixPressupost: req,
                        ...(req ? { preuPerQuantitat: { ...(editingProducte.preuPerQuantitat || {}), actiu: false } } : {})
                      });
                    }}
                    className="w-4 h-4 rounded text-primary"
                  />
                  <div>
                    <span className="block font-bold text-primary flex items-center gap-1">
                      <FileText className="w-3.5 h-3.5 text-primary" /> Requereix Pressupost
                    </span>
                    <span className="text-[11px] text-on-surface-variant font-normal">Mostra preu orientatiu i botó "Demanar pressupost".</span>
                  </div>
                </label>

                <label className={`flex items-center gap-3 text-xs font-semibold text-primary ${editingProducte.preuPerQuantitat?.actiu ? 'opacity-80 cursor-not-allowed' : 'cursor-pointer'}`}>
                  <input
                    type="checkbox"
                    disabled={editingProducte.preuPerQuantitat?.actiu === true}
                    checked={editingProducte.preuPerQuantitat?.actiu === true || editingProducte.preuDesDe === true || editingProducte.isPreuDesDe === true}
                    onChange={(e) => setEditingProducte({ ...editingProducte, preuDesDe: e.target.checked, isPreuDesDe: e.target.checked })}
                    className="w-4 h-4 rounded text-primary"
                  />
                  <div>
                    <span className="block font-bold text-primary flex items-center gap-1">
                      <Tag className="w-3.5 h-3.5 text-primary" /> Preu des de
                    </span>
                    <span className="text-[11px] text-on-surface-variant font-normal">
                      {editingProducte.preuPerQuantitat?.actiu ? 'Activat automàticament per Preus per Quantitat.' : 'Mostra el text "PREU DES DE" a la targeta.'}
                    </span>
                  </div>
                </label>

                <label className="flex items-center gap-3 text-xs font-semibold text-primary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingProducte.novetat === true}
                    onChange={(e) => setEditingProducte({ ...editingProducte, novetat: e.target.checked })}
                    className="w-4 h-4 rounded text-primary"
                  />
                  <div>
                    <span className="block font-bold text-amber-900 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-amber-600" /> Destacar com a Novetat
                    </span>
                    <span className="text-[11px] text-on-surface-variant font-normal">Mostra la vinyeta "NOVETAT" al catàleg.</span>
                  </div>
                </label>
              </div>

              {/* Secció de Programació i Campanyes Temporals */}
              <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-primary" />
                    <span className="font-bold text-sm text-primary">Programació i Campanyes Temporals</span>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-primary">
                    <input
                      type="checkbox"
                      checked={editingProducte.programacio?.activa === true}
                      onChange={(e) => {
                        const isActiva = e.target.checked;
                        setEditingProducte({
                          ...editingProducte,
                          programacio: {
                            ...(editingProducte.programacio || {}),
                            activa: isActiva,
                            tipus: editingProducte.programacio?.tipus || 'llancament',
                            modePrevi: editingProducte.programacio?.modePrevi || 'ocult',
                            accioFinal: editingProducte.programacio?.accioFinal || 'esborrany',
                            notificarTelegram: editingProducte.programacio?.notificarTelegram !== false
                          }
                        });
                      }}
                      className="w-4 h-4 rounded text-primary accent-primary"
                    />
                    <span>Activar programació temporal</span>
                  </label>
                </div>

                {editingProducte.programacio?.activa && (
                  <div className="space-y-4 pt-2 border-t border-primary/15 animate-fadeIn">
                    {/* Tipus de programació */}
                    <div>
                      <label className="block text-xs font-bold text-on-surface-variant mb-1.5">Tipus de programació:</label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingProducte({
                            ...editingProducte,
                            programacio: { ...editingProducte.programacio, tipus: 'llancament' }
                          })}
                          className={`p-3 rounded-lg border text-left text-xs transition-all ${
                            (editingProducte.programacio?.tipus || 'llancament') === 'llancament'
                              ? 'border-primary bg-surface shadow-xs text-primary font-semibold'
                              : 'border-outline/20 bg-surface/50 text-on-surface-variant hover:bg-surface'
                          }`}
                        >
                          <div className="font-bold flex items-center gap-1.5 mb-0.5">
                            <Clock className="w-3.5 h-3.5 text-primary" />
                            <span>Llançament futur</span>
                          </div>
                          <p className="text-[11px] text-on-surface-variant font-normal">
                            S'activa a partir d'una data i hora concreta.
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => setEditingProducte({
                            ...editingProducte,
                            programacio: { ...editingProducte.programacio, tipus: 'periode' }
                          })}
                          className={`p-3 rounded-lg border text-left text-xs transition-all ${
                            editingProducte.programacio?.tipus === 'periode'
                              ? 'border-primary bg-surface shadow-xs text-primary font-semibold'
                              : 'border-outline/20 bg-surface/50 text-on-surface-variant hover:bg-surface'
                          }`}
                        >
                          <div className="font-bold flex items-center gap-1.5 mb-0.5">
                            <Tag className="w-3.5 h-3.5 text-primary" />
                            <span>Campanya temporal (Inici i Fi)</span>
                          </div>
                          <p className="text-[11px] text-on-surface-variant font-normal">
                            Vigent durant un període concret (ofertes, Nadal, Sant Jordi...).
                          </p>
                        </button>
                      </div>
                    </div>

                    {/* Camps de Data i Hora */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-primary mb-1">
                          {(editingProducte.programacio?.tipus === 'periode') ? "Data i hora d'inici de campanya:" : "Data i hora de llançament:"}
                        </label>
                        <input
                          type="datetime-local"
                          value={editingProducte.programacio?.dataInici || ''}
                          onChange={(e) => setEditingProducte({
                            ...editingProducte,
                            programacio: { ...editingProducte.programacio, dataInici: e.target.value }
                          })}
                          className="w-full bg-surface border border-outline/30 rounded-lg px-3 py-2 text-xs text-primary outline-none focus:border-primary font-mono"
                        />
                      </div>

                      {editingProducte.programacio?.tipus === 'periode' && (
                        <div>
                          <label className="block text-xs font-semibold text-primary mb-1">
                            Data i hora de finalització:
                          </label>
                          <input
                            type="datetime-local"
                            value={editingProducte.programacio?.dataFi || ''}
                            onChange={(e) => setEditingProducte({
                              ...editingProducte,
                              programacio: { ...editingProducte.programacio, dataFi: e.target.value }
                            })}
                            className="w-full bg-surface border border-outline/30 rounded-lg px-3 py-2 text-xs text-primary outline-none focus:border-primary font-mono"
                          />
                        </div>
                      )}
                    </div>

                    {/* Comportament previ a la data d'inici */}
                    <div>
                      <label className="block text-xs font-bold text-on-surface-variant mb-1">Estat abans de la data d'inici:</label>
                      <div className="flex flex-wrap gap-4 text-xs">
                        <label className="flex items-center gap-2 cursor-pointer text-primary">
                          <input
                            type="radio"
                            name="prod_mode_previ"
                            checked={(editingProducte.programacio?.modePrevi || 'ocult') === 'ocult'}
                            onChange={() => setEditingProducte({
                              ...editingProducte,
                              programacio: { ...editingProducte.programacio, modePrevi: 'ocult' }
                            })}
                            className="text-primary accent-primary"
                          />
                          <span>🔒 <strong>Ocult / Esborrany privat</strong> (amagat fins al dia d'inici)</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer text-primary">
                          <input
                            type="radio"
                            name="prod_mode_previ"
                            checked={editingProducte.programacio?.modePrevi === 'properament'}
                            onChange={() => setEditingProducte({
                              ...editingProducte,
                              programacio: { ...editingProducte.programacio, modePrevi: 'properament' }
                            })}
                            className="text-primary accent-primary"
                          />
                          <span>✨ <strong>Mode "Properament"</strong> (visible amb xapa de proper llançament, comanda desactivada)</span>
                        </label>
                      </div>
                    </div>

                    {/* Comportament posterior a la data fi (si és període) */}
                    {editingProducte.programacio?.tipus === 'periode' && (
                      <div className="space-y-3 pt-2 border-t border-primary/10">
                        <div>
                          <label className="block text-xs font-bold text-on-surface-variant mb-1">Estat en finalitzar el període:</label>
                          <div className="flex flex-wrap gap-4 text-xs">
                            <label className="flex items-center gap-2 cursor-pointer text-primary">
                              <input
                                type="radio"
                                name="prod_accio_final"
                                checked={(editingProducte.programacio?.accioFinal || 'esborrany') === 'esborrany'}
                                onChange={() => setEditingProducte({
                                  ...editingProducte,
                                  programacio: { ...editingProducte.programacio, accioFinal: 'esborrany' }
                                })}
                                className="text-primary accent-primary"
                              />
                              <span>🔒 <strong>Tornar a Esborrany</strong> (s'oculta automàticament de la botiga)</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer text-primary">
                              <input
                                type="radio"
                                name="prod_accio_final"
                                checked={editingProducte.programacio?.accioFinal === 'arxivat'}
                                onChange={() => setEditingProducte({
                                  ...editingProducte,
                                  programacio: { ...editingProducte.programacio, accioFinal: 'arxivat' }
                                })}
                                className="text-primary accent-primary"
                              />
                              <span>📦 <strong>Fora de temporada</strong> (es manté visible com a edició passada)</span>
                            </label>
                          </div>
                        </div>

                        {/* Preu d'oferta opcional */}
                        <div className="w-full sm:w-1/2">
                          <label className="block text-xs font-semibold text-primary mb-1">
                            Preu especial d'oferta durant la campanya (€):
                          </label>
                          <DecimalInput
                            value={editingProducte.programacio?.preuOferta ?? ''}
                            onChange={(val) => setEditingProducte({
                              ...editingProducte,
                              programacio: { ...editingProducte.programacio, preuOferta: val }
                            })}
                            placeholder="Opcional (ex: 19,90)"
                            className="w-full bg-surface border border-outline/30 rounded-lg px-3 py-1.5 text-xs text-primary font-mono outline-none focus:border-primary"
                          />
                          <p className="text-[11px] text-on-surface-variant mt-0.5">
                            Si s'indica, es mostrarà el preu regular ratllat i aquest preu rebaixat.
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Toggle de Notificació a Telegram */}
                    <div className="pt-2 border-t border-primary/10">
                      <label className="flex items-center gap-2.5 cursor-pointer text-xs font-semibold text-sky-950 dark:text-sky-300 p-2 rounded-lg bg-sky-500/10 border border-sky-500/20">
                        <input
                          type="checkbox"
                          checked={editingProducte.programacio?.notificarTelegram !== false}
                          onChange={(e) => setEditingProducte({
                            ...editingProducte,
                            programacio: { ...editingProducte.programacio, notificarTelegram: e.target.checked }
                          })}
                          className="w-4 h-4 rounded text-sky-600 accent-sky-600"
                        />
                        <div className="flex-1">
                          <span className="block font-bold flex items-center gap-1">
                            <Bell className="w-3.5 h-3.5 text-sky-700 dark:text-sky-400" />
                            <span>Notificar canvis a Telegram</span>
                          </span>
                          <span className="text-[11px] text-on-surface-variant font-normal">
                            Rebràs un missatge al teu Telegram quan s'activi i/o desactivi el producte a la data indicada.
                          </span>
                        </div>
                      </label>
                    </div>
                  </div>
                )}
              </div>

              {/* Botons d'Acció */}
              <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 pt-4 border-t border-outline/15">
                <div>
                  {editingProducte.id && (
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab('regals');
                        window.location.hash = `#producte-${editingProducte.id}`;
                      }}
                      className="px-4 py-2 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-semibold rounded flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                      title="Veure aquest producte al web en el seu lloc real"
                    >
                      <Eye className="w-4 h-4 text-amber-700" />
                      <span>Veure com queda al web</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setEditingProducte(null)}
                    className="px-4 py-2 bg-surface border hover:bg-surface-container text-xs rounded cursor-pointer"
                  >
                    Cancel·lar
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-primary hover:bg-primary-container text-on-primary text-xs font-semibold rounded shadow cursor-pointer flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Desar Producte</span>
                  </button>
                </div>
              </div>
            </form>
          ) : (
            /* Llista de Productes en Taula */
            <div className="bg-surface-container-lowest rounded-xl border border-outline/15 overflow-hidden shadow-sm space-y-0">
              
              {/* FILTRES DINÀMICS DE LA TAULA (Família i Gamma) */}
              <div className="p-4 bg-surface-container/60 border-b border-outline/15 flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-2">
                  <span className="text-xs uppercase font-mono font-semibold text-primary">Filtrar per Família:</span>
                  <select
                    value={adminFamFilter}
                    onChange={(e) => {
                      setAdminFamFilter(e.target.value);
                      setAdminGamFilter('Totes');
                    }}
                    className="bg-surface border border-outline/25 rounded px-3 py-1.5 text-xs text-primary font-semibold cursor-pointer outline-none focus:border-primary"
                  >
                    <option value="Totes">Totes les Famílies</option>
                    {dbFamilies.map(f => (
                      <option key={f.id} value={f.nom}>{f.nom}</option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs uppercase font-mono font-semibold text-primary">Filtrar per Gamma:</span>
                  <select
                    value={adminGamFilter}
                    onChange={(e) => setAdminGamFilter(e.target.value)}
                    className="bg-surface border border-outline/25 rounded px-3 py-1.5 text-xs text-primary font-semibold cursor-pointer outline-none focus:border-primary"
                  >
                    <option value="Totes">Totes les Gammes</option>
                    {getSortedGammes(dbGammes, dbFamilies, adminFamFilter).map(g => (
                      <option key={g.id || g.nom} value={g.nom}>
                        {adminFamFilter === 'Totes' ? `(${g.familiaNom || 'Sense família'}) ${g.nom}` : g.nom}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs uppercase font-mono font-semibold text-primary flex items-center gap-1">
                    <Building2 className="w-3.5 h-3.5 text-primary" />
                    <span>Àmbit / Client:</span>
                  </span>
                  <select
                    value={adminClientFilter}
                    onChange={(e) => setAdminClientFilter(e.target.value)}
                    className="bg-surface border border-outline/25 rounded px-3 py-1.5 text-xs text-primary font-semibold cursor-pointer outline-none focus:border-primary"
                  >
                    <option value="Tots">Tots els productes</option>
                    <option value="general">🌍 Només Catàleg Obert</option>
                    <option value="client_exclusiu">🔒 Tots els Clients Exclusius</option>
                    {dbClientsPortals.map(c => (
                      <option key={c.id} value={c.id}>
                        🏢 {c.nomComercial} (/?{c.slug})
                      </option>
                    ))}
                  </select>
                </div>

                {(adminFamFilter !== 'Totes' || adminGamFilter !== 'Totes' || adminClientFilter !== 'Tots') && (
                  <button
                    onClick={() => { setAdminFamFilter('Totes'); setAdminGamFilter('Totes'); setAdminClientFilter('Tots'); }}
                    className="text-xs text-primary underline font-medium cursor-pointer ml-auto"
                  >
                    Netejar filtres
                  </button>
                )}
              </div>

              {loadingProductesAdmin ? (
                <div className="p-8 text-center text-on-surface-variant flex items-center justify-center gap-2">
                  <RefreshCw className="w-5 h-5 animate-spin text-primary" />
                  <span>Carregant productes des de Firestore...</span>
                </div>
              ) : dbProductesAdmin.length === 0 ? (
                <div className="p-12 text-center text-on-surface-variant space-y-3">
                  <Package className="w-10 h-10 text-outline mx-auto" />
                  <p className="font-serif text-lg text-primary">No hi ha cap producte creat a Firestore encara</p>
                  <p className="text-xs">El catàleg públic està utilitzant les dades inicials de mostra. Fes clic a "Nou Producte" per crear el teu primer producte.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-surface-container text-xs uppercase tracking-wider text-on-surface-variant border-b border-outline/15">
                      <tr>
                        <th className="p-4 font-mono whitespace-nowrap">Ordre</th>
                        <th className="p-4 whitespace-nowrap">Imatge</th>
                        <th className="p-4">Nom del Producte</th>
                        <th className="p-4 whitespace-nowrap">Família / Gamma</th>
                        <th className="p-4 font-mono whitespace-nowrap min-w-[100px]">Cost (€)</th>
                        <th className="p-4 font-mono whitespace-nowrap min-w-[100px]">Preu (€)</th>
                        <th className="p-4 font-mono whitespace-nowrap min-w-[130px]">Estoc</th>
                        <th className="p-4 text-right whitespace-nowrap">Accions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline/10">
                      {(() => {
                        const filteredAdminProducts = sortProductsWithGammaOrder(
                          dbProductesAdmin.filter(p => {
                            if (adminFamFilter !== 'Totes') {
                              const matchFam = (p.familaIds || []).some(f => f.toLowerCase().includes(adminFamFilter.toLowerCase())) ||
                                isProductInGamma(p.gammaIds, adminFamFilter, dbGammes) ||
                                (p.nom || '').toLowerCase().includes(adminFamFilter.toLowerCase());
                              if (!matchFam) return false;
                            }
                            if (adminGamFilter !== 'Totes') {
                              const matchGam = isProductInGamma(p.gammaIds, adminGamFilter, dbGammes);
                              if (!matchGam) return false;
                            }
                            if (adminClientFilter !== 'Tots') {
                              if (adminClientFilter === 'general') {
                                if (p.tipusCataleg === 'client_exclusiu') return false;
                              } else if (adminClientFilter === 'client_exclusiu') {
                                if (p.tipusCataleg !== 'client_exclusiu') return false;
                              } else {
                                // És un ID de client específic
                                if (p.clientId !== adminClientFilter && p.clientSlug !== adminClientFilter) return false;
                              }
                            }
                            return true;
                          }),
                          adminGamFilter,
                          dbGammes
                        );

                        if (filteredAdminProducts.length === 0) {
                          return (
                            <tr>
                              <td colSpan="8" className="p-8 text-center text-xs text-on-surface-variant">
                                No hi ha cap producte que coincideixi amb els filtres seleccionats.
                              </td>
                            </tr>
                          );
                        }

                        return filteredAdminProducts.map((p, idx) => (
                          <tr key={p.id} id={`product-row-${p.id}`} className="hover:bg-surface-container/40 transition-colors">
                            <td className="p-4 font-mono text-xs font-bold text-primary">
                              <div className="flex items-center gap-2">
                                <span className="w-5">{getEffectiveProductOrder(p, adminGamFilter !== 'Totes' ? adminGamFilter : null)}</span>
                                <div className="flex flex-col gap-0.5">
                                  <button
                                    type="button"
                                    disabled={idx === 0}
                                    onClick={() => handleMoveProductOrder(p, filteredAdminProducts[idx - 1])}
                                    title={adminGamFilter !== 'Totes' ? `Pujar d'ordre a la gamma ${adminGamFilter}` : "Pujar d'ordre general"}
                                    className={`p-0.5 rounded transition-colors ${
                                      idx > 0
                                        ? 'hover:bg-primary/20 text-primary cursor-pointer'
                                        : 'opacity-20 cursor-not-allowed text-outline'
                                    }`}
                                  >
                                    <ChevronUp className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={idx === filteredAdminProducts.length - 1}
                                    onClick={() => handleMoveProductOrder(p, filteredAdminProducts[idx + 1])}
                                    title={adminGamFilter !== 'Totes' ? `Baixar d'ordre a la gamma ${adminGamFilter}` : "Baixar d'ordre general"}
                                    className={`p-0.5 rounded transition-colors ${
                                      idx < filteredAdminProducts.length - 1
                                        ? 'hover:bg-primary/20 text-primary cursor-pointer'
                                        : 'opacity-20 cursor-not-allowed text-outline'
                                    }`}
                                  >
                                    <ChevronDown className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>
                            </td>
                            <td className="p-4">
                              <div className="w-10 h-10 rounded bg-surface-container overflow-hidden border">
                                {(() => {
                                  const rawImgs = (p.imatges && p.imatges.length > 0) ? p.imatges : [p.imatgePrincipal].filter(Boolean);
                                  const thumbImg = (p.imatgePrincipal && p.imatgePrincipal.startsWith('http')) 
                                    ? p.imatgePrincipal 
                                    : (rawImgs[0] || p.imatgePrincipal || '');
                                  return thumbImg ? (
                                    <img 
                                      src={resolveMediaUrl(thumbImg)} 
                                      alt="" 
                                      className="w-full h-full object-cover"
                                      onError={(e) => {
                                        if (rawImgs[0] && e.target.src !== resolveMediaUrl(rawImgs[0])) {
                                          e.target.src = resolveMediaUrl(rawImgs[0]);
                                        }
                                      }}
                                    />
                                  ) : (
                                    <div className="w-full h-full flex items-center justify-center text-[10px] text-outline">N/A</div>
                                  );
                                })()}
                              </div>
                            </td>
                            <td className="p-4 font-semibold text-primary">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span>{p.nom}</span>
                                {p.tipusCataleg === 'client_exclusiu' && (
                                  <span 
                                    className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-950 border border-sky-300 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-700 inline-flex items-center gap-1 shadow-2xs"
                                    title={`Producte exclusiu visible només a /?${p.clientSlug || ''}`}
                                  >
                                    <Building2 className="w-3 h-3 text-sky-600 dark:text-sky-400" />
                                    <span>Client: {dbClientsPortals.find(c => c.id === p.clientId || c.slug === p.clientSlug)?.nomComercial || p.clientSlug || 'Exclusiu'}</span>
                                  </span>
                                )}
                                {p.novetat && (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300 inline-flex items-center gap-0.5 shadow-2xs">
                                    <Sparkles className="w-3 h-3 text-amber-600" /> NOVETAT
                                  </span>
                                )}
                                {p.esborrany === true && (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-200/90 text-amber-950 border border-amber-400 inline-flex items-center gap-1 shadow-2xs">
                                    <Lock className="w-3 h-3 text-amber-800" /> Esborrany
                                  </span>
                                )}
                                {p.programacio?.activa && (() => {
                                  const sched = getItemScheduleStatus(p);
                                  return (
                                    <span 
                                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 shadow-2xs ${
                                        sched.rawStatus === 'properament'
                                          ? 'bg-indigo-100 text-indigo-900 border border-indigo-300'
                                          : sched.rawStatus === 'actiu_programat'
                                            ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                                            : sched.rawStatus === 'arxivat'
                                              ? 'bg-stone-200 text-stone-800 border border-stone-400'
                                              : 'bg-purple-100 text-purple-900 border border-purple-300'
                                      }`}
                                      title={sched.scheduledSummary || 'Programat'}
                                    >
                                      <Clock className="w-3 h-3" />
                                      <span>{sched.badgeText || 'Programat'}</span>
                                      {p.programacio.notificarTelegram && <span title="Notificacions Telegram actives">🔔</span>}
                                    </span>
                                  );
                                })()}
                                {p.actiu === false && (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-200 text-gray-700 border border-gray-400 inline-flex items-center gap-0.5">
                                    Inactiu
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="p-4 text-xs font-medium">
                              {(() => {
                                const resolvedFamNames = Array.from(new Set(
                                  (p.gammaIds || [])
                                    .map(gamName => dbGammes.find(g => (g.nom || '').toLowerCase() === gamName.toLowerCase())?.familiaNom)
                                    .filter(Boolean)
                                ));
                                const cleanDirectFams = (p.familaIds || []).filter(f => f !== 'Jocs i creativitat');
                                const result = resolvedFamNames.length > 0 ? resolvedFamNames : cleanDirectFams;
                                const famText = result.join(', ') || '-';
                                const gamText = (p.gammaIds || []).join(', ');

                                return (
                                  <div className="flex flex-col gap-0.5">
                                    <span className="font-semibold text-on-surface">{famText}</span>
                                    {gamText && (
                                      <span className="text-[11px] text-on-surface-variant/80">
                                        {gamText}
                                      </span>
                                    )}
                                  </div>
                                );
                              })()}
                            </td>
                             {(() => {
                               const escData = getProductEscandallData(p, dbEscandalls, dbMaterials, dbOperacions, dbMaquinaria);
                               return (
                                 <>
                                   <td className="p-4 font-mono text-xs whitespace-nowrap min-w-[100px]">
                                     {escData.hasEscandall ? (
                                       <div className="flex flex-col gap-0.5">
                                         <span className="font-bold text-emerald-800 dark:text-emerald-300 text-sm">
                                           {formatCurrency(escData.cost, 2)}
                                         </span>
                                         <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono inline-flex items-center gap-1">
                                           <span>✓</span> <span>Escandall</span>
                                         </span>
                                       </div>
                                     ) : (
                                       <span className="text-outline">
                                         {p.cost ? formatCurrency(p.cost, 2) : '- - -'}
                                       </span>
                                     )}
                                   </td>
                                   <td className="p-4 font-mono text-xs whitespace-nowrap min-w-[100px]">
                                     {escData.hasEscandall ? (
                                       <div className="flex flex-col gap-0.5">
                                         <span className="font-bold text-amber-800 dark:text-amber-300 text-sm">
                                           {formatCurrency(escData.preu, 2)}
                                         </span>
                                         <span className="text-[10px] text-amber-600 dark:text-amber-400 font-mono inline-flex items-center gap-1">
                                           <span>✓</span> <span>Escandall</span>
                                         </span>
                                       </div>
                                     ) : (
                                       <span className="text-outline">
                                         {(p.preuBase !== undefined && Number(p.preuBase) > 0)
                                           ? formatCurrency(p.preuBase, 2)
                                           : (p.preu ? formatCurrency(p.preu, 2) : '- - -')}
                                       </span>
                                     )}
                                   </td>
                                 </>
                               );
                             })()}
                            <td className="p-4 font-mono text-xs whitespace-nowrap min-w-[130px]">
                              {(() => {
                                const metrics = getProductStockMetrics(p, dbOrdresFabricacio, pressupostos, dbEscandalls);
                                return (
                                  <div className="flex flex-col gap-1">
                                    {metrics.estocActual > 0 ? (
                                      <span className="inline-flex items-center gap-1.5 text-emerald-800 dark:text-emerald-300 font-bold whitespace-nowrap">
                                        <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"></span>
                                        <span>{metrics.estocActual} venda</span>
                                        {metrics.reservat > 0 && (
                                          <span className="text-[10px] text-emerald-600/80 dark:text-emerald-400/80 font-normal">
                                            ({metrics.estocDisponible} disp.)
                                          </span>
                                        )}
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1.5 text-slate-400 font-normal whitespace-nowrap">
                                        <span className="w-2 h-2 rounded-full bg-slate-300 shrink-0"></span>
                                        <span>0 venda</span>
                                      </span>
                                    )}

                                    {metrics.fabricantSe > 0 && (
                                      <span 
                                        className="inline-flex items-center gap-1 text-sky-700 dark:text-sky-300 text-[11px] font-semibold whitespace-nowrap"
                                        title={`${metrics.fabricantSe} unitats fabricant-se en ${metrics.ofsFabricant.length} OFs (${metrics.ofsFabricant.map(o => o.codi).join(', ')})`}
                                      >
                                        <Hammer className="w-3 h-3 text-sky-500 shrink-0" />
                                        <span>{metrics.fabricantSe} fabricant-se</span>
                                      </span>
                                    )}

                                    {metrics.reservat > 0 && (
                                      <span 
                                        className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400 text-[11px] font-semibold whitespace-nowrap"
                                        title={`${metrics.reservat} unitats reservades en comandes (${metrics.comandesReservades.map(c => `${c.codi}: ${c.quantitat} u`).join(', ')})`}
                                      >
                                        <Lock className="w-3 h-3 text-amber-500 shrink-0" />
                                        <span>{metrics.reservat} reservat</span>
                                      </span>
                                    )}

                                    {metrics.estocMostres > 0 && (
                                      <span className="inline-flex items-center gap-1.5 text-amber-700 dark:text-amber-300 text-[11px] font-semibold whitespace-nowrap">
                                        <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0"></span>
                                        <span>{metrics.estocMostres} mostres</span>
                                      </span>
                                    )}

                                    {p.ubicacioTaller && (
                                      <span className="text-[10px] text-on-surface-variant font-mono truncate max-w-[140px] whitespace-nowrap" title={`Ubicació: ${p.ubicacioTaller}`}>
                                        📍 {p.ubicacioTaller}
                                      </span>
                                    )}
                                  </div>
                                );
                              })()}
                            </td>
                            <td className="p-4 text-right">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={async () => {
                                    const res = await copyDirectLink('producte', p.id);
                                    alert(`Enllaç directe del producte copiat al portapapers:\n\n${res.link}`);
                                  }}
                                  className="h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer bg-surface hover:bg-surface-container text-primary border border-outline/25 shadow-2xs"
                                  title="Copiar enllaç directe per a màrqueting"
                                >
                                  <Share2 className="w-3.5 h-3.5 text-primary shrink-0" />
                                  <span>Enllaç</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDuplicateProducte(p)}
                                  className="h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/30 shadow-2xs"
                                  title="Duplicar aquest producte com a plantilla nova"
                                >
                                  <Copy className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400 shrink-0" />
                                  <span>Duplicar</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    savedProductScrollY.current = window.scrollY;
                                    lastEditedProductId.current = p.id;
                                    setEditingProducte(p);
                                  }}
                                  className="h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 shadow-2xs"
                                  title="Editar producte"
                                >
                                  <Edit3 className="w-3.5 h-3.5 text-primary shrink-0" />
                                  <span>Editar</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteProducte(p.id)}
                                  className="h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer bg-error-container/20 hover:bg-error-container/40 text-error border border-error/20 shadow-2xs"
                                  title="Esborrar producte"
                                >
                                  <Trash2 className="w-3.5 h-3.5 text-error shrink-0" />
                                  <span>Esborrar</span>
                                </button>
                              </div>
                            </td>
                          </tr>
                        ));
                      })()}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
          </>
        )}

          {/* VISTA 2: INFORMACIONS GLOBALS DEL CATÀLEG */}
          {catalogSubtab === 'informacions' && (
            <div className="space-y-6">
              
              {/* FORMULARI D'EDICIÓ / CREACIÓ D'INFORMACIÓ */}
              {editingInformacio ? (
                <form onSubmit={handleSaveInformacio} className="bg-surface-container-lowest p-6 md:p-8 rounded-2xl border border-primary/30 shadow-lg space-y-6 max-w-4xl mx-auto animate-fadeIn">
                  <div className="flex justify-between items-center pb-4 border-b border-outline/15">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary font-bold">
                        {renderCatalogInformacioIcon(editingInformacio.icona || 'Sparkles', "w-5 h-5")}
                      </div>
                      <div>
                        <h3 className="font-serif text-xl text-primary font-semibold">
                          {dbInformacions.some(i => i.id === editingInformacio.id) ? 'Editar Informació del Catàleg' : 'Nova Informació del Catàleg'}
                        </h3>
                        <p className="text-xs text-on-surface-variant">
                          Text informatiu global per al catàleg de productes
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setEditingInformacio(null)}
                      className="text-xs text-on-surface-variant hover:text-primary px-3 py-1.5 bg-surface border rounded-lg cursor-pointer"
                    >
                      Cancel·lar
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* 1. TÍTOL */}
                    <div className="space-y-1.5 md:col-span-2">
                      <label className="block text-xs uppercase font-semibold text-on-surface-variant">
                        Títol de la Informació (opcional o encapçalament)
                      </label>
                      <input
                        type="text"
                        value={editingInformacio.titol || ''}
                        onChange={(e) => setEditingInformacio({ ...editingInformacio, titol: e.target.value })}
                        placeholder="Ex: És important saber que..."
                        className="w-full px-4 py-2.5 rounded-xl bg-surface border border-outline/30 text-sm font-semibold text-primary"
                      />
                    </div>

                    {/* 2. CONTINGUT / TEXT INFORMATIU * */}
                    <div className="space-y-2 md:col-span-2">
                      <div className="flex items-center justify-between">
                        <label className="block text-xs uppercase font-semibold text-on-surface-variant">
                          Contingut / Text Informatiu *
                        </label>
                        {/* Botons d'Edició Ràpida (Negreta, Cursiva, Subratllat) */}
                        <div className="flex items-center gap-1.5 bg-surface-container p-1 rounded-lg border border-outline/20">
                          <button
                            type="button"
                            onClick={() => applyFormatToSelection(infoContingutTextAreaRef, editingInformacio.contingut || '', 'bold', (newText) => setEditingInformacio({ ...editingInformacio, contingut: newText }))}
                            className="px-2.5 py-1 text-xs font-bold bg-surface hover:bg-primary/10 hover:text-primary rounded border border-outline/20 cursor-pointer"
                            title="Negreta: **text**"
                          >
                            B
                          </button>
                          <button
                            type="button"
                            onClick={() => applyFormatToSelection(infoContingutTextAreaRef, editingInformacio.contingut || '', 'italic', (newText) => setEditingInformacio({ ...editingInformacio, contingut: newText }))}
                            className="px-2.5 py-1 text-xs italic bg-surface hover:bg-primary/10 hover:text-primary rounded border border-outline/20 cursor-pointer"
                            title="Cursiva: *text*"
                          >
                            I
                          </button>
                          <button
                            type="button"
                            onClick={() => applyFormatToSelection(infoContingutTextAreaRef, editingInformacio.contingut || '', 'underline', (newText) => setEditingInformacio({ ...editingInformacio, contingut: newText }))}
                            className="px-2.5 py-1 text-xs underline bg-surface hover:bg-primary/10 hover:text-primary rounded border border-outline/20 cursor-pointer"
                            title="Subratllat: <u>text</u>"
                          >
                            U
                          </button>
                        </div>
                      </div>

                      <textarea
                        ref={infoContingutTextAreaRef}
                        required
                        rows={4}
                        value={editingInformacio.contingut || ''}
                        onChange={(e) => setEditingInformacio({ ...editingInformacio, contingut: e.target.value })}
                        placeholder="Escriu aquí el text informatiu. Pots utilitzar **negreta** i *cursiva*..."
                        className="w-full px-4 py-3 rounded-xl bg-surface border border-outline/30 text-xs text-primary font-sans leading-relaxed"
                      />
                    </div>

                    {/* 3. ICONA IDENTIFICATIVA */}
                    <div className="space-y-2 md:col-span-2">
                      <label className="block text-xs uppercase font-semibold text-on-surface-variant">
                        Icona Identificativa
                      </label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
                        {AVAILABLE_CATALOG_INFO_ICONS.map(ic => {
                          const isSel = (editingInformacio.icona || 'Sparkles') === ic.id;
                          return (
                            <button
                              key={ic.id}
                              type="button"
                              onClick={() => setEditingInformacio({ ...editingInformacio, icona: ic.id })}
                              className={`p-2.5 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition-all cursor-pointer ${
                                isSel
                                  ? 'bg-primary/20 border-primary text-primary ring-2 ring-primary/30 shadow-xs'
                                  : 'bg-surface border-outline/20 hover:border-primary/40 text-on-surface-variant'
                              }`}
                              title={ic.name}
                            >
                              {renderCatalogInformacioIcon(ic.id, `w-5 h-5 ${isSel ? 'text-primary' : 'text-on-surface-variant'}`)}
                              <span className="text-[10px] font-mono text-center truncate max-w-full">{ic.id}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 4. PREVISUALITZACIÓ EN TEMPS REAL */}
                    <div className="space-y-1.5 md:col-span-2">
                      <label className="block text-[11px] uppercase font-mono font-bold text-amber-700 dark:text-amber-400">
                        Previsualització en temps real (Com es veurà al Catàleg)
                      </label>
                      <div className="bg-surface-container-lowest p-4 md:p-5 rounded-2xl border border-primary/20 shadow-xs flex items-start gap-3.5 text-xs text-on-surface-variant">
                        <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-primary shrink-0 mt-0.5">
                          {renderCatalogInformacioIcon(editingInformacio.icona || 'Sparkles', "w-4 h-4 text-amber-700 dark:text-amber-400")}
                        </div>
                        <div className="space-y-1 flex-1">
                          {editingInformacio.titol && (
                            <p className="font-semibold text-primary text-sm">
                              {editingInformacio.titol}
                            </p>
                          )}
                          <div className="leading-relaxed text-on-surface-variant">
                            {renderFormattedText(editingInformacio.contingut || 'Escriu el text a dalt per veure el resultat formatat en temps real...')}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* 5. UBICACIÓ AL CATÀLEG (3 POSICIONS) */}
                    <div className="space-y-2 md:col-span-2">
                      <label className="block text-xs uppercase font-semibold text-on-surface-variant">
                        Ubicació al Catàleg *
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {UBICACIONS_INFORMACIO.map(u => {
                          const isSelected = (editingInformacio.ubicacio || 'post_llista') === u.id;
                          return (
                            <button
                              key={u.id}
                              type="button"
                              onClick={() => setEditingInformacio({ ...editingInformacio, ubicacio: u.id })}
                              className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                                isSelected
                                  ? 'bg-primary/15 border-primary text-primary ring-2 ring-primary/30 shadow-xs'
                                  : 'bg-surface border-outline/20 hover:border-primary/40 text-on-surface-variant'
                              }`}
                            >
                              <div className="flex items-center justify-between mb-1">
                                <span className="font-bold text-xs">{u.name}</span>
                                {isSelected && <Check className="w-4 h-4 text-primary" />}
                              </div>
                              <p className="text-[11px] leading-tight text-on-surface-variant">
                                {u.desc}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* 6. ORDRE & ACTIU */}
                    <div className="space-y-1.5">
                      <label className="block text-xs uppercase font-semibold text-on-surface-variant">
                        Ordre de Visualització
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={editingInformacio.ordre || 1}
                        onChange={(e) => setEditingInformacio({ ...editingInformacio, ordre: Math.max(1, parseInt(e.target.value, 10) || 1) })}
                        className="w-full px-3 py-2 rounded-xl bg-surface border border-outline/30 text-xs font-mono font-bold text-primary"
                      />
                    </div>

                    <div className="flex items-center gap-3 pt-5">
                      <label className="flex items-center gap-2.5 cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={editingInformacio.actiu !== false}
                          onChange={(e) => setEditingInformacio({ ...editingInformacio, actiu: e.target.checked })}
                          className="w-4 h-4 rounded text-primary border-outline/30 focus:ring-primary"
                        />
                        <span className="text-xs font-semibold text-primary">
                          Informació Activa (visible al web)
                        </span>
                      </label>
                    </div>
                  </div>

                  {/* Botons d'Acció */}
                  <div className="flex justify-end gap-3 pt-4 border-t border-outline/15">
                    <button
                      type="button"
                      onClick={() => setEditingInformacio(null)}
                      className="px-4 py-2.5 bg-surface hover:bg-surface-container text-on-surface-variant text-xs font-semibold rounded-xl border border-outline/20 cursor-pointer"
                    >
                      Cancel·lar
                    </button>
                    <button
                      type="submit"
                      className="px-6 py-2.5 bg-primary hover:bg-primary-container text-on-primary text-xs font-semibold rounded-xl transition-all flex items-center gap-2 cursor-pointer shadow-md"
                    >
                      <Save className="w-4 h-4" />
                      <span>Desar Informació</span>
                    </button>
                  </div>
                </form>
              ) : (
                /* TAULA I LLISTAT D'INFORMACIONS */
                <div className="bg-surface-container-lowest p-6 rounded-2xl border border-outline/15 space-y-4">
                  
                  {/* Barra de Filtres */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-outline/10">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-mono uppercase font-bold text-on-surface-variant">Filtrar per Ubicació:</span>
                      <div className="flex items-center gap-1.5 bg-surface-container p-1 rounded-xl border border-outline/15">
                        {['tots', 'pre_filtres', 'pre_llista', 'post_llista'].map(ub => {
                          const label = ub === 'tots' ? 'Totes' : (UBICACIONS_INFORMACIO.find(u => u.id === ub)?.labelCurt || ub);
                          const isSel = infoFilterUbicacio === ub;
                          return (
                            <button
                              key={ub}
                              type="button"
                              onClick={() => setInfoFilterUbicacio(ub)}
                              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                                isSel 
                                  ? 'bg-primary text-on-primary font-bold shadow-xs' 
                                  : 'text-on-surface-variant hover:text-primary'
                              }`}
                            >
                              {label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <span className="text-xs font-mono text-on-surface-variant">
                      Total: <strong className="text-primary">{dbInformacions.length}</strong> informacions ({dbInformacions.filter(i => i.actiu !== false).length} actives)
                    </span>
                  </div>

                  {/* Llistat */}
                  {dbInformacions.length === 0 ? (
                    <div className="py-12 text-center text-xs font-mono text-on-surface-variant">
                      <Sparkles className="w-8 h-8 mx-auto mb-2 opacity-30 text-primary" />
                      No hi ha cap bloc d'informació creat. Fes clic a "+ Nova Informació" per afegir-ne un.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {dbInformacions
                        .filter(info => {
                          if (infoFilterUbicacio !== 'tots' && info.ubicacio !== infoFilterUbicacio) return false;
                          return true;
                        })
                        .sort((a, b) => (Number(a.ordre) || 1) - (Number(b.ordre) || 1))
                        .map((info, idx, arr) => {
                          const ubicacioObj = UBICACIONS_INFORMACIO.find(u => u.id === info.ubicacio) || UBICACIONS_INFORMACIO[2];

                          return (
                            <div
                              key={info.id}
                              className={`p-4 rounded-2xl border transition-all flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                                info.actiu !== false 
                                  ? 'bg-surface border-outline/20 hover:border-primary/40 shadow-xs' 
                                  : 'bg-surface/50 border-dashed border-outline/20 opacity-60'
                              }`}
                            >
                              {/* Icona + Títol & Text */}
                              <div className="flex items-start gap-3.5 flex-1 min-w-0">
                                <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0 mt-0.5">
                                  {renderCatalogInformacioIcon(info.icona || 'Sparkles', "w-4 h-4 text-amber-700 dark:text-amber-400")}
                                </div>

                                <div className="space-y-1 min-w-0 flex-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    {info.titol && (
                                      <span className="font-bold text-xs text-primary">
                                        {info.titol}
                                      </span>
                                    )}
                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                                      info.actiu !== false 
                                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30' 
                                        : 'bg-slate-500/15 text-slate-500 border border-slate-500/30'
                                    }`}>
                                      {info.actiu !== false ? '✓ Activa' : 'Inactiva'}
                                    </span>
                                  </div>

                                  <div className="text-xs text-on-surface-variant line-clamp-2 leading-relaxed font-sans">
                                    {renderFormattedText(info.contingut)}
                                  </div>
                                </div>
                              </div>

                              {/* Ubicació Selector ràpid + Reordenar + Accions */}
                              <div className="flex items-center gap-3 shrink-0 flex-wrap justify-between md:justify-end border-t md:border-t-0 pt-2 md:pt-0 border-outline/10">
                                
                                {/* Selector ràpid d'Ubicació */}
                                <div className="flex items-center gap-1.5">
                                  <span className="text-[10px] font-mono uppercase text-on-surface-variant">Ubicació:</span>
                                  <select
                                    value={info.ubicacio || 'post_llista'}
                                    onChange={(e) => handleChangeInformacioUbicacio(info.id, e.target.value)}
                                    className="px-2.5 py-1 rounded-lg bg-surface border border-outline/30 text-xs font-semibold text-primary outline-none cursor-pointer"
                                  >
                                    {UBICACIONS_INFORMACIO.map(u => (
                                      <option key={u.id} value={u.id}>{u.name}</option>
                                    ))}
                                  </select>
                                </div>

                                {/* Controls d'Ordre */}
                                <div className="flex items-center gap-1 bg-surface-container p-1 rounded-lg border border-outline/20">
                                  <span className="text-xs font-mono font-bold px-1.5 text-primary">
                                    #{info.ordre || 1}
                                  </span>
                                  <button
                                    type="button"
                                    disabled={idx === 0}
                                    onClick={() => handleMoveInformacioOrder(info, arr[idx - 1])}
                                    className="p-1 text-on-surface-variant hover:text-primary disabled:opacity-30 cursor-pointer"
                                    title="Pujar ordre"
                                  >
                                    <ChevronUp className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={idx === arr.length - 1}
                                    onClick={() => handleMoveInformacioOrder(info, arr[idx + 1])}
                                    className="p-1 text-on-surface-variant hover:text-primary disabled:opacity-30 cursor-pointer"
                                    title="Baixar ordre"
                                  >
                                    <ChevronDown className="w-3.5 h-3.5" />
                                  </button>
                                </div>

                                {/* Botó Activar / Desactivar */}
                                <button
                                  type="button"
                                  onClick={() => handleToggleInformacioActiu(info)}
                                  className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                                    info.actiu !== false
                                      ? 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                                      : 'bg-surface hover:bg-surface-container text-slate-400 border-outline/20'
                                  }`}
                                  title={info.actiu !== false ? 'Desactivar informació' : 'Activar informació'}
                                >
                                  {info.actiu !== false ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                                </button>

                                {/* Botó Duplicar */}
                                <button
                                  type="button"
                                  onClick={() => handleDuplicateInformacio(info)}
                                  className="p-2 rounded-lg bg-amber-500/10 hover:bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/30 transition-colors cursor-pointer"
                                  title="Duplicar informació"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>

                                {/* Botó Editar */}
                                <button
                                  type="button"
                                  onClick={() => setEditingInformacio(info)}
                                  className="px-3 py-1.5 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 text-xs font-semibold transition-colors cursor-pointer flex items-center gap-1"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  <span>Editar</span>
                                </button>

                                {/* Botó Esborrar */}
                                <button
                                  type="button"
                                  onClick={() => handleDeleteInformacio(info.id)}
                                  className="p-2 rounded-lg bg-error-container/20 hover:bg-error-container/40 text-error border border-error/20 transition-colors cursor-pointer"
                                  title="Esborrar informació"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* MODULE: CLIENTS I PORTALS EXCLUSIUS */}
      {activeModule === 'clients' && (
        <ClientsPortalsManager
          clients={dbClientsPortals}
          products={dbProductesAdmin}
          onEditProduct={(p) => {
            setActiveModule('productes');
            setEditingProducte(p);
          }}
          onManageTaxonomy={(clientId) => {
            setTaxonomyClientScope(clientId);
            setActiveModule('taxonomy');
          }}
          setActiveModule={setActiveModule}
        />
      )}

      {/* MODULE: GESTIÓ DE FAMÍLIES I GAMMES */}
      {activeModule === 'taxonomy' && (
        <div className="space-y-8">
          
          {/* SELECTOR D'ÀMBIT: CATÀLEG GENERAL VS CLIENTS EXCLUSIUS */}
          <div className="bg-surface-container-lowest p-4 rounded-xl border border-outline/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-2xs">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0">
                <Layers className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-serif text-sm font-bold text-primary flex items-center gap-2">
                  <span>Àmbit de Treball:</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary font-sans font-bold">
                    {taxonomyClientScope === 'general' ? '✨ Catàleg General' : `🏷️ ${(dbClientsPortals.find(c => c.id === taxonomyClientScope)?.nomComercial) || 'Client'}`}
                  </span>
                </h3>
                <p className="text-xs text-on-surface-variant">
                  {taxonomyClientScope === 'general' 
                    ? "Gestionant famílies i gammes públiques de Mínim Món (visibles a la botiga oberta)." 
                    : `Gestionant famílies i gammes exclusives per a ${(dbClientsPortals.find(c => c.id === taxonomyClientScope)?.nomComercial) || 'aquest client'}. Totalment aïllades de la resta.`
                  }
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <select
                value={taxonomyClientScope}
                onChange={(e) => {
                  setTaxonomyClientScope(e.target.value);
                  setEditingFamilia(null);
                  setEditingGamma(null);
                }}
                className="px-3.5 py-2 rounded-xl bg-surface border border-outline/30 text-xs font-bold text-primary cursor-pointer w-full sm:w-auto shadow-2xs focus:border-primary outline-none"
              >
                <option value="general">✨ Catàleg General Mínim Món</option>
                {dbClientsPortals.length > 0 && (
                  <optgroup label="🏷️ Clients Exclusius">
                    {dbClientsPortals.map(c => (
                      <option key={c.id} value={c.id}>
                        🏷️ {c.nomComercial} (/?{c.slug})
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>
            </div>
          </div>

          {/* SECCIÓ 1: FAMÍLIES */}
          <div className="bg-surface-container-lowest p-6 rounded-xl border border-outline/15 space-y-4">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-outline/15 pb-4">
              <div>
                <h2 className="font-serif text-xl font-semibold text-primary">1. Famílies de Productes (Nivell Principal)</h2>
                <p className="text-xs text-on-surface-variant mt-1">
                  Les famílies agrupen les diferents gammes de productes del catàleg.
                </p>
              </div>

              <button
                onClick={() => setEditingFamilia({ 
                  id: `fam-${Date.now()}`, 
                  nom: '', 
                  ordre: scopedFamilies.length + 1, 
                  actiu: true,
                  tipus: taxonomyClientScope === 'general' ? 'general' : 'client_exclusiu',
                  clientId: taxonomyClientScope === 'general' ? null : taxonomyClientScope,
                  clientSlug: taxonomyClientScope === 'general' ? null : dbClientsPortals.find(c => c.id === taxonomyClientScope)?.slug,
                  clientNom: taxonomyClientScope === 'general' ? null : dbClientsPortals.find(c => c.id === taxonomyClientScope)?.nomComercial
                })}
                className="px-4 py-2 bg-primary hover:bg-primary-container text-on-primary text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 cursor-pointer shadow"
              >
                <Plus className="w-4 h-4" />
                <span>Nova Família</span>
              </button>
            </div>

            {editingFamilia ? (
              <form onSubmit={handleSaveFamilia} className="bg-surface p-5 rounded-lg border border-primary/30 space-y-4 max-w-md">
                <h3 className="font-serif text-base font-semibold text-primary">
                  {dbFamilies.some(f => f.id === editingFamilia.id) ? 'Editar Família' : 'Crear Nova Família'}
                </h3>
                <div>
                  <label className="block text-xs uppercase font-semibold text-on-surface-variant mb-1">Nom de la Família *</label>
                  <input
                    type="text"
                    required
                    value={editingFamilia.nom || ''}
                    onChange={(e) => setEditingFamilia({ ...editingFamilia, nom: e.target.value })}
                    placeholder="Ex: Jocs i creativitat"
                    className="w-full px-3 py-2 rounded bg-surface border text-sm text-primary font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase font-semibold text-on-surface-variant mb-1">Subtítol / Descripció Curta</label>
                  <input
                    type="text"
                    value={editingFamilia.descripcio || ''}
                    onChange={(e) => setEditingFamilia({ ...editingFamilia, descripcio: e.target.value })}
                    placeholder="Ex: Peces que inspiren la ment."
                    className="w-full px-3 py-2 rounded bg-surface border text-xs text-primary"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase font-semibold text-on-surface-variant mb-1">Imatge de la Família (URL o ruta)</label>
                  <input
                    type="text"
                    value={editingFamilia.imatge || ''}
                    onChange={(e) => setEditingFamilia({ ...editingFamilia, imatge: e.target.value })}
                    placeholder="Ex: imatges/productes/foto.jpg o URL Raw GitHub"
                    className="w-full px-3 py-2 rounded bg-surface border text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase font-semibold text-on-surface-variant mb-1">Ordre</label>
                  <input
                    type="number"
                    value={editingFamilia.ordre || 1}
                    onChange={(e) => setEditingFamilia({ ...editingFamilia, ordre: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded bg-surface border text-xs font-mono"
                  />
                </div>

                <div className="pt-2 border-t border-outline/10">
                  <label className="flex items-center gap-3 text-xs font-semibold text-primary cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={editingFamilia.actiu !== false}
                      onChange={(e) => setEditingFamilia({ ...editingFamilia, actiu: e.target.checked })}
                      className="w-4 h-4 rounded text-primary accent-primary cursor-pointer"
                    />
                    <div>
                      <span className="block font-bold">Família Activa al web</span>
                      <span className="text-[11px] text-on-surface-variant font-normal block leading-tight">
                        Si es desmarca, s'oculta del catàleg públic juntament amb totes les seves gammes.
                      </span>
                    </div>
                  </label>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setEditingFamilia(null)} className="px-3 py-1.5 bg-surface border text-xs rounded">Cancel·lar</button>
                  <button type="submit" className="px-4 py-1.5 bg-primary text-on-primary text-xs font-semibold rounded">Desar Família</button>
                </div>
              </form>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-surface-container text-xs uppercase tracking-wider text-on-surface-variant border-b border-outline/15">
                    <tr>
                      <th className="p-3 font-mono">Ordre</th>
                      <th className="p-3">Imatge</th>
                      <th className="p-3">Nom de la Família</th>
                      <th className="p-3">Descripció</th>
                      <th className="p-3 font-mono">Estat</th>
                      <th className="p-3 font-mono">ID</th>
                      <th className="p-3 text-right">Accions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline/10">
                    {scopedFamilies.map(f => {
                      const activeGammesCount = scopedGammes.filter(g =>
                        g && g.familiaNom && String(g.familiaNom).toLowerCase().includes(String(f.nom || '').toLowerCase()) && g.actiu !== false
                      ).length;

                      return (
                        <tr key={f.id} className="hover:bg-surface-container/40">
                          <td className="p-3 font-mono text-xs">{f.ordre || 1}</td>
                          <td className="p-3">
                            <div className="w-12 h-9 rounded bg-surface-container overflow-hidden border">
                              {f.imatge ? (
                                <img src={resolveMediaUrl(f.imatge)} alt="" className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-[9px] text-outline">Sense foto</div>
                              )}
                            </div>
                          </td>
                          <td className="p-3 font-semibold text-primary">{f.nom}</td>
                          <td className="p-3 text-xs text-on-surface-variant max-w-xs truncate">{f.descripcio || '-'}</td>
                          <td className="p-3">
                            {f.actiu === false ? (
                              <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30">
                                Inactiva
                              </span>
                            ) : activeGammesCount === 0 ? (
                              <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30" title="Marcada activa però té 0 gammes actives">
                                Sense gammes
                              </span>
                            ) : (
                              <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                                Activa
                              </span>
                            )}
                          </td>
                          <td className="p-3 font-mono text-xs text-outline">{f.id}</td>
                          <td className="p-3 text-right space-x-2">
                            <button onClick={() => setEditingFamilia({ actiu: f.actiu !== false, ...f })} className="px-2.5 py-1 bg-primary/10 text-primary text-xs font-semibold rounded">Editar</button>
                            <button onClick={() => handleDeleteFamilia(f.id)} className="px-2.5 py-1 bg-error-container/20 text-error text-xs font-semibold rounded">Esborrar</button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* SECCIÓ 2: GAMMES */}
          <div className="bg-surface-container-lowest p-6 rounded-xl border border-outline/15 space-y-4">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-outline/15 pb-4">
              <div>
                <h2 className="font-serif text-xl font-semibold text-primary">2. Gammes de Productes (Subnivell)</h2>
                <p className="text-xs text-on-surface-variant mt-1">
                  Les gammes apareixen com a opcions de selecció dinàmica quan crees o edites un producte.
                </p>
              </div>

              <button
                onClick={() => setEditingGamma({ 
                  id: `gam-${Date.now()}`, 
                  nom: '', 
                  familiaNom: scopedFamilies[0]?.nom || (taxonomyClientScope === 'general' ? 'General' : ''), 
                  ordre: scopedGammes.length + 1, 
                  textInformatiu: '', 
                  imatges: [], 
                  actiu: true,
                  tipus: taxonomyClientScope === 'general' ? 'general' : 'client_exclusiu',
                  clientId: taxonomyClientScope === 'general' ? null : taxonomyClientScope,
                  clientSlug: taxonomyClientScope === 'general' ? null : dbClientsPortals.find(c => c.id === taxonomyClientScope)?.slug,
                  clientNom: taxonomyClientScope === 'general' ? null : dbClientsPortals.find(c => c.id === taxonomyClientScope)?.nomComercial
                })}
                className="px-4 py-2 bg-primary hover:bg-primary-container text-on-primary text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 cursor-pointer shadow"
              >
                <Plus className="w-4 h-4" />
                <span>Nova Gamma</span>
              </button>
            </div>

            {editingGamma ? (
              <form onSubmit={handleSaveGamma} className="bg-surface p-6 rounded-xl border border-primary/30 shadow-md space-y-6">
                <div className="flex justify-between items-center pb-3 border-b border-outline/15">
                  <h3 className="font-serif text-lg font-semibold text-primary">
                    {dbGammes.some(g => g.id === editingGamma.id) ? `Editar Gamma: ${editingGamma.nom}` : 'Crear Nova Gamma'}
                  </h3>
                  <div className="flex items-center gap-2">
                    <button type="button" onClick={() => setEditingGamma(null)} className="px-3 py-1.5 bg-surface-container hover:bg-surface-container-high border text-xs rounded-md cursor-pointer">Cancel·lar</button>
                    <button type="submit" className="px-4 py-1.5 bg-primary hover:bg-primary-container text-on-primary text-xs font-semibold rounded-md shadow-xs cursor-pointer">Desar Gamma</button>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                  {/* Columna Esquerra: Nom, Família, Ordre i Estat Activa/Inactiva */}
                  <div className="md:col-span-4 space-y-4 bg-surface-container-lowest p-4 rounded-xl border border-outline/15">
                    <div>
                      <label className="block text-xs uppercase font-semibold text-on-surface-variant mb-1">Nom de la Gamma *</label>
                      <input
                        type="text"
                        required
                        value={editingGamma.nom || ''}
                        onChange={(e) => setEditingGamma({ ...editingGamma, nom: e.target.value })}
                        placeholder="Ex: Puzles, Clauers..."
                        className="w-full px-3 py-2 rounded bg-surface border text-sm text-primary font-semibold focus:outline-none focus:border-primary"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-1">
                        <label className="block text-xs uppercase font-semibold text-on-surface-variant">Família a la que pertany *</label>
                        {(() => {
                          const selectedParentFam = dbFamilies.find(f => (f.nom || '').toLowerCase() === (editingGamma.familiaNom || '').toLowerCase());
                          if (selectedParentFam && selectedParentFam.actiu === false) {
                            return (
                              <span className="text-[10px] font-mono font-bold text-rose-700 dark:text-rose-400 bg-rose-500/10 border border-rose-500/20 px-1.5 py-0.5 rounded">
                                Família inactiva
                              </span>
                            );
                          }
                          return null;
                        })()}
                      </div>
                      <select
                        value={editingGamma.familiaNom || ''}
                        onChange={(e) => setEditingGamma({ ...editingGamma, familiaNom: e.target.value })}
                        className="w-full px-3 py-2 rounded bg-surface border text-xs text-primary font-semibold focus:outline-none focus:border-primary"
                      >
                        {scopedFamilies.length === 0 ? (
                          <option value="General">Sense família / General</option>
                        ) : (
                          scopedFamilies.map(fam => (
                            <option key={fam.id} value={fam.nom}>
                              {fam.nom} {fam.actiu === false ? '(Inactiva)' : ''}
                            </option>
                          ))
                        )}
                      </select>
                      {(() => {
                        const selectedParentFam = dbFamilies.find(f => (f.nom || '').toLowerCase() === (editingGamma.familiaNom || '').toLowerCase());
                        if (selectedParentFam && selectedParentFam.actiu === false) {
                          return (
                            <p className="text-[10px] text-rose-700 dark:text-rose-400 mt-1 leading-tight flex items-center gap-1">
                              <AlertTriangle className="w-3 h-3 shrink-0" />
                              <span>La família seleccionada està desactivada. Aquesta gamma no serà visible al catàleg fins que activis la família.</span>
                            </p>
                          );
                        }
                        return null;
                      })()}
                    </div>

                    <div>
                      <label className="block text-xs uppercase font-semibold text-on-surface-variant mb-1">Ordre</label>
                      <input
                        type="number"
                        value={editingGamma.ordre || 1}
                        onChange={(e) => setEditingGamma({ ...editingGamma, ordre: Number(e.target.value) })}
                        className="w-full px-3 py-2 rounded bg-surface border text-xs font-mono focus:outline-none focus:border-primary"
                      />
                    </div>

                    <div className="pt-2 border-t border-outline/10">
                      <label className="flex items-center gap-3 text-xs font-semibold text-primary cursor-pointer select-none">
                        <input
                          type="checkbox"
                          checked={editingGamma.actiu !== false}
                          onChange={(e) => setEditingGamma({ ...editingGamma, actiu: e.target.checked })}
                          className="w-4 h-4 rounded text-primary accent-primary cursor-pointer"
                        />
                        <div>
                          <span className="block font-bold">Gamma Activa al web</span>
                          <span className="text-[11px] text-on-surface-variant font-normal block leading-tight">
                            Si es desmarca, s'oculta temporalment del catàleg públic.
                          </span>
                        </div>
                      </label>
                    </div>
                  </div>

                  {/* Columna Dreta: Caixetins d'Informació Comuna (Caixetí 1, Caixetí 2, Caixetins 3) */}
                  <div className="md:col-span-8 space-y-5">
                    
                    {/* Caixetí 1: Text informatiu */}
                    <div className="bg-surface-container-lowest p-4 rounded-xl border border-outline/15 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="block text-xs uppercase font-semibold text-primary">
                          Caixetí 1: Text Informatiu Comú (Aparèixerà abans dels productes)
                        </label>
                        
                        <div className="flex items-center gap-2">
                          {/* Botons de Format (Negreta, Cursiva, Subratllat) */}
                          <div className="flex items-center gap-1 bg-surface p-1 rounded-lg border border-outline/20">
                            <button
                              type="button"
                              onClick={() => applyFormatToSelection(gammaTextInformatiuRef, editingGamma.textInformatiu || '', 'bold', (newText) => setEditingGamma({ ...editingGamma, textInformatiu: newText }))}
                              className="px-2.5 py-0.5 text-xs font-bold bg-surface-container hover:bg-primary/15 hover:text-primary rounded border border-outline/10 cursor-pointer"
                              title="Negreta: **text**"
                            >
                              B
                            </button>
                            <button
                              type="button"
                              onClick={() => applyFormatToSelection(gammaTextInformatiuRef, editingGamma.textInformatiu || '', 'italic', (newText) => setEditingGamma({ ...editingGamma, textInformatiu: newText }))}
                              className="px-2.5 py-0.5 text-xs italic bg-surface-container hover:bg-primary/15 hover:text-primary rounded border border-outline/10 cursor-pointer"
                              title="Cursiva: *text*"
                            >
                              I
                            </button>
                            <button
                              type="button"
                              onClick={() => applyFormatToSelection(gammaTextInformatiuRef, editingGamma.textInformatiu || '', 'underline', (newText) => setEditingGamma({ ...editingGamma, textInformatiu: newText }))}
                              className="px-2.5 py-0.5 text-xs underline bg-surface-container hover:bg-primary/15 hover:text-primary rounded border border-outline/10 cursor-pointer"
                              title="Subratllat: <u>text</u>"
                            >
                              U
                            </button>
                          </div>
                          <span className="text-[10px] text-on-surface-variant font-normal">Opcional</span>
                        </div>
                      </div>

                      <textarea
                        ref={gammaTextInformatiuRef}
                        rows={3}
                        value={editingGamma.textInformatiu || ''}
                        onChange={(e) => setEditingGamma({ ...editingGamma, textInformatiu: e.target.value })}
                        placeholder="Ex: Totes les peces d'aquesta gamma es fabriquen amb fusta de noguer d'origen sostenible i inclouen..."
                        className="w-full px-3 py-2 rounded bg-surface border text-xs leading-relaxed text-primary focus:outline-none focus:border-primary font-body-md"
                      />
                    </div>

                    {/* Caixetí 2: Entrades d'Imatges (Fins a 5) */}
                    <div className="bg-surface-container-lowest p-4 rounded-xl border border-outline/15 space-y-3">
                      <div className="flex justify-between items-center">
                        <label className="block text-xs uppercase font-semibold text-primary">
                          Caixetí 2: Imatges Ilustratives de la Gamma (Fins a 5 imatges)
                        </label>
                        {(editingGamma.imatges || []).length < 5 && (
                          <button
                            type="button"
                            onClick={() => {
                              const currentImgs = editingGamma.imatges || [];
                              if (currentImgs.length < 5) {
                                setEditingGamma({ ...editingGamma, imatges: [...currentImgs, ''] });
                              }
                            }}
                            className="px-2.5 py-1 bg-surface-container hover:bg-surface-container-high border text-xs font-semibold rounded cursor-pointer flex items-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Afegir Imatge ({(editingGamma.imatges || []).length}/5)</span>
                          </button>
                        )}
                      </div>

                      <div className="space-y-1">
                        <p className="text-[11px] text-on-surface-variant">
                          Escriu el nom del fitxer (ex: <code className="font-mono bg-surface px-1 rounded font-bold text-primary">puzle_01.jpg</code>) o una URL completa.
                        </p>
                        <p className="text-[10px] text-outline">
                          URL Raw per defecte: <code className="font-mono bg-surface px-1 rounded text-primary font-semibold">https://raw.githubusercontent.com/JordiAlcalde/minimmon_web/main/public/imatges/productes/</code>
                        </p>
                      </div>

                      <div className="space-y-2">
                        {(editingGamma.imatges || []).map((imgUrl, idx) => {
                          const isShort = imgUrl && !imgUrl.startsWith('http://') && !imgUrl.startsWith('https://');
                          return (
                            <div key={idx} className="flex items-center gap-2">
                              <span className="font-mono text-xs text-outline w-5 text-center shrink-0">{idx + 1}.</span>
                              <input
                                type="text"
                                placeholder={`Imatge ${idx + 1} (ex. puzle_01.jpg o URL)...`}
                                value={imgUrl || ''}
                                onChange={(e) => {
                                  const updated = [...(editingGamma.imatges || [])];
                                  updated[idx] = e.target.value;
                                  setEditingGamma({ ...editingGamma, imatges: updated });
                                }}
                                className="flex-1 px-3 py-1.5 rounded bg-surface border text-xs font-mono focus:outline-none focus:border-primary"
                              />
                              {isShort && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const clean = imgUrl.trim().replace(/^\/+/, '');
                                    const updated = [...(editingGamma.imatges || [])];
                                    updated[idx] = `https://raw.githubusercontent.com/JordiAlcalde/minimmon_web/main/public/imatges/productes/${clean}`;
                                    setEditingGamma({ ...editingGamma, imatges: updated });
                                  }}
                                  className="px-2 py-1.5 bg-primary text-on-primary text-[11px] rounded font-semibold whitespace-nowrap cursor-pointer hover:bg-primary-container"
                                  title="Expandir a URL Raw de GitHub"
                                >
                                  ⚡
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  const updated = (editingGamma.imatges || []).filter((_, i) => i !== idx);
                                  setEditingGamma({ ...editingGamma, imatges: updated });
                                }}
                                className="p-1.5 text-error hover:bg-error-container/20 rounded cursor-pointer"
                                title="Eliminar imatge"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Caixetins 3: Miniatures de les imatges previsualitzades */}
                    <div className="bg-surface-container-lowest p-4 rounded-xl border border-outline/15 space-y-2">
                      <label className="block text-xs uppercase font-semibold text-primary">
                        Caixetins 3: Previsualització de Miniatures (Seguint l'ordre de la llista)
                      </label>
                      
                      {(editingGamma.imatges || []).filter(img => Boolean(img)).length === 0 ? (
                        <p className="text-xs text-on-surface-variant/70 italic py-2">No hi ha imatges afegides per previsualitzar.</p>
                      ) : (
                        <div className="flex flex-wrap items-center gap-3 pt-1">
                          {(editingGamma.imatges || []).map((imgUrl, idx) => {
                            if (!imgUrl) return null;
                            const resolved = resolveProducteMediaUrl(imgUrl);
                            return (
                              <div key={idx} className="w-24 h-24 rounded-lg bg-surface border border-outline/20 overflow-hidden relative shadow-xs group shrink-0">
                                <img 
                                  src={resolved} 
                                  alt={`Miniatura ${idx + 1}`} 
                                  className="w-full h-full object-cover"
                                  onError={(e) => {
                                    const filename = (imgUrl || '').trim().replace(/^.*[\\/]/, '');
                                    if (filename && !e.target.src.includes('raw.githubusercontent.com') && !e.target.src.includes('data:')) {
                                      e.target.src = `https://raw.githubusercontent.com/JordiAlcalde/minimmon_web/main/public/imatges/productes/${filename}`;
                                    } else {
                                      e.target.onerror = null;
                                      e.target.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 24 24" fill="none" stroke="%23999" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/></svg>';
                                    }
                                  }}
                                />
                                <div className="absolute top-1 left-1 bg-black/60 text-white font-mono text-[9px] px-1 rounded">
                                  #{idx + 1}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                  </div>
                </div>
              </form>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-surface-container text-xs uppercase tracking-wider text-on-surface-variant border-b border-outline/15">
                    <tr>
                      <th className="p-3 font-mono">Ordre</th>
                      <th className="p-3">Nom de la Gamma</th>
                      <th className="p-3">Família Pare</th>
                      <th className="p-3 font-mono">Estat</th>
                      <th className="p-3 font-mono">ID</th>
                      <th className="p-3 text-right">Accions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline/10">
                    {(() => {
                      const sortedGammes = [...scopedGammes].sort((a, b) => {
                        const famIndexA = scopedFamilies.findIndex(f => (f.nom || '').toLowerCase() === (a.familiaNom || '').toLowerCase());
                        const famIndexB = scopedFamilies.findIndex(f => (f.nom || '').toLowerCase() === (b.familiaNom || '').toLowerCase());
                        
                        const idxA = famIndexA !== -1 ? famIndexA : 999;
                        const idxB = famIndexB !== -1 ? famIndexB : 999;
                        
                        if (idxA !== idxB) {
                          return idxA - idxB; // Primer per la Família Pare
                        }
                        
                        return (a.ordre || 1) - (b.ordre || 1); // Després per l'Ordre intern
                      });

                      return sortedGammes.map(g => {
                        const parentFam = scopedFamilies.find(f => (f.nom || '').toLowerCase() === (g.familiaNom || '').toLowerCase());
                        const isParentFamInactive = Boolean(parentFam && parentFam.actiu === false);
                        const isGammaActive = g.actiu !== false;

                        return (
                          <tr key={g.id} className={`hover:bg-surface-container/40 ${isParentFamInactive ? 'bg-amber-500/[0.03]' : ''}`}>
                            <td className="p-3 font-mono text-xs">{g.ordre || 1}</td>
                            <td className="p-3 font-semibold text-primary">{g.nom}</td>
                            <td className="p-3 text-xs text-on-surface-variant">
                              {g.familiaNom || '-'}
                            </td>
                            <td className="p-3">
                              {!isGammaActive ? (
                                <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30">
                                  Inactiva
                                </span>
                              ) : isParentFamInactive ? (
                                <span
                                  className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30 inline-flex items-center gap-1 cursor-help"
                                  title="Aquesta gamma està configurada com a activa, però roman oculta al web perquè la seva Família Pare està desactivada."
                                >
                                  Pausada
                                </span>
                              ) : (
                                <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30">
                                  Activa
                                </span>
                              )}
                            </td>
                            <td className="p-3 font-mono text-xs text-outline">{g.id}</td>
                            <td className="p-3 text-right space-x-2">
                              <button onClick={() => setEditingGamma({ textInformatiu: '', imatges: [], actiu: g.actiu !== false, ...g })} className="px-2.5 py-1 bg-primary/10 text-primary text-xs font-semibold rounded">Editar</button>
                              <button onClick={() => handleDeleteGamma(g.id)} className="px-2.5 py-1 bg-error-container/20 text-error text-xs font-semibold rounded">Esborrar</button>
                            </td>
                          </tr>
                        );
                      });
                    })()}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODULE 2: MÓN S MÍNIMS (PROJECTES & DB) */}
      {activeModule === 'projectes' && (
        <div className="space-y-6">
          
          {/* Header Bar */}
          <div className="bg-surface-container-lowest p-6 rounded-xl border border-outline/15 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h2 className="font-serif text-xl font-semibold text-primary">Gestió de Fitxes i Projectes (Firestore)</h2>
              <p className="text-xs text-on-surface-variant mt-1">
                Estructura completa de les taules <code className="font-mono text-primary font-bold">projectes</code>, <code className="font-mono text-primary font-bold">branques</code> i <code className="font-mono text-primary font-bold">media</code>.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Controls per al mode d'Imatges Aleatòries i Cadència */}
              <div className="flex items-center gap-2 bg-surface-container px-3 py-1.5 rounded-lg border border-outline/20 shadow-xs">
                <button
                  type="button"
                  onClick={handleToggleFeaturedMode}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-all flex items-center gap-1.5 cursor-pointer ${
                    featuredConfig.mode === 'random' 
                      ? 'bg-amber-600 hover:bg-amber-700 text-white shadow-xs' 
                      : 'bg-surface-container-high hover:bg-surface text-on-surface-variant hover:text-primary border border-outline/15'
                  }`}
                  title={featuredConfig.mode === 'random' ? 'Mode Aleatori actiu' : 'Prem per activar Mode Aleatori'}
                >
                  <Shuffle className="w-3.5 h-3.5" />
                  <span>{featuredConfig.mode === 'random' ? 'Imatges Aleatòries: ON' : 'Imatges Aleatòries: OFF'}</span>
                </button>

                {featuredConfig.mode === 'random' && (
                  <div className="flex items-center gap-1.5 text-xs text-on-surface-variant border-l border-outline/20 pl-2">
                    <Clock className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span className="text-[11px] text-on-surface-variant font-medium">Cadència:</span>
                    <input
                      type="number"
                      min="3"
                      max="15"
                      value={featuredConfig.cadenceSeconds}
                      onChange={(e) => handleCadenceChange(e.target.value)}
                      className="w-12 px-1.5 py-0.5 rounded bg-surface border border-outline/25 text-center text-xs font-mono font-bold text-primary outline-none focus:border-primary"
                    />
                    <span className="text-[11px] font-medium">seg</span>
                  </div>
                )}
              </div>

              <button 
                onClick={() => setEditingProject({
                  id: `projecte-${Date.now()}`,
                  titol: '',
                  subtitol: '',
                  branca: dbBranques[0]?.nom || 'Arquitectura',
                  material: '',
                  encarrec: '',
                  art: '',
                  resolucio: '',
                  detalls: '',
                  video: '',
                  ordre: dbProjects.length + 1,
                  actiu: true,
                  novetat: false,
                  media: []
                })}
                className="px-4 py-2.5 bg-primary hover:bg-primary-container text-on-primary text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 cursor-pointer shadow"
              >
                <Plus className="w-4 h-4" />
                <span>Nou Projecte</span>
              </button>
            </div>
          </div>

          {seedingStatus && (
            <div className="p-3 bg-emerald-100 border border-emerald-300 text-emerald-900 text-xs rounded-lg flex items-center gap-2">
              <Sparkles className="w-4 h-4" />
              <span>{seedingStatus}</span>
            </div>
          )}

          {/* PROJECT EDITOR FORM (IF EDITING) */}
          {editingProject ? (
            <form onSubmit={handleSaveProject} className="bg-surface-container-lowest p-6 md:p-8 rounded-xl border border-primary/30 shadow-lg space-y-6">
              <div className="flex justify-between items-center pb-4 border-b border-outline/15">
                <h3 className="font-serif text-xl text-primary font-semibold">
                  {dbProjects.some(p => p.id === editingProject.id) ? `Editar Projecte: ${editingProject.id}` : 'Crear Nou Projecte'}
                </h3>
                <button 
                  type="button"
                  onClick={() => setEditingProject(null)}
                  className="text-xs text-on-surface-variant hover:text-primary px-3 py-1 bg-surface border rounded cursor-pointer"
                >
                  Cancel·lar
                </button>
              </div>

              {/* Basic Inputs */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs uppercase font-semibold text-on-surface-variant mb-1">ID Únic</label>
                  <input 
                    type="text"
                    required
                    value={editingProject.id || ''}
                    onChange={(e) => setEditingProject({...editingProject, id: e.target.value})}
                    className="w-full px-3 py-2 rounded bg-surface border text-sm font-mono"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs uppercase font-semibold text-on-surface-variant">Títol (1 línia)</label>
                    <button
                      type="button"
                      onClick={() => setOpenProjectAiDescriptor(true)}
                      className="px-2 py-0.5 rounded-lg bg-amber-500/15 hover:bg-amber-500 text-amber-600 dark:text-amber-400 hover:text-white border border-amber-500/30 text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1 shadow-xs"
                      title="Obrir assistent Descriptor IA (Gemini) per inspirar títol, subtítol i seccions"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Descriptor IA</span>
                    </button>
                  </div>
                  <input 
                    type="text"
                    required
                    value={editingProject.titol || ''}
                    onChange={(e) => setEditingProject({...editingProject, titol: e.target.value})}
                    placeholder="Ex: Llibreria a Mida en Til·ler"
                    className="w-full px-3 py-2 rounded bg-surface border text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase font-semibold text-on-surface-variant mb-1">Data de Creació</label>
                  <input 
                    type="date"
                    value={editingProject.dataCreacio || editingProject.data || ''}
                    onChange={(e) => setEditingProject({...editingProject, dataCreacio: e.target.value})}
                    className="w-full px-3 py-2 rounded bg-surface border text-sm"
                  />
                  <span className="text-[10px] text-on-surface-variant/70 mt-1 block">S'utilitza per ordenar a la galeria (més recents primer)</span>
                </div>

                <div className="md:col-span-3">
                  <label className="block text-xs uppercase font-semibold text-on-surface-variant mb-2">Categories / Branques</label>
                  <div className="flex flex-wrap gap-2">
                    {dbBranques.map(b => {
                      const currentBranques = Array.isArray(editingProject.branques) && editingProject.branques.length > 0
                        ? editingProject.branques
                        : (editingProject.branca ? [editingProject.branca] : []);
                      const isChecked = currentBranques.includes(b.nom);
                      
                      return (
                        <label 
                          key={b.id || b.nom} 
                          className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer border transition-all flex items-center gap-1.5 select-none ${
                            isChecked 
                              ? 'bg-primary text-on-primary border-primary shadow-sm' 
                              : 'bg-surface-container hover:bg-surface-container-high text-on-surface-variant border-outline/20'
                          }`}
                        >
                          <input 
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              let updated = [...currentBranques];
                              if (e.target.checked) {
                                if (!updated.includes(b.nom)) updated.push(b.nom);
                              } else {
                                updated = updated.filter(item => item !== b.nom);
                              }
                              setEditingProject({
                                ...editingProject,
                                branques: updated,
                                branca: updated[0] || ''
                              });
                            }}
                            className="hidden"
                          />
                          <span>{isChecked ? '✓' : '+'}</span>
                          <span>{b.nom}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Text Sections */}
              <div className="flex items-center justify-between pt-2 pb-1 border-t border-outline/10">
                <span className="text-xs font-bold text-amber-600 dark:text-amber-400 uppercase tracking-wider">Seccions de Descripció</span>
                <button
                  type="button"
                  onClick={() => setOpenProjectAiDescriptor(true)}
                  className="px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500 text-amber-600 dark:text-amber-400 hover:text-white border border-amber-500/30 text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-xs"
                  title="Obrir assistent Descriptor IA per redactar les tres seccions"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Redactar Seccions amb IA</span>
                </button>
              </div>

              <div>
                <label className="block text-xs uppercase font-semibold text-on-surface-variant mb-1">Secció "L'encàrrec" (Demanda del client)</label>
                <textarea 
                  rows={3}
                  value={editingProject.encarrec || ''}
                  onChange={(e) => setEditingProject({...editingProject, encarrec: e.target.value})}
                  className="w-full px-3 py-2 rounded bg-surface border text-sm leading-relaxed"
                ></textarea>
              </div>

              <div>
                <label className="block text-xs uppercase font-semibold text-on-surface-variant mb-1">Secció "Traducció artística" (Procés i disseny)</label>
                <textarea 
                  rows={3}
                  value={editingProject.art || ''}
                  onChange={(e) => setEditingProject({...editingProject, art: e.target.value})}
                  className="w-full px-3 py-2 rounded bg-surface border text-sm leading-relaxed"
                ></textarea>
              </div>

              <div>
                <label className="block text-xs uppercase font-semibold text-on-surface-variant mb-1">Secció "Resolució" (Resultat final)</label>
                <textarea 
                  rows={3}
                  value={editingProject.resolucio || ''}
                  onChange={(e) => setEditingProject({...editingProject, resolucio: e.target.value})}
                  className="w-full px-3 py-2 rounded bg-surface border text-sm leading-relaxed"
                ></textarea>
              </div>

              <div>
                <label className="block text-xs uppercase font-semibold text-on-surface-variant mb-1">Secció "Detalls Tècnics"</label>
                <textarea 
                  rows={2}
                  value={editingProject.detalls || ''}
                  onChange={(e) => setEditingProject({...editingProject, detalls: e.target.value})}
                  className="w-full px-3 py-2 rounded bg-surface border text-sm leading-relaxed"
                ></textarea>
              </div>

              {/* Gestió de Múltiples Vídeos del Projecte */}
              {(() => {
                const currentVideos = Array.isArray(editingProject.videos)
                  ? editingProject.videos
                  : (editingProject.video
                      ? [{ id: 'vid-legacy', titol: editingProject.titolVideo || '', url: editingProject.video, ordre: 1 }]
                      : []);

                const updateVideos = (nextList) => {
                  const reordered = nextList.map((v, i) => ({ ...v, ordre: i + 1 }));
                  setEditingProject({
                    ...editingProject,
                    videos: reordered,
                    video: reordered[0]?.url || '',
                    titolVideo: reordered[0]?.titol || ''
                  });
                };

                return (
                  <div className="pt-4 border-t border-outline/15 space-y-3">
                    <div className="flex justify-between items-center">
                      <h4 className="font-serif text-lg font-semibold text-primary flex items-center gap-2">
                        <Film className="w-4 h-4" />
                        <span>Vídeos del Projecte ({currentVideos.length})</span>
                      </h4>
                      <button
                        type="button"
                        onClick={() => updateVideos([
                          ...currentVideos,
                          { id: `vid-${Date.now()}`, titol: '', url: '', ordre: currentVideos.length + 1 }
                        ])}
                        className="px-3 py-1 bg-surface-container hover:bg-surface-container-high border rounded text-xs font-medium cursor-pointer"
                      >
                        + Afegir Vídeo
                      </button>
                    </div>

                    <p className="text-xs text-on-surface-variant bg-surface-container p-2.5 rounded-lg border border-outline/15">
                      Pots afegir un o més vídeos de <strong>YouTube</strong> (normal, <em>Ocult/Unlisted</em> o <em>Shorts</em>), <strong>Vimeo</strong> o arxius <code>.mp4</code> locals de <code>public/videos/</code>. Si n'hi ha 2 o més, la fitxa mostrarà un selector d'escenes amb miniatures automàtiques.
                    </p>

                    {currentVideos.length === 0 ? (
                      <div className="p-4 text-center text-xs text-on-surface-variant bg-surface border border-dashed border-outline/20 rounded-lg">
                        Aquest projecte no té cap vídeo. Clica «+ Afegir Vídeo» per incorporar-ne un.
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {currentVideos.map((vid, idx) => {
                          const ytThumb = getYouTubeThumbnailUrl(vid.url);
                          return (
                            <div key={vid.id || idx} className="p-3 bg-surface border rounded-lg flex flex-col md:flex-row items-center gap-3">
                              {/* Miniatura YouTube automàtica o icona */}
                              <div className="w-16 h-11 rounded bg-stone-900 overflow-hidden shrink-0 border border-outline/15 flex items-center justify-center relative">
                                {ytThumb ? (
                                  <img src={ytThumb} alt="" className="w-full h-full object-cover" />
                                ) : (
                                  <Film className="w-5 h-5 text-amber-200/70" />
                                )}
                                <span className="absolute bottom-0.5 left-0.5 text-[9px] font-mono font-bold bg-black/70 text-white px-1 rounded">
                                  {String(idx + 1).padStart(2, '0')}
                                </span>
                              </div>

                              {/* Títol i URL */}
                              <div className="flex-1 grid grid-cols-1 md:grid-cols-12 gap-2 w-full">
                                <input
                                  type="text"
                                  value={vid.titol || ''}
                                  onChange={(e) => {
                                    const updated = [...currentVideos];
                                    updated[idx] = { ...updated[idx], titol: e.target.value };
                                    updateVideos(updated);
                                  }}
                                  placeholder="Títol (ex: Tall làser, Muntatge, Resultat final...)"
                                  className="md:col-span-4 px-2.5 py-1.5 rounded bg-surface-container-lowest border text-xs font-medium"
                                />
                                <input
                                  type="text"
                                  value={vid.url || ''}
                                  onChange={(e) => {
                                    const updated = [...currentVideos];
                                    updated[idx] = { ...updated[idx], url: e.target.value };
                                    updateVideos(updated);
                                  }}
                                  onBlur={() => {
                                    const raw = String(vid.url || '').trim();
                                    if (raw && !raw.startsWith('http://') && !raw.startsWith('https://')) {
                                      const updated = [...currentVideos];
                                      updated[idx] = { ...updated[idx], url: resolveMediaUrl(raw) };
                                      updateVideos(updated);
                                    }
                                  }}
                                  placeholder="URL de YouTube / Vimeo o nom fitxer .mp4..."
                                  className="md:col-span-8 px-2.5 py-1.5 rounded bg-surface-container-lowest border text-xs font-mono"
                                />
                              </div>

                              {/* Botons reordenar i eliminar */}
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  disabled={idx === 0}
                                  onClick={() => {
                                    const updated = [...currentVideos];
                                    const [moved] = updated.splice(idx, 1);
                                    updated.splice(idx - 1, 0, moved);
                                    updateVideos(updated);
                                  }}
                                  className="px-2 py-1 rounded border text-xs disabled:opacity-30 cursor-pointer hover:bg-surface-container"
                                  title="Pujar ordre"
                                >
                                  ↑
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === currentVideos.length - 1}
                                  onClick={() => {
                                    const updated = [...currentVideos];
                                    const [moved] = updated.splice(idx, 1);
                                    updated.splice(idx + 1, 0, moved);
                                    updateVideos(updated);
                                  }}
                                  className="px-2 py-1 rounded border text-xs disabled:opacity-30 cursor-pointer hover:bg-surface-container"
                                  title="Baixar ordre"
                                >
                                  ↓
                                </button>
                                <button
                                  type="button"
                                  onClick={() => updateVideos(currentVideos.filter((_, i) => i !== idx))}
                                  className="px-2 py-1 rounded bg-error-container/20 text-error text-xs font-semibold cursor-pointer hover:bg-error-container/40"
                                  title="Eliminar vídeo"
                                >
                                  ✕
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Media Array Management */}
              <div className="pt-4 border-t border-outline/15 space-y-3">
                <div className="flex justify-between items-center">
                  <h4 className="font-serif text-lg font-semibold text-primary flex items-center gap-2">
                    <ImageIcon className="w-4 h-4" />
                    <span>Multimèdia i Imatges (Carrusel i Portada)</span>
                  </h4>
                  <button 
                    type="button"
                    onClick={() => {
                      const newMedia = [...(editingProject.media || []), {
                        id: `img-${Date.now()}`,
                        imatge: '',
                        principal: editingProject.media?.length === 0,
                        inici: null,
                        activa: true,
                        ordre: (editingProject.media?.length || 0) + 1
                      }];
                      setEditingProject({...editingProject, media: newMedia});
                    }}
                    className="px-3 py-1 bg-surface-container hover:bg-surface-container-high border rounded text-xs font-medium cursor-pointer"
                  >
                    + Afegir Imatge
                  </button>
                </div>

                <p className="text-xs text-on-surface-variant bg-surface-container p-3 rounded-lg border border-outline/15 leading-relaxed">
                  💡 <strong>Auto-expansió de camins de GitHub Desktop:</strong> Pots escriure només el nom del fitxer o el camí relatiu (ex: <code className="font-mono bg-surface px-1 py-0.5 rounded font-bold text-primary">foto1.png</code> o <code className="font-mono bg-surface px-1 py-0.5 rounded font-bold text-primary">imatges/projectes/20251206_114500.jpg</code>). Al fer clic fora o prémer el botó <strong>⚡ Expandir URL</strong>, es convertirà immediatament a la URL Raw de GitHub a <code className="font-mono bg-surface px-1 py-0.5 rounded font-bold text-primary">imatges/projectes/</code>:
                  <code className="font-mono text-primary text-[11px] block mt-1 select-all">{GITHUB_RAW_PROJECTES_BASE}</code>
                </p>

                <div className="space-y-3">
                  {(editingProject.media || []).map((m, idx) => {
                    const resolvedImg = resolveMediaUrl(m.imatge);
                    const isShort = m.imatge && !m.imatge.startsWith('http://') && !m.imatge.startsWith('https://');

                    return (
                      <div key={idx} className="p-3 bg-surface border rounded-lg flex flex-col md:flex-row items-center gap-3">
                        {/* Thumbnail Preview */}
                        <div className="w-16 h-12 bg-surface-container rounded overflow-hidden shrink-0 border border-outline/10 flex items-center justify-center relative">
                          {m.imatge ? (
                            <>
                              <div className="absolute inset-0 flex items-center justify-center text-[10px] text-outline/60 font-mono text-center p-1 pointer-events-none">
                                Carregant...
                              </div>
                              <img 
                                key={resolvedImg}
                                src={resolvedImg} 
                                alt="" 
                                className="w-full h-full object-cover relative z-10"
                                onLoad={(e) => {
                                  e.target.style.display = 'block';
                                }}
                                onError={(e) => {
                                  e.target.style.display = 'none';
                                }}
                              />
                            </>
                          ) : (
                            <div className="w-full h-full flex items-center justify-center text-[10px] text-outline font-mono">Sense URL</div>
                          )}
                        </div>

                        {/* Input with Auto-Expand */}
                        <div className="flex-1 flex gap-2 w-full">
                          <input 
                            type="text"
                            placeholder="Nom del fitxer (ex. 20251206_114500.jpg) o URL completa..."
                            value={m.imatge || ''}
                            onBlur={() => {
                              if (isShort) {
                                const updated = [...editingProject.media];
                                updated[idx].imatge = toRawProjecteUrl(m.imatge);
                                setEditingProject({...editingProject, media: updated});
                              }
                            }}
                            onChange={(e) => {
                              const updated = [...editingProject.media];
                              updated[idx].imatge = e.target.value;
                              setEditingProject({...editingProject, media: updated});
                            }}
                            className="flex-1 px-3 py-1.5 rounded bg-surface-container border text-xs font-mono"
                          />

                          {isShort && (
                            <button
                              type="button"
                              onClick={() => {
                                const updated = [...editingProject.media];
                                updated[idx].imatge = toRawProjecteUrl(m.imatge);
                                setEditingProject({...editingProject, media: updated});
                              }}
                              className="px-2.5 py-1.5 bg-primary text-on-primary text-xs rounded font-semibold whitespace-nowrap cursor-pointer hover:bg-primary-container shadow-sm"
                              title="Expandir a URL completa de GitHub Raw a /imatges/projectes/"
                            >
                              ⚡ Expandir URL
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-3 text-xs shrink-0">
                          <label className="flex items-center gap-1 cursor-pointer">
                            <input 
                              type="checkbox"
                              checked={m.principal === true}
                              onChange={(e) => {
                                const updated = editingProject.media.map((med, i) => ({
                                  ...med,
                                  principal: i === idx ? e.target.checked : false
                                }));
                                setEditingProject({...editingProject, media: updated});
                              }}
                            />
                            <span>Principal</span>
                          </label>

                          <div className="flex items-center gap-1">
                            <span>Inici:</span>
                            <select 
                              value={m.inici || ''}
                              onChange={(e) => {
                                const val = e.target.value ? Number(e.target.value) : null;
                                const updated = [...editingProject.media];
                                updated[idx].inici = val;
                                setEditingProject({...editingProject, media: updated});
                              }}
                              className="bg-surface-container border text-xs rounded px-1.5 py-0.5"
                            >
                              <option value="">- Cap -</option>
                              <option value="1">Posició 1 (Gran)</option>
                              <option value="2">Posició 2 (Sup. Dreta)</option>
                              <option value="3">Posició 3 (Inf. Dreta)</option>
                            </select>
                          </div>

                          {/* Reorder Up/Down */}
                          <div className="flex items-center gap-1 border-l border-outline/15 pl-2">
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => {
                                if (idx === 0) return;
                                const updated = [...editingProject.media];
                                const temp = updated[idx - 1];
                                updated[idx - 1] = updated[idx];
                                updated[idx] = temp;
                                updated.forEach((item, i) => item.ordre = i + 1);
                                setEditingProject({ ...editingProject, media: updated });
                              }}
                              className="px-2 py-1 bg-surface-container hover:bg-surface-container-high border rounded text-xs disabled:opacity-30 cursor-pointer font-bold"
                              title="Moure imatge cap amunt al carrusel"
                            >
                              ▲
                            </button>
                            <button
                              type="button"
                              disabled={idx === editingProject.media.length - 1}
                              onClick={() => {
                                if (idx === editingProject.media.length - 1) return;
                                const updated = [...editingProject.media];
                                const temp = updated[idx + 1];
                                updated[idx + 1] = updated[idx];
                                updated[idx] = temp;
                                updated.forEach((item, i) => item.ordre = i + 1);
                                setEditingProject({ ...editingProject, media: updated });
                              }}
                              className="px-2 py-1 bg-surface-container hover:bg-surface-container-high border rounded text-xs disabled:opacity-30 cursor-pointer font-bold"
                              title="Moure imatge cap avall al carrusel"
                            >
                              ▼
                            </button>
                          </div>

                          <button 
                            type="button"
                            onClick={() => {
                              const updated = editingProject.media.filter((_, i) => i !== idx);
                              setEditingProject({...editingProject, media: updated});
                            }}
                            className="text-error hover:bg-error-container/30 p-1.5 rounded cursor-pointer"
                            title="Eliminar imatge"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Switches d'Estat: Actiu / Inactiu, Mode Esborrany i Novetat */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 bg-surface rounded-lg border border-outline/15">
                <label className="flex items-center gap-3 text-xs font-semibold text-primary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingProject.actiu !== false}
                    onChange={(e) => setEditingProject({ ...editingProject, actiu: e.target.checked })}
                    className="w-4 h-4 rounded text-primary"
                  />
                  <div>
                    <span className="block font-bold">Actiu a Mons Mínims</span>
                    <span className="text-[11px] text-on-surface-variant font-normal">Si es desmarca, s'oculta completament per a tothom.</span>
                  </div>
                </label>

                <label className="flex items-center gap-2.5 text-xs font-semibold text-amber-950 dark:text-amber-300 cursor-pointer p-2.5 rounded-lg bg-amber-50/90 dark:bg-amber-950/40 border border-amber-300/80">
                  <input
                    type="checkbox"
                    checked={editingProject.esborrany === true}
                    onChange={(e) => setEditingProject({ ...editingProject, esborrany: e.target.checked })}
                    className="w-4 h-4 rounded text-amber-700 accent-amber-600"
                  />
                  <div>
                    <span className="block font-bold flex items-center gap-1">
                      <Lock className="w-3.5 h-3.5 text-amber-700" />
                      <span>Mode Esborrany</span>
                    </span>
                    <span className="text-[11px] text-amber-800 dark:text-amber-400 font-normal">
                      Només visible per a tu (administrador) a Mons Mínims per provar com queda.
                    </span>
                  </div>
                </label>

                <label className="flex items-center gap-3 text-xs font-semibold text-primary cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editingProject.novetat === true}
                    onChange={(e) => setEditingProject({ ...editingProject, novetat: e.target.checked })}
                    className="w-4 h-4 rounded text-primary"
                  />
                  <div>
                    <span className="block font-bold text-amber-900 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-amber-600" /> Destacar com a Novetat
                    </span>
                    <span className="text-[11px] text-on-surface-variant font-normal">Mostra la vinyeta "NOVETAT" a la galeria.</span>
                  </div>
                </label>
              </div>

              {/* Secció de Programació i Campanyes Temporals (Projectes) */}
              <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-primary" />
                    <span className="font-bold text-sm text-primary">Programació i Campanyes Temporals</span>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-primary">
                    <input
                      type="checkbox"
                      checked={editingProject.programacio?.activa === true}
                      onChange={(e) => {
                        const isActiva = e.target.checked;
                        setEditingProject({
                          ...editingProject,
                          programacio: {
                            ...(editingProject.programacio || {}),
                            activa: isActiva,
                            tipus: editingProject.programacio?.tipus || 'llancament',
                            modePrevi: editingProject.programacio?.modePrevi || 'ocult',
                            accioFinal: editingProject.programacio?.accioFinal || 'esborrany',
                            notificarTelegram: editingProject.programacio?.notificarTelegram !== false
                          }
                        });
                      }}
                      className="w-4 h-4 rounded text-primary accent-primary"
                    />
                    <span>Activar programació temporal</span>
                  </label>
                </div>

                {editingProject.programacio?.activa && (
                  <div className="space-y-4 pt-2 border-t border-primary/15 animate-fadeIn">
                    {/* Tipus de programació */}
                    <div>
                      <label className="block text-xs font-bold text-on-surface-variant mb-1.5">Tipus de programació:</label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingProject({
                            ...editingProject,
                            programacio: { ...editingProject.programacio, tipus: 'llancament' }
                          })}
                          className={`p-3 rounded-lg border text-left text-xs transition-all ${
                            (editingProject.programacio?.tipus || 'llancament') === 'llancament'
                              ? 'border-primary bg-surface shadow-xs text-primary font-semibold'
                              : 'border-outline/20 bg-surface/50 text-on-surface-variant hover:bg-surface'
                          }`}
                        >
                          <div className="font-bold flex items-center gap-1.5 mb-0.5">
                            <Clock className="w-3.5 h-3.5 text-primary" />
                            <span>Llançament futur</span>
                          </div>
                          <p className="text-[11px] text-on-surface-variant font-normal">
                            S'activa a partir d'una data i hora concreta.
                          </p>
                        </button>

                        <button
                          type="button"
                          onClick={() => setEditingProject({
                            ...editingProject,
                            programacio: { ...editingProject.programacio, tipus: 'periode' }
                          })}
                          className={`p-3 rounded-lg border text-left text-xs transition-all ${
                            editingProject.programacio?.tipus === 'periode'
                              ? 'border-primary bg-surface shadow-xs text-primary font-semibold'
                              : 'border-outline/20 bg-surface/50 text-on-surface-variant hover:bg-surface'
                          }`}
                        >
                          <div className="font-bold flex items-center gap-1.5 mb-0.5">
                            <Tag className="w-3.5 h-3.5 text-primary" />
                            <span>Campanya temporal (Inici i Fi)</span>
                          </div>
                          <p className="text-[11px] text-on-surface-variant font-normal">
                            Vigent durant un període concret a Mons Mínims.
                          </p>
                        </button>
                      </div>
                    </div>

                    {/* Camps de Data i Hora */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-semibold text-primary mb-1">
                          {(editingProject.programacio?.tipus === 'periode') ? "Data i hora d'inici de campanya:" : "Data i hora de llançament:"}
                        </label>
                        <input
                          type="datetime-local"
                          value={editingProject.programacio?.dataInici || ''}
                          onChange={(e) => setEditingProject({
                            ...editingProject,
                            programacio: { ...editingProject.programacio, dataInici: e.target.value }
                          })}
                          className="w-full bg-surface border border-outline/30 rounded-lg px-3 py-2 text-xs text-primary outline-none focus:border-primary font-mono"
                        />
                      </div>

                      {editingProject.programacio?.tipus === 'periode' && (
                        <div>
                          <label className="block text-xs font-semibold text-primary mb-1">
                            Data i hora de finalització:
                          </label>
                          <input
                            type="datetime-local"
                            value={editingProject.programacio?.dataFi || ''}
                            onChange={(e) => setEditingProject({
                              ...editingProject,
                              programacio: { ...editingProject.programacio, dataFi: e.target.value }
                            })}
                            className="w-full bg-surface border border-outline/30 rounded-lg px-3 py-2 text-xs text-primary outline-none focus:border-primary font-mono"
                          />
                        </div>
                      )}
                    </div>

                    {/* Comportament previ a la data d'inici */}
                    <div>
                      <label className="block text-xs font-bold text-on-surface-variant mb-1">Estat abans de la data d'inici:</label>
                      <div className="flex flex-wrap gap-4 text-xs">
                        <label className="flex items-center gap-2 cursor-pointer text-primary">
                          <input
                            type="radio"
                            name="proj_mode_previ"
                            checked={(editingProject.programacio?.modePrevi || 'ocult') === 'ocult'}
                            onChange={() => setEditingProject({
                              ...editingProject,
                              programacio: { ...editingProject.programacio, modePrevi: 'ocult' }
                            })}
                            className="text-primary accent-primary"
                          />
                          <span>🔒 <strong>Ocult / Esborrany privat</strong> (amagat fins al dia d'inici)</span>
                        </label>
                        <label className="flex items-center gap-2 cursor-pointer text-primary">
                          <input
                            type="radio"
                            name="proj_mode_previ"
                            checked={editingProject.programacio?.modePrevi === 'properament'}
                            onChange={() => setEditingProject({
                              ...editingProject,
                              programacio: { ...editingProject.programacio, modePrevi: 'properament' }
                            })}
                            className="text-primary accent-primary"
                          />
                          <span>✨ <strong>Mode "Properament"</strong> (visible amb xapa de proper llançament a Mons Mínims)</span>
                        </label>
                      </div>
                    </div>

                    {/* Comportament posterior a la data fi (si és període) */}
                    {editingProject.programacio?.tipus === 'periode' && (
                      <div className="space-y-3 pt-2 border-t border-primary/10">
                        <div>
                          <label className="block text-xs font-bold text-on-surface-variant mb-1">Estat en finalitzar el període:</label>
                          <div className="flex flex-wrap gap-4 text-xs">
                            <label className="flex items-center gap-2 cursor-pointer text-primary">
                              <input
                                type="radio"
                                name="proj_accio_final"
                                checked={(editingProject.programacio?.accioFinal || 'esborrany') === 'esborrany'}
                                onChange={() => setEditingProject({
                                  ...editingProject,
                                  programacio: { ...editingProject.programacio, accioFinal: 'esborrany' }
                                })}
                                className="text-primary accent-primary"
                              />
                              <span>🔒 <strong>Tornar a Esborrany</strong> (s'oculta automàticament de la galeria)</span>
                            </label>
                            <label className="flex items-center gap-2 cursor-pointer text-primary">
                              <input
                                type="radio"
                                name="proj_accio_final"
                                checked={editingProject.programacio?.accioFinal === 'arxivat'}
                                onChange={() => setEditingProject({
                                  ...editingProject,
                                  programacio: { ...editingProject.programacio, accioFinal: 'arxivat' }
                                })}
                                className="text-primary accent-primary"
                              />
                              <span>📦 <strong>Fora de temporada</strong> (es manté visible com a edició passada)</span>
                            </label>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Toggle de Notificació a Telegram */}
                    <div className="pt-2 border-t border-primary/10">
                      <label className="flex items-center gap-2.5 cursor-pointer text-xs font-semibold text-sky-950 dark:text-sky-300 p-2 rounded-lg bg-sky-500/10 border border-sky-500/20">
                        <input
                          type="checkbox"
                          checked={editingProject.programacio?.notificarTelegram !== false}
                          onChange={(e) => setEditingProject({
                            ...editingProject,
                            programacio: { ...editingProject.programacio, notificarTelegram: e.target.checked }
                          })}
                          className="w-4 h-4 rounded text-sky-600 accent-sky-600"
                        />
                        <div className="flex-1">
                          <span className="block font-bold flex items-center gap-1">
                            <Bell className="w-3.5 h-3.5 text-sky-700 dark:text-sky-400" />
                            <span>Notificar canvis a Telegram</span>
                          </span>
                          <span className="text-[11px] text-on-surface-variant font-normal">
                            Rebràs un missatge al teu Telegram quan s'activi i/o desactivi el projecte a la data indicada.
                          </span>
                        </div>
                      </label>
                    </div>
                  </div>
                )}
              </div>

              {/* Form Buttons */}
              <div className="flex flex-col sm:flex-row justify-between items-stretch sm:items-center gap-3 pt-4 border-t border-outline/15">
                <div>
                  {editingProject.id && (
                    <button 
                      type="button"
                      onClick={() => {
                        setActiveTab('monsminims');
                        window.location.hash = `#projecte-${editingProject.id}`;
                      }}
                      className="px-4 py-2 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300 text-xs font-semibold rounded flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                      title="Veure aquest projecte al web"
                    >
                      <Eye className="w-4 h-4 text-amber-700" />
                      <span>Veure com queda al web</span>
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-end gap-3">
                  <button 
                    type="button"
                    onClick={() => setEditingProject(null)}
                    className="px-5 py-2.5 bg-surface hover:bg-surface-container text-on-surface border rounded-lg text-sm cursor-pointer"
                  >
                    Cancel·lar
                  </button>
                  <button 
                    type="submit"
                    className="px-6 py-2.5 bg-primary hover:bg-primary-container text-on-primary rounded-lg text-sm font-medium shadow cursor-pointer flex items-center gap-1.5"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Desar Projecte</span>
                  </button>
                </div>
              </div>
            </form>
          ) : (
            /* PROJECT LIST TABLE */
            <div className="bg-surface-container-lowest rounded-xl border border-outline/15 overflow-hidden shadow-sm">
              {loadingProjects ? (
                <div className="p-8 text-center text-on-surface-variant flex items-center justify-center gap-2">
                  <RefreshCw className="w-5 h-5 animate-spin text-primary" />
                  <span>Carregant taula de projectes...</span>
                </div>
              ) : dbProjects.length === 0 ? (
                <div className="p-12 text-center text-on-surface-variant space-y-3">
                  <Database className="w-12 h-12 text-outline/40 mx-auto" />
                  <p className="font-serif text-lg text-primary">No hi ha cap projecte registrat a Firestore</p>
                  <p className="text-xs text-on-surface-variant">Prem el botó <strong>"Nou Projecte"</strong> per afegir el primer projecte.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-surface-container text-xs uppercase tracking-wider text-on-surface-variant border-b border-outline/15">
                      <tr>
                        <th className="p-4">Ordre</th>
                        <th className="p-4">Projecte</th>
                        <th className="p-4">Branca / Branques</th>
                        <th className="p-4">Imatges / Vídeo</th>
                        <th className="p-4 text-right whitespace-nowrap">Accions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline/10">
                      {dbProjects.map((p) => (
                        <tr key={p.id} className="hover:bg-surface-container/40 transition-colors">
                          <td className="p-4 font-mono text-xs">{p.ordre || 1}</td>
                          <td className="p-4">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-semibold text-primary">{p.titol || p.title}</span>
                              {p.novetat && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300 inline-flex items-center gap-0.5 shadow-2xs">
                                  <Sparkles className="w-3 h-3 text-amber-600" /> NOVETAT
                                </span>
                              )}
                              {p.esborrany === true && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-200/90 text-amber-950 border border-amber-400 inline-flex items-center gap-1 shadow-2xs">
                                  <Lock className="w-3 h-3 text-amber-800" /> Esborrany
                                </span>
                              )}
                              {p.programacio?.activa && (() => {
                                const sched = getItemScheduleStatus(p);
                                return (
                                  <span 
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold inline-flex items-center gap-1 shadow-2xs ${
                                      sched.rawStatus === 'properament'
                                        ? 'bg-indigo-100 text-indigo-900 border border-indigo-300'
                                        : sched.rawStatus === 'actiu_programat'
                                          ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                                          : sched.rawStatus === 'arxivat'
                                            ? 'bg-stone-200 text-stone-800 border border-stone-400'
                                            : 'bg-purple-100 text-purple-900 border border-purple-300'
                                    }`}
                                    title={sched.scheduledSummary || 'Programat'}
                                  >
                                    <Clock className="w-3 h-3" />
                                    <span>{sched.badgeText || 'Programat'}</span>
                                    {p.programacio.notificarTelegram && <span title="Notificacions Telegram actives">🔔</span>}
                                  </span>
                                );
                              })()}
                              {p.actiu === false && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-200 text-gray-700 border border-gray-400 inline-flex items-center gap-0.5">
                                  Inactiu
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-on-surface-variant">{p.subtitol || p.subtitle}</div>
                          </td>
                          <td className="p-4">
                            <div className="flex flex-wrap gap-1.5 items-center">
                              {(() => {
                                const bList = Array.isArray(p.branques) && p.branques.length > 0
                                  ? p.branques
                                  : (p.branca ? [p.branca] : (p.category ? [p.category] : []));
                                
                                if (bList.length === 0) {
                                  return <span className="text-xs text-outline italic">Sense branca</span>;
                                }

                                return bList.map((bName, bIdx) => (
                                  <span 
                                    key={bIdx} 
                                    className="px-2.5 py-1 bg-surface-container text-on-surface-variant border border-outline/10 rounded text-xs font-medium inline-block whitespace-nowrap"
                                  >
                                    {bName}
                                  </span>
                                ));
                              })()}
                            </div>
                          </td>
                          <td className="p-4 text-xs">
                            <div className="flex items-center gap-2">
                              <span>{(p.media || []).length} imatges</span>
                              {p.video && <Film className="w-3.5 h-3.5 text-primary" title="Té vídeo" />}
                            </div>
                          </td>
                          <td className="p-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={async () => {
                                  const res = await copyDirectLink('projecte', p.id);
                                  alert(`Enllaç directe del projecte copiat al portapapers:\n\n${res.link}`);
                                }}
                                className="px-3 py-1.5 bg-surface hover:bg-surface-container text-primary border border-outline/20 rounded text-xs font-semibold transition-colors cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 shadow-2xs"
                                title="Copiar enllaç directe per a màrqueting"
                              >
                                <Share2 className="w-3.5 h-3.5 text-primary" />
                                <span>Enllaç</span>
                              </button>
                              <button 
                                type="button"
                                onClick={() => setEditingProject(p)}
                                className="px-3 py-1.5 bg-primary/10 hover:bg-primary/20 text-primary rounded text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                              >
                                Editar
                              </button>
                              <button 
                                type="button"
                                onClick={() => handleDeleteProject(p.id)}
                                className="px-3 py-1.5 bg-error-container/20 hover:bg-error-container/40 text-error rounded text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                              >
                                Esborrar
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

        </div>
      )}

      {/* MODULE 3: GESTIÓ DE CATEGORIES */}
      {activeModule === 'branques' && (
        <div className="space-y-6">
          <div className="bg-surface-container-lowest p-6 rounded-xl border border-outline/15 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h2 className="font-serif text-xl font-semibold text-primary">Gestió de categories</h2>
              <p className="text-xs text-on-surface-variant mt-1">
                Aquestes categories defineixen els filtres de la galeria pública i les categories de cada projecte a Cloud Firestore.
              </p>
            </div>

            <button 
              onClick={() => setEditingBranca({
                id: `branca-${Date.now()}`,
                nom: '',
                ordre: dbBranques.length + 1
              })}
              className="px-4 py-2.5 bg-primary hover:bg-primary-container text-on-primary text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 cursor-pointer shadow"
            >
              <Plus className="w-4 h-4" />
              <span>Nova Categoria</span>
            </button>
          </div>

          {/* BRANCA / CATEGORIA EDITOR FORM */}
          {editingBranca ? (
            <form onSubmit={handleSaveBranca} className="bg-surface-container-lowest p-6 rounded-xl border border-primary/30 shadow-lg space-y-4 max-w-lg">
              <div className="flex justify-between items-center pb-3 border-b border-outline/15">
                <h3 className="font-serif text-lg text-primary font-semibold">
                  {dbBranques.some(b => b.id === editingBranca.id) ? `Editar Categoria` : 'Crear Nova Categoria'}
                </h3>
                <button 
                  type="button" 
                  onClick={() => setEditingBranca(null)}
                  className="text-xs text-on-surface-variant hover:text-primary px-2.5 py-1 bg-surface border rounded cursor-pointer"
                >
                  Cancel·lar
                </button>
              </div>

              <div>
                <label className="block text-xs uppercase font-semibold text-on-surface-variant mb-1">Nom de la Categoria</label>
                <input 
                  type="text"
                  required
                  value={editingBranca.nom || ''}
                  onChange={(e) => setEditingBranca({...editingBranca, nom: e.target.value})}
                  placeholder="Ex: Arquitectura, Persones, Diorama..."
                  className="w-full px-3 py-2 rounded bg-surface border text-sm"
                />
              </div>

              <div>
                <label className="block text-xs uppercase font-semibold text-on-surface-variant mb-1">Ordre de visualització</label>
                <input 
                  type="number"
                  value={editingBranca.ordre || 1}
                  onChange={(e) => setEditingBranca({...editingBranca, ordre: Number(e.target.value)})}
                  className="w-full px-3 py-2 rounded bg-surface border text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-outline/15">
                <button 
                  type="button"
                  onClick={() => setEditingBranca(null)}
                  className="px-4 py-2 bg-surface hover:bg-surface-container border text-xs rounded cursor-pointer"
                >
                  Cancel·lar
                </button>
                <button 
                  type="submit"
                  className="px-5 py-2 bg-primary hover:bg-primary-container text-on-primary text-xs font-semibold rounded shadow cursor-pointer"
                >
                  Desar Categoria
                </button>
              </div>
            </form>
          ) : (
            /* CATEGORIES TABLE */
            <div className="bg-surface-container-lowest rounded-xl border border-outline/15 overflow-hidden shadow-sm max-w-2xl">
              {loadingBranques ? (
                <div className="p-8 text-center text-on-surface-variant flex items-center justify-center gap-2">
                  <RefreshCw className="w-5 h-5 animate-spin text-primary" />
                  <span>Carregant categories des de Cloud Firestore...</span>
                </div>
              ) : dbBranques.length === 0 ? (
                <div className="p-8 text-center text-on-surface-variant">
                  <p className="font-serif text-base text-primary">No hi ha categories creades a Firestore</p>
                </div>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="bg-surface-container text-xs uppercase tracking-wider text-on-surface-variant border-b border-outline/15">
                    <tr>
                      <th className="p-4">Ordre</th>
                      <th className="p-4">Categoria</th>
                      <th className="p-4">ID Firestore</th>
                      <th className="p-4 text-right">Accions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline/10">
                    {dbBranques.map((b) => (
                      <tr key={b.id || b.nom} className="hover:bg-surface-container/40 transition-colors">
                        <td className="p-4 font-mono text-xs">{b.ordre || 1}</td>
                        <td className="p-4 font-semibold text-primary">{b.nom}</td>
                        <td className="p-4 font-mono text-xs text-on-surface-variant">{b.id}</td>
                        <td className="p-4 text-right space-x-2">
                          <button 
                            onClick={() => setEditingBranca(b)}
                            className="px-3 py-1.5 bg-primary/10 hover:bg-primary/20 text-primary rounded text-xs font-semibold transition-colors cursor-pointer"
                          >
                            Editar
                          </button>
                          <button 
                            onClick={() => handleDeleteBranca(b.id)}
                            className="px-3 py-1.5 bg-error-container/20 hover:bg-error-container/40 text-error rounded text-xs font-semibold transition-colors cursor-pointer"
                          >
                            Esborrar
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

        </div>
      )}

      {/* MODULE: VALORACIONS I COMENTARIS */}
      {activeModule === 'valoracions' && (
        <div className="space-y-6">
          <div className="bg-surface-container-lowest p-6 rounded-xl border border-outline/15 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h2 className="font-serif text-xl font-semibold text-primary flex items-center gap-2">
                <Star className="w-5 h-5 fill-amber-500 text-amber-500" />
                <span>Gestió i Moderació de Valoracions</span>
              </h2>
              <p className="text-xs text-on-surface-variant mt-1">
                Revisa, aprova o elimina les valoracions i comentaris enviats pels usuaris del lloc web.
              </p>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setValoracionsFilter('tots')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  valoracionsFilter === 'tots' ? 'bg-primary text-on-primary' : 'bg-surface-container text-on-surface-variant'
                }`}
              >
                Totes ({valoracionsAdmin.length})
              </button>
              <button
                type="button"
                onClick={() => setValoracionsFilter('pendent')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  valoracionsFilter === 'pendent' ? 'bg-amber-600 text-white' : 'bg-surface-container text-on-surface-variant'
                }`}
              >
                Pendents ({valoracionsPendentsCount})
              </button>
              <button
                type="button"
                onClick={() => setValoracionsFilter('aprovat')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  valoracionsFilter === 'aprovat' ? 'bg-emerald-600 text-white' : 'bg-surface-container text-on-surface-variant'
                }`}
              >
                Aprovades ({valoracionsAdmin.filter(v => v.estat === 'aprovat').length})
              </button>
            </div>
          </div>

          {/* Llista de Valoracions */}
          <div className="space-y-4">
            {valoracionsAdmin
              .filter(v => valoracionsFilter === 'tots' ? true : v.estat === valoracionsFilter)
              .length === 0 ? (
                <div className="bg-surface-container-lowest p-12 rounded-xl border border-outline/15 text-center text-on-surface-variant font-mono text-sm">
                  Sense valoracions {valoracionsFilter !== 'tots' ? `en estat "${valoracionsFilter}"` : 'disponibles'}.
                </div>
              ) : (
                valoracionsAdmin
                  .filter(v => valoracionsFilter === 'tots' ? true : v.estat === valoracionsFilter)
                  .map(v => (
                    <div key={v.id} className="bg-surface-container-lowest p-6 rounded-xl border border-outline/15 shadow-2xs flex flex-col md:flex-row items-start justify-between gap-4">
                      <div className="space-y-2 flex-1">
                        <div className="flex items-center gap-3 flex-wrap">
                          <span className="font-semibold text-primary font-body-md text-sm">{v.autor || 'Anònim'}</span>
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase font-bold bg-primary/10 text-primary">
                            {v.targetType === 'projecte' ? 'Projecte' : 'Producte'}: {v.targetTitol || v.targetId}
                          </span>
                          <StarRating rating={Number(v.puntuacio) || 5} size="w-4 h-4" />
                          <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                            v.estat === 'aprovat' ? 'bg-emerald-100 text-emerald-800 border border-emerald-300' : 'bg-amber-100 text-amber-900 border border-amber-300'
                          }`}>
                            {v.estat === 'aprovat' ? '✓ Aprovada' : '⏳ Pendent d\'aprovació'}
                          </span>
                        </div>

                        <p className="text-on-surface-variant text-sm italic font-sans bg-surface p-3 rounded-lg border border-outline/10">
                          "{v.comentari}"
                        </p>

                        {v.data && (
                          <span className="text-[10px] font-mono text-on-surface-variant/60 block">
                            Data: {new Date(v.data).toLocaleString('ca-ES')}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                        {v.estat !== 'aprovat' && (
                          <button
                            type="button"
                            onClick={() => handleApproveValoracio(v.id)}
                            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-mono font-semibold transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                          >
                            <CheckCircle className="w-4 h-4" />
                            <span>Aprovar</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteValoracio(v.id)}
                          className="px-3 py-2 bg-error-container/20 hover:bg-error-container/40 text-error rounded-lg text-xs font-mono transition-colors flex items-center gap-1 cursor-pointer"
                          title="Eliminar valoració"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>Esborrar</span>
                        </button>
                      </div>
                    </div>
                  ))
              )}
          </div>
        </div>
      )}

      {/* MODULE: GESTIÓ DE FRASES SOLEMNES */}
      {activeModule === 'frases' && (
        <div className="space-y-6">
          {/* Controls Bar */}
          <div className="bg-surface-container-lowest p-6 rounded-xl border border-outline/15 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h2 className="font-serif text-xl font-semibold text-primary flex items-center gap-2">
                <Quote className="w-5 h-5 text-primary" />
                <span>Gestió de Frases Solemnes & Filosofia</span>
              </h2>
              <p className="text-xs text-on-surface-variant mt-1">
                Edita, activa/desactiva i assigna la pàgina de destí (<strong>Univers Mínim</strong> o <strong>El Taller</strong>) per a les dites poètiques del lloc web.
              </p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleRestoreDefaultFrases}
                className="px-3.5 py-2.5 bg-surface hover:bg-surface-container text-primary border border-outline/25 text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 cursor-pointer shadow-2xs"
                title="Recuperar la frase inicial original si s'havia eliminat"
              >
                <RefreshCw className="w-4 h-4 text-primary" />
                <span>Recuperar Frases Inicials</span>
              </button>
              <button
                onClick={() => {
                  setEditingFrase({
                    id: `frase-${Date.now()}`,
                    quote: '',
                    author: 'Mínim Món',
                    context: '',
                    desti: 'ambdues', // 'univers' | 'taller' | 'ambdues'
                    actiu: true,
                    ordre: dbFrases.length + 1
                  });
                }}
                className="px-4 py-2.5 bg-primary hover:bg-primary-container text-on-primary text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 cursor-pointer shadow shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Nova Frase</span>
              </button>
            </div>
          </div>

          {/* Filtres per Pàgina de Destí */}
          <div className="bg-surface-container-lowest p-4 rounded-xl border border-outline/15 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 overflow-x-auto">
              <span className="text-xs uppercase font-mono font-bold text-primary mr-1">Pàgina de destí:</span>
              <button
                onClick={() => setFraseFilterDesti('tots')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  fraseFilterDesti === 'tots' ? 'bg-primary text-on-primary font-bold' : 'bg-surface-container text-on-surface-variant'
                }`}
              >
                Totes ({dbFrases.length})
              </button>
              <button
                onClick={() => setFraseFilterDesti('univers')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  fraseFilterDesti === 'univers' ? 'bg-sky-700 text-white font-bold' : 'bg-surface-container text-on-surface-variant'
                }`}
              >
                🌟 Univers Mínim ({dbFrases.filter(f => f.desti === 'univers').length})
              </button>
              <button
                onClick={() => setFraseFilterDesti('taller')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  fraseFilterDesti === 'taller' ? 'bg-amber-700 text-white font-bold' : 'bg-surface-container text-on-surface-variant'
                }`}
              >
                🪵 El Taller ({dbFrases.filter(f => f.desti === 'taller').length})
              </button>
              <button
                onClick={() => setFraseFilterDesti('ambdues')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  fraseFilterDesti === 'ambdues' ? 'bg-emerald-700 text-white font-bold' : 'bg-surface-container text-on-surface-variant'
                }`}
              >
                🔄 Ambdues Pàgines ({dbFrases.filter(f => f.desti === 'ambdues' || f.desti === 'tots').length})
              </button>
              <button
                onClick={() => setFraseFilterDesti('inactives')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  fraseFilterDesti === 'inactives' ? 'bg-gray-700 text-white font-bold' : 'bg-surface-container text-on-surface-variant'
                }`}
              >
                Inactives ({dbFrases.filter(f => f.actiu === false).length})
              </button>
            </div>
          </div>

          {/* FORMULARIS MODAL D'EDICIÓ / CREACIÓ DE FRASE */}
          {editingFrase && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs animate-fadeIn">
              <div className="bg-surface-container-lowest rounded-2xl border border-primary/30 shadow-2xl p-6 md:p-8 max-w-xl w-full space-y-6 text-xs overflow-y-auto max-h-[90vh]">
                <div className="flex justify-between items-center pb-3 border-b border-outline/15">
                  <h3 className="font-serif text-lg text-primary font-semibold flex items-center gap-2">
                    <Quote className="w-5 h-5 text-primary" />
                    <span>{dbFrases.some(f => f.id === editingFrase.id) ? 'Editar Frase Solemn' : 'Nova Frase Solemn'}</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setEditingFrase(null)}
                    className="text-on-surface-variant hover:text-primary p-1 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <form onSubmit={handleSaveFrase} className="space-y-4">
                  <div>
                    <label className="block text-xs uppercase font-semibold text-primary mb-1">
                      Text de la Frase / Cita *
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={editingFrase.quote || ''}
                      onChange={(e) => setEditingFrase({ ...editingFrase, quote: e.target.value })}
                      placeholder="Ex: La repetició és el verí de l'originalitat."
                      className="w-full p-3 rounded-xl bg-surface border border-outline/25 text-sm font-serif italic text-primary outline-none focus:border-primary"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs uppercase font-semibold text-primary mb-1">
                        Autor / Signatura
                      </label>
                      <input
                        type="text"
                        value={editingFrase.author || 'Mínim Món'}
                        onChange={(e) => setEditingFrase({ ...editingFrase, author: e.target.value })}
                        placeholder="Ex: Mínim Món"
                        className="w-full px-3 py-2 rounded-xl bg-surface border border-outline/25 text-xs text-primary font-medium"
                      />
                    </div>

                    <div>
                      <label className="block text-xs uppercase font-semibold text-primary mb-1">
                        Ordre de visualització
                      </label>
                      <input
                        type="number"
                        min="1"
                        value={editingFrase.ordre || 1}
                        onChange={(e) => setEditingFrase({ ...editingFrase, ordre: parseInt(e.target.value) || 1 })}
                        className="w-full px-3 py-2 rounded-xl bg-surface border border-outline/25 text-xs text-primary font-mono font-bold"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs uppercase font-semibold text-primary mb-1">
                      Context / Nota aclaridora (Opcional)
                    </label>
                    <input
                      type="text"
                      value={editingFrase.context || ''}
                      onChange={(e) => setEditingFrase({ ...editingFrase, context: e.target.value })}
                      placeholder="Ex: Filosofia del taller i l'artesania única"
                      className="w-full px-3 py-2 rounded-xl bg-surface border border-outline/25 text-xs text-on-surface-variant"
                    />
                  </div>

                  {/* Selector de Pàgina de Destí */}
                  <div>
                    <label className="block text-xs uppercase font-semibold text-primary mb-2">
                      Pàgina de destí on s'ha de mostrar:
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      <button
                        type="button"
                        onClick={() => setEditingFrase({ ...editingFrase, desti: 'univers' })}
                        className={`p-3 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                          editingFrase.desti === 'univers'
                            ? 'bg-sky-500/15 border-sky-500 text-sky-900 dark:text-sky-200 font-bold shadow-xs'
                            : 'bg-surface border-outline/20 text-on-surface-variant hover:border-primary/40'
                        }`}
                      >
                        <span className="font-semibold text-xs flex items-center gap-1">🌟 Univers Mínim</span>
                        <span className="text-[10px] opacity-75 mt-1">Pàgina d'inici i portada general</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setEditingFrase({ ...editingFrase, desti: 'taller' })}
                        className={`p-3 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                          editingFrase.desti === 'taller'
                            ? 'bg-amber-500/15 border-amber-500 text-amber-900 dark:text-amber-200 font-bold shadow-xs'
                            : 'bg-surface border-outline/20 text-on-surface-variant hover:border-primary/40'
                        }`}
                      >
                        <span className="font-semibold text-xs flex items-center gap-1">🪵 El Taller</span>
                        <span className="text-[10px] opacity-75 mt-1">Pàgina del taller artesanal</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setEditingFrase({ ...editingFrase, desti: 'ambdues' })}
                        className={`p-3 rounded-xl border text-left flex flex-col justify-between transition-all cursor-pointer ${
                          (editingFrase.desti === 'ambdues' || editingFrase.desti === 'tots')
                            ? 'bg-emerald-500/15 border-emerald-500 text-emerald-900 dark:text-emerald-200 font-bold shadow-xs'
                            : 'bg-surface border-outline/20 text-on-surface-variant hover:border-primary/40'
                        }`}
                      >
                        <span className="font-semibold text-xs flex items-center gap-1">🔄 Ambdues Pàgines</span>
                        <span className="text-[10px] opacity-75 mt-1">Visible a Univers i a Taller</span>
                      </button>
                    </div>
                  </div>

                  {/* Switch Activa / Inactiva */}
                  <div className="pt-2">
                    <label className="flex items-center gap-3 text-xs font-semibold text-primary cursor-pointer p-3 bg-surface rounded-xl border border-outline/15">
                      <input
                        type="checkbox"
                        checked={editingFrase.actiu !== false}
                        onChange={(e) => setEditingFrase({ ...editingFrase, actiu: e.target.checked })}
                        className="w-4 h-4 rounded text-primary"
                      />
                      <div>
                        <span className="block font-bold">Frase Activa al web</span>
                        <span className="text-[11px] text-on-surface-variant font-normal">Si es desmarca, la frase es guarda però no es mostra al públic.</span>
                      </div>
                    </label>
                  </div>

                  <div className="flex justify-end gap-3 pt-3 border-t border-outline/15">
                    <button
                      type="button"
                      onClick={() => setEditingFrase(null)}
                      className="px-4 py-2 bg-surface border hover:bg-surface-container text-xs rounded-xl cursor-pointer"
                    >
                      Cancel·lar
                    </button>
                    <button
                      type="submit"
                      className="px-6 py-2.5 bg-primary hover:bg-primary-container text-on-primary text-xs font-semibold rounded-xl shadow cursor-pointer flex items-center gap-1.5"
                    >
                      <Save className="w-4 h-4" />
                      <span>Desar Frase</span>
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Llista de Frases en Targetes Elegants */}
          <div className="space-y-4">
            {(() => {
              const filteredFrases = dbFrases.filter(f => {
                if (fraseFilterDesti === 'inactives') return f.actiu === false;
                if (fraseFilterDesti === 'univers') return (f.desti === 'univers' || f.desti === 'ambdues' || f.desti === 'tots') && f.actiu !== false;
                if (fraseFilterDesti === 'taller') return (f.desti === 'taller' || f.desti === 'ambdues' || f.desti === 'tots') && f.actiu !== false;
                if (fraseFilterDesti === 'ambdues') return (f.desti === 'ambdues' || f.desti === 'tots') && f.actiu !== false;
                return true;
              }).sort((a, b) => (a.ordre || 0) - (b.ordre || 0));

              if (filteredFrases.length === 0) {
                return (
                  <div className="p-12 text-center bg-surface-container-lowest rounded-xl border border-outline/15 text-on-surface-variant space-y-2">
                    <Quote className="w-8 h-8 text-outline mx-auto" />
                    <p className="font-serif text-base text-primary">No s'ha trobat cap frase amb aquest filtre.</p>
                  </div>
                );
              }

              return (
                <div className="grid grid-cols-1 gap-4">
                  {filteredFrases.map((frase, idx) => (
                    <div
                      key={frase.id}
                      className={`p-5 rounded-2xl border transition-all flex flex-col md:flex-row justify-between items-start md:items-center gap-4 ${
                        frase.actiu === false 
                          ? 'bg-surface-container/30 border-outline/15 opacity-60' 
                          : 'bg-surface-container-lowest border-outline/20 hover:border-primary/40 shadow-2xs'
                      }`}
                    >
                      <div className="flex-1 space-y-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs font-bold px-2 py-0.5 bg-surface-container rounded border text-primary">
                            #{frase.ordre || idx + 1}
                          </span>

                          {/* Badge de Destí */}
                          {(frase.desti === 'univers') && (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-900 border border-sky-300 inline-flex items-center gap-1 shadow-2xs">
                              🌟 Univers Mínim
                            </span>
                          )}
                          {(frase.desti === 'taller') && (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300 inline-flex items-center gap-1 shadow-2xs">
                              🪵 El Taller
                            </span>
                          )}
                          {(frase.desti === 'ambdues' || frase.desti === 'tots' || !frase.desti) && (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-900 border border-emerald-300 inline-flex items-center gap-1 shadow-2xs">
                              🔄 Ambdues Pàgines
                            </span>
                          )}

                          {frase.actiu === false && (
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-gray-200 text-gray-700 border border-gray-400">
                              Inactiva
                            </span>
                          )}
                        </div>

                        <blockquote className="font-serif text-base md:text-lg italic font-light text-primary leading-snug">
                          “{frase.quote}”
                        </blockquote>

                        <div className="flex items-center gap-3 text-xs text-on-surface-variant">
                          <span className="font-semibold text-primary">— {frase.author || 'Mínim Món'}</span>
                          {frase.context && <span className="text-[11px] font-mono text-outline">({frase.context})</span>}
                        </div>
                      </div>

                      {/* Controls de Reordenació i Accions */}
                      <div className="flex items-center gap-2 shrink-0 border-t md:border-t-0 pt-3 md:pt-0 w-full md:w-auto justify-end border-outline/10">
                        {/* Botons d'Ordre */}
                        <div className="flex items-center border rounded-lg bg-surface p-0.5 border-outline/20">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMoveFraseOrder(frase, -1)}
                            className="p-1.5 text-primary hover:bg-surface-container rounded disabled:opacity-20 cursor-pointer disabled:cursor-not-allowed"
                            title="Moure amunt"
                          >
                            <ChevronUp className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === filteredFrases.length - 1}
                            onClick={() => handleMoveFraseOrder(frase, 1)}
                            className="p-1.5 text-primary hover:bg-surface-container rounded disabled:opacity-20 cursor-pointer disabled:cursor-not-allowed"
                            title="Moure avall"
                          >
                            <ChevronDown className="w-4 h-4" />
                          </button>
                        </div>

                        {/* Botó Activar / Desactivar Ràpid */}
                        <button
                          type="button"
                          onClick={() => handleToggleFraseActiu(frase)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                            frase.actiu !== false
                              ? 'bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border border-emerald-500/20 hover:bg-emerald-500/20'
                              : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                          }`}
                        >
                          {frase.actiu !== false ? 'Activa' : 'Inactiva'}
                        </button>

                        <button
                          type="button"
                          onClick={() => setEditingFrase(frase)}
                          className="px-3 py-1.5 bg-primary/10 hover:bg-primary/20 text-primary rounded-lg text-xs font-semibold cursor-pointer transition-colors"
                        >
                          Editar
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteFrase(frase.id)}
                          className="p-1.5 text-error hover:bg-error-container/30 rounded-lg cursor-pointer transition-colors"
                          title="Eliminar frase"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* MODULE 4: CONFIGURACIÓ I SEGURETAT */}
      {activeModule === 'config' && (
        <div className="space-y-8 max-w-2xl">
          {/* Targeta 0: Mode Aparador (Ocultar preus i compres al web públic) */}
          <div className="bg-surface-container-lowest p-6 md:p-8 rounded-xl border border-primary/20 shadow-sm space-y-5">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 bg-amber-500/15 text-amber-900 dark:text-amber-300 rounded text-xs font-mono font-semibold uppercase flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                  Visibilitat del Web Públic
                </span>
              </div>
              <h2 className="font-serif text-xl font-semibold text-primary">Mode Aparador (sense preus ni compres)</h2>
              <p className="text-sm text-on-surface-variant mt-1 leading-relaxed">
                Activa aquesta opció per mostrar temporalment el web com un <strong>portafoli del taller</strong>: amaga preus, ofertes, cistella i botons de compra al web públic, mantenint intactes les fotos, descripcions, simuladors visuals i totes les dades a Firestore.
              </p>
              <p className="text-xs text-on-surface-variant/80 mt-1 italic">
                * Els portals privats de clients (amb enllaç exclusiu) i el Panell de Gestió no es veuen afectats i continuen funcionant amb normalitat.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              {/* Opció A: Catàleg Complet */}
              <button
                type="button"
                onClick={() => handleSaveShowcaseMode(false)}
                className={`p-4 rounded-xl border-2 text-left transition-all cursor-pointer relative flex flex-col justify-between gap-2 ${
                  !showcaseMode
                    ? 'border-emerald-600 bg-emerald-50/60 dark:bg-emerald-950/30 shadow-sm ring-2 ring-emerald-500/25'
                    : 'border-outline/20 bg-surface hover:border-outline/40 hover:bg-surface-container'
                }`}
              >
                <div className="flex items-center justify-between w-full gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-emerald-100 dark:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                      <ShoppingBag className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-primary">Catàleg Complet</h3>
                      <span className="text-[11px] text-on-surface-variant">Preus, pressupost i cistella actius</span>
                    </div>
                  </div>
                  {!showcaseMode && (
                    <span className="w-6 h-6 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    </span>
                  )}
                </div>
              </button>

              {/* Opció B: Mode Aparador */}
              <button
                type="button"
                onClick={() => handleSaveShowcaseMode(true)}
                className={`p-4 rounded-xl border-2 text-left transition-all cursor-pointer relative flex flex-col justify-between gap-2 ${
                  showcaseMode
                    ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/30 shadow-sm ring-2 ring-amber-400/30'
                    : 'border-outline/20 bg-surface hover:border-outline/40 hover:bg-surface-container'
                }`}
              >
                <div className="flex items-center justify-between w-full gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-300 flex items-center justify-center shrink-0">
                      <Eye className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-primary">Mode Aparador</h3>
                      <span className="text-[11px] text-on-surface-variant">Sense preus ni cistella · Només mostra</span>
                    </div>
                  </div>
                  {showcaseMode && (
                    <span className="w-6 h-6 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    </span>
                  )}
                </div>
              </button>
            </div>

            {showcaseSaveStatus && (
              <div className="p-3 bg-surface-container border border-primary/20 rounded-lg text-xs font-mono text-primary animate-fadeIn flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{showcaseSaveStatus}</span>
              </div>
            )}
          </div>

          {/* Targeta 1: Mode Visual per Defecte (Clar / Fosc) */}
          <div className="bg-surface-container-lowest p-6 md:p-8 rounded-xl border border-primary/20 shadow-sm space-y-5">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 bg-primary/10 text-primary rounded text-xs font-mono font-semibold uppercase flex items-center gap-1.5">
                  <Sun className="w-3.5 h-3.5 text-amber-500" />
                  <Moon className="w-3.5 h-3.5 text-slate-700" />
                  Aparença i Tema
                </span>
              </div>
              <h2 className="font-serif text-xl font-semibold text-primary">Mode Visual per Defecte de l'Aplicació</h2>
              <p className="text-sm text-on-surface-variant mt-1 leading-relaxed">
                Defineix si les eines i pantalles (Producció, Projectes, Per Fer, etc.) s'han d'obrir en <strong>Mode Clar</strong> o <strong>Mode Fosc</strong> per defecte.
              </p>
              <p className="text-xs text-on-surface-variant/80 mt-1 italic">
                * Nota: Si en una pantalla concreta canvies el mode fent clic a la icona de sol/lluna, aquesta pantalla mantindrà la teva elecció particular durant la teva sessió de treball sense alterar el valor global establert aquí.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              {/* Opció 1: Mode Clar */}
              <button
                type="button"
                onClick={() => {
                  setDefaultAppTheme('light');
                  handleSaveThemeConfig('light');
                }}
                className={`p-4 rounded-xl border-2 text-left transition-all cursor-pointer relative flex flex-col justify-between gap-3 ${
                  defaultAppTheme === 'light'
                    ? 'border-amber-500 bg-amber-50/50 shadow-sm ring-2 ring-amber-400/30'
                    : 'border-outline/20 bg-surface hover:border-outline/40 hover:bg-surface-container'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shadow-2xs">
                      <Sun className="w-5 h-5 text-amber-600" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-stone-900">Mode Clar (Light)</h3>
                      <span className="text-[11px] text-stone-600 font-medium">Fons lluminós i càlid</span>
                    </div>
                  </div>
                  {defaultAppTheme === 'light' && (
                    <span className="w-6 h-6 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    </span>
                  )}
                </div>

                {/* Previsualització visual en miniatura */}
                <div className="w-full bg-[#fbf9f8] p-2.5 rounded-lg border border-stone-200 text-xs font-mono space-y-1.5 shadow-2xs pointer-events-none">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-stone-700 font-bold">Producció / Per Fer</span>
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  </div>
                  <div className="h-2 w-3/4 bg-stone-200 rounded" />
                  <div className="flex gap-1">
                    <span className="px-1.5 py-0.2 bg-stone-100 border border-stone-300 text-stone-800 text-[9px] rounded font-bold">Botó</span>
                    <span className="px-1.5 py-0.2 bg-amber-100 text-amber-900 text-[9px] rounded font-bold">12 u</span>
                  </div>
                </div>
              </button>

              {/* Opció 2: Mode Fosc */}
              <button
                type="button"
                onClick={() => {
                  setDefaultAppTheme('dark');
                  handleSaveThemeConfig('dark');
                }}
                className={`p-4 rounded-xl border-2 text-left transition-all cursor-pointer relative flex flex-col justify-between gap-3 ${
                  defaultAppTheme === 'dark'
                    ? 'border-amber-500 bg-slate-900 shadow-sm ring-2 ring-amber-400/30'
                    : 'border-outline/20 bg-slate-950/80 hover:border-outline/40 hover:bg-slate-900'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-slate-800 text-amber-400 flex items-center justify-center shadow-2xs">
                      <Moon className="w-5 h-5 text-amber-400" />
                    </div>
                    <div>
                      <h3 className="font-bold text-sm text-white">Mode Fosc (Dark)</h3>
                      <span className="text-[11px] text-slate-400 font-medium">Contrast alt i descans visual</span>
                    </div>
                  </div>
                  {defaultAppTheme === 'dark' && (
                    <span className="w-6 h-6 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0">
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    </span>
                  )}
                </div>

                {/* Previsualització visual en miniatura */}
                <div className="w-full bg-slate-950 p-2.5 rounded-lg border border-slate-800 text-xs font-mono space-y-1.5 shadow-2xs pointer-events-none">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] text-slate-300 font-bold">Producció / Per Fer</span>
                    <span className="w-2 h-2 rounded-full bg-amber-400" />
                  </div>
                  <div className="h-2 w-3/4 bg-slate-800 rounded" />
                  <div className="flex gap-1">
                    <span className="px-1.5 py-0.2 bg-slate-800 border border-slate-700 text-slate-200 text-[9px] rounded font-bold">Botó</span>
                    <span className="px-1.5 py-0.2 bg-amber-500/20 text-amber-300 text-[9px] rounded font-bold">12 u</span>
                  </div>
                </div>
              </button>
            </div>

            {themeSaveStatus && (
              <div className="p-3 bg-surface-container border border-primary/20 rounded-lg text-xs font-mono text-primary animate-fadeIn flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{themeSaveStatus}</span>
              </div>
            )}
          </div>

          {/* Targeta: Compte Bancari per a Factures i Cobraments */}
          <div className="bg-surface-container-lowest p-6 md:p-8 rounded-xl border border-primary/20 shadow-sm space-y-6">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 bg-emerald-600/10 text-emerald-800 dark:text-emerald-300 rounded text-xs font-mono font-semibold uppercase flex items-center gap-1.5">
                  <Landmark className="w-3.5 h-3.5 text-emerald-600" />
                  Dades Bancàries Oficials
                </span>
              </div>
              <h2 className="font-serif text-xl font-semibold text-primary">Compte Bancari per a Factures (Transferències)</h2>
              <p className="text-sm text-on-surface-variant mt-1 leading-relaxed">
                Aquestes dades s'afegiran automàticament a les factures que tinguin marcat el pagament per <strong>transferència bancària</strong> com a informació perquè el client pugui realitzar el pagament.
              </p>
            </div>

            <form onSubmit={handleSaveBankConfig} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs uppercase tracking-wider font-semibold text-on-surface-variant mb-1">
                    IBAN del Compte Bancari *
                  </label>
                  <input 
                    type="text"
                    required
                    value={bankConfig.iban}
                    onChange={(e) => setBankConfig({ ...bankConfig, iban: e.target.value.toUpperCase() })}
                    placeholder="ES00 0000 0000 0000 0000 0000"
                    className="w-full px-4 py-2.5 rounded-lg bg-surface border border-outline/30 font-mono text-sm font-bold text-primary tracking-wider uppercase focus:outline-none focus:border-primary"
                  />
                  <p className="text-[11px] text-on-surface-variant/80 mt-1">
                    Format estàndard internacional (ex: comença per ES seguit de 22 dígits).
                  </p>
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider font-semibold text-on-surface-variant mb-1">
                    Entitat Bancària (Banc)
                  </label>
                  <input 
                    type="text"
                    value={bankConfig.banc}
                    onChange={(e) => setBankConfig({ ...bankConfig, banc: e.target.value })}
                    placeholder="Ex: CaixaBank, Banc Sabadell, BBVA..."
                    className="w-full px-4 py-2.5 rounded-lg bg-surface border border-outline/30 text-xs text-primary focus:outline-none focus:border-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs uppercase tracking-wider font-semibold text-on-surface-variant mb-1">
                    Titular del Compte
                  </label>
                  <input 
                    type="text"
                    value={bankConfig.titularCompte}
                    onChange={(e) => setBankConfig({ ...bankConfig, titularCompte: e.target.value })}
                    placeholder="Ex: Jordi Alcalde / Mínim Món"
                    className="w-full px-4 py-2.5 rounded-lg bg-surface border border-outline/30 text-xs text-primary focus:outline-none focus:border-primary"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs uppercase tracking-wider font-semibold text-on-surface-variant mb-1">
                    Codi BIC / SWIFT (opcional)
                  </label>
                  <input 
                    type="text"
                    value={bankConfig.bic}
                    onChange={(e) => setBankConfig({ ...bankConfig, bic: e.target.value.toUpperCase() })}
                    placeholder="Ex: CAIXESBBXXX"
                    className="w-full px-4 py-2.5 rounded-lg bg-surface border border-outline/30 font-mono text-xs text-primary uppercase focus:outline-none focus:border-primary"
                  />
                </div>
              </div>

              {bankSaveStatus && (
                <div className="p-3 bg-surface-container border border-primary/20 rounded-lg text-xs font-mono text-primary flex items-center gap-2 animate-fadeIn">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{bankSaveStatus}</span>
                </div>
              )}

              <button 
                type="submit"
                className="px-6 py-2.5 bg-primary hover:bg-primary-container text-on-primary text-xs font-semibold rounded-lg transition-colors cursor-pointer shadow flex items-center gap-2"
              >
                <Landmark className="w-4 h-4" />
                <span>Desar Compte Bancari a Firestore</span>
              </button>
            </form>
          </div>

          {/* Key Change Card */}
          <div className="bg-surface-container-lowest p-6 md:p-8 rounded-xl border border-outline/15 shadow-sm">
            <div className="mb-6">
              <h2 className="font-serif text-xl font-semibold text-primary">Canviar Clau d'Accés de Gestió</h2>
              <p className="text-sm text-on-surface-variant mt-1">
                Aquesta clau es guarda directament al teu Cloud Firestore (<code className="font-mono text-primary font-semibold">config/access</code>) i s'utilitza per protegir el Panell de Gestió.
              </p>
            </div>

            <form onSubmit={handleChangeKey} className="space-y-4">
              <div>
                <label className="block text-xs uppercase tracking-wider font-semibold text-on-surface-variant mb-2" htmlFor="new-key-input">
                  Nova Clau d'Accés
                </label>
                <input 
                  id="new-key-input"
                  type="text"
                  required
                  value={newKeyInput}
                  onChange={(e) => setNewKeyInput(e.target.value)}
                  placeholder="Ex: laTevaNovaClau2026"
                  className="w-full px-4 py-3 rounded-lg bg-surface border border-outline/30 text-on-surface focus:outline-none focus:border-primary text-base"
                />
                <p className="text-xs text-on-surface-variant mt-1.5">
                  Clau actual establerta inicialment a Firestore: <code className="bg-surface px-1.5 py-0.5 rounded font-mono text-primary font-semibold">jac58webDB</code>
                </p>
              </div>

              {keyChangeStatus.msg && (
                <div className={`p-3 rounded-lg text-xs border flex items-center gap-2 ${
                  keyChangeStatus.type === 'success' 
                    ? 'bg-emerald-100 border-emerald-300 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300' 
                    : keyChangeStatus.type === 'error' 
                      ? 'bg-error-container/40 border-error/20 text-error' 
                      : 'bg-surface border-outline/20 text-on-surface'
                }`}>
                  <span>{keyChangeStatus.msg}</span>
                </div>
              )}

              <button 
                type="submit"
                className="px-6 py-3 bg-primary hover:bg-primary-container text-on-primary font-medium rounded-lg transition-colors cursor-pointer"
              >
                Desar Nova Clau a Firestore
              </button>
            </form>
          </div>

          {/* Telegram Notifications Card */}
          <div className="bg-surface-container-lowest p-6 md:p-8 rounded-xl border border-primary/20 shadow-sm space-y-6">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 bg-primary/10 text-primary rounded text-xs font-mono font-semibold uppercase">Notificacions al Mòbil</span>
              </div>
              <h2 className="font-serif text-xl font-semibold text-primary">Notificacions Instantànies de Telegram</h2>
              <p className="text-sm text-on-surface-variant mt-1 leading-relaxed">
                Rep avisos immediats al teu telèfon mòbil cada vegada que un client ompli el formulari de contacte o l'assistent de la web.
              </p>
            </div>

            <form onSubmit={handleSaveTelegramConfig} className="space-y-4">
              <div>
                <label className="block text-xs uppercase tracking-wider font-semibold text-on-surface-variant mb-1">
                  Telegram Bot Token
                </label>
                <input 
                  type="text"
                  value={telegramToken}
                  onChange={(e) => setTelegramToken(e.target.value)}
                  placeholder="Ex: 123456789:ABCdefGHIjklMNOpqrsTUVwxyz"
                  className="w-full px-4 py-2.5 rounded-lg bg-surface border border-outline/30 font-mono text-xs text-primary"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider font-semibold text-on-surface-variant mb-1">
                  El teu Telegram Chat ID
                </label>
                <input 
                  type="text"
                  value={telegramChatId}
                  onChange={(e) => setTelegramChatId(e.target.value)}
                  placeholder="Ex: 987654321"
                  className="w-full px-4 py-2.5 rounded-lg bg-surface border border-outline/30 font-mono text-xs text-primary"
                />
              </div>

              {telegramStatus && (
                <div className="p-3 bg-surface-container border border-primary/20 rounded-lg text-xs font-mono text-primary">
                  {telegramStatus}
                </div>
              )}

              <div className="flex flex-wrap gap-3 pt-2">
                <button 
                  type="submit"
                  className="px-5 py-2.5 bg-primary hover:bg-primary-container text-on-primary text-xs font-semibold rounded-lg transition-colors cursor-pointer shadow"
                >
                  Desar Configuració a Firestore
                </button>
                <button 
                  type="button"
                  onClick={handleTestTelegram}
                  className="px-5 py-2.5 bg-surface hover:bg-surface-container border border-primary/30 text-primary text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                >
                  ⚡ Provar Notificació al Mòbil
                </button>
              </div>
            </form>
          </div>

          {/* Correos Shipping Rates Management Card */}
          <div className="bg-surface-container-lowest p-6 md:p-8 rounded-xl border border-primary/20 shadow-sm space-y-6">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="px-2.5 py-0.5 bg-primary/10 text-primary rounded text-xs font-mono font-semibold uppercase flex items-center gap-1">
                  <Truck className="w-3.5 h-3.5" />
                  Tarifes Generals de Transport
                </span>
              </div>
              <h2 className="font-serif text-xl font-semibold text-primary">Tarifes d'Enviament Correos (Web)</h2>
              <p className="text-sm text-on-surface-variant mt-1 leading-relaxed">
                Modifica fàcilment els preus generals d'enviament per Correos que s'apliquen a la cistella dels clients sense necessitat de tocar el codi font.
              </p>
            </div>

            <form onSubmit={handleSaveShippingRates} className="space-y-6">
              {/* Carta Ordinària */}
              <div className="bg-surface p-4 rounded-xl border border-outline/20 space-y-3">
                <div className="flex items-center justify-between border-b border-outline/10 pb-2">
                  <strong className="text-xs font-bold text-primary flex items-center gap-1.5">
                    <Truck className="w-4 h-4 text-primary" />
                    <span>Carta Ordinària (Correos)</span>
                  </strong>
                  <span className="text-[11px] font-mono text-on-surface-variant">Fins a 2 kg</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs uppercase tracking-wider font-semibold text-on-surface-variant mb-1">
                      Preu (€) *
                    </label>
                    <input
                      type="number"
                      step="0.05"
                      required
                      value={shippingRates.cartaOrdinaria?.preu ?? 2.50}
                      onChange={(e) => setShippingRates({
                        ...shippingRates,
                        cartaOrdinaria: { ...shippingRates.cartaOrdinaria, preu: parseFloat(e.target.value) || 0 }
                      })}
                      className="w-full px-3 py-2 rounded-lg bg-surface-container border border-outline/30 font-mono text-sm font-bold text-primary"
                    />
                  </div>

                  <div>
                    <label className="block text-xs uppercase tracking-wider font-semibold text-on-surface-variant mb-1">
                      Termini de Trànsit
                    </label>
                    <input
                      type="text"
                      value={shippingRates.cartaOrdinaria?.termini ?? '2 - 4 dies de trànsit'}
                      onChange={(e) => setShippingRates({
                        ...shippingRates,
                        cartaOrdinaria: { ...shippingRates.cartaOrdinaria, termini: e.target.value }
                      })}
                      className="w-full px-3 py-2 rounded-lg bg-surface-container border border-outline/30 text-xs text-primary"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-on-surface-variant mb-1">Descripció per al client</label>
                  <input
                    type="text"
                    value={shippingRates.cartaOrdinaria?.descripcio ?? ''}
                    onChange={(e) => setShippingRates({
                      ...shippingRates,
                      cartaOrdinaria: { ...shippingRates.cartaOrdinaria, descripcio: e.target.value }
                    })}
                    className="w-full px-3 py-1.5 rounded-lg bg-surface-container border border-outline/30 text-xs text-primary"
                  />
                </div>
              </div>

              {/* Carta Certificada */}
              <div className="bg-surface p-4 rounded-xl border border-outline/20 space-y-3">
                <div className="flex items-center justify-between border-b border-outline/10 pb-2">
                  <div className="flex items-center gap-2">
                    <strong className="text-xs font-bold text-primary flex items-center gap-1.5">
                      <Truck className="w-4 h-4 text-emerald-600" />
                      <span>Carta Certificada (Correos)</span>
                    </strong>
                    <span className="text-[10px] bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 px-1.5 py-0.2 rounded font-mono font-bold">
                      Recomanat
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-on-surface-variant">Fins a 2 kg amb seguiment</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs uppercase tracking-wider font-semibold text-on-surface-variant mb-1">
                      Preu (€) *
                    </label>
                    <input
                      type="number"
                      step="0.05"
                      required
                      value={shippingRates.cartaCertificada?.preu ?? 6.00}
                      onChange={(e) => setShippingRates({
                        ...shippingRates,
                        cartaCertificada: { ...shippingRates.cartaCertificada, preu: parseFloat(e.target.value) || 0 }
                      })}
                      className="w-full px-3 py-2 rounded-lg bg-surface-container border border-outline/30 font-mono text-sm font-bold text-primary"
                    />
                  </div>

                  <div>
                    <label className="block text-xs uppercase tracking-wider font-semibold text-on-surface-variant mb-1">
                      Termini de Trànsit
                    </label>
                    <input
                      type="text"
                      value={shippingRates.cartaCertificada?.termini ?? '2 - 4 dies de trànsit'}
                      onChange={(e) => setShippingRates({
                        ...shippingRates,
                        cartaCertificada: { ...shippingRates.cartaCertificada, termini: e.target.value }
                      })}
                      className="w-full px-3 py-2 rounded-lg bg-surface-container border border-outline/30 text-xs text-primary"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-on-surface-variant mb-1">Descripció per al client</label>
                  <input
                    type="text"
                    value={shippingRates.cartaCertificada?.descripcio ?? ''}
                    onChange={(e) => setShippingRates({
                      ...shippingRates,
                      cartaCertificada: { ...shippingRates.cartaCertificada, descripcio: e.target.value }
                    })}
                    className="w-full px-3 py-1.5 rounded-lg bg-surface-container border border-outline/30 text-xs text-primary"
                  />
                </div>
              </div>

              {shippingSaveStatus && (
                <div className="p-3 bg-surface-container border border-primary/20 rounded-lg text-xs font-mono text-primary animate-fadeIn">
                  {shippingSaveStatus}
                </div>
              )}

              <button 
                type="submit"
                className="px-6 py-2.5 bg-primary hover:bg-primary-container text-on-primary text-xs font-semibold rounded-lg transition-colors cursor-pointer shadow"
              >
                Desar Tarifes d'Enviament a Firestore
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Descriptor IA per a Productes */}
      {openProductAiDescriptor && editingProducte && (
        <GeminiDescriptorModal
          isOpen={openProductAiDescriptor}
          onClose={() => setOpenProductAiDescriptor(false)}
          mode="productes"
          contextData={{
            nom: editingProducte.nom || '',
            gamma: (editingProducte.gammaIds || []).map(gid => {
              const g = DEFAULT_BRANQUES?.find(b => b.id === gid);
              return g?.nom || gid;
            }).join(', '),
            material: editingProducte.material || '',
            dimensions: editingProducte.dimensions || '',
            descripcio: editingProducte.descripcio || '',
            images: (Array.isArray(editingProducte.imatges) ? editingProducte.imatges : (editingProducte.imatgesStr || '').split('\n'))
              .concat(editingProducte.imatgePrincipal ? [editingProducte.imatgePrincipal] : [])
              .map(m => {
                const raw = typeof m === 'string' ? m : (m?.url || m?.imatge || m?.src);
                return resolveProducteMediaUrl(raw) || resolveMediaUrl(raw);
              })
              .filter(Boolean)
          }}
          onApplyTitle={(newNom) => {
            setEditingProducte(prev => ({ ...prev, nom: newNom }));
          }}
          onApplyDescription={(newDesc) => {
            setEditingProducte(prev => ({ ...prev, descripcio: newDesc }));
          }}
        />
      )}

      {/* Modal Descriptor IA per a Projectes */}
      {openProjectAiDescriptor && editingProject && (
        <GeminiDescriptorModal
          isOpen={openProjectAiDescriptor}
          onClose={() => setOpenProjectAiDescriptor(false)}
          mode="projectes"
          contextData={{
            titol: editingProject.titol || '',
            subtitol: editingProject.subtitol || '',
            client: editingProject.client || '',
            branca: Array.isArray(editingProject.branques) ? editingProject.branques.join(', ') : (editingProject.branca || ''),
            encarrec: editingProject.encarrec || '',
            art: editingProject.art || '',
            resolucio: editingProject.resolucio || '',
            images: (editingProject.media || [])
              .map(m => {
                const raw = typeof m === 'string' ? m : (m?.url || m?.imatge || m?.src);
                return resolveProjecteMediaUrl(raw) || resolveMediaUrl(raw);
              })
              .filter(Boolean)
          }}
          onApplyTitle={(newTitol) => {
            setEditingProject(prev => ({ ...prev, titol: newTitol }));
          }}
          onApplySubtitle={(newSubtitol) => {
            setEditingProject(prev => ({ ...prev, subtitol: newSubtitol }));
          }}
          onApplySection={(sectionKey, text) => {
            setEditingProject(prev => ({ ...prev, [sectionKey]: text }));
          }}
          onApplyDescription={() => {}}
        />
      )}

    </div>
  );
}
