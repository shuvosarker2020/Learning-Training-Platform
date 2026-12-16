import React, { useState, useEffect, useRef } from 'react';
import {
  UploadCloud,
  FileText,
  ShieldCheck,
  Download,
  CheckCircle2,
  FileCode,
  Search,
  Lock,
  HardDrive,
  AlertCircle,
  BookOpen,
  Zap,
} from 'lucide-react';
import MaterialReaderModal from '../components/MaterialReaderModal';
import { DOCUMENTS_VAULT } from '../data/mockData';
import { apiRequest, apiUpload, getApiBase, getStoredToken } from '../lib/api';

export default function DocumentsVault() {
  const [searchTerm, setSearchTerm] = useState('');
  const [docsList, setDocsList] = useState(DOCUMENTS_VAULT);
  const [uploading, setUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [uploadMeta, setUploadMeta] = useState({
    course: 'AI-301',
    category: 'Course Book / Textbook',
  });
  const [readerState, setReaderState] = useState({ isOpen: false, doc: null, format: 'book' });
  const fileInputRef = useRef(null);

  const loadDocuments = async () => {
    if (!getStoredToken()) return;
    try {
      const res = await apiRequest('/documents');
      if (Array.isArray(res.documents)) {
        setDocsList(res.documents);
      }
    } catch {
      // ignore fallback
    }
  };

  useEffect(() => {
    loadDocuments();
  }, []);

  const filteredDocs = docsList.filter(
    (d) =>
      d.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.course.toLowerCase().includes(searchTerm.toLowerCase()) ||
      d.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleFileSelected = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setErrorMsg('');
    setUploadSuccess('');

    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('title', file.name);
      formData.append('course', uploadMeta.course);
      formData.append('category', uploadMeta.category);

      const res = await apiUpload('/documents/upload', formData);
      if (res.document) {
        setDocsList((prev) => [res.document, ...prev]);
        setUploadSuccess(`File "${res.document.title}" (${res.document.size}) verified and saved to encrypted storage.`);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Upload failed.');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleSecureDownload = async (doc) => {
    setErrorMsg('');
    try {
      const res = await apiRequest(`/documents/${doc.id}/sign`, { method: 'POST' });
      const base = getApiBase().replace(/\/api$/, '');
      const fullUrl = res.downloadUrl.startsWith('http') ? res.downloadUrl : `${base}${res.downloadUrl}`;
      const a = document.createElement('a');
      a.href = fullUrl;
      a.download = doc.title;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } catch (err) {
      setErrorMsg(err.message || 'Unable to generate signed download link.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-cyan-950/80 border border-cyan-800 text-cyan-400 text-xs font-mono mb-2">
            <Lock className="w-3.5 h-3.5" />
            <span>Encrypted Document &amp; Lab Vault</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Documents, Slides &amp; Code Repository
          </h1>
          <p className="text-slate-400 text-xs sm:text-sm max-w-2xl mt-1">
            Download verified lab manuals, P4/eBPF source codes, and architecture blueprints via short-lived signed URLs.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search documents or codes..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-slate-900 border border-slate-800 rounded-xl text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
          />
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-950/70 border border-rose-800 text-rose-300 text-xs font-mono flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <h2 className="text-sm font-mono font-bold uppercase tracking-wider text-white flex items-center gap-2">
            <UploadCloud className="w-4 h-4 text-cyan-400" />
            Secure Student Upload &amp; Lab Submission
          </h2>

          <div className="border-2 border-dashed border-slate-700 hover:border-cyan-500/60 rounded-2xl p-6 sm:p-8 text-center bg-slate-950/50 transition-colors">
            <UploadCloud className="w-10 h-10 text-cyan-400 mx-auto mb-2" />
            <h3 className="text-sm font-semibold text-slate-200">
              Upload course books, Word (.docx), PDFs, slides, lab files &amp; notes
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Supports PDF, DOC/DOCX, PPT/PPTX, TXT, MD, HTML, EPUB, PY, C, RS, GO, YAML, JSON, PCAP (Max 50MB).
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-md mx-auto mt-4 text-xs text-left">
              <select
                value={uploadMeta.course}
                onChange={(e) => setUploadMeta({ ...uploadMeta, course: e.target.value })}
                className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-200"
              >
                <option value="AI-301">AI-301 (Enterprise AI)</option>
                <option value="AI-402">AI-402 (ULTRA AI Multi-Agent)</option>
                <option value="NET-401">NET-401 (5G/6G SDN)</option>
                <option value="NET-502">NET-502 (Quantum 6G)</option>
                <option value="SYS-501">SYS-501 (Cloud &amp; K8s)</option>
                <option value="SEC-601">SEC-601 (Zero-Trust)</option>
              </select>
              <select
                value={uploadMeta.category}
                onChange={(e) => setUploadMeta({ ...uploadMeta, category: e.target.value })}
                className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-200"
              >
                <option value="Course Book / Textbook">Course Book / Textbook</option>
                <option value="Word Study Guide">Word Study Guide</option>
                <option value="Flashcard Study Deck">Flashcard Study Deck</option>
                <option value="Lecture Slides">Lecture Slides</option>
                <option value="Student Lab Submission">Student Lab Submission</option>
              </select>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileSelected}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="mt-4 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition-colors cursor-pointer shadow-md"
            >
              {uploading ? 'Uploading & Scanning File...' : 'Select File & Upload to Vault'}
            </button>
          </div>

          {uploadSuccess && (
            <div className="p-3 rounded-xl bg-emerald-950/80 border border-emerald-800 text-emerald-400 text-xs font-mono flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4" />
              <span>{uploadSuccess}</span>
            </div>
          )}
        </div>

        <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <HardDrive className="w-4 h-4 text-cyan-400" />
            Vault Storage &amp; Isolation
          </h3>

          <div className="space-y-3 text-xs font-mono">
            <div className="flex justify-between text-slate-400">
              <span>Encrypted Storage Allocated:</span>
              <span className="text-white font-bold">100 GB</span>
            </div>
            <div className="flex justify-between text-slate-400">
              <span>Total Files Indexed:</span>
              <span className="text-cyan-400 font-bold">{docsList.length} Artifacts</span>
            </div>
            <div className="w-full bg-slate-950 rounded-full h-2 overflow-hidden border border-slate-800">
              <div className="bg-cyan-500 h-2 rounded-full" style={{ width: '14.6%' }} />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-800 text-xs text-slate-400 space-y-2">
            <div className="flex items-center gap-2 text-emerald-400 font-mono text-[11px]">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Dedicated Storage Bucket (Isolated)</span>
            </div>
            <p className="text-[11px] leading-relaxed">
              Every course file is sealed behind signed HMAC-SHA256 download tokens expiring in 15 minutes.
            </p>
          </div>
        </div>
      </div>

      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 space-y-4">
        <h2 className="text-sm font-mono font-bold uppercase tracking-wider text-white">
          Available Training Documentation ({filteredDocs.length} Files)
        </h2>

        <div className="divide-y divide-slate-800">
          {filteredDocs.map((doc) => (
            <div key={doc.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 group">
              <div className="flex items-start gap-3.5">
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-cyan-400 group-hover:border-cyan-500/50 transition-colors">
                  {doc.type.includes('Code') || doc.type.includes('ZIP') || doc.type.includes('YAML') ? (
                    <FileCode className="w-5 h-5" />
                  ) : (
                    <FileText className="w-5 h-5" />
                  )}
                </div>

                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-cyan-950 text-cyan-400 border border-cyan-800">
                      {doc.course}
                    </span>
                    <span className="text-xs text-slate-400 font-medium">{doc.category}</span>
                  </div>
                  <h3 className="text-sm font-semibold text-slate-100 group-hover:text-cyan-300 transition-colors">
                    {doc.title}
                  </h3>
                  <div className="flex items-center gap-3 text-[11px] font-mono text-slate-500">
                    <span>Size: {doc.size}</span>
                    <span>•</span>
                    <span>Format: {doc.type}</span>
                    <span>•</span>
                    <span className="text-emerald-400">{doc.security}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
                <button
                  type="button"
                  onClick={() => setReaderState({ isOpen: true, doc, format: 'book' })}
                  className="px-3 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Book</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReaderState({ isOpen: true, doc, format: 'word' })}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5 text-blue-400" />
                  <span>Word</span>
                </button>
                <button
                  type="button"
                  onClick={() => setReaderState({ isOpen: true, doc, format: 'flash' })}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Zap className="w-3.5 h-3.5 text-amber-400" />
                  <span>Flash</span>
                </button>
                <button
                  onClick={() => handleSecureDownload(doc)}
                  className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Download</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <MaterialReaderModal
        isOpen={readerState.isOpen}
        onClose={() => setReaderState({ ...readerState, isOpen: false })}
        documentItem={readerState.doc}
        initialFormat={readerState.format}
      />
    </div>
  );
}
