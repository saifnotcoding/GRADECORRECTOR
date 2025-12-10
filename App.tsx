import React, { useState, useEffect, useMemo } from 'react';
import { Plus, Users, Settings, Camera, Save, ArrowLeft, BarChart3, Check, Trophy, ChevronRight, FileText, ArrowRight, Loader2 } from 'lucide-react';
import { Scanner } from './components/Scanner';
import { StudentList } from './components/StudentList';
import { AuthScreen } from './components/AuthScreen';
import { AnswerKey, ExamResult, Student, ViewState, ScanResponse } from './types';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { useAuth } from './contexts/AuthContext';
import { db } from './services/database';

function App() {
  const { user, loading: authLoading } = useAuth();
  
  console.log('App render - User:', !!user, 'AuthLoading:', authLoading);
  
  const [view, setView] = useState<ViewState>('dashboard');
  const [students, setStudents] = useState<Student[]>([]);
  const [answerKey, setAnswerKey] = useState<AnswerKey>({});
  const [syncing, setSyncing] = useState(false);
  
  // Exam Session State
  const [currentExamName, setCurrentExamName] = useState<string>('');
  
  // Temporary state for scanning workflow
  const [currentScan, setCurrentScan] = useState<{data: ScanResponse, image: string} | null>(null);
  const [manualId, setManualId] = useState('');
  const [manualName, setManualName] = useState('');

  // ALL HOOKS MUST BE CALLED BEFORE ANY CONDITIONAL RETURNS
  const topScorer = useMemo(() => {
    if (students.length === 0) return null;
    return [...students].sort((a, b) => b.totalScore - a.totalScore)[0];
  }, [students]);

  // Load data from Supabase when user logs in
  useEffect(() => {
    if (user) {
      console.log('App: User logged in, loading data...');
      loadDataFromSupabase();
    }
  }, [user]);

  const loadDataFromSupabase = async () => {
    if (!user) return;
    
    console.log('App: Loading data from Supabase...');
    setSyncing(true);
    try {
      const [studentsData, answerKeyData] = await Promise.all([
        db.getStudents(user.id),
        db.getAnswerKey(user.id)
      ]);
      
      console.log('App: Data loaded - Students:', studentsData.length, 'Keys:', Object.keys(answerKeyData).length);
      setStudents(studentsData || []);
      setAnswerKey(answerKeyData || {});
    } catch (error) {
      console.error('Error loading data:', error);
      // Set empty defaults if loading fails
      setStudents([]);
      setAnswerKey({});
    } finally {
      setSyncing(false);
      console.log('App: Data loading complete');
    }
  };

  // Sync students to Supabase whenever they change
  useEffect(() => {
    if (user && students.length > 0 && !syncing) {
      const syncData = async () => {
        try {
          await db.syncStudents(user.id, students);
        } catch (error) {
          console.error('Error syncing students:', error);
        }
      };
      // Debounce sync to avoid too many requests
      const timer = setTimeout(syncData, 500);
      return () => clearTimeout(timer);
    }
  }, [students, user]);

  // Sync answer key to Supabase whenever it changes
  useEffect(() => {
    if (user && Object.keys(answerKey).length > 0 && !syncing) {
      const syncKey = async () => {
        try {
          await db.saveAnswerKey(user.id, answerKey);
        } catch (error) {
          console.error('Error syncing answer key:', error);
        }
      };
      // Debounce sync to avoid too many requests
      const timer = setTimeout(syncKey, 500);
      return () => clearTimeout(timer);
    }
  }, [answerKey, user]);

  // Show auth screen if not authenticated - AFTER ALL HOOKS
  if (authLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-950 flex items-center justify-center">
        <div className="text-center">
          <Loader2 size={48} className="text-white animate-spin mx-auto mb-4" />
          <p className="text-zinc-500 font-medium">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  const handleScanComplete = (data: ScanResponse, image: string) => {
    setCurrentScan({ data, image });
    setManualId(data.studentId || '');
    setManualName(data.studentName || '');
    setView('details'); // Use 'details' view to verify scan before saving
  };

  const calculateScore = (studentAnswers: Record<string, string>) => {
    let score = 0;
    let max = 0;
    Object.keys(answerKey).forEach(qNum => {
        const correct = answerKey[parseInt(qNum)];
        if (correct) {
            max++;
            if (studentAnswers[qNum] === correct) {
                score++;
            }
        }
    });
    return { score, max };
  };

  const saveExamResult = (continueSession: boolean) => {
    if (!currentScan || !manualId || !manualName) return;

    const { score, max } = calculateScore(currentScan.data.answers);
    
    // Use the current exam name or fallback to date if empty (shouldn't happen in new flow)
    const finalExamName = currentExamName.trim() || `Exam ${new Date().toLocaleDateString()}`;

    const newExam: ExamResult = {
        id: crypto.randomUUID(),
        timestamp: Date.now(),
        score,
        maxScore: max,
        answers: currentScan.data.answers,
        examName: finalExamName
    };

    setStudents(prev => {
        const existingIndex = prev.findIndex(s => s.id === manualId);
        if (existingIndex >= 0) {
            const updated = [...prev];
            const student = updated[existingIndex];
            // Update name just in case it changed or was corrected
            student.name = manualName;
            student.examsTaken += 1;
            student.totalScore += score;
            student.history.push(newExam);
            return updated;
        } else {
            return [...prev, {
                id: manualId,
                name: manualName,
                totalScore: score,
                examsTaken: 1,
                history: [newExam]
            }];
        }
    });

    setCurrentScan(null);
    setManualId('');
    setManualName('');

    if (continueSession) {
        setView('scan'); // Go back to scanner for next student
    } else {
        setView('dashboard'); // Finish session
    }
  };

  const handleDeleteStudent = async (id: string) => {
    if (user) {
      try {
        await db.deleteStudent(user.id, id);
      } catch (error) {
        console.error('Error deleting student from database:', error);
      }
    }
    setStudents(prev => prev.filter(s => s.id !== id));
  };

  const startNewExamSession = () => {
    if (!currentExamName.trim()) {
        alert("Please enter an exam name");
        return;
    }
    setView('scan');
  };

  // -- Render Helpers --

  const renderDashboard = () => (
    <div className="space-y-6 pb-28 animate-fade-in">
       {/* Header */}
       <div className="flex justify-between items-center py-2">
           <div>
               <h1 className="text-2xl font-bold text-white tracking-tight">GradeSnap AI</h1>
               <p className="text-zinc-500 text-sm font-medium">Classroom Dashboard</p>
           </div>
           <button 
                onClick={() => setView('settings')}
                className="p-3 bg-white/5 hover:bg-white/10 rounded-full text-zinc-400 hover:text-white transition-colors border border-white/5"
           >
               <Settings size={20} />
           </button>
       </div>

       {/* Hero Section */}
       <div className="relative overflow-hidden rounded-[2rem] bg-zinc-900 border border-white/10 p-6 shadow-2xl group">
          {/* Subtle lighting effects */}
          <div className="absolute top-0 right-0 -mt-20 -mr-20 w-64 h-64 bg-white/5 rounded-full blur-3xl opacity-50"></div>
          
          <div className="relative z-10 flex flex-col gap-6">
             <div className="flex justify-between items-end">
                <div>
                    <p className="text-zinc-500 text-xs font-bold uppercase tracking-wider mb-2">Total Students</p>
                    <div className="flex items-baseline gap-1">
                        <span className="text-5xl font-bold text-white tracking-tighter">{students.length}</span>
                    </div>
                </div>
                <div className="bg-black/30 backdrop-blur-md px-4 py-2 rounded-xl border border-white/10 text-center">
                    <p className="text-[10px] text-zinc-500 uppercase font-bold tracking-wide">Avg Score</p>
                    <p className="text-lg font-bold text-white">
                        {students.length > 0 
                            ? Math.round(students.reduce((acc, s) => acc + (s.totalScore / s.examsTaken), 0) / students.length * 10) / 10 
                            : '-'}
                    </p>
                </div>
             </div>

             {/* Top Scorer Spotlight */}
             {topScorer ? (
                 <div className="bg-black/20 backdrop-blur-md rounded-2xl p-4 border border-white/5 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-amber-500/10 flex items-center justify-center border border-amber-500/20 text-amber-200">
                            <Trophy size={18} fill="currentColor" />
                        </div>
                        <div>
                            <p className="text-[10px] text-zinc-500 uppercase font-bold tracking-wider">Top Performer</p>
                            <p className="text-white font-semibold tracking-tight">{topScorer.name}</p>
                        </div>
                    </div>
                    <div className="text-right">
                         <span className="text-white font-bold text-lg">{topScorer.totalScore}</span>
                         <span className="text-[10px] text-zinc-500 block -mt-1 font-bold">PTS</span>
                    </div>
                 </div>
             ) : (
                <div className="bg-black/20 backdrop-blur-md rounded-2xl p-4 border border-white/5 text-center text-zinc-600 text-sm">
                    No data available yet
                </div>
             )}
          </div>
       </div>

       {/* Quick Actions */}
       <h2 className="text-lg font-bold text-white tracking-tight pt-2">Quick Actions</h2>
       <div className="grid grid-cols-2 gap-4">
          <button 
            onClick={() => {
                setCurrentExamName('');
                setView('create-exam');
            }}
            className="relative overflow-hidden group p-6 rounded-[2rem] bg-white text-black shadow-[0_0_30px_rgba(255,255,255,0.1)] active:scale-[0.98] transition-all"
          >
            <div className="relative z-10 flex flex-col items-center gap-3 text-center">
                <div className="w-12 h-12 bg-black/10 rounded-full flex items-center justify-center">
                    <Plus size={24} className="text-black" />
                </div>
                <span className="text-black font-bold text-lg">New Exam</span>
                <span className="text-zinc-500 text-xs font-medium">Create & Scan</span>
            </div>
          </button>
          
          <button 
            onClick={() => setView('students')}
            className="group p-6 rounded-[2rem] bg-zinc-900 border border-white/5 hover:bg-zinc-800 transition-all active:scale-[0.98] flex flex-col items-center gap-3 text-center"
          >
            <div className="w-12 h-12 bg-zinc-800 rounded-full flex items-center justify-center group-hover:bg-zinc-700 transition-colors">
                <BarChart3 size={24} className="text-zinc-400 group-hover:text-white" />
            </div>
            <span className="text-zinc-200 font-bold text-lg">Analytics</span>
            <span className="text-zinc-500 text-xs font-medium">Performance</span>
          </button>
       </div>
    </div>
  );

  const renderCreateExam = () => (
      <div className="pb-24 animate-fade-in flex flex-col h-[calc(100vh-48px)]">
        <div className="flex items-center gap-4 mb-6 pt-2">
            <button 
                onClick={() => setView('dashboard')} 
                className="p-3 -ml-3 text-zinc-500 hover:text-white transition-colors rounded-full hover:bg-white/5"
            >
                <ArrowLeft size={22} />
            </button>
            <h2 className="text-2xl font-bold text-white tracking-tight">Create Exam</h2>
        </div>

        <div className="space-y-6 flex-1 overflow-y-auto">
            {/* Exam Name Input */}
            <div className="space-y-3">
                <label className="text-xs font-bold text-zinc-500 uppercase tracking-wider ml-1">Exam Name</label>
                <div className="relative">
                    <FileText className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-500" size={18} />
                    <input 
                        type="text"
                        value={currentExamName}
                        onChange={(e) => setCurrentExamName(e.target.value)}
                        placeholder="e.g. Midterm Physics"
                        className="w-full pl-11 pr-4 py-4 glass-input rounded-2xl text-white placeholder-zinc-600 outline-none text-base font-medium focus:border-white/40 bg-zinc-900/50"
                        autoFocus
                    />
                </div>
            </div>

            {/* Answer Key Config */}
            <div className="glass-panel rounded-3xl p-6 bg-zinc-900/50">
                <div className="flex justify-between items-center mb-4">
                    <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider">Answer Key</h3>
                    <span className="text-xs text-zinc-600 bg-zinc-900 px-2 py-1 rounded">10 Questions</span>
                </div>
                
                <div className="space-y-3">
                    {[...Array(10)].map((_, i) => {
                        const qNum = i + 1;
                        return (
                            <div key={qNum} className="flex items-center justify-between py-2 border-b border-white/5 last:border-0">
                                <span className="text-zinc-300 font-mono text-sm w-8 font-bold">Q{qNum}</span>
                                <div className="flex gap-2">
                                    {['A', 'B', 'C', 'D'].map(opt => {
                                        const isSelected = answerKey[qNum] === opt;
                                        return (
                                            <button
                                                key={opt}
                                                onClick={() => setAnswerKey(prev => ({...prev, [qNum]: opt}))}
                                                className={`w-10 h-10 rounded-lg text-sm font-bold transition-all duration-300 flex items-center justify-center ${
                                                    isSelected
                                                    ? 'bg-white text-black shadow-[0_0_15px_rgba(255,255,255,0.2)] scale-110' 
                                                    : 'bg-zinc-800/50 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300'
                                                }`}
                                            >
                                                {opt}
                                            </button>
                                        )
                                    })}
                                </div>
                            </div>
                        )
                    })}
                </div>
            </div>
        </div>

        <div className="pt-4 mt-auto">
            <button 
                onClick={startNewExamSession}
                disabled={!currentExamName.trim()}
                className="w-full py-4 bg-white hover:bg-zinc-200 disabled:bg-zinc-800 disabled:text-zinc-600 text-black font-bold rounded-2xl shadow-[0_0_20px_rgba(255,255,255,0.2)] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
            >
                Start Scanning
                <ArrowRight size={20} />
            </button>
        </div>
      </div>
  );

  const renderSettings = () => {
    const { signOut } = useAuth();
    
    return (
    <div className="pb-24 animate-fade-in min-h-full flex flex-col">
        <div className="flex items-center gap-4 mb-8 pt-2">
            <button 
                onClick={() => setView('dashboard')} 
                className="p-3 -ml-3 text-zinc-500 hover:text-white transition-colors rounded-full hover:bg-white/5"
            >
                <ArrowLeft size={22} />
            </button>
            <h2 className="text-2xl font-bold text-white tracking-tight">Settings</h2>
        </div>

        {/* Account Info */}
        <div className="glass-panel rounded-3xl p-6 mb-6 bg-zinc-900/50 border border-white/10">
            <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider mb-4">Account</h3>
            <div className="space-y-3">
                <div className="flex items-center justify-between py-3 border-b border-white/5">
                    <span className="text-zinc-500 text-sm">Email</span>
                    <span className="text-white font-medium text-sm">{user?.email}</span>
                </div>
                <div className="flex items-center justify-between py-3 border-b border-white/5">
                    <span className="text-zinc-500 text-sm">Name</span>
                    <span className="text-white font-medium text-sm">{user?.user_metadata?.full_name || 'Not set'}</span>
                </div>
                <div className="flex items-center justify-between py-3">
                    <span className="text-zinc-500 text-sm">Status</span>
                    <span className="text-emerald-400 font-medium text-sm flex items-center gap-2">
                        <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></div>
                        Active
                    </span>
                </div>
            </div>
        </div>

        <div className="glass-panel rounded-3xl p-6 flex-1 mb-6 relative overflow-hidden bg-zinc-900/50">
            <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none text-white">
                <Settings size={120} />
            </div>
            
            <p className="text-zinc-400 text-sm mb-6 font-medium relative z-10 leading-relaxed">
                Your data is automatically synced to the cloud. All exam results and student records are securely stored.
            </p>
            
            <div className="space-y-4 relative z-10">
                <div className="flex items-center justify-between">
                    <span className="text-white font-medium">Data Sync</span>
                    <span className="text-emerald-400 text-sm font-bold">Enabled</span>
                </div>
                <div className="h-[1px] bg-white/10 w-full my-2"></div>
                <div className="text-zinc-500 text-sm">
                    {students.length} students • {students.reduce((acc, s) => acc + s.examsTaken, 0)} exams recorded
                </div>
            </div>
        </div>
        
        <button 
            onClick={() => {
                if (confirm('Are you sure you want to log out?')) {
                  signOut();
                }
            }}
            className="w-full py-4 bg-red-500/10 border border-red-500/20 text-red-400 font-bold rounded-2xl active:scale-[0.98] transition-all flex items-center justify-center gap-2 hover:bg-red-500/20"
        >
            <ArrowLeft size={20} />
            Sign Out
        </button>
    </div>
    );
  };

  const renderScanVerify = () => {
    if (!currentScan) return null;
    const { score, max } = calculateScore(currentScan.data.answers);
    const data = [
      { name: 'Correct', value: score, color: '#ffffff' }, // White
      { name: 'Incorrect', value: max - score, color: '#27272a' }, // Zinc-800
    ];

    return (
        <div className="pb-24 animate-fade-in">
            <div className="flex items-center gap-4 mb-6 pt-2">
                <button 
                    onClick={() => {
                        setCurrentScan(null);
                        setView('scan'); // Go back to scan without saving
                    }} 
                    className="p-3 -ml-3 text-zinc-500 hover:text-white transition-colors rounded-full hover:bg-white/5"
                >
                    <ArrowLeft size={22} />
                </button>
                <div className="flex-1">
                    <h2 className="text-2xl font-bold text-white tracking-tight">Verify Scan</h2>
                    <p className="text-zinc-500 text-xs font-mono uppercase">{currentExamName}</p>
                </div>
            </div>

            <div className="space-y-6">
                {/* Score Summary */}
                <div className="glass-panel rounded-3xl p-6 flex items-center justify-between border-white/10 bg-zinc-900/50">
                    <div className="space-y-1">
                        <p className="text-zinc-500 text-xs font-bold uppercase tracking-wider">Total Score</p>
                        <div className="flex items-baseline gap-2">
                            <h3 className="text-5xl font-bold text-white tracking-tighter">{score}</h3>
                            <span className="text-zinc-600 font-medium text-xl">/ {max}</span>
                        </div>
                    </div>
                    <div className="w-24 h-24 relative">
                         <div className="absolute inset-0 flex items-center justify-center">
                            <span className="text-xs font-bold text-white">
                                {max > 0 ? Math.round((score/max)*100) : 0}%
                            </span>
                         </div>
                         <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                            <Pie
                                data={data}
                                innerRadius={28}
                                outerRadius={42}
                                paddingAngle={5}
                                dataKey="value"
                                stroke="none"
                                cornerRadius={4}
                                startAngle={90}
                                endAngle={-270}
                            >
                                {data.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                                ))}
                            </Pie>
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* Form Inputs */}
                <div className="glass-panel rounded-3xl p-6 space-y-5 bg-zinc-900/50">
                    <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider mb-2">Student Details</h3>
                    <div className="space-y-4">
                        <div className="space-y-2">
                            <label className="text-xs text-zinc-500 font-medium ml-1">STUDENT ID</label>
                            <input 
                                type="text" 
                                value={manualId}
                                onChange={(e) => setManualId(e.target.value)}
                                className="w-full glass-input rounded-xl p-4 text-white placeholder-zinc-600 outline-none font-mono text-sm focus:border-white/40"
                                placeholder="e.g. ST-2024-001"
                            />
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs text-zinc-500 font-medium ml-1">FULL NAME</label>
                            <input 
                                type="text" 
                                value={manualName}
                                onChange={(e) => setManualName(e.target.value)}
                                className="w-full glass-input rounded-xl p-4 text-white placeholder-zinc-600 outline-none text-sm focus:border-white/40"
                                placeholder="Enter student name"
                            />
                        </div>
                    </div>
                </div>

                {/* Detected Answers Grid */}
                <div className="glass-panel rounded-3xl p-6 bg-zinc-900/50">
                    <h3 className="text-sm font-bold text-zinc-400 uppercase tracking-wider mb-4">Detailed Breakdown</h3>
                    <div className="grid grid-cols-5 gap-3">
                        {Object.entries(currentScan.data.answers).map(([q, ans]) => {
                             const qInt = parseInt(q);
                             const correctAns = answerKey[qInt];
                             const hasKey = !!correctAns;
                             const isCorrect = correctAns === ans;

                             return (
                                <div key={q} className={`flex flex-col items-center justify-center p-3 rounded-xl border transition-colors ${
                                    hasKey 
                                     ? (isCorrect 
                                        ? 'bg-white text-black border-white shadow-[0_0_10px_rgba(255,255,255,0.2)]' 
                                        : 'bg-zinc-900 border-zinc-700 text-zinc-400 opacity-60 line-through decoration-zinc-500')
                                     : 'bg-zinc-900/50 border-zinc-800 text-zinc-600'
                                }`}>
                                    <span className="text-[10px] font-medium opacity-60 mb-1">Q{q}</span>
                                    <span className="font-bold text-lg leading-none">{ans}</span>
                                </div>
                             )
                        })}
                    </div>
                </div>

                <div className="flex flex-col gap-3 mt-4">
                    <button 
                        onClick={() => saveExamResult(true)}
                        disabled={!manualId || !manualName}
                        className="w-full py-4 bg-white hover:bg-zinc-200 disabled:bg-zinc-800 disabled:text-zinc-600 disabled:shadow-none text-black font-bold rounded-2xl shadow-[0_0_20px_rgba(255,255,255,0.2)] active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                    >
                        <Save size={20} />
                        Confirm & Scan Next
                    </button>
                    <button 
                        onClick={() => saveExamResult(false)}
                        disabled={!manualId || !manualName}
                        className="w-full py-4 bg-transparent border border-white/20 hover:bg-zinc-800 disabled:opacity-50 text-white font-bold rounded-2xl active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                    >
                        <Check size={20} />
                        Save & Finish
                    </button>
                </div>
            </div>
        </div>
    );
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-zinc-950 via-zinc-900 to-zinc-950 text-zinc-50 font-sans selection:bg-white selection:text-black">
      <div className="max-w-md mx-auto min-h-screen relative flex flex-col">
        
        {/* Loading Overlay */}
        {syncing && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center">
            <div className="bg-zinc-900 rounded-2xl p-6 border border-white/10">
              <Loader2 size={32} className="text-white animate-spin mx-auto mb-2" />
              <p className="text-zinc-400 text-sm">Syncing data...</p>
            </div>
          </div>
        )}
        
        {/* Main Content Area */}
        <main className="flex-1 p-6 relative z-10">
            {view === 'dashboard' && renderDashboard()}
            {view === 'students' && (
                <StudentList 
                    students={students} 
                    onSelectStudent={(s) => { console.log('view student', s); }}
                    onDeleteStudent={handleDeleteStudent}
                />
            )}
            {view === 'settings' && renderSettings()}
            {view === 'create-exam' && renderCreateExam()}
            {view === 'details' && renderScanVerify()}
        </main>

        {/* Floating Dock Navigation (Mobile) */}
        {view !== 'scan' && view !== 'details' && view !== 'create-exam' && (
            <div className="fixed bottom-8 left-0 right-0 z-40 flex justify-center pointer-events-none">
                <div className="glass-panel rounded-full p-2 flex items-center gap-1 shadow-2xl pointer-events-auto border-white/10 bg-black/80">
                    <NavBtn 
                        icon={<BarChart3 />} 
                        active={view === 'dashboard'} 
                        onClick={() => setView('dashboard')} 
                    />
                    
                    <button 
                        onClick={() => {
                            setCurrentExamName('');
                            setView('create-exam');
                        }}
                        className="w-14 h-14 mx-2 bg-white rounded-full flex items-center justify-center text-black shadow-[0_0_25px_rgba(255,255,255,0.2)] hover:scale-105 hover:-translate-y-1 transition-all duration-300"
                    >
                        <Plus size={28} strokeWidth={2.5} />
                    </button>
                    
                    <NavBtn 
                        icon={<Users />} 
                        active={view === 'students'} 
                        onClick={() => setView('students')} 
                    />
                </div>
            </div>
        )}

        {/* Scanner Overlay */}
        {view === 'scan' && (
            <Scanner 
                onScanComplete={handleScanComplete}
                onCancel={() => setView('dashboard')}
            />
        )}
      </div>
    </div>
  );
}

// Refined Navigation Button
const NavBtn = ({ icon, active, onClick }: { icon: React.ReactNode, active: boolean, onClick: () => void }) => (
    <button 
        onClick={onClick}
        className={`w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300 ${
            active 
            ? 'bg-zinc-800 text-white' 
            : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800/50'
        }`}
    >
        {React.cloneElement(icon as React.ReactElement<any>, { size: 22, strokeWidth: active ? 2.5 : 2 })}
    </button>
);

export default App;