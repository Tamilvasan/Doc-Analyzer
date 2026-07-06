import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { documentAPI, analysisAPI } from '../services/api';
import { Upload, FileText, Search, Trash2, Eye, AlertCircle, CheckCircle, Clock, Loader2, Folder } from 'lucide-react';

export default function DashboardPage() {
  const navigate = useNavigate();
  const [documents, setDocuments] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [isDragOver, setIsDragOver] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch documents list
  const fetchDocuments = useCallback(async (showLoading = false) => {
    if (showLoading) setIsLoading(true);
    try {
      const res = await documentAPI.list();
      setDocuments(res.data);
    } catch (err) {
      console.error('Failed to load documents', err);
    } finally {
      if (showLoading) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDocuments(true);
  }, [fetchDocuments]);

  // Polling for processing documents to auto-update status
  useEffect(() => {
    const hasProcessing = documents.some(doc => doc.status === 'processing' || doc.status === 'uploaded');
    if (!hasProcessing) return;

    const interval = setInterval(() => {
      fetchDocuments(false);
    }, 4000); // Poll every 4 seconds

    return () => clearInterval(interval);
  }, [documents, fetchDocuments]);

  // Handle Drag & Drop events
  const onDragOver = (e) => {
    e.preventDefault();
    setIsDragOver(true);
  };

  const onDragLeave = () => {
    setIsDragOver(false);
  };

  const onDrop = async (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = e.dataTransfer.files;
    if (files.length > 0) {
      await handleUpload(files[0]);
    }
  };

  const onFileSelect = async (e) => {
    const files = e.target.files;
    if (files.length > 0) {
      await handleUpload(files[0]);
    }
  };

  // Upload handler
  const handleUpload = async (file) => {
    const ext = file.name.split('.').pop().toLowerCase();
    if (!['pdf', 'docx', 'txt'].includes(ext)) {
      setUploadError('Unsupported file type. Please upload a PDF, DOCX, or TXT file.');
      return;
    }

    setUploadError('');
    setIsUploading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      await documentAPI.upload(formData);
      await fetchDocuments(false);
    } catch (err) {
      console.error('Upload failed', err);
      setUploadError(err.response?.data?.detail || 'Upload failed. Please try again.');
    } finally {
      setIsUploading(false);
    }
  };

  // Delete handler
  const handleDelete = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm('Are you sure you want to delete this document? All analysis and chat history will be permanently deleted.')) {
      return;
    }

    try {
      await documentAPI.delete(id);
      setDocuments(documents.filter(doc => doc.id !== id));
    } catch (err) {
      console.error('Failed to delete document', err);
      alert('Failed to delete document.');
    }
  };

  const handleRowClick = (doc) => {
    if (doc.status === 'completed') {
      navigate(`/document/${doc.id}`);
    }
  };

  const triggerAnalysis = async (docId, e) => {
    e.stopPropagation();
    try {
      await analysisAPI.analyze(docId);
      navigate(`/document/${docId}`);
    } catch (err) {
      console.error('Failed to run analysis', err);
      alert(err.response?.data?.detail || 'AI Analysis failed.');
    }
  };

  // Filter documents
  const filteredDocuments = documents.filter(doc =>
    doc.filename.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Compute metrics
  const totalDocs = documents.length;
  const processedDocs = documents.filter(d => d.status === 'completed').length;
  const processingDocs = documents.filter(d => d.status === 'processing' || d.status === 'uploaded').length;
  const failedDocs = documents.filter(d => d.status === 'failed').length;

  return (
    <div className="flex-1 p-8 overflow-y-auto bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-500 relative min-h-screen">
      
      {/* Decorative ambient spots */}
      <div className="ambient-glow top-[10%] right-[10%] w-[350px] h-[350px] bg-brand-500" />
      <div className="ambient-glow bottom-[10%] left-[5%] w-[400px] h-[400px] bg-royal-500" />

      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-10 relative z-10">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">Document Dashboard</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">Upload and audit your legal contracts instantly.</p>
        </div>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 mb-10 relative z-10">
        <div className="glass-premium p-5 rounded-2xl flex items-center gap-4 card-hover-glow">
          <div className="p-3 bg-brand-500/10 text-brand-600 dark:text-brand-400 rounded-xl">
            <Folder size={18} />
          </div>
          <div>
            <span className="block text-[10px] font-bold tracking-wider text-slate-500 uppercase">Total Uploads</span>
            <span className="text-2xl font-extrabold">{totalDocs}</span>
          </div>
        </div>

        <div className="glass-premium p-5 rounded-2xl flex items-center gap-4 card-hover-glow">
          <div className="p-3 bg-green-500/10 text-green-600 dark:text-green-400 rounded-xl">
            <CheckCircle size={18} />
          </div>
          <div>
            <span className="block text-[10px] font-bold tracking-wider text-slate-500 uppercase">Analyzed</span>
            <span className="text-2xl font-extrabold text-green-600 dark:text-green-400">{processedDocs}</span>
          </div>
        </div>

        <div className="glass-premium p-5 rounded-2xl flex items-center gap-4 card-hover-glow">
          <div className="p-3 bg-yellow-500/10 text-yellow-600 dark:text-yellow-400 rounded-xl">
            {processingDocs > 0 ? (
              <Loader2 size={18} className="animate-spin text-yellow-600 dark:text-yellow-400" />
            ) : (
              <Clock size={18} />
            )}
          </div>
          <div>
            <span className="block text-[10px] font-bold tracking-wider text-slate-500 uppercase">Processing</span>
            <span className="text-2xl font-extrabold text-yellow-600 dark:text-yellow-400">{processingDocs}</span>
          </div>
        </div>

        <div className="glass-premium p-5 rounded-2xl flex items-center gap-4 card-hover-glow">
          <div className="p-3 bg-red-500/10 text-red-600 dark:text-red-400 rounded-xl">
            <AlertCircle size={18} />
          </div>
          <div>
            <span className="block text-[10px] font-bold tracking-wider text-slate-500 uppercase">Failed</span>
            <span className="text-2xl font-extrabold text-red-600 dark:text-red-400">{failedDocs}</span>
          </div>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid lg:grid-cols-3 gap-8 relative z-10">
        
        {/* Document List (Left 2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          <div className="glass-premium rounded-3xl p-6">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-6">
              <h2 className="text-base font-bold">Your Contracts</h2>
              
              {/* Search Bar */}
              <div className="relative w-full sm:w-64">
                <Search className="absolute left-3 top-2.5 text-slate-400" size={14} />
                <input
                  type="text"
                  placeholder="Search by filename..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 bg-slate-100/50 dark:bg-slate-900/50 border border-slate-200/50 dark:border-slate-800/40 rounded-xl outline-none text-xs text-slate-800 dark:text-slate-200 focus:border-brand-500/50 transition-all duration-200"
                />
              </div>
            </div>

            {isLoading ? (
              <div className="py-20 flex flex-col items-center justify-center gap-3">
                <Loader2 className="animate-spin text-brand-600" size={36} />
                <span className="text-xs text-slate-500">Loading documents...</span>
              </div>
            ) : filteredDocuments.length === 0 ? (
              <div className="py-20 text-center space-y-4">
                <div className="p-4 bg-slate-100 dark:bg-slate-900 rounded-full w-16 h-16 flex items-center justify-center mx-auto text-slate-400 dark:text-slate-600">
                  <FileText size={32} />
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-300">No documents found</p>
                  <p className="text-xs text-slate-400 max-w-xs mx-auto">Upload a contract (PDF, DOCX, or TXT) on the right side to start the AI analysis.</p>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200/40 dark:border-slate-800/40 text-[9px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider">
                      <th className="py-3 px-3">Document Name</th>
                      <th className="py-3 px-3">Type</th>
                      <th className="py-3 px-3">Size</th>
                      <th className="py-3 px-3">Uploaded</th>
                      <th className="py-3 px-3">Status</th>
                      <th className="py-3 px-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/20 text-xs">
                    {filteredDocuments.map((doc) => (
                      <tr
                        key={doc.id}
                        onClick={() => handleRowClick(doc)}
                        className={`hover:bg-slate-500/5 transition-all group ${
                          doc.status === 'completed' ? 'cursor-pointer' : ''
                        }`}
                      >
                        <td className="py-4 px-3 font-semibold max-w-[200px] truncate group-hover:text-brand-500 transition-colors" title={doc.filename}>
                          {doc.filename}
                        </td>
                        <td className="py-4 px-3 uppercase text-[9px] font-bold text-slate-400 dark:text-slate-500">{doc.file_type}</td>
                        <td className="py-4 px-3 text-slate-500">{(doc.size_bytes / 1024).toFixed(1)} KB</td>
                        <td className="py-4 px-3 text-slate-500">{new Date(doc.created_at).toLocaleDateString()}</td>
                        <td className="py-4 px-3">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                            doc.status === 'completed' ? 'bg-green-500/10 text-green-600 dark:text-green-400 border border-green-500/10' :
                            doc.status === 'processing' || doc.status === 'uploaded' ? 'bg-yellow-500/10 text-yellow-600 border border-yellow-500/10' :
                            'bg-red-500/10 text-red-600 border border-red-500/10'
                          }`}>
                            {doc.status === 'processing' || doc.status === 'uploaded' ? (
                              <Loader2 size={10} className="animate-spin" />
                            ) : null}
                            {doc.status}
                          </span>
                        </td>
                        <td className="py-4 px-3 text-right">
                          <div className="flex justify-end gap-1.5" onClick={e => e.stopPropagation()}>
                            {doc.status === 'completed' ? (
                              <button
                                onClick={(e) => triggerAnalysis(doc.id, e)}
                                className="p-2 text-slate-400 hover:text-brand-500 dark:hover:text-brand-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                                title="Analyze Document"
                              >
                                <Eye size={14} />
                              </button>
                            ) : null}
                            <button
                              onClick={(e) => handleDelete(doc.id, e)}
                              className="p-2 text-slate-400 hover:text-red-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                              title="Delete"
                            >
                              <Trash2 size={14} />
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
        </div>

        {/* File Upload Zone (Right 1 col) */}
        <div className="space-y-6">
          <div className="glass-premium p-6 rounded-3xl flex flex-col items-center">
            <h2 className="text-base font-bold mb-4 w-full text-left">Upload Contract</h2>
            
            {/* Drag Area */}
            <div
              onDragOver={onDragOver}
              onDragLeave={onDragLeave}
              onDrop={onDrop}
              className={`w-full py-16 border-2 border-dashed rounded-2xl flex flex-col items-center justify-center gap-4 cursor-pointer transition-all duration-300 relative overflow-hidden ${
                isDragOver
                  ? 'border-brand-500 bg-brand-500/5 dark:bg-brand-500/10 shadow-inner scale-[0.98]'
                  : 'border-slate-200 dark:border-slate-800 hover:border-brand-500/40 hover:bg-slate-100/20'
              }`}
              onClick={() => document.getElementById('file-upload-input').click()}
            >
              <input
                id="file-upload-input"
                type="file"
                className="hidden"
                accept=".pdf,.docx,.txt"
                onChange={onFileSelect}
              />
              
              {isUploading ? (
                <>
                  <Loader2 size={36} className="text-brand-600 animate-spin" />
                  <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">Processing file...</span>
                </>
              ) : (
                <>
                  <div className="p-3.5 bg-brand-500/10 text-brand-600 dark:text-brand-400 rounded-full group-hover:scale-110 transition-transform duration-300">
                    <Upload size={22} />
                  </div>
                  <div className="text-center">
                    <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Drag & drop files here</p>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1">or click to browse local files</p>
                  </div>
                </>
              )}
            </div>

            {/* Error Message */}
            {uploadError && (
              <div className="mt-4 p-3.5 w-full bg-red-500/10 border border-red-500/20 rounded-2xl text-xs text-red-600 dark:text-red-400 flex items-start gap-2 animate-slide-up">
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span>{uploadError}</span>
              </div>
            )}

            <div className="mt-6 w-full text-left bg-slate-100/50 dark:bg-slate-900/30 p-4 rounded-xl space-y-2.5 text-[10px] font-semibold text-slate-500 dark:text-slate-400 border border-slate-200/20 dark:border-slate-800/20">
              <span className="block font-bold text-slate-400 uppercase tracking-wider text-[8px]">Supported Formats</span>
              <ul className="list-disc pl-4 space-y-1 font-medium">
                <li>Portable Document Format (.pdf)</li>
                <li>Microsoft Word Files (.docx)</li>
                <li>Plain Text Files (.txt)</li>
                <li>Max file size limit: 15MB</li>
              </ul>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
