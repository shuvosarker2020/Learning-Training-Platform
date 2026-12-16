import React, { useState, useEffect } from 'react';
import {
  X,
  BookOpen,
  FileText,
  Zap,
  Presentation,
  Code2,
  ChevronLeft,
  ChevronRight,
  RotateCw,
  Shuffle,
  CheckCircle2,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Download,
  Copy,
  Loader2,
  Printer,
} from 'lucide-react';
import { apiRequest, getApiBase } from '../lib/api';

export default function MaterialReaderModal({ isOpen, onClose, documentItem, initialFormat = 'book' }) {
  const [format, setFormat] = useState(initialFormat);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [payload, setPayload] = useState(null);

  // Book mode state
  const [bookSpreadIdx, setBookSpreadIdx] = useState(0);
  const [paperTone, setPaperTone] = useState('white'); // white | sepia | slate
  const [fontSize, setFontSize] = useState('base'); // sm | base | lg
  const [speaking, setSpeaking] = useState(false);

  // Flashcard / RSVP speed-flash state
  const [flashSubMode, setFlashSubMode] = useState('cards'); // cards | speed
  const [cardIdx, setCardIdx] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [masteredIds, setMasteredIds] = useState([]);
  const [deckOrder, setDeckOrder] = useState([]);
  const [rsvpRunning, setRsvpRunning] = useState(false);
  const [rsvpWordIdx, setRsvpWordIdx] = useState(0);
  const [rsvpWpm, setRsvpWpm] = useState(260);

  // Slides state
  const [slideIdx, setSlideIdx] = useState(0);
  const [copiedRaw, setCopiedRaw] = useState(false);

  useEffect(() => {
    setFormat(initialFormat || 'book');
  }, [initialFormat, documentItem?.id]);

  useEffect(() => {
    if (!isOpen || !documentItem?.id) return;
    setLoading(true);
    setErrorMsg('');
    setBookSpreadIdx(0);
    setCardIdx(0);
    setCardFlipped(false);
    setSlideIdx(0);
    setRsvpRunning(false);
    setRsvpWordIdx(0);

    apiRequest(`/documents/${documentItem.id}/content`)
      .then((res) => {
        setPayload(res);
        setDeckOrder((res.flashcards || []).map((_, idx) => idx));
        setMasteredIds([]);
      })
      .catch((err) => {
        setErrorMsg(err.message || 'Unable to load material content.');
      })
      .finally(() => setLoading(false));

    return () => {
      window.speechSynthesis?.cancel?.();
      setSpeaking(false);
    };
  }, [isOpen, documentItem?.id]);

  const wordsList = (payload?.rawText || '').split(/\s+/).filter(Boolean);

  useEffect(() => {
    if (!rsvpRunning || wordsList.length === 0) return;
    const ms = Math.max(110, Math.round(60000 / rsvpWpm));
    const timer = setInterval(() => {
      setRsvpWordIdx((prev) => {
        if (prev + 1 >= wordsList.length) {
          setRsvpRunning(false);
          return 0;
        }
        return prev + 1;
      });
    }, ms);
    return () => clearInterval(timer);
  }, [rsvpRunning, rsvpWpm, wordsList.length]);

  if (!isOpen || !documentItem) return null;

  const pages = payload?.pages || [];
  const totalSpreads = Math.max(1, Math.ceil(pages.length / 2));
  const leftPage = pages[bookSpreadIdx * 2];
  const rightPage = pages[bookSpreadIdx * 2 + 1];

  const flashcards = payload?.flashcards || [];
  const orderedCards = deckOrder.length ? deckOrder.map((i) => flashcards[i]).filter(Boolean) : flashcards;
  const activeCard = orderedCards[cardIdx];

  const slides = payload?.slides || [];
  const activeSlide = slides[slideIdx];

  const handleToggleSpeech = () => {
    if (!window.speechSynthesis) return;
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    const textToRead = [leftPage?.body, rightPage?.body].filter(Boolean).join('. ') || payload?.rawText || '';
    const utt = new SpeechSynthesisUtterance(textToRead.slice(0, 3500));
    utt.onend = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utt);
  };

  const handleExportWordDoc = () => {
    if (!payload) return;
    const bodyHtml = (payload.paragraphs || [])
      .map((p) => `<p style="font-family:Calibri,sans-serif;font-size:12pt;line-height:1.6;">${p.replace(/\n/g, '<br/>')}</p>`)
      .join('\n');
    const docHtml = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word"><head><meta charset="utf-8"><title>${documentItem.title}</title></head><body><h1>${documentItem.title}</h1><p><strong>Course:</strong> ${documentItem.course} | <strong>Category:</strong> ${documentItem.category}</p><hr/>${bodyHtml}</body></html>`;
    const blob = new Blob(['\ufeff', docHtml], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${documentItem.title.replace(/[^a-zA-Z0-9_-]/g, '_')}.doc`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const baseOrigin = getApiBase().replace(/\/api$/, '');
  const previewSrc = payload?.inlinePreviewUrl
    ? payload.inlinePreviewUrl.startsWith('http')
      ? payload.inlinePreviewUrl
      : `${baseOrigin}${payload.inlinePreviewUrl}`
    : '';

  const paperStyles =
    paperTone === 'sepia'
      ? { backgroundColor: '#fbf5e6', color: '#3b2f2f', borderColor: '#e5d8b8' }
      : paperTone === 'slate'
      ? { backgroundColor: '#0f172a', color: '#e2e8f0', borderColor: '#334155' }
      : { backgroundColor: '#ffffff', color: '#0f172a', borderColor: '#cbd5e1' };

  const textSizeClass = fontSize === 'sm' ? 'text-xs' : fontSize === 'lg' ? 'text-base' : 'text-sm';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-6xl h-[90vh] rounded-2xl bg-slate-900 border border-slate-800 shadow-2xl flex flex-col overflow-hidden">
        <div className="px-4 py-3 bg-slate-950 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-950 text-cyan-400 border border-cyan-800">
                {documentItem.course}
              </span>
              <span className="text-[11px] font-mono text-slate-400">{documentItem.type}</span>
            </div>
            <h2 className="text-sm sm:text-base font-bold text-white truncate mt-0.5">{documentItem.title}</h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
            {[
              { id: 'book', label: 'Book Format', icon: BookOpen },
              { id: 'word', label: 'Word Format', icon: FileText },
              { id: 'flash', label: 'Flash Format', icon: Zap },
              { id: 'slides', label: 'Slide Deck', icon: Presentation },
              { id: 'raw', label: payload?.isPdf ? 'PDF View' : 'Raw / Code', icon: Code2 },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFormat(tab.id)}
                  className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 cursor-pointer transition-colors ${
                    format === tab.id ? 'bg-cyan-500 text-slate-950 font-bold shadow' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer ml-1"
              aria-label="Close reader"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {loading ? (
            <div className="h-full flex flex-col items-center justify-center gap-3 text-slate-400 text-xs font-mono">
              <Loader2 className="w-8 h-8 animate-spin text-cyan-400" />
              <span>Preparing Book, Word, Slide &amp; Flashcard editions...</span>
            </div>
          ) : errorMsg ? (
            <div className="p-6 rounded-xl bg-rose-950/60 border border-rose-800 text-rose-300 text-xs font-mono text-center max-w-lg mx-auto my-8">
              {errorMsg}
            </div>
          ) : (
            <>
              {format === 'book' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-slate-400">Paper:</span>
                      {['white', 'sepia', 'slate'].map((tone) => (
                        <button
                          key={tone}
                          type="button"
                          onClick={() => setPaperTone(tone)}
                          className={`px-2.5 py-1 rounded-lg capitalize font-mono cursor-pointer border ${
                            paperTone === tone ? 'bg-cyan-500 text-slate-950 font-bold border-cyan-400' : 'bg-slate-800 text-slate-300 border-slate-700'
                          }`}
                        >
                          {tone}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-mono text-slate-400">Text:</span>
                      {[
                        { id: 'sm', label: 'A-' },
                        { id: 'base', label: 'A' },
                        { id: 'lg', label: 'A+' },
                      ].map((sz) => (
                        <button
                          key={sz.id}
                          type="button"
                          onClick={() => setFontSize(sz.id)}
                          className={`px-2.5 py-1 rounded-lg font-mono cursor-pointer border ${
                            fontSize === sz.id ? 'bg-cyan-500 text-slate-950 font-bold border-cyan-400' : 'bg-slate-800 text-slate-300 border-slate-700'
                          }`}
                        >
                          {sz.label}
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={handleToggleSpeech}
                        className="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1 cursor-pointer"
                      >
                        {speaking ? <VolumeX className="w-3.5 h-3.5 text-rose-400" /> : <Volume2 className="w-3.5 h-3.5 text-cyan-400" />}
                        <span>{speaking ? 'Stop Audio' : 'Read Aloud'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[leftPage, rightPage].map((page, i) => (
                      <div
                        key={i}
                        style={paperStyles}
                        className="rounded-xl border p-6 sm:p-8 min-h-[380px] shadow-md flex flex-col justify-between font-serif"
                      >
                        {page ? (
                          <>
                            <div className="space-y-4">
                              <div className="flex items-center justify-between text-[11px] font-mono opacity-60 border-b pb-2" style={{ borderColor: paperStyles.borderColor }}>
                                <span>{documentItem.course} • Book Reader</span>
                                <span>Page {page.pageNumber}</span>
                              </div>
                              <h3 className="text-base font-bold leading-snug">{page.chapterTitle}</h3>
                              <div className={`${textSizeClass} leading-relaxed whitespace-pre-line`}>
                                {page.body}
                              </div>
                            </div>
                            <div className="pt-4 mt-6 border-t text-[10px] font-mono opacity-50 flex justify-between" style={{ borderColor: paperStyles.borderColor }}>
                              <span>Next Generation Network Training Centre</span>
                              <span>{page.pageNumber} / {pages.length}</span>
                            </div>
                          </>
                        ) : (
                          <div className="h-full flex items-center justify-center opacity-40 text-xs font-mono">
                            End of Chapter
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-2 text-xs font-mono">
                    <button
                      type="button"
                      disabled={bookSpreadIdx === 0}
                      onClick={() => setBookSpreadIdx((p) => Math.max(0, p - 1))}
                      className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 flex items-center gap-1.5 cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" /> Previous Pages
                    </button>
                    <span className="text-slate-400">
                      Spread {bookSpreadIdx + 1} of {totalSpreads} ({pages.length} pages total)
                    </span>
                    <button
                      type="button"
                      disabled={bookSpreadIdx + 1 >= totalSpreads}
                      onClick={() => setBookSpreadIdx((p) => Math.min(totalSpreads - 1, p + 1))}
                      className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      Next Pages <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              {format === 'word' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                    <div className="flex items-center gap-2 font-mono text-slate-400">
                      <FileText className="w-4 h-4 text-blue-500" />
                      <span>Word Document View (A4 Paginated Layout)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => window.print()}
                        className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1.5 cursor-pointer"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>Print</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleExportWordDoc}
                        className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Export .DOC (Word)</span>
                      </button>
                    </div>
                  </div>

                  <div className="max-w-3xl mx-auto bg-white text-slate-900 rounded-lg shadow-xl border border-slate-300 p-8 sm:p-12 space-y-5 min-h-[500px]">
                    <div className="border-b-2 border-blue-600 pb-4">
                      <div className="text-[11px] font-mono uppercase tracking-wider text-blue-700 font-bold">
                        NGNTC Course Material • Word Document Format
                      </div>
                      <h1 className="text-2xl font-bold text-slate-900 mt-1">{documentItem.title}</h1>
                      <div className="text-xs text-slate-600 mt-1 font-mono">
                        Course: {documentItem.course} • Category: {documentItem.category} • Format: {documentItem.type}
                      </div>
                    </div>

                    <div className="space-y-4 text-sm leading-7 text-slate-800 font-sans">
                      {(payload?.paragraphs || []).map((para, idx) => (
                        <p key={idx} className="whitespace-pre-line">
                          {para}
                        </p>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {format === 'flash' && (
                <div className="max-w-3xl mx-auto space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setFlashSubMode('cards')}
                        className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                          flashSubMode === 'cards' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:bg-slate-800'
                        }`}
                      >
                        Flashcards ({orderedCards.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setFlashSubMode('speed')}
                        className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                          flashSubMode === 'speed' ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:bg-slate-800'
                        }`}
                      >
                        Speed Flash Reader (RSVP)
                      </button>
                    </div>

                    {flashSubMode === 'cards' && (
                      <div className="flex items-center gap-2 font-mono">
                        <span className="text-emerald-400 font-bold">
                          Mastered: {masteredIds.length}/{orderedCards.length}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            const shuffled = [...deckOrder].sort(() => Math.random() - 0.5);
                            setDeckOrder(shuffled);
                            setCardIdx(0);
                            setCardFlipped(false);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1 cursor-pointer"
                        >
                          <Shuffle className="w-3.5 h-3.5" /> Shuffle
                        </button>
                      </div>
                    )}
                  </div>

                  {flashSubMode === 'cards' ? (
                    activeCard ? (
                      <div className="space-y-4">
                        <div
                          onClick={() => setCardFlipped(!cardFlipped)}
                          className="min-h-[300px] rounded-2xl bg-slate-950 border-2 border-cyan-500/40 p-8 flex flex-col justify-between cursor-pointer shadow-lg hover:border-cyan-400 transition-all select-none"
                        >
                          <div className="flex items-center justify-between text-[11px] font-mono text-cyan-400">
                            <span>{activeCard.tag}</span>
                            <span className="flex items-center gap-1">
                              <RotateCw className="w-3 h-3" /> {cardFlipped ? 'BACK (ANSWER)' : 'FRONT (CLICK TO FLIP)'}
                            </span>
                          </div>

                          <div className="my-6 text-center">
                            <p className={`${cardFlipped ? 'text-sm sm:text-base text-slate-200 whitespace-pre-line leading-relaxed' : 'text-lg sm:text-xl font-bold text-white'}`}>
                              {cardFlipped ? activeCard.back : activeCard.front}
                            </p>
                          </div>

                          <div className="text-center text-[10px] font-mono text-slate-500">
                            Card {cardIdx + 1} of {orderedCards.length} • Click card to flip
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                          <button
                            type="button"
                            disabled={cardIdx === 0}
                            onClick={() => {
                              setCardIdx((i) => Math.max(0, i - 1));
                              setCardFlipped(false);
                            }}
                            className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 cursor-pointer"
                          >
                            Prev Card
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              if (!masteredIds.includes(activeCard.id)) {
                                setMasteredIds((prev) => [...prev, activeCard.id]);
                              }
                            }}
                            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4" /> Mark Mastered
                          </button>

                          <button
                            type="button"
                            disabled={cardIdx + 1 >= orderedCards.length}
                            onClick={() => {
                              setCardIdx((i) => Math.min(orderedCards.length - 1, i + 1));
                              setCardFlipped(false);
                            }}
                            className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 text-slate-950 font-bold cursor-pointer"
                          >
                            Next Card
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-xs text-slate-400">No flashcards generated for this file.</p>
                    )
                  ) : (
                    <div className="p-8 rounded-2xl bg-slate-950 border border-slate-800 text-center space-y-6">
                      <div className="text-xs font-mono text-slate-400">
                        Rapid Flash Speed Reading • {rsvpWordIdx + 1} / {wordsList.length || 1} words
                      </div>
                      <div className="h-28 flex items-center justify-center rounded-xl bg-slate-900 border border-cyan-500/30">
                        <span className="text-3xl sm:text-4xl font-extrabold text-cyan-400 tracking-wide">
                          {wordsList[rsvpWordIdx] || 'Ready'}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-mono">
                        <button
                          type="button"
                          onClick={() => setRsvpRunning(!rsvpRunning)}
                          className="px-5 py-2.5 rounded-xl bg-cyan-500 text-slate-950 font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          {rsvpRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                          <span>{rsvpRunning ? 'Pause Flash' : 'Start Flash'}</span>
                        </button>
                        <select
                          value={rsvpWpm}
                          onChange={(e) => setRsvpWpm(Number(e.target.value))}
                          className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-200"
                        >
                          <option value={180}>180 WPM</option>
                          <option value={260}>260 WPM</option>
                          <option value={380}>380 WPM</option>
                          <option value={500}>500 WPM</option>
                        </select>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {format === 'slides' && activeSlide && (
                <div className="max-w-4xl mx-auto space-y-4">
                  <div className="aspect-video rounded-2xl bg-slate-950 border-2 border-cyan-500/30 p-8 sm:p-12 flex flex-col justify-between shadow-xl">
                    <div className="flex items-center justify-between text-xs font-mono text-cyan-400">
                      <span>{documentItem.course} • Presentation Deck</span>
                      <span>Slide {activeSlide.slideNumber} / {slides.length}</span>
                    </div>
                    <div className="space-y-4">
                      <h3 className="text-xl sm:text-3xl font-extrabold text-white">{activeSlide.title}</h3>
                      <ul className="space-y-2.5 text-sm sm:text-base text-slate-300">
                        {activeSlide.bullets.map((b, idx) => (
                          <li key={idx} className="flex items-start gap-2.5">
                            <span className="text-cyan-400 font-bold">•</span>
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="text-[11px] font-mono text-slate-500 border-t border-slate-800 pt-3">
                      Next Generation Network Training Centre (NGNTC)
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs font-mono">
                    <button
                      type="button"
                      disabled={slideIdx === 0}
                      onClick={() => setSlideIdx((s) => Math.max(0, s - 1))}
                      className="px-4 py-2 rounded-xl bg-slate-800 disabled:opacity-40 text-slate-200 cursor-pointer"
                    >
                      Previous Slide
                    </button>
                    <button
                      type="button"
                      disabled={slideIdx + 1 >= slides.length}
                      onClick={() => setSlideIdx((s) => Math.min(slides.length - 1, s + 1))}
                      className="px-4 py-2 rounded-xl bg-cyan-500 disabled:opacity-40 text-slate-950 font-bold cursor-pointer"
                    >
                      Next Slide
                    </button>
                  </div>
                </div>
              )}

              {format === 'raw' && (
                payload?.isPdf && previewSrc ? (
                  <div className="space-y-2 h-full">
                    <iframe
                      title={documentItem.title}
                      src={previewSrc}
                      className="w-full h-[65vh] rounded-xl border border-slate-800 bg-white"
                    />
                  </div>
                ) : (
                  <div className="rounded-xl bg-slate-950 border border-slate-800 p-4 space-y-3">
                    <div className="flex items-center justify-between text-xs font-mono">
                      <span className="text-slate-400">{payload?.document?.originalName}</span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(payload?.rawText || '');
                          setCopiedRaw(true);
                          setTimeout(() => setCopiedRaw(false), 2000);
                        }}
                        className="px-3 py-1 rounded-lg bg-slate-800 text-cyan-400 flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        <span>{copiedRaw ? 'Copied!' : 'Copy Content'}</span>
                      </button>
                    </div>
                    <pre className="text-xs font-mono text-slate-200 whitespace-pre-wrap leading-relaxed overflow-x-auto max-h-[58vh]">
                      {payload?.rawText}
                    </pre>
                  </div>
                )
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
