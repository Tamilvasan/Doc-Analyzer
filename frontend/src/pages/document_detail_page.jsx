import React, { useState, useEffect, useRef } from 'react';
import { useParams, Link } from 'react-router-dom';
import { documentAPI, analysisAPI } from '../services/api';
import { 
  ArrowLeft, FileText, Download, ShieldAlert, CheckCircle, 
  MessageSquare, Volume2, Mic, MicOff, RefreshCw, Send, AlertTriangle, AlertCircle
} from 'lucide-react';

export default function DocumentDetailPage() {
  const { docId } = useParams();
  const [docMetadata, setDocMetadata] = useState(null);
  const [analysis, setAnalysis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [error, setError] = useState('');

  // Tab selections
  const [leftTab, setLeftTab] = useState('clauses'); // 'clauses' | 'fulltext'
  const [rightTab, setRightTab] = useState('summary'); // 'summary' | 'simple' | 'chat'
  
  // Clause inspection
  const [activeClause, setActiveClause] = useState('Terms_Conditions');

  // Chatbot state
  const [chatInput, setChatInput] = useState('');
  const [chatMessages, setChatMessages] = useState([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const chatEndRef = useRef(null);

  // Load document data
  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError('');
      try {
        const docRes = await documentAPI.getDetails(docId);
        setDocMetadata(docRes.data);
        
        try {
          const analysisRes = await analysisAPI.getAnalysis(docId);
          setAnalysis(analysisRes.data);
        } catch (aErr) {
          if (aErr.response && aErr.response.status === 404) {
            setAnalysis(null);
          } else {
            console.error('Failed to load analysis', aErr);
          }
        }
      } catch (err) {
        console.error('Failed to load document details', err);
        setError('Failed to load document details. Please return to the dashboard.');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [docId]);

  // Load chat history
  useEffect(() => {
    if (rightTab === 'chat' && docMetadata) {
      const loadChat = async () => {
        try {
          const res = await analysisAPI.getChatHistory(docId);
          setChatMessages(res.data);
        } catch (err) {
          console.error('Failed to load chat history', err);
        }
      };
      loadChat();
    }
  }, [rightTab, docId, docMetadata]);

  // Auto-scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // Trigger analysis
  const handleAnalyze = async () => {
    setAnalysisLoading(true);
    setError('');
    try {
      const res = await analysisAPI.analyze(docId);
      setAnalysis(res.data);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.detail || 'AI Analysis failed. Make sure LLM is configured.');
    } finally {
      setAnalysisLoading(false);
    }
  };

  // Submit chat question
  const handleSendChat = async (e) => {
    e?.preventDefault();
    if (!chatInput.trim() || chatLoading) return;

    const userMsg = chatInput.trim();
    setChatInput('');
    setChatLoading(true);

    // Optimistically update UI
    setChatMessages(prev => [...prev, { question: userMsg, answer: 'Thinking...', confidence_score: 0, id: 'temp' }]);

    try {
      const res = await analysisAPI.chat(docId, userMsg);
      setChatMessages(prev => prev.slice(0, -1).concat(res.data));
    } catch (err) {
      console.error(err);
      setChatMessages(prev => prev.slice(0, -1).concat({
        question: userMsg,
        answer: 'Sorry, I encountered an error searching the document. Please try again.',
        confidence_score: 0
      }));
    } finally {
      setChatLoading(false);
    }
  };

  // Web Speech API - Text to Speech
  const handleSpeak = (text) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.95;
      window.speechSynthesis.speak(utterance);
    } else {
      alert('Your browser does not support text-to-speech.');
    }
  };

  // Web Speech API - Speech to Text (Voice Input)
  const handleVoiceInput = () => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert('Your browser does not support Speech Recognition. Try Google Chrome.');
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = false;
    recognition.lang = 'en-US';
    recognition.interimResults = false;

    recognition.onstart = () => {
      setIsListening(true);
    };

    recognition.onerror = (e) => {
      console.error('Speech recognition error', e);
      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.onresult = (event) => {
      const speechToText = event.results[0][0].transcript;
      setChatInput(speechToText);
    };

    recognition.start();
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-4 py-40">
        <RefreshCw size={36} className="animate-spin text-brand-600" />
        <span className="text-sm text-slate-500 font-semibold">Loading analysis workspace...</span>
      </div>
    );
  }

  if (!docMetadata) {
    return (
      <div className="flex-1 p-8 text-center space-y-4">
        <AlertTriangle className="mx-auto text-red-500 animate-pulse" size={48} />
        <h2 className="text-xl font-bold">Document Error</h2>
        <p className="text-slate-500 text-xs">{error || 'The requested document could not be loaded.'}</p>
        <Link to="/dashboard" className="btn-primary inline-flex items-center gap-2">
          <ArrowLeft size={16} /> Return to Dashboard
        </Link>
      </div>
    );
  }

  const clauses = analysis?.clauses || {};
  const currentClauseData = clauses[activeClause];
  const downloadReportUrl = analysisAPI.getReportUrl(docId);

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-500 relative">
      
      {/* Top Header */}
      <header className="h-16 shrink-0 border-b border-slate-200/50 dark:border-slate-800/50 bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl px-6 flex items-center justify-between z-10 shadow-sm">
        <div className="flex items-center gap-3 min-w-0">
          <Link to="/dashboard" className="p-2 text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all">
            <ArrowLeft size={16} />
          </Link>
          <div className="min-w-0">
            <h1 className="font-extrabold text-sm truncate flex items-center gap-2">
              <FileText size={16} className="text-brand-500 shrink-0" />
              {docMetadata.filename}
            </h1>
            <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500">
              Uploaded on {new Date(docMetadata.created_at).toLocaleDateString()} • {(docMetadata.size_bytes/1024).toFixed(1)} KB
            </span>
          </div>
        </div>

        {/* Action Panel */}
        <div className="flex items-center gap-3">
          {analysis && (
            <a 
              href={downloadReportUrl}
              target="_blank" 
              rel="noopener noreferrer"
              className="btn-primary text-xs py-2 px-4 inline-flex items-center gap-2 uppercase tracking-wider font-bold shadow-md shadow-brand-500/10"
            >
              <Download size={14} /> Export Report
            </a>
          )}
          
          <span className={`text-[9px] font-bold px-2.5 py-1 border rounded-full uppercase tracking-wider ${
            docMetadata.status === 'completed' 
              ? 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20' 
              : 'bg-yellow-500/10 text-yellow-600 border-yellow-500/20'
          }`}>
            {docMetadata.status}
          </span>
        </div>
      </header>

      {/* Main Split View */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Left Pane: Document Text / Key Clauses */}
        <div className="w-1/2 border-r border-slate-200/50 dark:border-slate-800/50 flex flex-col overflow-hidden bg-white dark:bg-slate-900">
          
          {/* Tab header */}
          <div className="h-12 border-b border-slate-100 dark:border-slate-800/60 flex items-center px-4 gap-2 shrink-0 bg-slate-50/50 dark:bg-slate-900/50">
            <button
              onClick={() => setLeftTab('clauses')}
              className={`px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider rounded-lg transition-all duration-200 ${
                leftTab === 'clauses'
                  ? 'bg-brand-500 text-white shadow-md shadow-brand-500/10'
                  : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800/40 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              Key Clause Audits
            </button>
            <button
              onClick={() => setLeftTab('fulltext')}
              className={`px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-wider rounded-lg transition-all duration-200 ${
                leftTab === 'fulltext'
                  ? 'bg-brand-500 text-white shadow-md shadow-brand-500/10'
                  : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800/40 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              Full Document Text
            </button>
          </div>

          {/* Tab content */}
          <div className="flex-1 overflow-y-auto p-6">
            {!analysis ? (
              <div className="h-full flex flex-col items-center justify-center text-center gap-4 max-w-xs mx-auto">
                <div className="p-4 bg-yellow-500/10 rounded-full text-yellow-600 border border-yellow-500/20">
                  <ShieldAlert size={36} className="animate-pulse" />
                </div>
                <h3 className="font-bold text-sm">Audit Analysis Required</h3>
                <p className="text-xs text-slate-500 leading-relaxed">
                  This document has not been audited by the AI system yet. Run analysis to extract key clauses, terms, and risks.
                </p>
                <button
                  onClick={handleAnalyze}
                  disabled={analysisLoading}
                  className="btn-primary w-full inline-flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-wider"
                >
                  {analysisLoading ? (
                    <>
                      <RefreshCw className="animate-spin" size={14} />
                      Auditing Clauses...
                    </>
                  ) : (
                    'Audit Document Now'
                  )}
                </button>
              </div>
            ) : leftTab === 'clauses' ? (
              <div className="flex flex-col md:flex-row gap-6 h-full min-h-0">
                
                {/* Clause list */}
                <div className="w-1/3 space-y-1.5 border-r border-slate-100 dark:border-slate-800/60 pr-4 shrink-0 overflow-y-auto">
                  {Object.keys(clauses).map((key) => {
                    const found = clauses[key]?.found;
                    const rLevel = clauses[key]?.risk_level || 'low';
                    const isSelected = activeClause === key;

                    return (
                      <button
                        key={key}
                        onClick={() => setActiveClause(key)}
                        className={`w-full text-left p-3 rounded-xl transition-all duration-200 border relative ${
                          isSelected
                            ? 'bg-slate-100/80 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700/60 text-slate-900 dark:text-white font-bold'
                            : 'text-slate-500 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/20 border-transparent'
                        }`}
                      >
                        <div className="text-xs truncate font-semibold tracking-wide">{key.replace('_', ' ')}</div>
                        {found ? (
                          <span className={`inline-block text-[8px] font-bold px-1.5 py-0.5 rounded mt-1.5 border uppercase tracking-wider ${
                            rLevel === 'high' ? 'bg-red-500/10 text-red-500 border-red-500/20' :
                            rLevel === 'medium' ? 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-500 border-yellow-500/20' :
                            'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20'
                          }`}>
                            {rLevel} Risk
                          </span>
                        ) : (
                          <span className="inline-block text-[8px] font-bold text-slate-400 dark:text-slate-500 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 border border-slate-200/20 dark:border-slate-800/20 rounded mt-1.5 uppercase tracking-wider">
                            Not Found
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>

                {/* Clause detail view */}
                <div className="flex-1 space-y-5 overflow-y-auto">
                  {currentClauseData && currentClauseData.found ? (
                    <>
                      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800/60 pb-3">
                        <h3 className="font-extrabold text-sm tracking-wide text-slate-900 dark:text-white">{activeClause.replace('_', ' ')}</h3>
                        <span className={`px-2.5 py-0.5 border rounded text-[9px] font-bold uppercase tracking-wider ${
                          currentClauseData.risk_level === 'high' ? 'bg-red-500/10 text-red-500 border-red-500/20' :
                          currentClauseData.risk_level === 'medium' ? 'bg-yellow-500/10 text-yellow-600 dark:text-yellow-500 border-yellow-500/20' :
                          'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20'
                        }`}>
                          {currentClauseData.risk_level} Risk
                        </span>
                      </div>

                      {/* Risk Level Bar */}
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-[9px] uppercase tracking-wider font-bold text-slate-400 dark:text-slate-500">
                          <span>Risk Severity Level</span>
                          <span className={`${
                            currentClauseData.risk_level === 'high' ? 'text-red-500' :
                            currentClauseData.risk_level === 'medium' ? 'text-yellow-600' :
                            'text-green-600'
                          }`}>
                            {currentClauseData.risk_level}
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden border border-slate-200/20 dark:border-slate-700/20">
                          <div className={`h-full rounded-full transition-all duration-500 ${
                            currentClauseData.risk_level === 'high' ? 'bg-red-500 w-full' :
                            currentClauseData.risk_level === 'medium' ? 'bg-yellow-500 w-1/2' :
                            'bg-green-500 w-1/4'
                          }`} />
                        </div>
                      </div>

                      <div className="space-y-4 pt-1">
                        <div>
                          <h4 className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">AI Summary</h4>
                          <p className="text-xs text-slate-600 dark:text-slate-400 mt-1.5 leading-relaxed font-medium">
                            {currentClauseData.summary}
                          </p>
                        </div>

                        {currentClauseData.explanation && (
                          <div>
                            <h4 className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Audit Exposition</h4>
                            <p className="text-xs text-slate-700 dark:text-slate-300 mt-1.5 leading-relaxed bg-red-500/5 dark:bg-red-500/5 p-4 rounded-xl border border-red-500/10 font-medium">
                              {currentClauseData.explanation}
                            </p>
                          </div>
                        )}

                        {currentClauseData.text && (
                          <div>
                            <h4 className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-1.5">Verbatim Content</h4>
                            <div className="p-4 bg-slate-50 dark:bg-slate-900 border border-slate-150 dark:border-slate-800/60 rounded-xl max-h-40 overflow-y-auto font-mono text-[10.5px] leading-relaxed text-slate-500 dark:text-slate-400 select-text">
                              "{currentClauseData.text}"
                            </div>
                          </div>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="py-20 text-center text-slate-400 dark:text-slate-600">
                      <CheckCircle className="mx-auto text-green-500/40 mb-3" size={32} />
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-350">Clause Not Found</p>
                      <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1">No language relating to {activeClause.replace('_', ' ')} was detected in this document.</p>
                    </div>
                  )}
                </div>

              </div>
            ) : (
              // Full Text Viewer
              <div className="h-full flex flex-col">
                <div className="flex-1 p-5 bg-slate-50 dark:bg-slate-950 border border-slate-200/50 dark:border-slate-800/50 rounded-2xl overflow-y-auto font-mono text-[11px] leading-relaxed text-slate-600 dark:text-slate-400 select-text">
                  <pre className="whitespace-pre-wrap font-sans">
                    {docMetadata.file_type === 'pdf' ? `[Scanned/Text Extract: ${docMetadata.filename}]\n\n` : ''}
                    {currentClauseData?.text 
                      ? `... ${currentClauseData.text} ...`
                      : 'The full plain text structure of this contract has been chunked and indexed into the FAISS database. Use the "Key Clause Audits" tab to check individual legal details, or query the chatbot on the right.'
                    }
                  </pre>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Pane: AI Summary / Simplified / Chatbot */}
        <div className="w-1/2 flex flex-col overflow-hidden bg-slate-100/50 dark:bg-slate-900/30">
          
          {/* Tab selector */}
          <div className="h-12 border-b border-slate-200/40 dark:border-slate-800/40 flex items-center px-6 gap-6 shrink-0 bg-white/40 dark:bg-slate-900/40">
            <button
              onClick={() => setRightTab('summary')}
              className={`h-full text-xs font-bold uppercase tracking-wider border-b-2 transition-all duration-200 ${
                rightTab === 'summary'
                  ? 'border-brand-500 text-brand-600 dark:text-brand-400'
                  : 'border-transparent text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              Executive Summary
            </button>
            <button
              onClick={() => setRightTab('simple')}
              className={`h-full text-xs font-bold uppercase tracking-wider border-b-2 transition-all duration-200 ${
                rightTab === 'simple'
                  ? 'border-brand-500 text-brand-600 dark:text-brand-400'
                  : 'border-transparent text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              Simplified Terms
            </button>
            <button
              onClick={() => setRightTab('chat')}
              className={`h-full text-xs font-bold uppercase tracking-wider border-b-2 transition-all duration-200 ${
                rightTab === 'chat'
                  ? 'border-brand-500 text-brand-600 dark:text-brand-400'
                  : 'border-transparent text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
              }`}
            >
              Document Chatbot
            </button>
          </div>

          {/* Tab content */}
          <div className="flex-1 overflow-y-auto p-6 flex flex-col min-h-0">
            {!analysis ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center text-slate-400 dark:text-slate-600 gap-2">
                <MessageSquare size={36} className="opacity-40" />
                <p className="text-xs font-bold">Audit must be completed before visual breakdown is displayed.</p>
              </div>
            ) : rightTab === 'summary' ? (
              <div className="space-y-6">
                <div>
                  <h3 className="font-extrabold text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">Executive Summary</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm border border-slate-200/20 dark:border-slate-800/40 font-medium">
                    {analysis.summary}
                  </p>
                </div>
                
                <div>
                  <h3 className="font-extrabold text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">Legal Liability Assessment</h3>
                  <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm border border-slate-200/20 dark:border-slate-800/40 space-y-3 font-medium">
                    <div className="flex items-center gap-3">
                      <span className={`px-2.5 py-0.5 rounded text-[9px] font-bold uppercase border tracking-wider ${
                        analysis.risk_rating === 'high' ? 'bg-red-500/10 text-red-500 border-red-500/20' :
                        analysis.risk_rating === 'medium' ? 'bg-yellow-500/10 text-yellow-600 border-yellow-500/20' :
                        'bg-green-500/10 text-green-600 border-green-500/20'
                      }`}>
                        Overall Risk: {analysis.risk_rating}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {analysis.risk_explanation || 'No overall risk explanation compiled.'}
                    </p>
                  </div>
                </div>
              </div>
            ) : rightTab === 'simple' ? (
              <div className="space-y-4">
                <h3 className="font-extrabold text-[10px] text-slate-400 dark:text-slate-500 uppercase tracking-wider mb-2">Plain Language Explanation</h3>
                <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl shadow-sm border border-slate-200/20 dark:border-slate-800/40 space-y-4 font-medium">
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    {analysis.simplified_explanation || 'No layman explanation compiled.'}
                  </p>
                  <div className="p-3 bg-brand-500/5 rounded-xl border border-brand-500/10 text-[10px] text-brand-600 dark:text-brand-400 flex items-start gap-2">
                    <AlertCircle size={14} className="shrink-0 mt-0.5 text-brand-500" />
                    <span>💡 <b>Layperson advice:</b> Key obligations and covenants are simplified above. Do not skip reading the original clauses to ensure perfect formal clarity.</span>
                  </div>
                </div>
              </div>
            ) : (
              // Chatbot (RAG) Tab
              <div className="flex-1 flex flex-col overflow-hidden h-full min-h-0 bg-white dark:bg-slate-900 border border-slate-200/40 dark:border-slate-800/50 rounded-2xl shadow-sm">
                
                {/* Chat header info */}
                <div className="p-3 bg-slate-50 dark:bg-slate-900/80 border-b border-slate-200/20 dark:border-slate-800/40 flex items-center justify-between text-[10px] font-bold text-slate-400 uppercase tracking-wider shrink-0">
                  <span>Context: FAISS Vector Store</span>
                  <span className="text-green-500 flex items-center gap-1.5"><span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-ping"></span>Agent Ready</span>
                </div>

                {/* Messages stream */}
                <div className="flex-1 overflow-y-auto p-4 space-y-4 min-h-0 select-text">
                  {chatMessages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center text-slate-400 dark:text-slate-600 py-10">
                      <MessageSquare size={36} className="mb-2 text-brand-500/30" />
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-350">Legal Query Chatbot</p>
                      <p className="text-[10px] max-w-xs mt-1 leading-relaxed">Ask questions like: "What is the liability cap?" or "When does the NDA expire?"</p>
                    </div>
                  ) : (
                    chatMessages.map((msg, idx) => (
                      <div key={idx} className="space-y-3">
                        {/* User Question */}
                        <div className="flex justify-end">
                          <div className="bg-gradient-to-r from-brand-600 to-royal-600 text-white px-4 py-2.5 rounded-2xl rounded-tr-none text-xs max-w-[85%] shadow-md shadow-brand-500/10 font-medium">
                            {msg.question}
                          </div>
                        </div>

                        {/* Bot Answer */}
                        <div className="flex justify-start items-start gap-2.5">
                          <div className="w-6.5 h-6.5 rounded-full bg-gradient-to-tr from-brand-600 to-royal-600 text-white font-extrabold text-[9px] flex items-center justify-center shrink-0 border border-slate-200/10">
                            LG
                          </div>
                          <div className="bg-slate-100/80 dark:bg-slate-800/50 text-slate-800 dark:text-slate-200 px-4 py-2.5 rounded-2xl rounded-tl-none text-xs max-w-[85%] space-y-2 relative group shadow-sm border border-slate-200/20 dark:border-slate-800/20">
                            <p className="leading-relaxed whitespace-pre-wrap font-medium">{msg.answer}</p>
                            
                            {/* Answer actions */}
                            {msg.id !== 'temp' && (
                              <div className="flex items-center justify-between gap-4 pt-2 border-t border-slate-200/20 dark:border-slate-700/20 text-[9px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                                <span className="flex items-center gap-1">
                                  AI Confidence: {msg.confidence_score}%
                                </span>
                                <button
                                  onClick={() => handleSpeak(msg.answer)}
                                  className="text-slate-400 hover:text-brand-500 p-0.5 rounded transition-colors"
                                  title="Speak Answer"
                                >
                                  <Volume2 size={12} />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                  <div ref={chatEndRef} />
                </div>

                {/* Input box */}
                <form onSubmit={handleSendChat} className="p-3 border-t border-slate-200/20 dark:border-slate-800/40 bg-slate-50 dark:bg-slate-900/40 flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={handleVoiceInput}
                    className={`p-2.5 rounded-xl border transition-all ${
                      isListening
                        ? 'bg-red-500/10 border-red-500 text-red-500 animate-pulse'
                        : 'border-slate-200/80 dark:border-slate-850 text-slate-400 hover:text-brand-500 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                    title={isListening ? 'Listening...' : 'Voice Input'}
                  >
                    {isListening ? <MicOff size={15} /> : <Mic size={15} />}
                  </button>
                  
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder={isListening ? 'Listening...' : 'Ask about the document...'}
                    disabled={chatLoading || isListening}
                    className="flex-1 bg-white dark:bg-slate-950 border border-slate-250 dark:border-slate-850 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 rounded-xl px-4 py-2.5 text-xs outline-none text-slate-800 dark:text-slate-200 transition-all placeholder:text-slate-400/80"
                  />
                  
                  <button
                    type="submit"
                    disabled={!chatInput.trim() || chatLoading}
                    className="p-2.5 bg-brand-500 hover:bg-brand-600 text-white rounded-xl active:scale-95 disabled:opacity-50 disabled:pointer-events-none transition-all shadow-md shadow-brand-500/10"
                  >
                    <Send size={15} />
                  </button>
                </form>

              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
