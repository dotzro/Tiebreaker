import React, { useState, useEffect, useRef } from 'react';
import {
  Brain,
  Scale,
  ShieldCheck,
  AlertTriangle,
  TrendingUp,
  Plus,
  Trash2,
  Settings,
  Send,
  RefreshCw,
  FileText,
  CheckCircle,
  HelpCircle,
  ArrowRight,
  ChevronRight,
  Sparkles,
  Clock,
  DollarSign,
  AlertOctagon,
  Printer,
  X,
  Sliders,
  Check,
  ChevronDown,
  ChevronUp,
  Lock,
  MessageSquare,
  FileSpreadsheet,
  Zap,
  Info
} from 'lucide-react';
import {
  DecisionSession,
  DecisionOption,
  EvaluationCriterion,
  MatrixScore,
  DecisionAnalysisResults,
  UserPreferences,
  RiskItem
} from './types';
import { DEFAULT_PREFERENCES, PRESET_DECISIONS } from './data';

export default function App() {
  // --- STATE ---
  const [sessions, setSessions] = useState<DecisionSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'context' | 'matrix' | 'chat' | 'analysis'>('context');
  
  // Modals & UI States
  const [showPreferences, setShowPreferences] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [apiHealth, setApiHealth] = useState<'testing' | 'ok' | 'error'>('testing');
  
  // Multi-Framework Loading sequence text indicators
  const [analysisPhase, setAnalysisPhase] = useState<string>('');
  
  // Personal Preferences State
  const [userPrefs, setUserPrefs] = useState<UserPreferences>(DEFAULT_PREFERENCES);

  // Header Expansion State
  const [isHeaderExpanded, setIsHeaderExpanded] = useState(true);

  // Inline Header Editing States
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [isEditingDesc, setIsEditingDesc] = useState(false);
  const [tempTitle, setTempTitle] = useState('');
  const [tempDesc, setTempDesc] = useState('');
  const [isEditingDeadline, setIsEditingDeadline] = useState(false);
  const [tempDeadline, setTempDeadline] = useState('');
  const [isEditingBudget, setIsEditingBudget] = useState(false);
  const [tempBudget, setTempBudget] = useState('');

  const startEditingTitle = () => {
    if (!activeSession) return;
    setTempTitle(activeSession.title);
    setIsEditingTitle(true);
  };

  const saveTitle = () => {
    if (tempTitle.trim() && activeSession && tempTitle !== activeSession.title) {
      handleUpdateSessionField('title', tempTitle.trim());
    }
    setIsEditingTitle(false);
  };

  const startEditingDesc = () => {
    if (!activeSession) return;
    setTempDesc(activeSession.description);
    setIsEditingDesc(true);
  };

  const saveDesc = () => {
    if (activeSession && tempDesc !== activeSession.description) {
      handleUpdateSessionField('description', tempDesc);
    }
    setIsEditingDesc(false);
  };

  const startEditingDeadline = () => {
    if (!activeSession) return;
    setTempDeadline(activeSession.deadline || '');
    setIsEditingDeadline(true);
  };

  const saveDeadline = () => {
    if (activeSession) {
      handleUpdateSessionField('deadline', tempDeadline);
    }
    setIsEditingDeadline(false);
  };

  const startEditingBudget = () => {
    if (!activeSession) return;
    setTempBudget(activeSession.budget || '');
    setIsEditingBudget(true);
  };

  const saveBudget = () => {
    if (activeSession) {
      handleUpdateSessionField('budget', tempBudget);
    }
    setIsEditingBudget(false);
  };

  // Chat scroll anchor
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // --- INITIALIZATION ---
  useEffect(() => {
    // 1. Load general user preferences or fallback
    const savedPrefs = localStorage.getItem('tiebreaker_user_preferences');
    if (savedPrefs) {
      try {
        setUserPrefs(JSON.parse(savedPrefs));
      } catch (e) {
        setUserPrefs(DEFAULT_PREFERENCES);
      }
    } else {
      localStorage.setItem('tiebreaker_user_preferences', JSON.stringify(DEFAULT_PREFERENCES));
    }

    // 2. Load decision sessions or seed default presets
    const savedSessions = localStorage.getItem('tiebreaker_sessions');
    if (savedSessions) {
      try {
        const parsed = JSON.parse(savedSessions);
        if (parsed && parsed.length > 0) {
          setSessions(parsed);
          setActiveSessionId(parsed[0].id);
        } else {
          loadPresets();
        }
      } catch (e) {
        loadPresets();
      }
    } else {
      loadPresets();
    }

    // 3. Test API Health
    fetch('/api/health')
      .then((res) => {
        if (res.ok) setApiHealth('ok');
        else setApiHealth('error');
      })
      .catch(() => setApiHealth('error'));
  }, []);

  const loadPresets = () => {
    setSessions(PRESET_DECISIONS);
    setActiveSessionId(PRESET_DECISIONS[0].id);
    localStorage.setItem('tiebreaker_sessions', JSON.stringify(PRESET_DECISIONS));
  };

  // --- SYNCHRONIZATION ---
  const saveSessionsToStorage = (updatedSessions: DecisionSession[]) => {
    setSessions(updatedSessions);
    localStorage.setItem('tiebreaker_sessions', JSON.stringify(updatedSessions));
  };

  const handleSavePreferences = (newPrefs: UserPreferences) => {
    setUserPrefs(newPrefs);
    localStorage.setItem('tiebreaker_user_preferences', JSON.stringify(newPrefs));
    
    // Propagate updated user preferences into the active session to customize future LLM requests.
    if (activeSessionId) {
      const updated = sessions.map(s => {
        if (s.id === activeSessionId) {
          return { ...s, preferences: newPrefs, updatedAt: new Date().toISOString() };
        }
        return s;
      });
      saveSessionsToStorage(updated);
    }
    setShowPreferences(false);
  };

  // --- ACTIVE SESSION SELECTION ---
  const activeSession = sessions.find((s) => s.id === activeSessionId) || null;

  useEffect(() => {
    if (activeTab === 'chat') {
      scrollToBottom();
    }
  }, [activeTab, activeSession?.chatHistory?.length]);

  const scrollToBottom = () => {
    setTimeout(() => {
      chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, 100);
  };

  // --- SCORE HELPERS ---
  const getMatrixScoreValue = (session: DecisionSession, optionId: string, criterionId: string): number => {
    const found = session.scores.find((s) => s.optionId === optionId && s.criterionId === criterionId);
    return found ? found.score : 5; // default to 5 in score interface
  };

  const getMatrixRationale = (session: DecisionSession, optionId: string, criterionId: string): string => {
    const found = session.scores.find((s) => s.optionId === optionId && s.criterionId === criterionId);
    return found ? found.rationale : '';
  };

  const handleUpdateMatrixScore = (optionId: string, criterionId: string, score: number) => {
    if (!activeSession) return;
    const currentScores = [...activeSession.scores];
    const index = currentScores.findIndex((s) => s.optionId === optionId && s.criterionId === criterionId);
    
    if (index > -1) {
      currentScores[index] = { ...currentScores[index], score };
    } else {
      currentScores.push({ optionId, criterionId, score, rationale: '' });
    }

    const updated = sessions.map((s) => {
      if (s.id === activeSessionId) {
        return { ...s, scores: currentScores, updatedAt: new Date().toISOString() };
      }
      return s;
    });
    saveSessionsToStorage(updated);
  };

  const handleUpdateMatrixRationale = (optionId: string, criterionId: string, rationale: string) => {
    if (!activeSession) return;
    const currentScores = [...activeSession.scores];
    const index = currentScores.findIndex((s) => s.optionId === optionId && s.criterionId === criterionId);

    if (index > -1) {
      currentScores[index] = { ...currentScores[index], rationale };
    } else {
      currentScores.push({ optionId, criterionId, score: 5, rationale });
    }

    const updated = sessions.map((s) => {
      if (s.id === activeSessionId) {
        return { ...s, scores: currentScores, updatedAt: new Date().toISOString() };
      }
      return s;
    });
    saveSessionsToStorage(updated);
  };

  const calculateNormalizedScore = (session: DecisionSession, optionId: string): number => {
    if (session.criteria.length === 0) return 0;
    let totalWeights = 0;
    let weightedSum = 0;
    session.criteria.forEach((c) => {
      const score = getMatrixScoreValue(session, optionId, c.id);
      weightedSum += score * c.weight;
      totalWeights += c.weight;
    });
    return totalWeights > 0 ? (weightedSum / totalWeights) : 0;
  };

  // --- ACTIONS: SESSION CRUD ---
  const handleCreateNewSession = () => {
    const newId = `session-${Date.now()}`;
    const newSession: DecisionSession = {
      id: newId,
      title: 'New Unspecified Decision',
      description: 'Briefly summarize the decision core choice here.',
      stakes: 'Medium',
      deadline: '',
      budget: '',
      constraints: '',
      successCriteria: '',
      options: [
        { id: `opt-${Date.now()}-1`, name: 'Option Alpha', description: 'Describe the first choice option pathway.' },
        { id: `opt-${Date.now()}-2`, name: 'Option Beta', description: 'Describe the second choice option pathway.' }
      ],
      criteria: [
        { id: `crit-${Date.now()}-1`, name: 'Financial Quality/ROI', weight: 8, description: 'Direct economic benefits, salary, profit, or investments.' },
        { id: `crit-${Date.now()}-2`, name: 'Personal Alignment', weight: 7, description: 'Happiness, values integrity, or mental wellness.' }
      ],
      scores: [],
      analysisResults: null,
      preferences: userPrefs,
      chatHistory: [
        {
          id: 'msg-init',
          role: 'model',
          message: 'Initialize workspace. Let me help you with "New Unspecified Decision". Please specify the detailed context, stakeholders, financial budgets, and dates in the "Define" tab, or write here to define them together.',
          timestamp: new Date().toISOString()
        }
      ],
      updatedAt: new Date().toISOString()
    };

    const updated = [newSession, ...sessions];
    saveSessionsToStorage(updated);
    setActiveSessionId(newId);
    setActiveTab('context');
  };

  const handleDeleteSession = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Are you absolutely sure you want to delete this decision session? This action is irreversible.')) {
      const filtered = sessions.filter((s) => s.id !== id);
      saveSessionsToStorage(filtered);
      if (activeSessionId === id && filtered.length > 0) {
        setActiveSessionId(filtered[0].id);
      } else if (filtered.length === 0) {
        setActiveSessionId('');
      }
    }
  };

  const handleUpdateSessionField = (fieldName: keyof DecisionSession, value: any) => {
    if (!activeSession) return;
    const updated = sessions.map((s) => {
      if (s.id === activeSessionId) {
        return { ...s, [fieldName]: value, updatedAt: new Date().toISOString() };
      }
      return s;
    });
    saveSessionsToStorage(updated);
  };

  // --- ACTIONS: CONTEXT CRUD ---
  const handleAddOption = () => {
    if (!activeSession) return;
    const newOption: DecisionOption = {
      id: `opt-${Date.now()}`,
      name: 'New Option',
      description: 'Describe this alternative candidate path details.'
    };
    const updatedOptions = [...activeSession.options, newOption];
    handleUpdateSessionField('options', updatedOptions);
  };

  const handleUpdateOption = (optionId: string, name: string, description: string) => {
    if (!activeSession) return;
    const updatedOptions = activeSession.options.map((o) => {
      if (o.id === optionId) return { ...o, name, description };
      return o;
    });
    handleUpdateSessionField('options', updatedOptions);
  };

  const handleDeleteOption = (optionId: string) => {
    if (!activeSession) return;
    if (activeSession.options.length <= 1) {
      alert('You must have at least one option path to perform structured decision mapping!');
      return;
    }
    const filteredOptions = activeSession.options.filter((o) => o.id !== optionId);
    const filteredScores = activeSession.scores.filter((s) => s.optionId !== optionId);
    
    // Update multiple fields
    const updated = sessions.map((s) => {
      if (s.id === activeSessionId) {
        return {
          ...s,
          options: filteredOptions,
          scores: filteredScores,
          updatedAt: new Date().toISOString()
        };
      }
      return s;
    });
    saveSessionsToStorage(updated);
  };

  const handleAddCriterion = () => {
    if (!activeSession) return;
    const newCrit: EvaluationCriterion = {
      id: `crit-${Date.now()}`,
      name: 'New Criterion',
      weight: 5,
      description: 'Define evaluation parameters for this item'
    };
    const updatedCriteria = [...activeSession.criteria, newCrit];
    handleUpdateSessionField('criteria', updatedCriteria);
  };

  const handleUpdateCriterion = (critId: string, name: string, weight: number, description?: string) => {
    if (!activeSession) return;
    const updatedCriteria = activeSession.criteria.map((c) => {
      if (c.id === critId) return { ...c, name, weight, description };
      return c;
    });
    handleUpdateSessionField('criteria', updatedCriteria);
  };

  const handleDeleteCriterion = (critId: string) => {
    if (!activeSession) return;
    if (activeSession.criteria.length <= 1) {
      alert('You must utilize at least one weighted evaluation criterion for comparative metrics!');
      return;
    }
    const filteredCriteria = activeSession.criteria.filter((c) => c.id !== critId);
    const filteredScores = activeSession.scores.filter((s) => s.criterionId !== critId);

    const updated = sessions.map((s) => {
      if (s.id === activeSessionId) {
        return {
          ...s,
          criteria: filteredCriteria,
          scores: filteredScores,
          updatedAt: new Date().toISOString()
        };
      }
      return s;
    });
    saveSessionsToStorage(updated);
  };

  const handleCommitSandboxWeights = (updatedWeights: { id: string; weight: number }[]) => {
    if (!activeSession) return;
    const updatedCriteria = activeSession.criteria.map((c) => {
      const match = updatedWeights.find(w => w.id === c.id);
      if (match) {
        return { ...c, weight: match.weight };
      }
      return c;
    });
    handleUpdateSessionField('criteria', updatedCriteria);
  };

  // --- ACTIONS: CHAT COPILOT ---
  const handleSendChat = async () => {
    if (!activeSession || !chatInput.trim() || isSendingChat) return;

    const userMsg = chatInput.trim();
    setChatInput('');

    // 1. Immediately append User message to local timeline
    const userMessageObj = {
      id: `msg-user-${Date.now()}`,
      role: 'user' as const,
      message: userMsg,
      timestamp: new Date().toISOString()
    };

    const sessionWithUserMsg = {
      ...activeSession,
      chatHistory: [...activeSession.chatHistory, userMessageObj],
      updatedAt: new Date().toISOString()
    };

    const intermediateSessions = sessions.map((s) => {
      if (s.id === activeSessionId) return sessionWithUserMsg;
      return s;
    });
    saveSessionsToStorage(intermediateSessions);
    setIsSendingChat(true);

    try {
      const response = await fetch('/api/decision/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session: sessionWithUserMsg,
          userMessage: userMsg
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'The system could not resolve the AI strategy response.');
      }

      const data = await response.json();

      // 2. Append Model response
      const modelMessageObj = {
        id: `msg-model-${Date.now()}`,
        role: 'model' as const,
        message: data.message,
        timestamp: new Date().toISOString()
      };

      const finalSessions = sessions.map((s) => {
        if (s.id === activeSessionId) {
          return {
            ...s,
            chatHistory: [...sessionWithUserMsg.chatHistory, modelMessageObj],
            updatedAt: new Date().toISOString()
          };
        }
        return s;
      });
      saveSessionsToStorage(finalSessions);
    } catch (e: any) {
      console.error(e);
      // Append model warning error
      const modelErrorObj = {
        id: `msg-model-error-${Date.now()}`,
        role: 'model' as const,
        message: `**System Integration Notice:** Fail to trigger Gemini. ${e.message || 'Please check that GEMINI_API_KEY is defined in the workspace Secrets Panel'}.`,
        timestamp: new Date().toISOString()
      };
      
      const errorSessions = sessions.map((s) => {
        if (s.id === activeSessionId) {
          return {
            ...s,
            chatHistory: [...sessionWithUserMsg.chatHistory, modelErrorObj],
            updatedAt: new Date().toISOString()
          };
        }
        return s;
      });
      saveSessionsToStorage(errorSessions);
    } finally {
      setIsSendingChat(false);
    }
  };

  const triggerChatChip = (promptText: string) => {
    setChatInput(promptText);
    setTimeout(() => {
      // Small timeout to allow input setting state to settle
      const inputEl = document.getElementById('chat-input-field');
      if (inputEl) inputEl.focus();
    }, 50);
  };

  // --- ACTIONS: MULTI-FRAMEWORK DECISION ANALYSIS ---
  const handleExecuteAnalysis = async () => {
    if (!activeSession || isAnalyzing) return;
    
    setIsAnalyzing(true);
    setAnalysisError(null);
    setAnalysisPhase('Compiling weighted score matrix data...');

    // Phase loading simulation animation sequences for high-quality psychological aesthetics
    const phases = [
      'Extracting options metadata and specific constraints...',
      'Mapping criteria weights from current User Persona...',
      'Simulating First-Order and Second-Order ripple dynamics...',
      'Constructing SWOT parameters for each consideration...',
      'Generating comparative cost-benefit estimations...',
      'Executing Regret Minimization algorithms over 10-year horizons...',
      'Performing adversarial Red Team Devil\'s Advocate challenge on lead candidate...',
      'Modeling worst-case catastrophic Premortem failures...',
      'Auditing user text for Sunk Cost and Loss Aversion cognitive biases...',
      'Calculating final Decision intelligence recommendation outcome...'
    ];

    let phaseIndex = 0;
    const interval = setInterval(() => {
      if (phaseIndex < phases.length) {
        setAnalysisPhase(phases[phaseIndex]);
        phaseIndex++;
      }
    }, 1800);

    try {
      const response = await fetch('/api/decision/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session: activeSession })
      });

      clearInterval(interval);

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to complete analysis. Verify server status.');
      }

      const { results } = await response.json();

      const updated = sessions.map((s) => {
        if (s.id === activeSessionId) {
          return {
            ...s,
            analysisResults: results,
            updatedAt: new Date().toISOString()
          };
        }
        return s;
      });
      saveSessionsToStorage(updated);
      setActiveTab('analysis');
    } catch (e: any) {
      clearInterval(interval);
      console.error(e);
      setAnalysisError(
        e.message || 'API integration failed. Ensure you have added GEMINI_API_KEY inside the secure secrets panel.'
      );
    } finally {
      setIsAnalyzing(false);
      setAnalysisPhase('');
    }
  };

  return (
    <div className="min-h-screen lg:h-screen bg-slate-50 text-slate-800 font-sans flex flex-col antialiased selection:bg-slate-200 lg:overflow-hidden">
      
      {/* ----------------- TOP UTILITY HEADER ----------------- */}
      <header className="bg-white border-b border-neutral-200 py-3 px-6 flex justify-between items-center z-10 no-print">
        <div className="flex items-center gap-3">
          <div className="relative w-9 h-9 flex items-center justify-center bg-white border border-neutral-100 rounded-xl shadow-xs">
            <Brain className="w-5.5 h-5.5 text-blue-600 animate-pulse" />
            <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-red-500" />
            <span className="absolute bottom-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-green-500" />
            <span className="absolute bottom-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-yellow-500" />
          </div>
          <div>
            <h1 className="text-base font-medium tracking-tight text-neutral-800 flex items-center gap-2">
              <span className="font-bold text-neutral-900">Google</span>
              <span className="text-neutral-500 font-normal">Tiebreaker</span>
              <span className="text-[10px] bg-blue-50 text-blue-600 border border-blue-100 px-2 py-0.5 rounded-full font-semibold font-sans">Workspace</span>
            </h1>
            <p className="text-[10px] text-neutral-400 font-medium">Enterprise Decision Intelligence Suite</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center gap-2 text-xs text-neutral-500 bg-neutral-50 border border-neutral-200 px-3 py-1.5 rounded-full">
            <span className={`w-2 h-2 rounded-full ${apiHealth === 'ok' ? 'bg-emerald-500' : 'bg-amber-400'} animate-pulse`} />
            <span className="font-medium text-neutral-600">
              {apiHealth === 'ok' ? 'Cloud Server Connected' : 'Local Sandbox Mode'}
            </span>
          </div>

          <button
            onClick={() => setShowPreferences(true)}
            id="prefs-toggle-btn"
            className="flex items-center gap-2 text-xs font-semibold text-neutral-700 hover:text-blue-600 hover:bg-blue-50 hover:border-blue-200 bg-white border border-neutral-200 px-4 py-2 rounded-full transition-all cursor-pointer shadow-xs"
          >
            <Settings className="w-3.5 h-3.5 text-neutral-500" />
            Preferences
          </button>
        </div>
      </header>

      {/* ----------------- WORKSPACE BODY ----------------- */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0 relative lg:overflow-hidden">
        
        {/* SIDEBAR: SESSION NAVIGATOR (no-print) */}
        <aside className="w-full lg:w-72 bg-neutral-50 text-neutral-700 flex flex-col border-r border-neutral-200 no-print lg:h-full lg:overflow-hidden">
          
          <div className="p-4 flex justify-between items-center border-b border-neutral-200 bg-neutral-50">
            <span className="text-xs font-bold font-sans tracking-widest text-neutral-500 uppercase">
              DECISION LABS ({sessions.length})
            </span>
            <button
              onClick={handleCreateNewSession}
              id="new-decision-btn"
              className="flex items-center gap-1.5 text-xs bg-blue-600 hover:bg-blue-700 text-white font-bold px-3 py-1.5 rounded-full cursor-pointer transition-all shadow-sm hover:shadow active:scale-95"
            >
              <Plus className="w-3.5 h-3.5 text-white" />
              <span>New</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {sessions.length === 0 ? (
              <div className="text-center py-8 text-neutral-400 text-xs font-medium">
                No decisions configured. Click "+ New" to begin.
              </div>
            ) : (
              sessions.map((s) => {
                const isActive = s.id === activeSessionId;
                const hasResults = s.analysisResults !== null;
                const progressWeighted = s.scores.length > 0;

                return (
                  <div
                    key={s.id}
                    onClick={() => {
                      setActiveSessionId(s.id);
                      setAnalysisError(null);
                    }}
                    className={`group relative p-3 rounded-xl cursor-pointer transition-all border text-left ${
                      isActive
                        ? 'bg-blue-50/70 border-blue-100 text-blue-900 shadow-xs'
                        : 'bg-transparent border-transparent text-neutral-600 hover:bg-neutral-200/50 hover:text-neutral-900'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-1 pr-6">
                      <span className={`font-bold text-xs line-clamp-1 ${isActive ? 'text-blue-900' : 'text-neutral-800'}`}>
                        {s.title || 'Untitled Decision'}
                      </span>
                      <button
                        onClick={(e) => handleDeleteSession(s.id, e)}
                        className={`opacity-0 group-hover:opacity-100 p-0.5 rounded transition-all absolute right-2 top-2.5 z-10 ${isActive ? 'text-blue-700 hover:text-red-600' : 'text-neutral-400 hover:text-red-600'}`}
                        title="Delete Session"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <p className={`text-[11px] line-clamp-2 leading-relaxed mb-2 ${isActive ? 'text-blue-800/80' : 'text-neutral-500'}`}>
                      {s.description || 'No description provided.'}
                    </p>

                    <div className={`flex items-center justify-between mt-2 pt-2 border-t ${isActive ? 'border-blue-100' : 'border-neutral-200'}`}>
                      <span className={`text-[9px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide ${
                        s.stakes === 'Life-Changing' ? 'bg-red-50 text-red-700 border border-red-100' :
                        s.stakes === 'High' ? 'bg-amber-50 text-amber-700 border border-amber-100' :
                        s.stakes === 'Medium' ? 'bg-blue-50 text-blue-700 border border-blue-100' :
                        'bg-neutral-100 text-neutral-600'
                      }`}>
                        {s.stakes || 'Medium'} stakes
                      </span>

                      <div className="flex gap-1.5 items-center">
                        {progressWeighted && (
                          <span className={`text-[9px] font-medium flex items-center gap-0.5 ${isActive ? 'text-blue-800' : 'text-neutral-500'}`} title="Score Matrix Active">
                            <Sliders className="w-2.5 h-2.5" /> Matrix
                          </span>
                        )}
                        {hasResults && (
                          <span className="text-[9px] font-semibold flex items-center gap-0.5 bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded-full" title="AI analyzed">
                            <Sparkles className="w-2.5 h-2.5 text-blue-600" /> Core
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* PRESENTS RELOADER PIN */}
          <div className="p-4 border-t border-neutral-200 bg-neutral-50 flex flex-col gap-2">
            <div className="text-[10px] text-neutral-500 leading-snug font-medium">
              Restore high & medium stakes case studies.
            </div>
            <button
              onClick={() => {
                if(confirm("Import and restore initial preset decisions? Any local matches will be reset.")) {
                  loadPresets();
                }
              }}
              className="text-[11px] font-bold text-neutral-700 hover:text-neutral-900 bg-white hover:bg-neutral-100 py-2 rounded-full border border-neutral-300 text-center transition-all cursor-pointer shadow-xs"
            >
              Reset to Examples
            </button>
          </div>
        </aside>

        {/* MAIN PANEL */}
        <main className="flex-1 flex flex-col min-h-0 bg-[#f8f9fa] lg:overflow-hidden">
          
          {activeSession ? (
            <div className="flex-1 flex flex-col min-h-0">
              
              {/* TOP HEADER DETAILS (Stakes, Dates, Goals) */}
              <div className="bg-gradient-to-b from-white to-neutral-50/30 border-b border-neutral-200 px-6 pt-5 pb-0 no-print">
                <div className="max-w-7xl mx-auto">
                  {isHeaderExpanded ? (
                    <div className="flex flex-col lg:flex-row lg:justify-between lg:items-start gap-6 pb-1">
                      
                      {/* Left Column: Colored side accent + Title & Description (Editable) */}
                      <div className="flex-1 min-w-0">
                        <div className={`border-l-4 ${
                          activeSession.stakes === 'Life-Changing' ? 'border-rose-500' :
                          activeSession.stakes === 'High' ? 'border-amber-500' :
                          activeSession.stakes === 'Medium' ? 'border-blue-500' :
                          'border-neutral-400'
                        } pl-4 space-y-1.5`}>
                          
                          {/* Title Section */}
                          <div className="flex items-center gap-2 max-w-full">
                            {isEditingTitle ? (
                              <div className="flex items-center gap-1.5 w-full max-w-3xl animate-fade-in">
                                <input
                                  type="text"
                                  value={tempTitle}
                                  onChange={(e) => setTempTitle(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') saveTitle();
                                    if (e.key === 'Escape') setIsEditingTitle(false);
                                  }}
                                  autoFocus
                                  className="text-xl md:text-2xl font-bold font-sans text-neutral-900 bg-neutral-50 border border-neutral-300 rounded-xl px-3 py-1 focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-full"
                                />
                                <button
                                  onClick={saveTitle}
                                  className="p-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl transition cursor-pointer shrink-0 shadow-sm"
                                  title="Save title"
                                >
                                  <Check className="w-4 h-4" />
                                </button>
                                <button
                                  onClick={() => setIsEditingTitle(false)}
                                  className="p-2 bg-neutral-200 hover:bg-neutral-300 text-neutral-600 rounded-xl transition cursor-pointer shrink-0"
                                  title="Cancel"
                                >
                                  <X className="w-4 h-4" />
                                </button>
                              </div>
                            ) : (
                              <h2 
                                onClick={startEditingTitle}
                                className="group relative text-xl md:text-2xl font-extrabold font-sans text-neutral-900 tracking-tight cursor-pointer hover:bg-neutral-100/75 rounded-lg px-2 -mx-2 py-0.5 transition-all inline-flex items-center gap-2 max-w-full"
                                title="Click to edit decision title inline"
                              >
                                <span className="truncate">{activeSession.title}</span>
                                <span className="opacity-0 group-hover:opacity-100 transition-opacity text-[10px] font-bold text-neutral-400 tracking-wider uppercase shrink-0 font-mono flex items-center gap-1 bg-white border border-neutral-200 px-1.5 py-0.5 rounded-md">
                                  edit
                                </span>
                              </h2>
                            )}
                          </div>

                          {/* Description Section */}
                          <div className="max-w-full">
                            {isEditingDesc ? (
                              <div className="flex items-start gap-1.5 mt-2 w-full max-w-3xl animate-fade-in">
                                <textarea
                                  value={tempDesc}
                                  onChange={(e) => setTempDesc(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' && !e.shiftKey) {
                                      e.preventDefault();
                                      saveDesc();
                                    }
                                    if (e.key === 'Escape') setIsEditingDesc(false);
                                  }}
                                  rows={2}
                                  autoFocus
                                  className="text-xs md:text-sm text-neutral-700 leading-relaxed bg-neutral-50 border border-neutral-300 rounded-xl px-3 py-2 focus:outline-hidden focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-full"
                                  placeholder="State the core dilemma situation & primary objective statement..."
                                />
                                <div className="flex flex-col gap-1 shrink-0">
                                  <button
                                    onClick={saveDesc}
                                    className="p-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl transition cursor-pointer shadow-sm"
                                    title="Save description"
                                  >
                                    <Check className="w-4 h-4" />
                                  </button>
                                  <button
                                    onClick={() => setIsEditingDesc(false)}
                                    className="p-2 bg-neutral-200 hover:bg-neutral-300 text-neutral-600 rounded-xl transition cursor-pointer"
                                    title="Cancel"
                                  >
                                    <X className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            ) : (
                              <p 
                                onClick={startEditingDesc}
                                className="group relative text-xs md:text-sm text-neutral-500 max-w-4xl font-medium cursor-pointer hover:bg-neutral-100/75 rounded-lg px-2 -mx-2 py-1 transition-all flex items-start justify-between gap-3"
                                title="Click to edit description context inline"
                              >
                                <span className="leading-relaxed">
                                  {activeSession.description || (
                                    <span className="italic text-neutral-400 font-normal">Add a core background summary or circumstances driving this decision dilemma...</span>
                                  )}
                                </span>
                                <span className="opacity-0 group-hover:opacity-100 transition-opacity text-[10px] font-bold text-neutral-400 tracking-wider uppercase shrink-0 font-mono bg-white border border-neutral-200 px-1.5 py-0.5 rounded-md self-center">
                                  edit
                                </span>
                              </p>
                            )}
                          </div>

                        </div>

                        {/* Horizontal Metadata Row with inline edit controls */}
                        <div className="flex flex-wrap items-center gap-3 mt-4 text-xs">
                          
                          {/* Stakes Category Badge - Interactive Selector */}
                          <div className="relative inline-flex items-center">
                            <select
                              value={activeSession.stakes}
                              onChange={(e) => handleUpdateSessionField('stakes', e.target.value as any)}
                              className={`text-[10px] font-bold px-3 py-1.5 rounded-full uppercase appearance-none pr-7 border transition-all cursor-pointer font-sans shadow-xs ${
                                activeSession.stakes === 'Life-Changing' ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100/50' :
                                activeSession.stakes === 'High' ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100/50' :
                                activeSession.stakes === 'Medium' ? 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100/50' :
                                'bg-neutral-50 text-neutral-700 border-neutral-200 hover:bg-neutral-100/50'
                              }`}
                              title="Click to adjust Decision Stakes Level"
                            >
                              <option value="Low">Low Stakes</option>
                              <option value="Medium">Medium Stakes</option>
                              <option value="High">High Stakes</option>
                              <option value="Life-Changing">Life-Changing</option>
                            </select>
                            <ChevronDown className={`w-3.5 h-3.5 absolute right-2.5 pointer-events-none ${
                              activeSession.stakes === 'Life-Changing' ? 'text-rose-500' :
                              activeSession.stakes === 'High' ? 'text-amber-500' :
                              activeSession.stakes === 'Medium' ? 'text-blue-500' :
                              'text-neutral-500'
                            }`} />
                          </div>

                          {/* Target Deadline Badge */}
                          <div className="flex items-center">
                            {isEditingDeadline ? (
                              <div className="flex items-center gap-1.5 bg-neutral-50 border border-neutral-200 rounded-full px-3 py-1 animate-fade-in">
                                <Clock className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                                <input
                                  type="text"
                                  value={tempDeadline}
                                  onChange={(e) => setTempDeadline(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') saveDeadline();
                                    if (e.key === 'Escape') setIsEditingDeadline(false);
                                  }}
                                  autoFocus
                                  className="text-xs font-semibold text-neutral-700 bg-transparent border-none outline-hidden focus:ring-0 p-0 w-28"
                                  placeholder="Enter deadline..."
                                />
                                <button onClick={saveDeadline} className="text-emerald-500 hover:text-emerald-600 cursor-pointer p-0.5">
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                                <button onClick={() => setIsEditingDeadline(false)} className="text-neutral-400 hover:text-neutral-600 cursor-pointer p-0.5">
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={startEditingDeadline}
                                className="group text-xs text-neutral-600 bg-neutral-50 hover:bg-neutral-100 border border-neutral-200/60 px-3 py-1.5 rounded-full flex items-center gap-1.5 font-sans font-medium transition cursor-pointer shadow-xs"
                                title="Click to edit deadline"
                              >
                                <Clock className="w-3.5 h-3.5 text-neutral-500" />
                                <span>Deadline: {activeSession.deadline || <span className="italic text-neutral-400 font-normal">Not specified</span>}</span>
                                <span className="opacity-0 group-hover:opacity-100 transition-opacity text-[9px] text-neutral-200 px-1 rounded-sm ml-0.5">edit</span>
                              </button>
                            )}
                          </div>

                          {/* Financial Budget Badge */}
                          <div className="flex items-center">
                            {isEditingBudget ? (
                              <div className="flex items-center gap-1.5 bg-neutral-50 border border-neutral-200 rounded-full px-3 py-1 animate-fade-in">
                                <DollarSign className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                                <input
                                  type="text"
                                  value={tempBudget}
                                  onChange={(e) => setTempBudget(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') saveBudget();
                                    if (e.key === 'Escape') setIsEditingBudget(false);
                                  }}
                                  autoFocus
                                  className="text-xs font-semibold text-neutral-700 bg-transparent border-none outline-hidden focus:ring-0 p-0 w-28"
                                  placeholder="Enter budget..."
                                />
                                <button onClick={saveBudget} className="text-emerald-500 hover:text-emerald-600 cursor-pointer p-0.5">
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                                <button onClick={() => setIsEditingBudget(false)} className="text-neutral-400 hover:text-neutral-600 cursor-pointer p-0.5">
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={startEditingBudget}
                                className="group text-xs text-neutral-600 bg-neutral-50 hover:bg-neutral-100 border border-neutral-200/60 px-3 py-1.5 rounded-full flex items-center gap-1.5 font-sans font-medium transition cursor-pointer shadow-xs"
                                title="Click to edit budget"
                              >
                                <DollarSign className="w-3.5 h-3.5 text-neutral-500" />
                                <span>Budget: {activeSession.budget || <span className="italic text-neutral-400 font-normal">Not specified</span>}</span>
                                <span className="opacity-0 group-hover:opacity-100 transition-opacity text-[9px] text-neutral-200 px-1 rounded-sm ml-0.5">edit</span>
                              </button>
                            )}
                          </div>

                          {/* Core evaluation count metrics */}
                          <div className="hidden sm:flex items-center gap-2 border-l border-neutral-200 pl-3 h-5 my-auto text-[11px] text-neutral-400 font-medium font-sans">
                            <span>Framework Scope:</span>
                            <span className="font-bold text-neutral-600 bg-neutral-50 border border-neutral-200/60 px-2 py-0.5 rounded">
                              {activeSession.options.length} Alternatives
                            </span>
                            <span className="font-bold text-neutral-600 bg-neutral-50 border border-neutral-200/60 px-2 py-0.5 rounded">
                              {activeSession.criteria.length} Metrics
                            </span>
                          </div>

                        </div>
                      </div>

                      {/* Right Column: Key Decision Intelligence Trigger button & Collapse toggler */}
                      <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-2.5 shrink-0 pt-1">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setIsHeaderExpanded(false)}
                            className="flex items-center justify-center gap-1.5 text-xs font-semibold px-4 py-2.5 rounded-full bg-white hover:bg-neutral-100 border border-neutral-200 text-neutral-600 transition cursor-pointer shadow-xs"
                            title="Collapse details to maximize workspace space"
                          >
                            <ChevronUp className="w-3.5 h-3.5 text-neutral-500 animate-bounce" style={{ animationDuration: '3s' }} />
                            <span>Minimize Info</span>
                          </button>

                          <button
                            onClick={handleExecuteAnalysis}
                            disabled={isAnalyzing}
                            id="analyze-decision-btn"
                            className={`flex items-center justify-center gap-2 text-xs font-bold tracking-tight px-6 py-2.5 rounded-full transition-all cursor-pointer shadow-xs ${
                              isAnalyzing
                                ? 'bg-neutral-150 text-neutral-400 border border-neutral-200'
                                : 'bg-blue-600 hover:bg-blue-700 text-white hover:shadow-md transform active:scale-98 hover:shadow-blue-600/10'
                            }`}
                          >
                            <Sparkles className={`w-3.5 h-3.5 text-white ${isAnalyzing ? 'animate-spin' : ''}`} />
                            <span>{activeSession.analysisResults ? 'Re-Analyze Context' : 'Run Decision Analysis'}</span>
                          </button>
                        </div>
                        
                        {activeSession.updatedAt && (
                          <span className="text-[10px] text-neutral-400 font-mono font-medium self-end sm:self-center lg:self-end">
                            Last sync: {new Date(activeSession.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                          </span>
                        )}
                      </div>

                    </div>
                  ) : (
                    /* COLLAPSED Compact Horizontal Bar */
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 animate-fade-in">
                      
                      {/* Left: compact title and stakes badges */}
                      <div className="flex-1 min-w-0 flex items-center gap-3">
                        <div className={`border-l-4 ${
                          activeSession.stakes === 'Life-Changing' ? 'border-rose-500' :
                          activeSession.stakes === 'High' ? 'border-amber-500' :
                          activeSession.stakes === 'Medium' ? 'border-blue-500' :
                          'border-neutral-400'
                        } h-6`} />

                        <h2 
                          onClick={() => setIsHeaderExpanded(true)}
                          className="text-base font-extrabold font-sans text-neutral-900 tracking-tight cursor-pointer hover:text-blue-600 transition-colors truncate max-w-[200px] sm:max-w-md"
                          title="Click to expand details"
                        >
                          {activeSession.title}
                        </h2>

                        <div className="flex flex-wrap items-center gap-2 text-[10px]">
                          <span className={`font-bold px-2 py-0.5 rounded-full uppercase text-[9px] ${
                            activeSession.stakes === 'Life-Changing' ? 'bg-rose-50 text-rose-700 border border-rose-100' :
                            activeSession.stakes === 'High' ? 'bg-amber-50 text-amber-700 border border-amber-100' :
                            activeSession.stakes === 'Medium' ? 'bg-blue-50 text-blue-700 border border-blue-100' :
                            'bg-neutral-100 text-neutral-700'
                          }`}>
                            {activeSession.stakes}
                          </span>
                          
                          {activeSession.deadline && (
                            <span className="text-neutral-500 bg-neutral-50 border border-neutral-200/50 px-2 py-0.5 rounded-full flex items-center gap-1 font-medium">
                              <Clock className="w-3 h-3 text-neutral-400" />
                              {activeSession.deadline}
                            </span>
                          )}

                          <span className="text-neutral-400 font-mono text-[9px]">
                            ({activeSession.options.length} alternatives • {activeSession.criteria.length} metrics)
                          </span>
                        </div>
                      </div>

                      {/* Right: Expand Details action + Run Analysis compact */}
                      <div className="flex items-center gap-2 justify-end shrink-0">
                        <button
                          onClick={() => setIsHeaderExpanded(true)}
                          className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-700 transition cursor-pointer"
                          title="Expand decision title, description, and settings"
                        >
                          <ChevronDown className="w-3.5 h-3.5 text-neutral-500" />
                          <span>Show Details</span>
                        </button>

                        <button
                          onClick={handleExecuteAnalysis}
                          disabled={isAnalyzing}
                          className={`flex items-center justify-center gap-1.5 text-xs font-bold px-4 py-1.5 rounded-full transition-all cursor-pointer shadow-xs ${
                            isAnalyzing
                              ? 'bg-neutral-150 text-neutral-400 border border-neutral-200'
                              : 'bg-blue-600 hover:bg-blue-700 text-white hover:shadow-xs transform active:scale-98'
                          }`}
                        >
                          <Sparkles className={`w-3.5 h-3.5 text-white ${isAnalyzing ? 'animate-spin' : ''}`} />
                          <span>{isAnalyzing ? 'Analyzing...' : 'Run Analysis'}</span>
                        </button>
                      </div>

                    </div>
                  )}

                  {/* TAB CONTROLS */}
                  <div className="flex border-b border-neutral-200 mt-5 gap-6 overflow-x-auto scrollbar-none no-print">
                    <button
                      onClick={() => setActiveTab('context')}
                      className={`pb-3 text-xs md:text-sm font-semibold border-b-2 tracking-wide transition-all uppercase cursor-pointer flex items-center gap-2 ${
                        activeTab === 'context'
                          ? 'border-blue-600 text-blue-600 font-bold'
                          : 'border-transparent text-neutral-500 hover:text-neutral-800 hover:border-neutral-300'
                      }`}
                    >
                      <FileText className="w-4 h-4" />
                      <span>Define Context</span>
                    </button>
                    <button
                      onClick={() => setActiveTab('matrix')}
                      className={`pb-3 text-xs md:text-sm font-semibold border-b-2 tracking-wide transition-all uppercase cursor-pointer flex items-center gap-2 ${
                        activeTab === 'matrix'
                          ? 'border-blue-600 text-blue-600 font-bold'
                          : 'border-transparent text-neutral-500 hover:text-neutral-800 hover:border-neutral-300'
                      }`}
                    >
                      <Sliders className="w-4 h-4" />
                      <span>Score Matrix</span>
                    </button>
                    <button
                      onClick={() => setActiveTab('chat')}
                      className={`pb-3 text-xs md:text-sm font-semibold border-b-2 tracking-wide transition-all uppercase cursor-pointer flex items-center gap-2 ${
                        activeTab === 'chat'
                          ? 'border-blue-600 text-blue-600 font-bold'
                          : 'border-transparent text-neutral-500 hover:text-neutral-800 hover:border-neutral-300'
                      }`}
                    >
                      <Brain className="w-4 h-4" />
                      <span>Strategy Copilot</span>
                    </button>
                    <button
                      onClick={() => setActiveTab('analysis')}
                      disabled={!activeSession.analysisResults}
                      className={`pb-3 text-xs md:text-sm font-semibold border-b-2 tracking-wide transition-all uppercase flex items-center gap-2 ${
                        !activeSession.analysisResults
                          ? 'opacity-40 cursor-not-allowed border-transparent text-neutral-400'
                          : activeTab === 'analysis'
                          ? 'border-blue-600 text-blue-600 font-bold'
                          : 'border-transparent text-neutral-500 hover:text-neutral-800 hover:border-neutral-300'
                      }`}
                      title={!activeSession.analysisResults ? 'Run analysis first to unlock report' : ''}
                    >
                      <FileSpreadsheet className="w-4 h-4" />
                      <span>Red Team Report</span>
                    </button>
                  </div>

                </div>
              </div>

              {/* TAB ACTIVE PANEL */}
              <div className={`flex-1 min-h-0 ${activeTab === 'chat' ? 'flex flex-col overflow-hidden' : 'overflow-y-auto'} p-4 md:p-6`}>
                <div className="max-w-7xl mx-auto h-full">

                  {analysisError && (
                    <div className="mb-6 p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl flex items-start gap-3 no-print">
                      <AlertOctagon className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
                      <div>
                        <h4 className="font-bold text-sm">Decision Analysis Interrupt</h4>
                        <p className="text-xs mt-1 leading-relaxed">{analysisError}</p>
                        <p className="text-[10px] mt-2 font-mono text-rose-600">
                          Please verify GEMINI_API_KEY environment variable is configured in the Secure Secrets panel on the left.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* LOADING SEQUENCE ANIMATION OVERLAY */}
                  {isAnalyzing && (
                    <div className="flex flex-col items-center justify-center py-16 px-4 text-center bg-white rounded-2xl border border-slate-200 shadow-sm min-h-[400px]">
                      <div className="relative mb-6">
                        <div className="w-16 h-16 rounded-full border-4 border-slate-100 border-t-emerald-500 animate-spin" />
                        <Sparkles className="w-6 h-6 text-amber-400 absolute top-5 left-5 animate-pulse" />
                      </div>
                      
                      <h3 className="text-lg font-bold font-display text-slate-900 tracking-tight">
                        Compiling Multi-Framework Intelligence Report
                      </h3>
                      <p className="text-sm text-slate-500 mt-2 max-w-md leading-relaxed h-8">
                        {analysisPhase}
                      </p>

                      <div className="w-64 h-1.5 bg-slate-100 rounded-full overflow-hidden mt-6">
                        <div className="bg-emerald-400 h-full w-2/3 rounded-full animate-pulse" style={{ animationDuration: '1.5s' }} />
                      </div>

                      <div className="mt-8 grid grid-cols-2 gap-x-8 gap-y-2.5 max-w-md text-left text-[11px] text-slate-400 font-mono">
                        <div className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-500" /> Scenario Planning</div>
                        <div className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-500" /> SWOT Matrix</div>
                        <div className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-500" /> Cognitive Bias Filter</div>
                        <div className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-500" /> Opportunity Cost Model</div>
                        <div className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-500" /> Red Team Critique</div>
                        <div className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5 text-emerald-500" /> Regret Minimization</div>
                      </div>
                    </div>
                  )}

                  {!isAnalyzing && (
                    <>
                      {/* ================================================= */}
                      {/* TAB 1: DEFINE CONTEXT */}
                      {/* ================================================= */}
                      {activeTab === 'context' && (
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                          
                          {/* Left Two-Thirds: Core Info & Options Form */}
                          <div className="lg:col-span-2 space-y-6">
                            
                            {/* BASE OBJECTIVE FORM */}
                            <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-xs space-y-5">
                              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400 font-sans flex items-center gap-1.5">
                                <FileText className="w-4 h-4 text-neutral-500" />
                                Base Objectives and Metadata
                              </h3>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                  <label className="block text-xs font-bold text-neutral-600 mb-1.5 font-sans">Decision Title</label>
                                  <input
                                    type="text"
                                    value={activeSession.title}
                                    onChange={(e) => handleUpdateSessionField('title', e.target.value)}
                                    className="w-full bg-neutral-50/50 border border-neutral-200 rounded-xl px-3.5 py-2 text-sm text-neutral-800 focus:outline-hidden focus:border-blue-500 focus:bg-white focus:ring-1 focus:ring-blue-500 transition-all font-semibold"
                                    placeholder="e.g., Accepting Job Offer X over Y"
                                    onFocus={(e) => {
                                      const el = e.currentTarget;
                                      if (el && el.value === 'New Unspecified Decision') {
                                        setTimeout(() => {
                                          try { el.select(); } catch {}
                                        }, 50);
                                      }
                                    }}
                                  />
                                </div>

                                <div>
                                  <label className="block text-xs font-bold text-neutral-600 mb-1.5 font-sans">Importance / Stakes Level</label>
                                  <select
                                    value={activeSession.stakes}
                                    onChange={(e) => handleUpdateSessionField('stakes', e.target.value as any)}
                                    className="w-full bg-neutral-50/50 border border-neutral-200 rounded-xl px-3.5 py-2 text-sm text-neutral-800 focus:outline-hidden focus:border-blue-500 focus:bg-white focus:ring-1 focus:ring-blue-500 transition-all font-semibold cursor-pointer"
                                  >
                                    <option value="Low">Low (Fast Compare, Pros/Cons)</option>
                                    <option value="Medium">Medium (Weighted Matrix, Risk, SWOT)</option>
                                    <option value="High">High (Full Analysis Suite, Regret, Inversion)</option>
                                    <option value="Life-Changing">Life-Changing (Deepest Cognitive Audit)</option>
                                  </select>
                                </div>
                              </div>

                              <div>
                                <label className="block text-xs font-bold text-neutral-600 mb-1.5 font-sans">Decision Description</label>
                                <textarea
                                  value={activeSession.description}
                                  onChange={(e) => handleUpdateSessionField('description', e.target.value)}
                                  rows={2}
                                  className="w-full bg-neutral-50/50 border border-neutral-200 rounded-xl px-3.5 py-2.5 text-sm text-neutral-700 leading-relaxed focus:outline-hidden focus:border-blue-500 focus:bg-white focus:ring-1 focus:ring-blue-500"
                                  placeholder="What has driven this dilemma? Outline active circumstances..."
                                />
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                                <div>
                                  <label className="block text-xs font-bold text-neutral-600 mb-1.5 font-sans">Target Deadline</label>
                                  <input
                                    type="text"
                                    value={activeSession.deadline}
                                    onChange={(e) => handleUpdateSessionField('deadline', e.target.value)}
                                    className="w-full bg-neutral-50/50 border border-neutral-200 rounded-xl px-3.5 py-2 text-xs font-bold text-neutral-700 focus:outline-hidden focus:border-blue-500 focus:bg-white focus:ring-1 focus:ring-blue-500"
                                    placeholder="e.g., July 15, 2026"
                                  />
                                </div>

                                <div>
                                  <label className="block text-xs font-bold text-neutral-600 mb-1.5 font-sans">Financial Budget (optional)</label>
                                  <input
                                    type="text"
                                    value={activeSession.budget}
                                    onChange={(e) => handleUpdateSessionField('budget', e.target.value)}
                                    className="w-full bg-neutral-50/50 border border-neutral-200 rounded-xl px-3.5 py-2 text-xs font-bold text-neutral-700 focus:outline-hidden focus:border-blue-500 focus:bg-white focus:ring-1 focus:ring-blue-500"
                                    placeholder="e.g., $15,000 maximum limits"
                                  />
                                </div>
                              </div>

                              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div>
                                  <label className="block text-xs font-bold text-neutral-600 mb-1.5 font-sans">Key Constraints</label>
                                  <input
                                    type="text"
                                    value={activeSession.constraints}
                                    onChange={(e) => handleUpdateSessionField('constraints', e.target.value)}
                                    className="w-full bg-neutral-50/50 border border-neutral-200 rounded-xl px-3.5 py-2 text-xs text-neutral-700 focus:outline-hidden focus:border-blue-500 focus:bg-white"
                                    placeholder="e.g., Relocation visas, 30-day corporate warnings"
                                  />
                                </div>

                                <div>
                                  <label className="block text-xs font-bold text-neutral-600 mb-1.5 font-sans">Success Criteria Definition</label>
                                  <input
                                    type="text"
                                    value={activeSession.successCriteria}
                                    onChange={(e) => handleUpdateSessionField('successCriteria', e.target.value)}
                                    className="w-full bg-neutral-50/50 border border-neutral-200 rounded-xl px-3.5 py-2 text-xs text-neutral-700 focus:outline-hidden focus:border-blue-500 focus:bg-white"
                                    placeholder="e.g., Accelerate rank with zero income drop"
                                  />
                                </div>
                              </div>
                            </div>

                            {/* CORE OPTIONS DESIGN CARD */}
                            <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-xs space-y-5">
                              <div className="flex justify-between items-center pb-2 border-b border-neutral-100">
                                <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400 font-sans flex items-center gap-1.5">
                                  <CheckSquareIcon className="w-4 h-4 text-neutral-500" />
                                  Options Space ({activeSession.options.length})
                                </h3>
                                <button
                                  onClick={handleAddOption}
                                  id="add-option-btn"
                                  className="flex items-center gap-1 text-xs text-blue-600 hover:text-white bg-blue-50 hover:bg-blue-600 px-4 py-2 rounded-full font-bold transition-all border border-blue-100 cursor-pointer shadow-xs"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  Add Choice
                                </button>
                              </div>

                              <div className="space-y-4">
                                {activeSession.options.map((opt, i) => (
                                  <div
                                    key={opt.id}
                                    className="p-4 bg-neutral-50/50 rounded-2xl border border-neutral-200 relative group/opt transition-all hover:bg-white hover:border-blue-200 hover:shadow-xs"
                                  >
                                    <div className="flex items-start gap-3">
                                      <span className="w-6 h-6 rounded-full bg-blue-50 text-blue-700 text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                                        {i + 1}
                                      </span>
                                      <div className="flex-1 space-y-2">
                                        <input
                                          type="text"
                                          value={opt.name}
                                          onChange={(e) => handleUpdateOption(opt.id, e.target.value, opt.description)}
                                          className="w-full bg-transparent font-bold text-sm text-neutral-800 border-none p-0 focus:outline-hidden focus:ring-transparent border-b border-transparent focus:border-neutral-300"
                                          placeholder="Option Name"
                                          onFocus={(e) => {
                                            const el = e.currentTarget;
                                            if (el && el.value === 'New Option') {
                                              setTimeout(() => {
                                                try { el.select(); } catch {}
                                              }, 50);
                                            }
                                          }}
                                        />
                                        <textarea
                                          value={opt.description}
                                          onChange={(e) => handleUpdateOption(opt.id, opt.name, e.target.value)}
                                          rows={2}
                                          className="w-full bg-transparent text-xs text-neutral-500 border-none p-0 focus:outline-hidden focus:ring-transparent leading-relaxed"
                                          placeholder="Define what choosing this option maps to..."
                                          onFocus={(e) => {
                                            const el = e.currentTarget;
                                            if (el && el.value === 'Describe this alternative candidate path details.') {
                                              setTimeout(() => {
                                                try { el.select(); } catch {}
                                              }, 50);
                                            }
                                          }}
                                        />
                                      </div>
                                    </div>
                                    <button
                                      onClick={() => handleDeleteOption(opt.id)}
                                      className="absolute right-3 top-3.5 text-neutral-300 hover:text-red-500 opacity-0 group-hover/opt:opacity-100 transition-all duration-150 rounded"
                                      title="Delete option"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>

                          {/* Right One-Third: Criteria and Weighting */}
                          <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-xs h-fit space-y-5">
                            <div className="flex justify-between items-center pb-2 border-b border-neutral-100">
                              <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400 font-sans flex items-center gap-1.5">
                                <Sliders className="w-4 h-4 text-neutral-400" />
                                Metrics & Criteria
                              </h3>
                              <button
                                onClick={handleAddCriterion}
                                id="add-criterion-btn"
                                className="flex items-center gap-1 text-xs text-blue-600 hover:text-white bg-blue-50 hover:bg-blue-600 border border-blue-100 px-3.5 py-1.5 rounded-full font-bold transition-all cursor-pointer shadow-xs"
                              >
                                <Plus className="w-3 h-3" />
                                Add Metric
                              </button>
                            </div>

                            <p className="text-xs text-neutral-500 leading-relaxed font-medium">
                              Assign relative values from **1 to 10** based on priority. Higher weight factors carry heavier leverage under the calculations.
                            </p>

                            <div className="space-y-4 pt-1">
                              {activeSession.criteria.map((crit) => (
                                <div key={crit.id} className="p-4 bg-neutral-50/50 rounded-2xl border border-neutral-200 group/crit space-y-3 transition-all hover:bg-white hover:border-blue-100">
                                  <div className="flex justify-between items-start gap-1">
                                    <input
                                      type="text"
                                      value={crit.name}
                                      onChange={(e) => handleUpdateCriterion(crit.id, e.target.value, crit.weight, crit.description)}
                                      className="font-bold text-xs bg-transparent border-none p-0 focus:outline-hidden text-neutral-800 w-36 border-b border-transparent focus:border-neutral-300"
                                      placeholder="Metric Name"
                                      onFocus={(e) => {
                                        const el = e.currentTarget;
                                        if (el && el.value === 'New Criterion') {
                                          setTimeout(() => {
                                            try { el.select(); } catch {}
                                          }, 50);
                                        }
                                      }}
                                    />
                                    <div className="flex items-center gap-2">
                                      <span className="text-[9px] font-bold text-blue-700 bg-blue-50 border border-blue-100 px-2.5 py-0.5 rounded-full uppercase">
                                        Weight: {crit.weight}
                                      </span>
                                      <button
                                        onClick={() => handleDeleteCriterion(crit.id)}
                                        className="text-neutral-400 hover:text-red-500 opacity-0 group-hover/crit:opacity-100 transition"
                                        title="Delete criterion"
                                      >
                                        <X className="w-3.5 h-3.5" />
                                      </button>
                                    </div>
                                  </div>

                                  <input
                                    type="range"
                                    min="1"
                                    max="10"
                                    value={crit.weight}
                                    onChange={(e) => handleUpdateCriterion(crit.id, crit.name, parseInt(e.target.value), crit.description)}
                                    className="w-full accent-blue-600 cursor-ew-resize h-1.5 bg-neutral-200 rounded-lg outline-hidden"
                                  />

                                  <input
                                    type="text"
                                    value={crit.description || ''}
                                    onChange={(e) => handleUpdateCriterion(crit.id, crit.name, crit.weight, e.target.value)}
                                    className="w-full bg-transparent text-[10px] text-neutral-400 border-none p-0 focus:outline-hidden"
                                    placeholder="Explain parameter detail"
                                    onFocus={(e) => {
                                      const el = e.currentTarget;
                                      if (el && el.value === 'Define evaluation parameters for this item') {
                                        setTimeout(() => {
                                          try { el.select(); } catch {}
                                        }, 50);
                                      }
                                    }}
                                  />
                                </div>
                              ))}
                            </div>
                          </div>

                        </div>
                      )}

                      {/* ================================================= */}
                      {/* TAB 2: SCORE MATRIX GRID */}
                      {/* ================================================= */}
                      {activeTab === 'matrix' && (
                        <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-xs space-y-6 animate-fade-in">
                          <div className="flex items-center justify-between flex-wrap gap-4 pb-4 border-b border-neutral-100">
                            <div>
                              <h3 className="text-base font-bold font-sans text-neutral-900">
                                Weighted Option-Criterion Decision Matrix
                              </h3>
                              <p className="text-xs text-neutral-500 mt-1 max-w-2xl leading-relaxed font-medium">
                                Rate how well each option satisfies each defined criterion on a scale of **1 to 10** (1 is highly deficient, 10 is flawless). Document a precise rational justification for each matrix score value to ensure absolute intellectual transparency.
                              </p>
                            </div>

                            <div className="flex items-center gap-1.5 bg-neutral-50 px-3 py-1.5 rounded-full text-[10px] font-sans font-bold text-neutral-600 border border-neutral-200">
                              <Info className="w-3.5 h-3.5 shrink-0 text-neutral-400" />
                              Calculations: Score × Weight / Sum of Weights
                            </div>
                          </div>

                          {/* Live Sensitivity Sandbox */}
                          <LiveDecisionSandbox session={activeSession} onCommitWeights={handleCommitSandboxWeights} />

                          {/* RESPONSIVE SCROLL MATRIX */}
                          <div className="overflow-x-auto border border-neutral-200 rounded-2xl bg-white mt-4">
                            <table className="w-full min-w-[700px] border-collapse text-left">
                              <thead>
                                <tr className="border-b border-neutral-200 bg-neutral-50/50">
                                  <th className="p-4 text-xs font-bold uppercase tracking-wider text-neutral-400 font-sans w-1/4">
                                    Metric / Criterion
                                  </th>
                                  {activeSession.options.map((opt) => (
                                    <th key={opt.id} className="p-4 text-xs font-bold text-neutral-800 w-1/3 border-l border-neutral-200">
                                      <div className="font-sans font-bold text-sm tracking-tight text-neutral-900">{opt.name}</div>
                                      <div className="text-[10px] text-neutral-400 font-normal line-clamp-1 mt-0.5">{opt.description}</div>
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {activeSession.criteria.map((crit) => (
                                  <tr key={crit.id} className="border-b border-neutral-200 bg-white last:border-b-0">
                                    <td className="p-4 align-top">
                                      <div className="flex items-center gap-2">
                                        <span className="font-bold text-xs text-neutral-800 block">{crit.name}</span>
                                        <span className="text-[9px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100">
                                          W: {crit.weight}
                                        </span>
                                      </div>
                                      {crit.description && (
                                        <span className="text-[10px] text-neutral-400 font-sans block mt-1 leading-snug">
                                          {crit.description}
                                        </span>
                                      )}
                                    </td>
                                    {activeSession.options.map((opt) => {
                                      const scoreVal = getMatrixScoreValue(activeSession, opt.id, crit.id);
                                      const rationaleVal = getMatrixRationale(activeSession, opt.id, crit.id);
                                      
                                      return (
                                        <td key={opt.id} className="p-5 align-top border-l border-neutral-200 bg-white">
                                          {/* Scoring Header */}
                                          <div className="flex items-center justify-between gap-2 mb-2">
                                            <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider font-sans">
                                              Score
                                            </span>
                                            <span className="text-xs font-bold font-sans px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100 shrink-0">
                                              {scoreVal} / 10
                                            </span>
                                          </div>

                                          {/* Visual Range Slider */}
                                          <div className="flex items-center gap-2 mb-3">
                                            <input
                                              type="range"
                                              min="1"
                                              max="10"
                                              value={scoreVal}
                                              onChange={(e) => handleUpdateMatrixScore(opt.id, crit.id, parseInt(e.target.value))}
                                              className="w-full accent-blue-600 cursor-ew-resize h-1.5 bg-neutral-100 rounded-lg outline-hidden"
                                            />
                                          </div>

                                          {/* Inline Rationale Note */}
                                          <div className="relative">
                                            <input
                                              type="text"
                                              value={rationaleVal}
                                              onChange={(e) => handleUpdateMatrixRationale(opt.id, crit.id, e.target.value)}
                                              className="w-full bg-neutral-55 hover:bg-neutral-100/50 focus:bg-white border border-neutral-200 focus:border-blue-400 rounded-xl px-3 py-2 text-[10px] font-sans text-neutral-600 placeholder:text-neutral-400 focus:outline-hidden transition-all"
                                              placeholder="Document score rationale note..."
                                            />
                                          </div>
                                        </td>
                                      );
                                    })}
                                  </tr>
                                ))}
                                
                                {/* SCORE CALC SUMMARY ROW */}
                                <tr className="border-t-2 border-neutral-200 bg-neutral-50/50 font-medium">
                                  <td className="p-4 align-middle">
                                    <div className="flex items-center gap-1.5 font-sans font-bold text-neutral-900">
                                      <Scale className="w-4 h-4 text-blue-600" />
                                      Calculated Weighted Score
                                    </div>
                                    <span className="text-[10px] text-neutral-400 font-sans block mt-0.5">Weighted average out of 10.00</span>
                                  </td>
                                  {activeSession.options.map((opt) => {
                                    const score = calculateNormalizedScore(activeSession, opt.id);
                                    return (
                                      <td key={opt.id} className="p-4 align-middle border-l border-neutral-200 text-neutral-900 bg-white">
                                        <div className="flex items-center gap-2">
                                          <span className="text-xl font-extrabold font-sans text-blue-600 tracking-tight">
                                            {score.toFixed(2)}
                                          </span>
                                          <span className="text-xs text-neutral-400 font-medium">/ 10</span>
                                        </div>
                                        
                                        {/* Status progress bar */}
                                        <div className="w-full h-1.5 bg-neutral-100 rounded-full mt-2 overflow-hidden">
                                          <div
                                            className={`h-full rounded-full transition-all duration-300 ${
                                              score >= 7.5 ? 'bg-emerald-500' : score >= 5.0 ? 'bg-amber-500' : 'bg-neutral-400'
                                            }`}
                                            style={{ width: `${score * 10}%` }}
                                          />
                                        </div>
                                      </td>
                                    );
                                  })}
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      {/* ================================================= */}
                      {/* TAB 3: STRATEGY COPILOT (CHAT) */}
                      {/* ================================================= */}
                      {activeTab === 'chat' && (
                        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 min-h-[400px] lg:min-h-0 h-full lg:h-full flex-1">
                          
                          {/* Chat Timeline Panel: Main Frame */}
                          <div className="lg:col-span-3 bg-white border border-neutral-200 rounded-2xl flex flex-col min-h-0 overflow-hidden shadow-xs">
                            
                            {/* Inner chat history timeline */}
                            <div className="flex-1 overflow-y-auto p-4 md:p-5 space-y-4">
                              {activeSession.chatHistory && activeSession.chatHistory.length > 0 ? (
                                activeSession.chatHistory.map((msg) => {
                                  const isUser = msg.role === 'user';
                                  return (
                                    <div
                                      key={msg.id}
                                      className={`flex gap-3 max-w-3/4 ${isUser ? 'ml-auto flex-row-reverse' : ''}`}
                                    >
                                      {/* Icon Avatar */}
                                      <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 shadow-xs border ${
                                        isUser
                                          ? 'bg-blue-600 text-white border-blue-500'
                                          : 'bg-blue-50 text-blue-600 border-blue-100'
                                      }`}>
                                        {isUser ? <UserIcon className="w-4 h-4" /> : <Brain className="w-4 h-4" />}
                                      </div>

                                      {/* Text Bubble */}
                                      <div className={`p-4 rounded-2xl text-[13px] leading-relaxed tracking-wide ${
                                        isUser
                                          ? 'bg-blue-600 text-white rounded-3xl rounded-tr-xs shadow-xs'
                                          : 'bg-neutral-50 text-neutral-800 border border-neutral-150 rounded-2xl rounded-tl-xs prose prose-neutral max-w-none'
                                      }`}>
                                        <div className="whitespace-pre-wrap font-sans">
                                          {msg.message}
                                        </div>
                                        <span className={`text-[9px] block mt-2 text-right font-sans font-medium ${isUser ? 'text-blue-200' : 'text-neutral-400'}`}>
                                          {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                      </div>
                                    </div>
                                  );
                                })
                              ) : (
                                <div className="text-center py-16 text-neutral-400 font-sans text-xs font-semibold">
                                  No records. Write a prompt below to consult with the decision analyst!
                                </div>
                              )}
                              
                              {/* loading bubble */}
                              {isSendingChat && (
                                <div className="flex gap-3 max-w-[70%]">
                                  <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-blue-50 border border-blue-100 text-blue-600">
                                    <Brain className="w-4 h-4 animate-pulse" />
                                  </div>
                                  <div className="bg-neutral-50 text-neutral-500 p-4 rounded-2xl text-xs flex items-center gap-2 border border-neutral-150">
                                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-blue-600" />
                                    <span>The Tiebreaker is formulating critical critique...</span>
                                  </div>
                                </div>
                              )}

                              <div ref={chatBottomRef} />
                            </div>

                            {/* Prompt Input Pane */}
                            <div className="p-4 border-t border-neutral-250 bg-neutral-50/55 flex gap-2.5 items-center">
                              <input
                                id="chat-input-field"
                                type="text"
                                value={chatInput}
                                onChange={(e) => setChatInput(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') handleSendChat();
                                }}
                                disabled={isSendingChat}
                                className="flex-1 bg-white border border-neutral-205 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 rounded-full px-5 py-3 text-sm text-neutral-800 placeholder-neutral-400 focus:outline-hidden transition-all"
                                placeholder="State any reservations, list new considerations, or ask to audit bias..."
                              />
                              <button
                                onClick={handleSendChat}
                                disabled={isSendingChat || !chatInput.trim()}
                                className="bg-blue-600 hover:bg-blue-700 disabled:bg-neutral-100 disabled:text-neutral-400 text-white p-3 rounded-full transition-all cursor-pointer shadow-xs active:scale-95 flex items-center justify-center shrink-0"
                              >
                                <Send className="w-4 h-4" />
                              </button>
                            </div>
                          </div>

                          {/* Quick-Prompt Suggestions Sidebar Panel */}
                          <div className="bg-white border border-neutral-200 rounded-2xl p-5 space-y-4 h-fit">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-400 font-sans flex items-center gap-1.5">
                              <MessageSquare className="w-4 h-4 text-blue-600" />
                              Strategy Prompts
                            </h4>
                            <p className="text-xs text-neutral-500 leading-relaxed font-medium">
                              Consult our decision algorithms dynamically. Click a prompt below to ask:
                            </p>

                            <div className="space-y-2 pt-1.5">
                              <button
                                onClick={() => triggerChatChip("Analyze my current score matrix parameters. Does it show Sunk Cost bias?")}
                                className="w-full text-left p-3.5 rounded-2xl bg-neutral-50/50 hover:bg-neutral-100 border border-neutral-200/60 font-semibold text-xs text-neutral-700 transition-all flex justify-between items-center group cursor-pointer"
                              >
                                <span className="line-clamp-2">Audit Score Matrix for Sunk Cost</span>
                                <ChevronRight className="w-3.5 h-3.5 text-neutral-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
                              </button>

                              <button
                                onClick={() => triggerChatChip("Brainstorm some creative hybrid compromise alternatives between my current options.")}
                                className="w-full text-left p-3.5 rounded-2xl bg-neutral-50/50 hover:bg-neutral-100 border border-neutral-200/60 font-semibold text-xs text-neutral-700 transition-all flex justify-between items-center group cursor-pointer"
                              >
                                <span className="line-clamp-2">Brainstorm Hybrid Compromises</span>
                                <ChevronRight className="w-3.5 h-3.5 text-neutral-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
                              </button>

                              <button
                                onClick={() => triggerChatChip("Perform a fast Regret Minimization test. What choice would I most value in 5-10 years?")}
                                className="w-full text-left p-3.5 rounded-2xl bg-neutral-50/50 hover:bg-neutral-100 border border-neutral-200/60 font-semibold text-xs text-neutral-700 transition-all flex justify-between items-center group cursor-pointer"
                              >
                                <span className="line-clamp-2">Regret Minimization Test</span>
                                <ChevronRight className="w-3.5 h-3.5 text-neutral-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
                              </button>

                              <button
                                onClick={() => triggerChatChip("Let's do a Premortem: Assume my leading option fails catastrophic. Why did it fail?")}
                                className="w-full text-left p-3.5 rounded-2xl bg-neutral-50/50 hover:bg-neutral-100 border border-neutral-200/60 font-semibold text-xs text-neutral-700 transition-all flex justify-between items-center group cursor-pointer"
                              >
                                <span className="line-clamp-2">Catastrophic Premortem fail paths</span>
                                <ChevronRight className="w-3.5 h-3.5 text-neutral-400 group-hover:translate-x-0.5 transition-transform shrink-0" />
                              </button>
                            </div>
                          </div>

                        </div>
                      )}

                      {/* ================================================= */}
                      {/* TAB 4: RED TEAM REPORT & ANALYSIS RESULTS */}
                      {/* ================================================= */}
                      {activeTab === 'analysis' && activeSession.analysisResults && (
                        <div className="space-y-6">
                          
                          {/* 1. REPORT MAIN BAR HEADER CONTROL */}
                          <div className="bg-white text-neutral-800 p-6 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shadow-xs no-print border border-neutral-200">
                            <div>
                              <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-blue-50 border border-blue-200 text-blue-700 font-sans tracking-wide uppercase">
                                  Cognitive Audit Verified
                                </span>
                                <span className="text-[10px] uppercase font-sans font-bold text-neutral-400">
                                  Last Compiled: {new Date(activeSession.updatedAt).toLocaleDateString()}
                                </span>
                              </div>
                              <h3 className="text-lg md:text-xl font-bold font-sans text-neutral-900 tracking-tight flex items-center gap-2">
                                <FileSpreadsheet className="w-5.5 h-5.5 text-blue-600" />
                                Comprehensive Decision Diagnostics
                              </h3>
                            </div>

                            <button
                              onClick={() => window.print()}
                              className="bg-neutral-100 hover:bg-neutral-200 active:bg-neutral-150 text-neutral-800 text-xs font-bold font-sans tracking-wide px-5 py-2.5 rounded-full border border-neutral-200 flex items-center gap-2 transition-all cursor-pointer"
                            >
                              <Printer className="w-4 h-4 text-neutral-500" />
                              Print Executive PDF
                            </button>
                          </div>

                          {/* PRINT-ONLY HEADER BLOCK (HIDDEN ON BROWSER VIEW) */}
                          <div className="hidden print:block border-b border-neutral-300 pb-4 mb-4">
                            <h1 className="text-2xl font-bold text-neutral-900">THE TIEBREAKER</h1>
                            <p className="text-xs text-neutral-500 mb-2">High Stakes Decision Intelligence Report</p>
                            <hr className="border-neutral-200 my-2" />
                            <h2 className="text-base font-bold text-neutral-800">{activeSession.title}</h2>
                            <p className="text-xs text-neutral-600 mt-1 leading-relaxed">{activeSession.description}</p>
                            <div className="grid grid-cols-3 gap-2 mt-3 text-[10px] font-sans text-neutral-500">
                              <div>Stakes: {activeSession.stakes}</div>
                              <div>Deadline: {activeSession.deadline || 'N/A'}</div>
                              <div>Budget: {activeSession.budget || 'N/A'}</div>
                            </div>
                          </div>

                          {/* 2. THE CHOSEN ACTION & REASONING (EXECUTIVE VERDICT CARD) */}
                          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                            
                            <div className="lg:col-span-8 bg-white p-6 rounded-2xl border border-neutral-200 shadow-xs space-y-4">
                              <span className="text-[10px] font-bold uppercase tracking-wide text-neutral-400 font-sans flex items-center gap-1">
                                <CheckCircle className="w-4 h-4 text-emerald-500" />
                                Primary AI Analysis Recommendation
                              </span>

                              <div className="flex items-center gap-3">
                                <h4 className="text-xl md:text-2xl font-bold font-sans text-neutral-900 border-l-4 border-emerald-500 pl-4 py-1">
                                  {activeSession.analysisResults.recommendation.recommendedOptionName}
                                </h4>
                              </div>

                              <div className="space-y-4">
                                <div className="text-sm text-neutral-700 leading-relaxed font-sans bg-neutral-50/50 p-4 rounded-xl border border-neutral-150">
                                  <span className="font-bold text-[11px] uppercase text-neutral-400 font-sans block mb-1">
                                    Personal Alignment Rationale
                                  </span>
                                  {activeSession.analysisResults.recommendation.rationale}
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                  <div className="p-4 bg-neutral-50/50 border border-neutral-150 rounded-xl">
                                    <span className="font-bold text-[11px] uppercase text-red-600 font-sans block mb-1">
                                      Major Acceptable Trade-offs
                                    </span>
                                    <p className="text-xs text-neutral-600 leading-relaxed font-medium">
                                      {activeSession.analysisResults.recommendation.majorTradeoffs}
                                    </p>
                                  </div>

                                  <div className="p-4 bg-neutral-50/50 border border-neutral-150 rounded-xl">
                                    <span className="font-bold text-[11px] uppercase text-amber-600 font-sans block mb-1">
                                      Reversal & Trigger Conditions
                                    </span>
                                    <p className="text-xs text-neutral-600 leading-relaxed font-medium">
                                      {activeSession.analysisResults.recommendation.triggerConditionsForChange}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* CONFIDENCE & RECOMPOSITION PANEL */}
                            <div className="lg:col-span-4 bg-white p-6 rounded-2xl border border-neutral-200 shadow-xs flex flex-col justify-between">
                              <div className="space-y-4">
                                <span className="text-[10px] font-bold uppercase tracking-wide text-neutral-400 font-sans">
                                  Empirical Confidence Alignment
                                </span>

                                <div className="flex items-baseline gap-1.5">
                                  <span className="text-4xl font-extrabold font-sans text-blue-600">
                                    {activeSession.analysisResults.confidenceAnalysis.score}%
                                  </span>
                                  <span className="text-xs text-neutral-400 font-bold font-sans">Confidence</span>
                                </div>

                                <div className="w-full h-2.5 bg-neutral-100 rounded-full overflow-hidden">
                                  <div
                                    className="bg-blue-600 h-full rounded-full transition-all"
                                    style={{ width: `${activeSession.analysisResults.confidenceAnalysis.score}%` }}
                                  />
                                </div>

                                <div className="space-y-3 pt-2">
                                  <div className="text-xs font-medium">
                                    <span className="font-bold text-neutral-700 block">Supporting Evidence:</span>
                                    <span className="text-neutral-500 leading-relaxed block mt-0.5">
                                      {activeSession.analysisResults.confidenceAnalysis.supportingEvidence}
                                    </span>
                                  </div>
                                  <div className="text-xs font-medium">
                                    <span className="font-bold text-neutral-700 block">Key Assumptions:</span>
                                    <span className="text-neutral-500 leading-relaxed block mt-0.5">
                                      {activeSession.analysisResults.confidenceAnalysis.keyAssumptions}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="mt-4 pt-3 border-t border-neutral-100 text-[10px] font-sans font-bold text-emerald-700 bg-emerald-50 px-3 py-2.5 rounded-xl flex gap-1.5 items-center border border-emerald-100">
                                <Zap className="w-3.5 h-3.5 shrink-0 text-emerald-500" />
                                <span>{activeSession.analysisResults.confidenceAnalysis.sensitivityAnalysis}</span>
                              </div>
                            </div>
                          </div>

                          {/* 3. MULTI-FRAMEWORK NESTED EXPANSION LAYOUT */}
                          <div className="space-y-6">
                            
                            <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-400 font-sans border-b border-neutral-200 pb-1.5">
                              Strategic Framework Audit Scaffolds
                            </h4>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              
                              {/* SWOT MODULE PANEL */}
                              {activeSession.analysisResults.swotAnalysis && (
                                <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-xs space-y-4">
                                  <h3 className="text-xs font-bold uppercase tracking-wider font-sans text-neutral-450 flex items-center gap-1.5">
                                    <Sliders className="w-4 h-4 text-blue-600" />
                                    Comparative SWOT Audits
                                  </h3>
                                  
                                  <div className="space-y-4">
                                    {activeSession.analysisResults.swotAnalysis.map((item) => (
                                      <div key={item.optionId} className="border-b border-neutral-100 last:border-b-0 pb-3 last:pb-0">
                                        <span className="text-xs font-bold text-neutral-800 block mb-2">{item.optionName}</span>
                                        <div className="grid grid-cols-2 gap-2 text-[11px] text-neutral-600 font-sans">
                                          <div className="bg-emerald-50/50 p-2.5 rounded-xl border border-emerald-100/40">
                                            <span className="font-bold text-emerald-800 block mb-1">Strengths</span>
                                            <ul className="list-disc pl-3.5 space-y-1 font-medium">
                                              {item.strengths.slice(0, 3).map((st, idx) => <li key={idx}>{st}</li>)}
                                            </ul>
                                          </div>
                                          <div className="bg-red-50/50 p-2.5 rounded-xl border border-red-100/40">
                                            <span className="font-bold text-red-800 block mb-1">Weaknesses</span>
                                            <ul className="list-disc pl-3.5 space-y-1 font-medium">
                                              {item.weaknesses.slice(0, 3).map((wk, idx) => <li key={idx}>{wk}</li>)}
                                            </ul>
                                          </div>
                                          <div className="bg-blue-50/40 p-2.5 rounded-xl border border-blue-100/40">
                                            <span className="font-bold text-blue-800 block mb-1">Opportunities</span>
                                            <ul className="list-disc pl-3.5 space-y-1 font-medium">
                                              {item.opportunities.slice(0, 3).map((op, idx) => <li key={idx}>{op}</li>)}
                                            </ul>
                                          </div>
                                          <div className="bg-amber-50/50 p-2.5 rounded-xl border border-amber-100/40">
                                            <span className="font-bold text-amber-800 block mb-1">Threats</span>
                                            <ul className="list-disc pl-3.5 space-y-1 font-medium">
                                              {item.threats.slice(0, 3).map((th, idx) => <li key={idx}>{th}</li>)}
                                            </ul>
                                          </div>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* COGNITIVE BIAS REVIEW */}
                              <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-xs space-y-4">
                                <h3 className="text-xs font-bold uppercase tracking-wider font-sans text-neutral-450 flex items-center gap-1.5">
                                  <AlertTriangle className="w-4 h-4 text-red-500 animate-pulse" />
                                  Cognitive Bias Mitigation
                                </h3>

                                <div className="space-y-3">
                                  {activeSession.analysisResults.cognitiveBiasReview && activeSession.analysisResults.cognitiveBiasReview.length > 0 ? (
                                    activeSession.analysisResults.cognitiveBiasReview.map((bias, idx) => (
                                      <div key={idx} className="p-4 bg-red-50/20 border border-red-100/40 rounded-2xl space-y-2">
                                        <div className="flex items-center gap-1.5 justify-start">
                                          <span className="w-2 h-2 rounded-full bg-red-500 shrink-0" />
                                          <span className="font-bold text-xs text-red-950 font-sans">{bias.name}</span>
                                        </div>
                                        <p className="text-xs text-neutral-600 leading-relaxed font-medium">{bias.description}</p>
                                        <div className="text-xs text-neutral-700 bg-white border border-neutral-150 p-3 rounded-xl font-sans font-medium">
                                          <span className="font-bold text-[10px] uppercase text-emerald-700 block mb-0.5">Rational Shift Correction:</span>
                                          {bias.correction}
                                        </div>
                                      </div>
                                    ))
                                  ) : (
                                    <div className="text-neutral-400 py-8 text-center text-xs font-semibold">No cognitive bias detected in current formulations.</div>
                                  )}
                                </div>
                              </div>

                              {/* OPPORTUNITY COSTS */}
                              <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-xs space-y-4">
                                <h3 className="text-xs font-bold uppercase tracking-wider font-sans text-neutral-450 flex items-center gap-1.5">
                                  <Sliders className="w-4 h-4 text-emerald-500" />
                                  Opportunity Costs & Sacrifices
                                </h3>

                                <div className="space-y-3">
                                  {activeSession.analysisResults.opportunityCosts.map((cost) => (
                                    <div key={cost.optionId} className="p-4 bg-neutral-50 border border-neutral-150 rounded-2xl font-sans">
                                      <span className="font-bold text-xs text-neutral-800 block mb-1.5">{cost.optionName}</span>
                                      <div className="text-xs text-neutral-500 mt-1 space-y-1.5 leading-relaxed font-sans font-medium">
                                        <div>
                                          <strong className="text-neutral-700 font-bold">Sacrificed Assets:</strong> {cost.sacrificedValue}
                                        </div>
                                        <div className="mt-1">
                                          <strong className="text-neutral-700 font-bold">Hidden Drains/Frictions:</strong> {cost.hiddenCosts}
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>

                              {/* DEVIL'S ADVOCATE CRITIQUE */}
                              <div className="bg-white p-6 rounded-2xl border border-neutral-200 border-l-4 border-l-red-500 shadow-xs space-y-3">
                                <h3 className="text-xs font-bold uppercase tracking-wider font-sans text-neutral-455 flex items-center gap-1.5">
                                  <AlertOctagon className="w-4 h-4 text-red-500" />
                                  Devil's Advocate Adversarial Challenge
                                </h3>
                                
                                <p className="text-[11px] text-neutral-500 leading-relaxed font-sans font-medium">
                                  Subjecting the leading recommendation choice <strong className="text-neutral-700 font-bold">"{activeSession.analysisResults.devilAdvocateReview.leadingOptionName}"</strong> to extreme skepticism to stress-test your decision quality.
                                </p>

                                <ul className="space-y-2 pt-1 font-sans text-xs text-neutral-700 leading-relaxed font-medium">
                                  {activeSession.analysisResults.devilAdvocateReview.strongestArgumentsAgainst.map((arg, idx) => (
                                    <li key={idx} className="flex gap-2 items-start">
                                      <span className="w-4.5 h-4.5 rounded-full bg-red-50 text-red-600 flex items-center justify-center font-sans font-bold shrink-0 text-[10px] mt-0.5 border border-red-100">
                                        !
                                      </span>
                                      <span>{arg}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>

                              {/* RISK ITEM MITIGATOR CARD */}
                              <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-xs space-y-4">
                                <h3 className="text-xs font-bold uppercase tracking-wider font-sans text-neutral-450 flex items-center gap-1.5">
                                  <ShieldCheck className="w-4 h-4 text-emerald-500 animate-pulse" />
                                  Active Risk Factors & Expert Mitigations
                                </h3>

                                <div className="space-y-2.5">
                                  {activeSession.analysisResults.riskAssessment.majorRisks.map((risk, idx) => (
                                    <div key={idx} className="p-3 bg-neutral-50 rounded-xl border border-neutral-200">
                                      <div className="flex justify-between items-center mb-1.5">
                                        <span className="font-bold text-xs text-neutral-800 font-sans">{risk.name}</span>
                                        <div className="flex gap-1.5">
                                          <span className="text-[9px] font-sans font-bold px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-100 uppercase">
                                            Severity: {risk.severity}
                                          </span>
                                          <span className="text-[9px] font-sans font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-100 uppercase">
                                            Prob: {risk.probability}
                                          </span>
                                        </div>
                                      </div>
                                      <p className="text-xs text-neutral-500 leading-relaxed font-sans font-medium">
                                        <strong className="text-emerald-700 font-semibold font-sans">Expert Mitigation:</strong> {risk.mitigation}
                                      </p>
                                    </div>
                                  ))}
                                </div>
                              </div>

                              {/* FUTURE REFLECTIONS (PREMORTEM & INVERSION THINKING) */}
                              <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-xs space-y-4">
                                <h3 className="text-xs font-bold uppercase tracking-wider font-sans text-neutral-450 flex items-center gap-1.5">
                                  <Clock className="w-4 h-4 text-neutral-400" />
                                  Catastrophic Inversion & Premortem Analysis
                                </h3>

                                <div className="space-y-4 leading-relaxed text-xs text-neutral-600 font-sans">
                                  {activeSession.analysisResults.inversionThinking && (
                                    <div>
                                      <span className="font-bold text-neutral-800 block mb-1 uppercase text-[10px] tracking-wider text-rose-700 font-sans">
                                        Inversion Principle ("How to Fail Completely")
                                      </span>
                                      <p className="font-medium text-neutral-600 leading-relaxed">{activeSession.analysisResults.inversionThinking}</p>
                                    </div>
                                  )}

                                  {activeSession.analysisResults.premortemAnalysis && (
                                    <div className="pt-3 border-t border-neutral-150">
                                      <span className="font-bold text-neutral-800 block mb-1 uppercase text-[10px] tracking-wider text-emerald-700 font-sans">
                                        Pre-Mortem Failure Mitigation Simulation
                                      </span>
                                      <p className="font-medium text-neutral-600 leading-relaxed">{activeSession.analysisResults.premortemAnalysis}</p>
                                    </div>
                                  )}
                                </div>
                              </div>

                              {/* FIRST AND SECOND ORDER EFFECTS */}
                              {activeSession.analysisResults.firstAndSecondOrderEffects && (
                                <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-xs space-y-4">
                                  <h3 className="text-xs font-bold uppercase tracking-wider font-sans text-neutral-450 flex items-center gap-1.5">
                                    <TrendingUp className="w-4 h-4 text-emerald-500" />
                                    First & Second Order Effects
                                  </h3>

                                  <div className="space-y-3.5">
                                    {activeSession.analysisResults.firstAndSecondOrderEffects.map((eff, i) => (
                                      <div key={i} className="space-y-1.5 font-sans text-xs">
                                        <span className="font-bold text-neutral-800 block font-sans">{eff.optionName}</span>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-neutral-500">
                                          <div className="bg-neutral-50 p-3 rounded-xl border border-neutral-200 font-sans leading-relaxed font-medium">
                                            <span className="font-bold text-[10px] uppercase text-neutral-400 block mb-1 font-mono">
                                              1st Order (Immediate Impact)
                                            </span>
                                            {eff.firstOrder}
                                          </div>
                                          <div className="bg-neutral-50 p-3 rounded-xl border border-neutral-200 font-sans leading-relaxed font-medium">
                                            <span className="font-bold text-[10px] uppercase text-neutral-400 block mb-1 font-mono">
                                              2nd Order (Downstream Ripple)
                                            </span>
                                            {eff.secondOrder}
                                          </div>
                                        </div>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {/* FUTURE SCENARIO PLANNING */}
                              <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-xs col-span-1 md:col-span-2 space-y-4">
                                <h3 className="text-xs font-bold uppercase tracking-wider font-sans text-neutral-455 flex items-center gap-1.5">
                                  <Clock className="w-4 h-4 text-amber-500" />
                                  Futurism Scenario Planning Matrices
                                </h3>

                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                                  {activeSession.analysisResults.scenarioPlanning.map((p, i) => (
                                    <div key={i} className="p-4 bg-neutral-50 border border-neutral-200 rounded-xl space-y-3">
                                      <span className="font-bold text-xs text-neutral-800 block border-b border-neutral-200/60 pb-1.5 font-sans">
                                        {p.optionName}
                                      </span>
                                      <div className="text-xs text-neutral-500 leading-relaxed font-sans space-y-2 font-medium">
                                        <div>
                                          <strong className="text-emerald-700 block font-sans font-bold">Optimistic Future:</strong>
                                          <span className="mt-0.5 block">{p.scenarios.optimistic}</span>
                                        </div>
                                        <div>
                                          <strong className="text-blue-700 block mt-1.5 font-sans font-bold">Realistic Future:</strong>
                                          <span className="mt-0.5 block">{p.scenarios.realistic}</span>
                                        </div>
                                        <div>
                                          <strong className="text-rose-700 block mt-1.5 font-sans font-bold">Pessimistic Future:</strong>
                                          <span className="mt-0.5 block">{p.scenarios.pessimistic}</span>
                                        </div>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>

                            </div>
                          </div>

                          {/* 4. ACTIONS CHECKLIST (QUESTIONS THAT WOULD IMPROVE CONFIDENCE) */}
                          <div className="bg-amber-50/50 p-6 rounded-2xl border border-amber-200/80 shadow-xs space-y-4">
                            <h4 className="text-xs font-bold uppercase tracking-wider text-amber-800 font-sans flex items-center gap-1.5">
                              <HelpCircle className="w-5 h-5 text-amber-500" />
                              Critical Missing Information & High-Impact Questions
                            </h4>
                            <p className="text-xs text-neutral-600 leading-relaxed max-w-4xl font-sans font-semibold">
                              Resolving these queries will dramatically increase your empirical confidence score. Execute this actions list before taking any irreversible action:
                            </p>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-2">
                              {activeSession.analysisResults.questionsToImproveConfidence.map((q, idx) => (
                                <div key={idx} className="flex gap-2.5 items-start p-3 bg-white rounded-xl border border-amber-200 font-sans text-xs shadow-2xs">
                                  <span className="w-5 h-5 rounded-full bg-amber-100 text-amber-800 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                                    {idx + 1}
                                  </span>
                                  <span className="text-neutral-700 leading-relaxed font-sans font-medium">{q}</span>
                                </div>
                              ))}
                            </div>
                          </div>

                        </div>
                      )}
                    </>
                  )}

                </div>
              </div>

            </div>
          ) : (
            /* EMPTY WORKSPACE FALLBACK */
            <div className="flex-1 flex flex-col justify-center items-center p-8 text-center bg-slate-50">
              <Brain className="w-16 h-16 text-slate-350 mb-4" />
              <h2 className="text-xl font-bold font-display text-slate-800">No active decision laboratory</h2>
              <p className="text-sm text-slate-500 mt-2 max-w-sm">
                Create a custom decision outline in the dashboard list or import the provided real-world examples.
              </p>
              <button
                onClick={handleCreateNewSession}
                className="mt-6 font-bold text-sm text-white bg-slate-900 hover:bg-slate-800 px-5 py-3 rounded-xl transition-all cursor-pointer shadow-md"
              >
                + Create First Decision
              </button>
            </div>
          )}

        </main>

      </div>

      {/* ----------------- PERSISTENT PERSONAL PREFERENCES MODAL ----------------- */}
      {showPreferences && (
        <div className="fixed inset-0 bg-slate-900/60 flex items-center justify-center z-50 p-4 backdrop-blur-xs no-print">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 md:p-8 space-y-6 shadow-2xl border border-slate-100">
            
            <div className="flex justify-between items-start pb-4 border-b border-slate-150">
              <div>
                <h3 className="text-lg font-bold font-display text-slate-900">Personal Decision Preferences Engine</h3>
                <p className="text-xs text-slate-550 mt-1">Configure your foundational constraints and personal values. It dynamically weights future analysis reports generated by the strategic LLM.</p>
              </div>
              <button
                onClick={() => setShowPreferences(false)}
                className="text-slate-400 hover:text-slate-650 p-1 rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <PreferencesForm
              initialPreferences={userPrefs}
              onSave={handleSavePreferences}
              onCancel={() => setShowPreferences(false)}
            />

          </div>
        </div>
      )}

    </div>
  );
}

// --- SUB-COMPONENTS FOR CLEANLINESS AND ROBUST CODE STYLE ---

function CheckSquareIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

function UserIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function PreferencesForm({
  initialPreferences,
  onSave,
  onCancel
}: {
  initialPreferences: UserPreferences;
  onSave: (prefs: UserPreferences) => void;
  onCancel: () => void;
}) {
  const [risk, setRisk] = useState<'Low' | 'Medium' | 'High'>(initialPreferences.riskTolerance);
  const [financial, setFinancial] = useState(initialPreferences.financialPriorities);
  const [career, setCareer] = useState(initialPreferences.careerAmbitions);
  const [lifestyle, setLifestyle] = useState(initialPreferences.lifestylePreferences);
  const [family, setFamily] = useState(initialPreferences.familyPriorities);
  const [time, setTime] = useState(initialPreferences.timePreferences);
  const [values, setValues] = useState<string[]>(initialPreferences.personalValues);

  const availableValues = [
    'Money',
    'Freedom',
    'Happiness',
    'Stability',
    'Career growth',
    'Relationships',
    'Health',
    'Learning',
    'Purpose'
  ];

  const handleToggleValue = (val: string) => {
    if (values.includes(val)) {
      setValues(values.filter((v) => v !== val));
    } else {
      setValues([...values, val]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      riskTolerance: risk,
      financialPriorities: financial,
      careerAmbitions: career,
      lifestylePreferences: lifestyle,
      familyPriorities: family,
      timePreferences: time,
      personalValues: values
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      
      <div>
        <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase">Risk Tolerance PROFILE</label>
        <div className="grid grid-cols-3 gap-3">
          {(['Low', 'Medium', 'High'] as const).map((r) => {
            const isSel = risk === r;
            return (
              <button
                key={r}
                type="button"
                onClick={() => setRisk(r)}
                className={`py-2 px-3 rounded-lg border text-xs font-bold cursor-pointer transition-all ${
                  isSel
                    ? 'bg-slate-900 border-slate-900 text-white shadow-xs'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                {r} Risk
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase font-mono">Personal Core Values</label>
        <div className="flex flex-wrap gap-2">
          {availableValues.map((val) => {
            const hasVal = values.includes(val);
            return (
              <button
                key={val}
                type="button"
                onClick={() => handleToggleValue(val)}
                className={`text-xs px-3.5 py-1.5 rounded-full border transition-all cursor-pointer ${
                  hasVal
                    ? 'bg-slate-900 border-slate-900 text-white font-semibold'
                    : 'bg-slate-50 border-slate-200 text-slate-600'
                }`}
              >
                {val}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1 uppercase">Financial Priorities</label>
          <input
            type="text"
            value={financial}
            onChange={(e) => setFinancial(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-hidden focus:border-slate-400"
            placeholder="e.g., compounding dividends, debt reductions"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1 uppercase">Career Ambitions</label>
          <input
            type="text"
            value={career}
            onChange={(e) => setCareer(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-hidden focus:border-slate-400"
            placeholder="e.g., technical executive scope acceleration"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1 uppercase">Lifestyle Preferences</label>
          <input
            type="text"
            value={lifestyle}
            onChange={(e) => setLifestyle(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-hidden focus:border-slate-400"
            placeholder="e.g., flexible work-from-home coordinates"
          />
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 mb-1 uppercase">Family & Security Priorities</label>
          <input
            type="text"
            value={family}
            onChange={(e) => setFamily(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-hidden focus:border-slate-400"
            placeholder="e.g., children schooling accessibility"
          />
        </div>
      </div>

      <div>
        <label className="block text-xs font-bold text-slate-700 mb-1 uppercase">Time Commitments & Frictions</label>
        <input
          type="text"
          value={time}
          onChange={(e) => setTime(e.target.value)}
          className="w-full bg-slate-50 border border-slate-200 rounded-lg px-3 py-2 text-xs focus:outline-hidden focus:border-slate-400"
          placeholder="e.g., deep focused mornings with direct small daily commutes"
        />
      </div>

      <div className="flex gap-3 justify-end pt-4 border-t border-slate-100">
        <button
          type="button"
          onClick={onCancel}
          className="px-4.5 py-2 rounded-lg text-xs font-bold text-slate-550 bg-slate-50 hover:bg-slate-100 transition-all cursor-pointer"
        >
          Cancel
        </button>
        <button
          type="submit"
          id="save-preferences-btn"
          className="px-5 py-2 rounded-lg text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 shadow-xs transition-all cursor-pointer"
        >
          Save Preferences
        </button>
      </div>

    </form>
  );
}

interface LiveDecisionSandboxProps {
  session: DecisionSession;
  onCommitWeights: (updatedWeights: { id: string; weight: number }[]) => void;
}

export function LiveDecisionSandbox({ session, onCommitWeights }: LiveDecisionSandboxProps) {
  const [sandboxWeights, setSandboxWeights] = useState<{ [critId: string]: number }>({});
  const [isModified, setIsModified] = useState(false);

  useEffect(() => {
    const initial: { [critId: string]: number } = {};
    session.criteria.forEach((c) => {
      initial[c.id] = c.weight;
    });
    setSandboxWeights(initial);
    setIsModified(false);
  }, [session.id, session.criteria]);

  const handleWeightChange = (critId: string, val: number) => {
    setSandboxWeights(prev => {
      const next = { ...prev, [critId]: val };
      const modified = session.criteria.some(c => (next[c.id] ?? c.weight) !== c.weight);
      setIsModified(modified);
      return next;
    });
  };

  const getScoreValue = (optionId: string, criterionId: string): number => {
    const found = session.scores.find((s) => s.optionId === optionId && s.criterionId === criterionId);
    return found ? found.score : 5;
  };

  const calculateSandboxScore = (optionId: string): number => {
    if (session.criteria.length === 0) return 0;
    let totalWeights = 0;
    let weightedSum = 0;
    session.criteria.forEach((c) => {
      const score = getScoreValue(optionId, c.id);
      const weight = sandboxWeights[c.id] ?? c.weight;
      weightedSum += score * weight;
      totalWeights += weight;
    });
    return totalWeights > 0 ? (weightedSum / totalWeights) : 0;
  };

  const optionsWithScores = session.options.map((opt) => ({
    ...opt,
    score: calculateSandboxScore(opt.id)
  })).sort((a, b) => b.score - a.score);

  const handleReset = () => {
    const initial: { [critId: string]: number } = {};
    session.criteria.forEach((c) => {
      initial[c.id] = c.weight;
    });
    setSandboxWeights(initial);
    setIsModified(false);
  };

  const handleCommit = () => {
    const list = Object.entries(sandboxWeights).map(([id, weight]) => ({ id, weight: weight as number }));
    onCommitWeights(list);
    setIsModified(false);
  };

  return (
    <div className="bg-white text-neutral-800 rounded-2xl p-5 md:p-6 shadow-sm border border-neutral-200 space-y-6">
      <div className="flex justify-between items-start flex-wrap gap-4 border-b border-neutral-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-2 w-2 rounded-full bg-blue-500 animate-pulse" />
            <h4 className="text-sm font-bold tracking-tight text-neutral-900 uppercase font-sans">
              Live Decision Space & Sensitivity Sandbox
            </h4>
          </div>
          <p className="text-xs text-neutral-550 mt-1 max-w-xl font-sans font-medium leading-relaxed">
            Simulate dynamic priority adjustments in real-time. Slide weight ratios below to test decision sensitivity; watch the math winner shift live before committing changes.
          </p>
        </div>
        {isModified && (
          <div className="flex items-center gap-2 animate-fade-in">
            <button
              onClick={handleReset}
              className="px-3 py-1.5 rounded-full text-[10px] font-bold text-neutral-500 hover:text-neutral-800 hover:bg-neutral-50 border border-neutral-200 transition cursor-pointer"
            >
              Reset Sandbox
            </button>
            <button
              onClick={handleCommit}
              className="px-3.5 py-1.5 rounded-full text-[10px] font-extrabold text-white bg-blue-600 hover:bg-blue-700 transition flex items-center gap-1 shadow-xs cursor-pointer"
            >
              <Check className="w-3 h-3" /> Commit Weights
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-5 bg-neutral-50/50 p-4 md:p-5 rounded-xl border border-neutral-200 flex flex-col justify-between space-y-4">
          <div>
            <h5 className="text-[10px] font-bold uppercase tracking-wider text-neutral-450 font-mono">
              Live Standings
            </h5>
            <div className="mt-3 space-y-3">
              {optionsWithScores.map((opt, idx) => {
                const isLeader = idx === 0 && opt.score > 0;
                const widthPercent = Math.min(100, Math.max(10, opt.score * 10));
                
                return (
                  <div key={opt.id} className="space-y-1.5">
                    <div className="flex justify-between items-center text-xs">
                      <div className="flex items-center gap-2">
                        <span className={`w-5 h-5 rounded-md flex items-center justify-center font-bold text-[10px] ${
                          isLeader
                            ? 'bg-blue-600 text-white'
                            : 'bg-neutral-200 text-neutral-600'
                        }`}>
                          #{idx + 1}
                        </span>
                        <span className={`font-semibold tracking-tight ${isLeader ? 'text-neutral-900 font-bold' : 'text-neutral-600'}`}>
                          {opt.name}
                        </span>
                      </div>
                      <div className="flex items-baseline gap-1">
                        <span className={`font-mono font-bold ${isLeader ? 'text-blue-600' : 'text-neutral-600'}`}>
                          {opt.score.toFixed(2)}
                        </span>
                        <span className="text-[9px] text-neutral-400">/ 10</span>
                      </div>
                    </div>

                    <div className="w-full h-2.5 bg-neutral-200/60 rounded-lg overflow-hidden border border-neutral-200 relative">
                      <div
                        className={`h-full rounded-lg transition-all duration-300 ${
                          isLeader ? 'bg-gradient-to-r from-blue-600 to-indigo-500' : 'bg-neutral-400'
                        }`}
                        style={{ width: `${widthPercent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-2 border-t border-neutral-200/60 text-[10px] text-neutral-500 leading-normal flex items-start gap-1.5 font-sans font-medium">
            <Info className="w-3.5 h-3.5 shrink-0 text-neutral-400" />
            <span>
              {isModified 
                ? "Showing sandbox simulation. Click 'Commit Weights' to update the active session's official criteria values." 
                : "Real-time standings. Tweak criteria weights in the sandbox panel to run automated sensitivity tests."}
            </span>
          </div>
        </div>

        <div className="lg:col-span-7 bg-neutral-50/30 p-4 md:p-5 rounded-xl border border-neutral-200 space-y-4">
          <h5 className="text-[10px] font-bold uppercase tracking-wider text-neutral-450 font-mono">
            Sandbox Weight Tweaker
          </h5>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-h-[300px] overflow-y-auto pr-1">
            {session.criteria.map((c) => {
              const weightVal = sandboxWeights[c.id] ?? c.weight;
              const originalWeight = c.weight;
              const hasChanged = weightVal !== originalWeight;

              return (
                <div 
                  key={c.id} 
                  className={`p-3 rounded-xl border transition-all ${
                    hasChanged 
                      ? 'bg-blue-50/40 border-blue-200 shadow-xs' 
                      : 'bg-white border-neutral-200 hover:border-neutral-300'
                  }`}
                >
                  <div className="flex justify-between items-start gap-1 mb-1">
                    <span className="text-xs font-bold text-neutral-800 truncate pr-2" title={c.name}>
                      {c.name}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {hasChanged && (
                        <span className="text-[8px] font-bold bg-neutral-100 text-neutral-400 px-1 rounded-sm line-through">
                          {originalWeight}
                        </span>
                      )}
                      <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                        hasChanged ? 'bg-blue-100 text-blue-700' : 'bg-neutral-100 text-neutral-600'
                      }`}>
                        W: {weightVal}
                      </span>
                    </div>
                  </div>

                  <input
                    type="range"
                    min="1"
                    max="10"
                    value={weightVal}
                    onChange={(e) => handleWeightChange(c.id, parseInt(e.target.value))}
                    className="w-full accent-blue-600 cursor-ew-resize h-1 bg-neutral-200 rounded-lg outline-hidden mt-2"
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

