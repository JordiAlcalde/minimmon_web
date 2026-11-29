import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Play, Pause, Film, Sparkles, X, Maximize2, Share2, Check } from 'lucide-react';
import { resolveMediaUrl, formatVideoEmbedUrl, getYouTubeThumbnailUrl, formatDateDDMMAAAA } from '../utils/mediaUtils';
import { WhatsAppIcon, getWhatsAppLink } from './WhatsAppButton';
import VideoPlayer from './VideoPlayer';
import { copyDirectLink } from '../utils/shareUtils';
import CommentsSection from './CommentsSection';

export default function ProjectModal({ project, onClose, setActiveTab, options }) {
  if (!project) return null;

  // Extract properties with fallbacks
  const title = project.titol || project.title || 'Projecte sense títol';
  const subtitle = project.subtitol || project.subtitle || '';
  const displayBranques = Array.isArray(project.branques) && project.branques.length > 0 ? project.branques : [project.branca || project.category || 'Món Mínim'];
  const dataCreacio = project.dataCreacio || project.data || '';
  const encarrec = project.encarrec || project.description || '';
  const art = project.art || '';
  const resolucio = project.resolucio || '';
  const detalls = project.detalls || '';
  const videoTitle = project.titolVideo || project.videoTitle || 'Vídeo del Procés';

  // Llista unificada de vídeos (100% retrocompatible amb el camp antic project.video)
  const videosList = (Array.isArray(project.videos) && project.videos.filter(v => v && v.url && String(v.url).trim()).length > 0)
    ? project.videos
        .filter(v => v && v.url && String(v.url).trim())
        .sort((a, b) => (a.ordre || 0) - (b.ordre || 0))
        .map((v, idx) => ({
          id: v.id || `vid-${idx}`,
          titol: v.titol || `Vídeo ${idx + 1}`,
          url: String(v.url).trim()
        }))
    : (project.video && String(project.video).trim()
        ? [{ id: 'vid-main', titol: videoTitle, url: String(project.video).trim() }]
        : []);

  // Process media list
  let mediaList = [];
  if (Array.isArray(project.media) && project.media.length > 0) {
    mediaList = project.media
      .filter(m => m.activa !== false && m.imatge)
      .map(m => ({ ...m, imatge: resolveMediaUrl(m.imatge) }))
      .sort((a, b) => (a.ordre || 0) - (b.ordre || 0));
  } else if (project.image) {
    mediaList = [{ id: '1', imatge: resolveMediaUrl(project.image), principal: true, ordre: 1 }];
  }

  // Find header image
  const headerMedia = mediaList.find(m => m.principal) || mediaList[0] || { imatge: resolveMediaUrl(project.image) };

  // Carousel, AutoPlay & Dynamic Aspect Ratio state
  const [currentSlide, setCurrentSlide] = useState(0);
  const [activeVideoIdx, setActiveVideoIdx] = useState(0);
  const [isAutoPlay, setIsAutoPlay] = useState(false);
  const [imageDimensions, setImageDimensions] = useState({});
  const [lightboxImg, setLightboxImg] = useState(null);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    setActiveVideoIdx(0);
    setCurrentSlide(0);
  }, [project?.id]);

  const handleShareLink = async () => {
    await copyDirectLink('projecte', project.id);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  useEffect(() => {
    const shouldScroll = project?.scrollToComments || options?.scrollToComments;
    if (shouldScroll) {
      setTimeout(() => {
        const el = document.getElementById('seccio-comentaris');
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }, 400);
    }
  }, [project?.id, project?.scrollToComments, options?.scrollToComments]);

  // AutoPlay timer (4 seconds per slide)
  useEffect(() => {
    if (!isAutoPlay || mediaList.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % mediaList.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [isAutoPlay, mediaList.length]);

  const handleImageLoad = (idx, e) => {
    const { naturalWidth, naturalHeight } = e.target;
    if (naturalWidth && naturalHeight) {
      const isVertical = naturalHeight > naturalWidth * 1.05;
      setImageDimensions(prev => ({
        ...prev,
        [idx]: { width: naturalWidth, height: naturalHeight, isVertical }
      }));
    }
  };

  const nextSlide = () => {
    if (mediaList.length > 0) {
      setCurrentSlide((prev) => (prev + 1) % mediaList.length);
    }
  };

  const prevSlide = () => {
    if (mediaList.length > 0) {
      setCurrentSlide((prev) => (prev - 1 + mediaList.length) % mediaList.length);
    }
  };

  const currentDim = imageDimensions[currentSlide];
  const isCurrentVertical = currentDim?.isVertical === true;

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 md:p-6 animate-fadeIn" onClick={onClose}>
      <div 
        className="bg-surface border border-outline/20 rounded-xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl relative flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 z-20 w-10 h-10 rounded-full bg-surface-container/90 text-primary flex items-center justify-center hover:bg-primary hover:text-on-primary transition-colors cursor-pointer shadow-md border border-outline/20"
          aria-label="Tancar"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header Image (Hero) */}
        <div className="relative h-72 md:h-[420px] w-full overflow-hidden bg-primary-container shrink-0">
          <img src={headerMedia.imatge} alt={title} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-surface via-surface/40 to-transparent flex flex-col justify-end p-6 md:p-10">
            <div className="flex flex-wrap gap-2 mb-3">
              {displayBranques.map((bName, idx) => (
                <span key={idx} className="px-3 py-1 bg-surface/30 backdrop-blur-md rounded text-xs text-primary font-mono uppercase tracking-wider font-semibold border border-primary/20">
                  {bName}
                </span>
              ))}
            </div>
            <h2 className="font-serif text-3xl md:text-5xl text-primary font-semibold leading-tight">{title}</h2>
            {subtitle && <p className="text-on-surface-variant text-base md:text-lg mt-2 max-w-2xl">{subtitle}</p>}
          </div>
        </div>

        {/* Modal Content Sections */}
        <div className="p-6 md:p-10 space-y-10">

          {/* 1. L'encàrrec */}
          {encarrec && (
            <div className="space-y-2 border-l-2 border-primary/40 pl-4 md:pl-6">
              <h3 className="font-serif text-xl md:text-2xl text-primary font-semibold">L'encàrrec</h3>
              <p className="text-on-surface-variant leading-relaxed text-body-md whitespace-pre-line">{encarrec}</p>
            </div>
          )}

          {/* 2. Traducció artística */}
          {art && (
            <div className="space-y-2 border-l-2 border-primary/40 pl-4 md:pl-6">
              <h3 className="font-serif text-xl md:text-2xl text-primary font-semibold">Traducció artística</h3>
              <p className="text-on-surface-variant leading-relaxed text-body-md whitespace-pre-line">{art}</p>
            </div>
          )}

          {/* 3. Resolució */}
          {resolucio && (
            <div className="space-y-2 border-l-2 border-primary/40 pl-4 md:pl-6">
              <h3 className="font-serif text-xl md:text-2xl text-primary font-semibold">Resolució</h3>
              <p className="text-on-surface-variant leading-relaxed text-body-md whitespace-pre-line">{resolucio}</p>
            </div>
          )}

          {/* 4. Detalls Tècnics i Data de creació */}
          {(detalls || dataCreacio) && (
            <div className="bg-surface-container p-6 rounded-lg border border-outline/15 space-y-3">
              {detalls && (
                <>
                  <h3 className="font-serif text-lg text-primary font-semibold flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-primary" />
                    <span>Detalls tècnics</span>
                  </h3>
                  <p className="text-on-surface-variant text-sm leading-relaxed whitespace-pre-line">{detalls}</p>
                </>
              )}
              {dataCreacio && (
                <div className={`${detalls ? 'pt-3 border-t border-outline/15' : ''} text-xs text-on-surface-variant flex items-center gap-2 font-mono`}>
                  <span className="font-semibold uppercase tracking-wider text-primary">Data de creació:</span>
                  <span>{formatDateDDMMAAAA(dataCreacio)}</span>
                </div>
              )}
            </div>
          )}

          {/* 5. Secció de Vídeos (Reproductor únic + Selector d'escenes si n'hi ha 2 o més) */}
          {videosList.length > 0 && (() => {
            const safeIdx = Math.min(activeVideoIdx, videosList.length - 1);
            const activeVideo = videosList[safeIdx];
            const hasMultiple = videosList.length > 1;

            return (
              <div className="space-y-4 pt-4 border-t border-outline/15">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <h3 className="font-serif text-xl text-primary font-semibold flex items-center gap-2">
                    <Film className="w-5 h-5 text-primary shrink-0" />
                    <span>{activeVideo.titol}</span>
                  </h3>

                  {hasMultiple && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono text-on-surface-variant">
                        {safeIdx + 1} / {videosList.length}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setActiveVideoIdx((safeIdx - 1 + videosList.length) % videosList.length)}
                          className="p-1.5 rounded-full bg-surface-container hover:bg-surface-container-high border border-outline/15 text-primary transition-colors cursor-pointer"
                          title="Vídeo anterior"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveVideoIdx((safeIdx + 1) % videosList.length)}
                          className="p-1.5 rounded-full bg-surface-container hover:bg-surface-container-high border border-outline/15 text-primary transition-colors cursor-pointer"
                          title="Següent vídeo"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Reproductor Principal */}
                <VideoPlayer key={activeVideo.id + activeVideo.url} url={activeVideo.url} title={activeVideo.titol} />

                {/* Tira de selecció d'escenes (només si hi ha 2 o més vídeos) */}
                {hasMultiple && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 pt-1">
                    {videosList.map((vid, idx) => {
                      const isCurrent = idx === safeIdx;
                      const thumbUrl = getYouTubeThumbnailUrl(vid.url);
                      return (
                        <button
                          key={vid.id}
                          type="button"
                          onClick={() => setActiveVideoIdx(idx)}
                          className={`flex items-center gap-3 p-2 rounded-xl border text-left transition-all cursor-pointer ${
                            isCurrent
                              ? 'bg-primary/10 border-primary ring-1 ring-primary/30 shadow-xs'
                              : 'bg-surface-container/60 border-outline/15 hover:border-primary/40 hover:bg-surface-container'
                          }`}
                        >
                          {/* Miniatura automàtica YouTube o icona */}
                          <div className="w-16 h-11 rounded-lg overflow-hidden bg-stone-900 shrink-0 relative flex items-center justify-center border border-outline/15">
                            {thumbUrl ? (
                              <img src={thumbUrl} alt="" className="w-full h-full object-cover" />
                            ) : (
                              <Film className="w-5 h-5 text-amber-200/80" />
                            )}
                            <div className={`absolute inset-0 flex items-center justify-center ${
                              isCurrent ? 'bg-primary/40' : 'bg-black/30'
                            }`}>
                              <Play className="w-4 h-4 text-white fill-white drop-shadow" />
                            </div>
                          </div>

                          {/* Número + Títol */}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono text-[10px] font-bold text-primary/75">
                                {String(idx + 1).padStart(2, '0')}
                              </span>
                              {isCurrent && (
                                <span className="text-[9px] font-mono uppercase font-bold px-1.5 py-0.2 rounded bg-primary text-on-primary">
                                  Ara
                                </span>
                              )}
                            </div>
                            <span className={`block text-xs font-semibold truncate mt-0.5 ${
                              isCurrent ? 'text-primary' : 'text-on-surface'
                            }`}>
                              {vid.titol}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          {/* 6. Carrusel d'imatges Adaptatiu amb Fade i AutoPlay */}
          {mediaList.length > 1 && (
            <div className="space-y-4 pt-4 border-t border-outline/15">
              <div className="flex justify-between items-center flex-wrap gap-2">
                <h3 className="font-serif text-xl text-primary font-semibold">Galeria d'Imatges</h3>
                
                <div className="flex items-center gap-3">
                  {/* AutoPlay Toggle Button */}
                  <button
                    type="button"
                    onClick={() => setIsAutoPlay(!isAutoPlay)}
                    className={`px-3 py-1 rounded-full text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer ${
                      isAutoPlay 
                        ? 'bg-primary text-on-primary shadow-sm ring-2 ring-primary/30' 
                        : 'bg-surface-container hover:bg-surface-container-high text-on-surface-variant border border-outline/20'
                    }`}
                    title={isAutoPlay ? "Pausar la reproducció automàtica" : "Activar la reproducció automàtica (AutoPlay)"}
                  >
                    {isAutoPlay ? (
                      <>
                        <Pause className="w-3.5 h-3.5 animate-pulse" />
                        <span>AutoPlay Actiu</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" />
                        <span>AutoPlay</span>
                      </>
                    )}
                  </button>

                  <span className="text-xs text-on-surface-variant font-mono">{currentSlide + 1} / {mediaList.length}</span>
                </div>
              </div>

              {/* Slider Display with Dynamic Height, Soft Fade Transition & Ambient Frame */}
              <div 
                className={`relative w-full rounded-lg overflow-hidden bg-surface-container/60 border border-outline/15 group shadow-md transition-all duration-500 ease-in-out flex items-center justify-center ${
                  isCurrentVertical 
                    ? 'h-[500px] md:h-[580px]' 
                    : 'h-[360px] md:h-[460px]'
                }`}
              >
                {/* Stacked Slide Images for True Serene Crossfade Transition (1000ms) */}
                {mediaList.map((m, idx) => {
                  const isSelected = currentSlide === idx;
                  return (
                    <img 
                      key={m.imatge || idx}
                      src={m.imatge} 
                      alt={`${title} - imatge ${idx + 1}`} 
                      onLoad={(e) => handleImageLoad(idx, e)}
                      onClick={() => setLightboxImg(m.imatge)}
                      className={`absolute inset-0 max-w-full max-h-full object-contain mx-auto my-auto cursor-zoom-in transition-opacity duration-1000 ease-in-out ${
                        isSelected 
                          ? 'opacity-100 z-10 pointer-events-auto' 
                          : 'opacity-0 z-0 pointer-events-none'
                      }`}
                    />
                  );
                })}

                {/* Lightbox / Zoom Button */}
                <button
                  onClick={() => setLightboxImg(mediaList[currentSlide].imatge)}
                  className="absolute top-3 right-3 z-20 p-2 bg-black/60 hover:bg-primary text-white rounded-full opacity-0 group-hover:opacity-100 transition-all cursor-pointer shadow"
                  title="Ampliar imatge a pantalla completa"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>

                {/* Navigation Arrows */}
                <button 
                  onClick={prevSlide} 
                  className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-primary transition-colors cursor-pointer shadow"
                  aria-label="Anterior"
                >
                  <ChevronLeft className="w-6 h-6" />
                </button>
                <button 
                  onClick={nextSlide} 
                  className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-primary transition-colors cursor-pointer shadow"
                  aria-label="Següent"
                >
                  <ChevronRight className="w-6 h-6" />
                </button>
              </div>

              {/* Thumbnails */}
              <div className="flex gap-3 overflow-x-auto pb-2 pt-1 scrollbar-thin">
                {mediaList.map((m, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentSlide(idx)}
                    className={`relative w-20 h-14 rounded overflow-hidden shrink-0 border-2 transition-all cursor-pointer bg-surface-container flex items-center justify-center ${
                      currentSlide === idx ? 'border-primary scale-105 shadow' : 'border-transparent opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img src={m.imatge} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Secció de Valoracions i Comentaris del Projecte */}
          <CommentsSection 
            targetId={project.id || project.titol || project.title} 
            targetType="projecte" 
            targetTitol={title}
            defaultOpen={!!(project?.scrollToComments || options?.scrollToComments)}
            autoOpenForm={!!(project?.scrollToComments || options?.scrollToComments)}
          />

          {/* 7. Peu de Fitxa (CTA) - Estructura homogeneïtzada amb botons d'igual mida */}
          <div className="bg-surface-container-lowest p-6 md:p-8 rounded-2xl border border-outline/20 flex flex-col lg:flex-row items-center justify-between gap-6 shadow-sm">
            <div className="space-y-1 text-center lg:text-left">
              <h4 className="font-serif text-xl md:text-2xl text-primary font-semibold">T'inspira aquesta peça?</h4>
              <p className="text-on-surface-variant text-sm max-w-sm">
                Podem crear un <span className="notranslate" translate="no">Món Mínim</span> basat en el teu espai o memòria personal.
              </p>
            </div>

            {/* Bloc de 3 botons amb la mateixa mida i proporcions */}
            <div className="flex flex-col sm:flex-row items-center gap-3 w-full lg:w-auto">
              <div className="flex flex-col gap-2.5 w-full sm:w-auto">
                <button 
                  onClick={handleShareLink}
                  className="w-full sm:w-56 h-12 bg-surface border border-outline/30 hover:border-primary text-primary px-4 rounded-xl font-body-md text-xs sm:text-sm transition-all flex items-center justify-center gap-2 shadow-2xs cursor-pointer whitespace-nowrap"
                  title="Copiar enllaç directe per enviar per WhatsApp, email o xarxes"
                >
                  {copiedLink ? <Check className="w-4 h-4 text-emerald-600 shrink-0" /> : <Share2 className="w-4 h-4 text-primary shrink-0" />}
                  <span>{copiedLink ? 'Enllaç copiat!' : 'Compartir enllaç'}</span>
                </button>

                <a
                  href={getWhatsAppLink(`Hola Jordi, m'ha agradat molt el projecte "${title}" i m'agradaria fer-te una consulta.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-56 h-12 bg-surface border border-outline/30 hover:border-primary text-primary px-4 rounded-xl font-body-md text-xs sm:text-sm transition-all flex items-center justify-center gap-2 shadow-2xs cursor-pointer whitespace-nowrap"
                >
                  <WhatsAppIcon className="w-4 h-4 shrink-0" />
                  <span>Consulta per WhatsApp</span>
                </a>
              </div>

              <button 
                onClick={() => { onClose(); setActiveTab('contacte'); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                className="w-full sm:w-56 h-12 sm:h-[106px] bg-[#2B1A0E] hover:bg-[#3D2B1F] text-amber-100 font-semibold px-4 rounded-xl font-body-md text-xs sm:text-sm transition-colors shadow-md cursor-pointer flex items-center justify-center text-center leading-tight whitespace-normal"
              >
                Formulari de Contacte
              </button>
            </div>
          </div>

        </div>

        {/* Floating Close Pill inferior dret */}
        <div className="sticky bottom-4 right-4 self-end z-30 pr-4 pb-4 pointer-events-none mt-auto">
          <button 
            onClick={onClose}
            className="pointer-events-auto px-5 py-2.5 bg-[#2B1A0E] text-amber-100 hover:bg-[#3D2B1F] text-xs font-semibold rounded-full shadow-xl border border-amber-200/20 flex items-center gap-2 transition-transform active:scale-95 cursor-pointer backdrop-blur-md"
            aria-label="Tancar finestra"
          >
            <X className="w-4 h-4" />
            <span>Tancar</span>
          </button>
        </div>
      </div>

      {/* FULLSCREEN LIGHTBOX MODAL */}
      {lightboxImg && (
        <div 
          className="fixed inset-0 z-50 bg-black/95 flex items-center justify-center p-4 animate-fadeIn cursor-zoom-out"
          onClick={(e) => {
            e.stopPropagation();
            setLightboxImg(null);
          }}
        >
          <button 
            onClick={(e) => {
              e.stopPropagation();
              setLightboxImg(null);
            }}
            className="absolute top-4 right-4 text-white bg-surface-container/30 hover:bg-primary p-2.5 rounded-full transition-colors cursor-pointer"
          >
            <X className="w-6 h-6" />
          </button>
          <img 
            src={lightboxImg} 
            alt="Vista ampliada" 
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-[92vh] object-contain rounded shadow-2xl cursor-default"
          />
        </div>
      )}
    </div>
  );
}
