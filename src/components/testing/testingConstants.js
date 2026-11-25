// Constants i helpers per a l'aplicació Testing (Laboratori de Proves i R+D del Taller)

export const TESTING_AREES_DEFAULT = [
  'Làser (Tall i Gravat)',
  'Impressió 3D',
  'Disseny i Grafisme',
  'Acabats i Vernissos',
  'Manipulació i Muntatge',
  'Materials i Proveïdors',
  'Altres'
];

export const TESTING_ESTATS = [
  { id: 'planificada', label: 'Planificada', colorLight: 'bg-slate-100 text-slate-700 border-slate-300', colorDark: 'bg-slate-800 text-slate-300 border-slate-600' },
  { id: 'en_curs', label: 'En curs', colorLight: 'bg-amber-100 text-amber-900 border-amber-300', colorDark: 'bg-amber-900/40 text-amber-300 border-amber-700/60' },
  { id: 'observacio', label: 'En observació', colorLight: 'bg-sky-100 text-sky-900 border-sky-300', colorDark: 'bg-sky-900/40 text-sky-300 border-sky-700/60' },
  { id: 'conclosa', label: 'Conclosa', colorLight: 'bg-emerald-100 text-emerald-900 border-emerald-300', colorDark: 'bg-emerald-900/40 text-emerald-300 border-emerald-700/60' },
  { id: 'arxivada', label: 'Arxivada', colorLight: 'bg-stone-200 text-stone-700 border-stone-300', colorDark: 'bg-stone-800 text-stone-400 border-stone-700' }
];

export const TESTING_VEREDICTES = [
  { id: 'pendent', label: 'Pendent de veredicte', badgeLight: 'bg-slate-100 text-slate-600 border-slate-300', badgeDark: 'bg-slate-800 text-slate-400 border-slate-700' },
  { id: 'validat', label: 'Validat com a estàndard', badgeLight: 'bg-emerald-100 text-emerald-800 border-emerald-300', badgeDark: 'bg-emerald-950/70 text-emerald-300 border-emerald-700/60' },
  { id: 'descartat', label: 'Descartat', badgeLight: 'bg-rose-100 text-rose-800 border-rose-300', badgeDark: 'bg-rose-950/70 text-rose-300 border-rose-700/60' },
  { id: 'nova_prova', label: 'Requereix nova prova', badgeLight: 'bg-amber-100 text-amber-900 border-amber-300', badgeDark: 'bg-amber-950/70 text-amber-300 border-amber-700/60' }
];

export function sanitizeTestingData(obj) {
  if (obj === null || obj === undefined || typeof obj !== 'object') return obj ?? null;
  if (Array.isArray(obj)) return obj.map(sanitizeTestingData);
  const clean = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      clean[key] = sanitizeTestingData(value);
    }
  }
  return clean;
}

export function generateNextTestingCode(proves = []) {
  const year = new Date().getFullYear();
  const prefix = `TST-${year}-`;
  let maxNum = 0;

  proves.forEach((p) => {
    const code = String(p?.codi || '');
    if (code.startsWith(prefix)) {
      const num = parseInt(code.slice(prefix.length), 10);
      if (!isNaN(num) && num > maxNum) maxNum = num;
    }
  });

  return `${prefix}${String(maxNum + 1).padStart(3, '0')}`;
}

export function getTodayISO() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getNowDateTimeLocal() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${y}-${m}-${day}T${hh}:${mm}`;
}

/**
 * Comprimeix una imatge a JPEG (màx 1400px) i intenta desar-la localment a public/imatges/testing/
 * Si no hi ha servidor local de Vite, retorna directament el Data URL comprimit.
 */
export async function saveTestingImageFile(file, prefix = 'tst') {
  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 1400;
        let w = img.width;
        let h = img.height;
        if (w > maxDim || h > maxDim) {
          if (w > h) {
            h = Math.round((h * maxDim) / w);
            w = maxDim;
          } else {
            w = Math.round((w * maxDim) / h);
            h = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.86));
      };
      img.onerror = () => resolve(ev.target.result);
      img.src = ev.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  const cleanBase = (file.name || 'imatge')
    .replace(/\.[^/.]+$/, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .slice(0, 40);
  const fileName = `${prefix}_${Date.now()}_${cleanBase}.jpg`;

  try {
    const resp = await fetch('/__minim_mon_save_image', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        targetFolder: 'testing',
        fileName,
        dataUrl
      })
    });
    if (resp.ok) {
      const json = await resp.json();
      if (json?.ok && json?.fileName) {
        return `imatges/testing/${json.fileName}`;
      }
    }
  } catch (e) {
    // Fallback a Data URL comprimit quan no hi ha middleware local
  }

  return dataUrl;
}
