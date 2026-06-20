import React, { useState, useEffect } from 'react';
import Header from '../components/Header';
import Sidebar from '../components/Sidebar';
import { listDocs, submitDoc, deleteDoc, getDocument } from '../api/admin';

const loadPdfJs = () => {
  return new Promise((resolve, reject) => {
    if (window.pdfjsLib) {
      resolve(window.pdfjsLib);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.min.js';
    script.onload = () => {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.4.120/pdf.worker.min.js';
      resolve(window.pdfjsLib);
    };
    script.onerror = () => reject(new Error('Failed to load PDF processing library.'));
    document.head.appendChild(script);
  });
};

const extractTextFromPdf = async (file) => {
  const pdfjsLib = await loadPdfJs();
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  let text = '';
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const strings = content.items.map((item) => item.str);
    text += strings.join(' ') + '\n';
  }
  return text;
};

const AdminDashboard = () => {
  const [documents, setDocuments] = useState([]);
  const [docsLoading, setDocsLoading] = useState(true);
  const [docsError, setDocsError] = useState(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDoc, setSelectedDoc] = useState(null);
  const [isUploadModalOpen, setIsUploadModalOpen] = useState(false);
  const [newDocName, setNewDocName] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [uploadError, setUploadError] = useState(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [docToDelete, setDocToDelete] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // Drawer state
  const [drawerDoc, setDrawerDoc] = useState({
    isOpen: false,
    data: null,
    previewText: null,
    previewLoading: false,
  });

  // Load documents from backend on mount
  useEffect(() => {
    const fetchDocs = async () => {
      try {
        const result = await listDocs();
        // Backend returns { status, message } where message is an array of filenames
        const names = Array.isArray(result.message) ? result.message : [];
        const mapped = names.map((name, i) => ({
          id: `DOC-${i + 1}`,
          name,
          status: 'EMBEDDED',
          timestamp: new Date().toISOString().replace('T', ' ').split('.')[0],
          size: 'N/A',
        }));
        setDocuments(mapped);
      } catch (err) {
        setDocsError(err.message || 'Failed to load documents.');
      } finally {
        setDocsLoading(false);
      }
    };
    fetchDocs();
  }, []);

  // Filtered documents
  const filteredDocs = documents.filter((doc) =>
    doc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    doc.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Open delete dialog
  const openDeleteDialog = (e, doc) => {
    e.stopPropagation();
    setDocToDelete(doc);
    setIsDeleteModalOpen(true);
  };

  // Confirm delete – calls real API
  const confirmDelete = async () => {
    if (!docToDelete) return;
    setDeleteLoading(true);
    try {
      await deleteDoc(docToDelete.name);
      setDocuments((prev) => prev.filter((d) => d.id !== docToDelete.id));
      setIsDeleteModalOpen(false);
      if (drawerDoc.data && drawerDoc.data.id === docToDelete.id) {
        setDrawerDoc({ isOpen: false, data: null, previewText: null, previewLoading: false });
      }
    } catch (err) {
      alert(`Delete failed: ${err.message}`);
    } finally {
      setDeleteLoading(false);
      setDocToDelete(null);
    }
  };

  // Handle PDF file selection
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (file.type !== 'application/pdf') {
        setUploadError('Only PDF files are allowed.');
        setSelectedFile(null);
        setNewDocName('');
        return;
      }
      setUploadError(null);
      setSelectedFile(file);
      setNewDocName(file.name);
    }
  };

  // Upload: extracts text from PDF and sends to backend
  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    const name = newDocName.trim();
    if (!selectedFile) {
      setUploadError('Please select a PDF file.');
      return;
    }
    if (!name) {
      setUploadError('Document name/filename is required.');
      return;
    }
    setUploadError(null);
    setUploadLoading(true);
    try {
      const text = await extractTextFromPdf(selectedFile);
      if (!text.trim()) {
        throw new Error('No readable text could be extracted from this PDF.');
      }
      await submitDoc(text, name);
      const timestamp = new Date().toISOString().replace('T', ' ').split('.')[0];
      const newDoc = {
        id: `DOC-${documents.length + 1}`,
        name,
        status: 'EMBEDDED',
        timestamp,
        size: `~${(new TextEncoder().encode(text).length / 1024).toFixed(1)} KB`,
      };
      setDocuments((prev) => [newDoc, ...prev]);
      setNewDocName('');
      setSelectedFile(null);
      setIsUploadModalOpen(false);
    } catch (err) {
      setUploadError(err.message || 'Upload failed.');
    } finally {
      setUploadLoading(false);
    }
  };

  const openDrawer = async (doc) => {
    setDrawerDoc({ isOpen: true, data: doc, previewText: null, previewLoading: true });
    try {
      const result = await getDocument(doc.name);
      setDrawerDoc((prev) => ({ ...prev, previewText: result.message, previewLoading: false }));
    } catch (_) {
      setDrawerDoc((prev) => ({ ...prev, previewText: '[Preview unavailable]', previewLoading: false }));
    }
  };

  const closeDrawer = () => {
    setDrawerDoc((prev) => ({ ...prev, isOpen: false }));
  };


  return (
    <div className="min-h-screen bg-transparent text-on-surface dark:text-[#dfe2f1]">
      <Header role="admin" />
      <Sidebar role="admin" activeTab="security" />

      {/* Main Content Canvas */}
      <main className="md:ml-64 pt-24 px-8 pb-20 relative z-10">
        <div className="max-w-7xl mx-auto">
          {/* Page Header */}
          <div className="flex justify-between items-end mb-8">
            <div>
              <h1 className="font-headline-xl text-headline-xl text-[#2D3748] dark:text-[#dfe2f1] mb-1 font-bold">
                Policy Registry
              </h1>
              <p className="text-on-surface-variant dark:text-[#c2c6d6] max-w-2xl">
                Manage system-wide policy documents, vector embeddings, and compliance archives for automated governance nodes.
              </p>
            </div>
            <div className="flex gap-3">
              <button 
                onClick={() => alert('Filtering database nodes...')}
                className="flex items-center gap-2 px-4 py-2 glass-panel rounded-lg hover:bg-white dark:hover:bg-[#1c1f2a] transition-all text-on-surface-variant dark:text-[#c2c6d6] font-medium border border-outline-variant/30 dark:border-white/5"
              >
                <span className="material-symbols-outlined text-lg">filter_list</span>
                <span>Filter</span>
              </button>
              <button 
                onClick={() => setIsUploadModalOpen(true)}
                className="flex items-center gap-2 px-5 py-2 bg-primary dark:bg-primary-container text-white dark:text-[#00285d] rounded-lg shadow-lg shadow-primary/20 dark:shadow-[#adc6ff]/10 hover:shadow-xl hover:opacity-95 transition-all font-semibold"
              >
                <span className="material-symbols-outlined text-lg">upload_file</span>
                <span>Upload Policy</span>
              </button>
            </div>
          </div>

          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <div className="glass-panel p-5 rounded-xl">
              <div className="text-secondary dark:text-[#c2c6d6] text-xs font-label-caps mb-2">Total Documents</div>
              <div className="flex items-end justify-between">
                <div className="text-3xl font-headline-lg text-on-surface dark:text-[#dfe2f1] font-semibold">
                  {docsLoading ? '…' : documents.length}
                </div>
                <div className="text-emerald-600 dark:text-[#4edea3] text-sm font-medium flex items-center bg-emerald-50 dark:bg-emerald-950/30 px-2 py-0.5 rounded">
                  Live
                </div>
              </div>
            </div>
            <div className="glass-panel p-5 rounded-xl">
              <div className="text-secondary dark:text-[#c2c6d6] text-xs font-label-caps mb-2">Embedded Data</div>
              <div className="flex items-end justify-between">
                <div className="text-3xl font-headline-lg text-on-surface dark:text-[#dfe2f1] font-semibold">42.8 GB</div>
                <div className="bg-primary/10 text-primary dark:text-[#adc6ff] text-sm font-medium flex items-center px-2 py-0.5 rounded">
                  Optimized
                </div>
              </div>
            </div>
            <div className="glass-panel p-5 rounded-xl">
              <div className="text-secondary dark:text-[#c2c6d6] text-xs font-label-caps mb-2">Node Sync Status</div>
              <div className="flex items-end justify-between">
                <div className="text-3xl font-headline-lg text-on-surface dark:text-[#dfe2f1] font-semibold">99.9%</div>
                <div className="flex gap-1 mb-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                </div>
              </div>
            </div>
            <div className="glass-panel p-5 rounded-xl">
              <div className="text-secondary dark:text-[#c2c6d6] text-xs font-label-caps mb-2">Pending Tasks</div>
              <div className="flex items-end justify-between">
                <div className="text-3xl font-headline-lg text-on-surface dark:text-[#dfe2f1] font-semibold">
                  {documents.filter((d) => d.status === 'UPLOADED').length + 5}
                </div>
                <div className="text-error dark:text-red-400 text-sm font-medium flex items-center bg-error-container/10 px-2 py-0.5 rounded">
                  Priority
                </div>
              </div>
            </div>
          </div>

          {/* Active Policy Documents Table Container */}
          <div className="glass-panel rounded-2xl overflow-hidden mb-12 border border-slate-200/50 dark:border-white/5">
            <div className="px-6 py-4 border-b border-slate-200/50 dark:border-white/10 bg-white/40 dark:bg-black/10 flex flex-col md:flex-row justify-between items-center gap-4">
              <h2 className="font-headline-lg text-lg text-on-surface dark:text-[#dfe2f1] font-semibold">
                Active Policy Documents
              </h2>
              <div className="relative w-full md:w-72">
                <span className="material-symbols-outlined absolute left-3 top-2.5 text-on-surface-variant dark:text-[#c2c6d6] text-lg">
                  search
                </span>
                <input 
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by name or ID..."
                  className="w-full bg-white/50 dark:bg-[#1c1f2a]/50 border border-outline-variant/30 dark:border-white/5 rounded-lg pl-10 pr-4 py-2 text-sm focus:ring-2 transition-all text-on-surface dark:text-[#dfe2f1]"
                />
              </div>
            </div>
            
              <div className="overflow-x-auto custom-scrollbar">
                <table className="w-full text-left density-compact border-collapse">
                  <thead>
                    <tr className="bg-surface-container-low/30 dark:bg-slate-900/20">
                      <th className="font-semibold">
                        <div className="flex items-center gap-2">
                          <input type="checkbox" className="rounded text-primary border-outline-variant/50 dark:border-white/10 bg-white dark:bg-[#1c1f2a]" />
                          <span>Document ID</span>
                        </div>
                      </th>
                      <th className="font-semibold">Document Name</th>
                      <th className="font-semibold">Status</th>
                      <th className="font-semibold">Uploaded Timestamp</th>
                      <th className="font-semibold">File Size</th>
                      <th className="text-right font-semibold">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {docsLoading ? (
                      <tr>
                        <td colSpan="6" className="text-center py-12">
                          <span className="material-symbols-outlined animate-spin text-3xl text-primary dark:text-[#adc6ff]">sync</span>
                          <p className="mt-2 text-on-surface-variant dark:text-[#c2c6d6]">Loading documents…</p>
                        </td>
                      </tr>
                    ) : docsError ? (
                      <tr>
                        <td colSpan="6" className="text-center py-12 text-error">
                          <span className="material-symbols-outlined text-3xl">error</span>
                          <p className="mt-2">{docsError}</p>
                        </td>
                      </tr>
                    ) : filteredDocs.map((doc) => (
                      <tr
                        key={doc.id}
                        onClick={() => openDrawer(doc)}
                        className="hover:bg-white/50 dark:hover:bg-white/5 transition-colors cursor-pointer"
                      >
                        <td>
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              onClick={(e) => e.stopPropagation()}
                              className="rounded text-primary border-outline-variant/50 dark:border-white/10 bg-white dark:bg-[#1c1f2a]"
                            />
                            <span className="font-label-caps text-xs text-on-surface-variant dark:text-[#c2c6d6]">
                              {doc.id}
                            </span>
                          </div>
                        </td>
                        <td>
                          <div className="flex items-center gap-3">
                            <span
                              className={`material-symbols-outlined ${
                                doc.status === 'EMBEDDED' ? 'text-blue-500' : 'text-slate-400'
                              }`}
                              style={{ fontVariationSettings: "'FILL' 1" }}
                            >
                              description
                            </span>
                            <span className="font-medium text-slate-700 dark:text-[#dfe2f1]">{doc.name}</span>
                          </div>
                        </td>
                        <td>
                          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-[#4edea3] border border-emerald-200 dark:border-emerald-900/40">
                            EMBEDDED
                          </span>
                        </td>
                        <td className="text-sm text-slate-500 dark:text-[#c2c6d6]/80">{doc.timestamp}</td>
                        <td className="text-sm text-slate-500 dark:text-[#c2c6d6]/80">{doc.size}</td>
                        <td className="text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={(e) => openDeleteDialog(e, doc)}
                              className="p-1.5 hover:bg-error/5 text-error rounded-md transition-colors"
                              title="Delete"
                            >
                              <span className="material-symbols-outlined text-lg">delete</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                    {!docsLoading && !docsError && filteredDocs.length === 0 && (
                      <tr>
                        <td colSpan="6" className="text-center py-8 text-on-surface-variant dark:text-[#c2c6d6]">
                          No documents found matching search term.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            
            {/* Table Pagination */}
            <div className="px-6 py-4 bg-surface-container-low/20 dark:bg-black/5 border-t border-slate-200/50 dark:border-white/10 flex justify-between items-center text-sm">
              <div className="text-on-surface-variant dark:text-[#c2c6d6]">
                Showing {filteredDocs.length} of {documents.length} documents
              </div>
              <div className="flex gap-2">
                <button className="px-3 py-1 border border-outline-variant/30 dark:border-white/5 rounded hover:bg-white dark:hover:bg-[#1c1f2a] transition-colors">Previous</button>
                <button className="px-3 py-1 border border-outline-variant/30 dark:border-white/5 rounded bg-primary dark:bg-primary-container text-white dark:text-[#00285d] font-bold">1</button>
                <button className="px-3 py-1 border border-outline-variant/30 dark:border-white/5 rounded hover:bg-white dark:hover:bg-[#1c1f2a] transition-colors">Next</button>
              </div>
            </div>
          </div>

          {/* Performance & Health Bento Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="md:col-span-2 glass-panel p-6 rounded-2xl">
              <div className="flex items-center gap-3 mb-4">
                <span className="material-symbols-outlined text-primary dark:text-[#adc6ff]">auto_graph</span>
                <h3 className="font-headline-lg text-lg font-semibold">Embedding Performance</h3>
              </div>
              <div className="h-48 relative">
                {/* Visual Representation of Embedding Queue */}
                <div className="absolute inset-0 flex items-end gap-1 px-2">
                  <div className="flex-1 bg-primary/20 rounded-t h-[60%] hover:bg-primary transition-all cursor-pointer" title="Queue size: 60"></div>
                  <div className="flex-1 bg-primary/20 rounded-t h-[45%] hover:bg-primary transition-all cursor-pointer" title="Queue size: 45"></div>
                  <div className="flex-1 bg-primary/40 rounded-t h-[80%] hover:bg-primary transition-all cursor-pointer" title="Queue size: 80"></div>
                  <div className="flex-1 bg-primary/20 rounded-t h-[30%] hover:bg-primary transition-all cursor-pointer" title="Queue size: 30"></div>
                  <div className="flex-1 bg-primary/30 rounded-t h-[55%] hover:bg-primary transition-all cursor-pointer" title="Queue size: 55"></div>
                  <div className="flex-1 bg-primary/10 rounded-t h-[20%] hover:bg-primary transition-all cursor-pointer" title="Queue size: 20"></div>
                  <div className="flex-1 bg-primary/60 rounded-t h-[95%] hover:bg-primary transition-all cursor-pointer" title="Queue size: 95"></div>
                  <div className="flex-1 bg-primary/30 rounded-t h-[50%] hover:bg-primary transition-all cursor-pointer" title="Queue size: 50"></div>
                </div>
              </div>
              <div className="flex justify-between mt-4 text-xs text-secondary dark:text-[#c2c6d6] font-label-caps uppercase tracking-wider">
                <span>Node 01</span>
                <span>Node 02</span>
                <span>Node 03</span>
                <span>Node 04</span>
                <span>Node 05</span>
              </div>
            </div>
            
            <div className="glass-panel p-6 rounded-2xl flex flex-col justify-between">
              <div>
                <h3 className="font-headline-lg text-lg mb-2 font-semibold">System Health</h3>
                <p className="text-sm text-on-surface-variant dark:text-[#c2c6d6] mb-4">
                  All vector databases are synchronized and optimized for sub-100ms retrieval.
                </p>
                <div className="space-y-4">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-500 dark:text-[#c2c6d6]/80">Vector Indexing</span>
                    <span className="text-emerald-600 dark:text-[#4edea3] font-medium">Nominal</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-emerald-500 h-full w-[94%]"></div>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-500 dark:text-[#c2c6d6]/80">API Latency</span>
                    <span className="text-emerald-600 dark:text-[#4edea3] font-medium">12ms</span>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden">
                    <div className="bg-emerald-500 h-full w-[98%]"></div>
                  </div>
                </div>
              </div>
              <button 
                onClick={() => alert('Decrypting and loading system nodes logs...')}
                className="mt-6 w-full py-2 border border-primary/20 text-primary dark:text-[#adc6ff] font-medium rounded-lg hover:bg-primary/5 transition-colors"
              >
                View Detailed Logs
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="py-8 px-6 flex flex-col md:flex-row justify-between items-center max-w-7xl mx-auto border-t border-slate-200/50 dark:border-white/10 mt-12 bg-white/30 dark:bg-slate-900/15 backdrop-blur-md rounded-t-2xl text-on-surface-variant dark:text-[#c2c6d6] md:ml-64 relative z-10">
        <div className="mb-4 md:mb-0">
          <div className="font-display-lg text-label-md font-black text-on-surface dark:text-[#dfe2f1] uppercase tracking-tight">
            Aetheris FinTech
          </div>
          <p className="text-label-sm text-on-surface-variant dark:text-[#c2c6d6] mt-1">
            © 2024 Aetheris FinTech. All rights reserved.
          </p>
        </div>
        <div className="flex flex-wrap gap-6 text-body-sm">
          <a className="text-on-surface-variant dark:text-[#c2c6d6] hover:text-secondary dark:hover:text-[#4edea3] transition-colors" href="#privacy">Privacy Policy</a>
          <a className="text-on-surface-variant dark:text-[#c2c6d6] hover:text-secondary dark:hover:text-[#4edea3] transition-colors" href="#terms">Terms of Service</a>
          <a className="text-on-surface-variant dark:text-[#c2c6d6] hover:text-secondary dark:hover:text-[#4edea3] transition-colors" href="#api">API Documentation</a>
        </div>
      </footer>

      {/* Delete Confirmation Dialog */}
      {isDeleteModalOpen && docToDelete && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => !deleteLoading && setIsDeleteModalOpen(false)}></div>
          <div className="glass-panel w-full max-w-md p-6 rounded-2xl relative shadow-2xl scale-100 transition-transform duration-300 border border-slate-200/50 dark:border-white/10">
            <div className="flex items-center gap-3 mb-4 text-error dark:text-red-400">
              <span className="material-symbols-outlined text-3xl">warning</span>
              <h3 className="font-headline-lg text-xl font-semibold">Delete Document?</h3>
            </div>
            <p className="text-on-surface-variant dark:text-[#c2c6d6] mb-6">
              Are you sure you want to delete <span className="font-bold text-on-surface dark:text-[#dfe2f1]">{docToDelete.name}</span>? This will permanently remove the document and its vector embeddings. This cannot be undone.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                className="px-5 py-2 rounded-lg font-medium text-slate-600 dark:text-[#c2c6d6] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
                onClick={() => setIsDeleteModalOpen(false)}
                disabled={deleteLoading}
              >
                Cancel
              </button>
              <button
                className="px-5 py-2 bg-error text-white rounded-lg font-medium shadow-lg shadow-error/20 hover:opacity-95 transition-all flex items-center gap-2 disabled:opacity-70"
                onClick={confirmDelete}
                disabled={deleteLoading}
              >
                {deleteLoading && <span className="material-symbols-outlined text-base animate-spin">sync</span>}
                {deleteLoading ? 'Deleting…' : 'Yes, Delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Upload Policy Modal */}
      {isUploadModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => !uploadLoading && setIsUploadModalOpen(false)}></div>
          <div className="bg-white/90 dark:bg-[#1c1f2a]/95 backdrop-blur-md border border-slate-200/50 dark:border-white/5 shadow-2xl w-full max-w-lg p-6 rounded-2xl relative">
            <div className="flex items-center justify-between mb-6">
              <h3 className="font-headline-lg text-xl text-on-surface dark:text-[#dfe2f1] font-semibold">
                Upload New Policy Document
              </h3>
              <button
                className="material-symbols-outlined text-on-surface-variant dark:text-[#c2c6d6] hover:text-primary dark:hover:text-[#adc6ff]"
                onClick={() => setIsUploadModalOpen(false)}
                disabled={uploadLoading}
              >
                close
              </button>
            </div>
            <form onSubmit={handleUploadSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-label-caps text-secondary dark:text-[#c2c6d6] mb-2 uppercase tracking-wider font-semibold">
                  Select Policy PDF File
                </label>
                <input
                  type="file"
                  required
                  accept=".pdf"
                  onChange={handleFileChange}
                  className="w-full bg-white/50 dark:bg-[#1c1f2a]/50 border border-outline-variant/30 dark:border-white/5 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:border-primary transition-all text-on-surface dark:text-[#dfe2f1]"
                />
              </div>
              <div>
                <label className="block text-xs font-label-caps text-secondary dark:text-[#c2c6d6] mb-2 uppercase tracking-wider font-semibold">
                  Document Name / Filename
                </label>
                <input
                  type="text"
                  required
                  value={newDocName}
                  onChange={(e) => setNewDocName(e.target.value)}
                  placeholder="e.g. Compliance_Report_2024.pdf"
                  className="w-full bg-white/50 dark:bg-[#1c1f2a]/50 border border-outline-variant/30 dark:border-white/5 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:border-primary transition-all text-on-surface dark:text-[#dfe2f1]"
                />
              </div>
              {uploadError && (
                <div className="flex items-center gap-2 p-3 rounded-lg bg-error/10 border border-error/30 text-error text-sm">
                  <span className="material-symbols-outlined text-base">error</span>
                  <span>{uploadError}</span>
                </div>
              )}
              <button
                type="submit"
                disabled={uploadLoading}
                className="w-full py-3 bg-primary dark:bg-primary-container text-white dark:text-[#00285d] rounded-lg font-bold shadow-lg shadow-primary/20 dark:shadow-[#adc6ff]/10 hover:opacity-95 active:scale-[0.98] transition-all flex items-center justify-center gap-2 disabled:opacity-70"
              >
                {uploadLoading && <span className="material-symbols-outlined animate-spin text-base">sync</span>}
                {uploadLoading ? 'Embedding Document…' : 'Submit for Embedding'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Document Detail Drawer */}
      <div 
        className={`fixed inset-y-0 right-0 w-full max-w-2xl z-[110] transition-transform duration-500 ease-in-out ${
          drawerDoc.isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={closeDrawer}></div>
        <div className="relative h-full bg-white/95 dark:bg-[#0b0f19]/95 backdrop-blur-2xl border-l border-slate-200/50 dark:border-white/10 shadow-2xl flex flex-col z-20">
          {drawerDoc.data && (
            <>
              {/* Drawer Header */}
              <div className="p-8 border-b border-slate-200/50 dark:border-white/10 flex justify-between items-center bg-white/20 dark:bg-black/10">
                <div>
                  <h3 className="text-headline-lg font-bold text-on-surface dark:text-[#dfe2f1]" id="drawerDocName">
                    {drawerDoc.data.name}
                  </h3>
                  <p className="text-xs font-label-caps text-primary dark:text-[#adc6ff] mt-1" id="drawerDocId">
                    ID: {drawerDoc.data.id}
                  </p>
                </div>
                <button 
                  className="p-2 hover:bg-black/5 dark:hover:bg-white/10 rounded-full transition-colors material-symbols-outlined text-on-surface-variant dark:text-[#c2c6d6]" 
                  onClick={closeDrawer}
                >
                  close
                </button>
              </div>

              {/* Drawer Content */}
              <div className="flex-1 overflow-y-auto p-8 space-y-8 custom-scrollbar">
                {/* Metadata Section */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="glass-panel p-5 rounded-xl">
                    <div className="text-[10px] font-label-caps text-secondary dark:text-[#c2c6d6] mb-1 uppercase tracking-wider">
                      Uploaded At
                    </div>
                    <div className="text-sm font-medium text-on-surface dark:text-[#dfe2f1]" id="drawerTimestamp">
                      {drawerDoc.data.timestamp}
                    </div>
                  </div>
                  <div className="glass-panel p-5 rounded-xl">
                    <div className="text-[10px] font-label-caps text-secondary dark:text-[#c2c6d6] mb-1 uppercase tracking-wider">
                      Status
                    </div>
                    <div>
                      {drawerDoc.data.status === 'EMBEDDED' ? (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 dark:bg-emerald-950/50 text-emerald-800 dark:text-[#4edea3] border border-emerald-200 dark:border-emerald-900/40">
                          EMBEDDED
                        </span>
                      ) : drawerDoc.data.status === 'EMBEDDING' ? (
                        <div className="flex items-center gap-2 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-[#adc6ff] border border-blue-200 dark:border-blue-900/40">
                          <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-ping"></span>
                          EMBEDDING...
                        </div>
                      ) : (
                        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-[#c2c6d6] border border-slate-200 dark:border-white/5">
                          UPLOADED
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Document Preview Section */}
                <div className="space-y-4">
                  <h4 className="text-xs font-bold text-on-surface dark:text-[#dfe2f1] uppercase tracking-widest">
                    Document Preview
                  </h4>
                  <div className="glass-panel p-6 rounded-2xl bg-white/5 dark:bg-black/5 min-h-[300px] font-mono text-sm text-on-surface-variant dark:text-[#c2c6d6] leading-relaxed border border-slate-200/50 dark:border-white/10 whitespace-pre-wrap overflow-y-auto max-h-[400px] custom-scrollbar">
                    {drawerDoc.previewLoading ? (
                      <div className="flex items-center justify-center h-full gap-3 text-on-surface-variant dark:text-[#c2c6d6]">
                        <span className="material-symbols-outlined animate-spin">sync</span>
                        Loading document content…
                      </div>
                    ) : drawerDoc.previewText || '[No preview available]'}
                  </div>
                </div>
              </div>

              {/* Drawer Footer */}
              <div className="p-8 border-t border-slate-200/50 dark:border-white/10 bg-slate-50/50 dark:bg-black/10">
                <button 
                  onClick={() => alert('Downloading original document file...')}
                  className="w-full py-4 bg-primary dark:bg-primary-container text-white dark:text-[#00285d] rounded-xl font-bold shadow-lg shadow-primary/20 dark:shadow-[#adc6ff]/10 hover:opacity-95 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                >
                  <span className="material-symbols-outlined">download</span>
                  Download Original File
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
