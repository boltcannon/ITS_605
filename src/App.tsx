import React, { useState, useEffect, useMemo } from 'react';
import { 
  BookOpen, 
  LayoutDashboard, 
  Home as HomeIcon, 
  ChevronRight, 
  CheckCircle2, 
  XCircle, 
  HelpCircle, 
  Lightbulb,
  ArrowRight,
  GraduationCap,
  BrainCircuit,
  BarChart3,
  LogOut,
  LogIn,
  User
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { StudentSession, LearnerLevel, Mastery, Question } from './types';
import { DIAGNOSTIC_QUESTIONS, CONCEPTS } from './data';
import { auth, db, googleProvider, handleFirestoreError, OperationType } from './firebase';
import { signInWithPopup, signOut, onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';

const INITIAL_SESSION: StudentSession = {
  student_id: `user_${Math.random().toString(36).substr(2, 9)}`,
  timestamp: new Date().toISOString(),
  diagnostic_score: null,
  level: null,
  answers: [],
  attempts_per_question: {},
  hints_used: 0,
  mastery: {
    number_sequences: 0,
    visualizing_patterns: 0,
    sequence_relations: 0,
    shape_patterns: 0,
    shape_number_relations: 0,
    mastery_revision: 0
  },
  total_questions_attempted: 0,
  xp_earned: 0,
  modules_completed: 0
};

export default function App() {
  const [currentPage, setCurrentPage] = useState<'landing' | 'intro' | 'diagnostic' | 'concepts' | 'dashboard'>('landing');
  const [session, setSession] = useState<StudentSession>(INITIAL_SESSION);
  const [selectedConceptId, setSelectedConceptId] = useState<keyof Mastery | null>(null);
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
      if (currentUser) {
        setCurrentPage('dashboard');
        // Load from Firestore
        const userDoc = doc(db, 'users', currentUser.uid);
        onSnapshot(userDoc, (docSnap) => {
          if (docSnap.exists()) {
            setSession(docSnap.data() as StudentSession);
          } else {
            // Initialize new user in Firestore
            const newSession = { 
              ...INITIAL_SESSION, 
              uid: currentUser.uid, 
              student_id: currentUser.displayName || INITIAL_SESSION.student_id,
              studentName: currentUser.displayName || ''
            };
            setDoc(userDoc, newSession).catch(e => handleFirestoreError(e, OperationType.CREATE, `users/${currentUser.uid}`));
            setSession(newSession);
          }
        }, (error) => handleFirestoreError(error, OperationType.GET, `users/${currentUser.uid}`));
      } else {
        setCurrentPage('landing');
        // Load from LocalStorage for guest
        const saved = localStorage.getItem('math_its_session');
        if (saved) {
          setSession(JSON.parse(saved));
        } else {
          setSession(INITIAL_SESSION);
        }
      }
    });
    return () => unsubscribe();
  }, []);

  // Persistence simulation for guest
  useEffect(() => {
    if (!user) {
      localStorage.setItem('math_its_session', JSON.stringify(session));
    } else {
      // Sync to Firestore
      const userDoc = doc(db, 'users', user.uid);
      setDoc(userDoc, session).catch(e => handleFirestoreError(e, OperationType.UPDATE, `users/${user.uid}`));
    }
  }, [session, user]);

  const handleLogin = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      console.error("Login failed:", error);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setCurrentPage('landing');
      setSession(INITIAL_SESSION);
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const handleStartLearning = () => {
    if (session.level) {
      setCurrentPage('dashboard');
    } else {
      setCurrentPage('intro');
    }
  };

  const updateMastery = (concept: keyof Mastery, correct: boolean) => {
    setSession(prev => {
      const currentMastery = prev.mastery[concept];
      const newMastery = correct 
        ? Math.min(1, currentMastery + 0.2) 
        : Math.max(0, currentMastery - 0.1);
      
      const isNewlyMastered = newMastery >= 0.8 && currentMastery < 0.8;

      return {
        ...prev,
        mastery: {
          ...prev.mastery,
          [concept]: newMastery
        },
        total_questions_attempted: prev.total_questions_attempted + 1,
        answers: [...prev.answers, correct],
        xp_earned: prev.xp_earned + (correct ? 50 : 10),
        modules_completed: isNewlyMastered ? prev.modules_completed + 1 : prev.modules_completed
      };
    });
  };

  const renderPage = () => {
    if (loading) return <div className="flex items-center justify-center h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-brand-blue"></div></div>;

    switch (currentPage) {
      case 'landing':
        return <LandingPage onLogin={handleLogin} onGuestStart={() => setCurrentPage('intro')} />;
      case 'intro':
        return <ModuleIntro onStart={() => setCurrentPage('diagnostic')} />;
      case 'diagnostic':
        return <DiagnosticQuiz 
          onComplete={(score, level) => {
            setSession(prev => ({ ...prev, diagnostic_score: score, level }));
            setCurrentPage('dashboard');
          }} 
        />;
      case 'concepts':
        return <Concepts 
          session={session} 
          selectedId={selectedConceptId}
          onSelect={setSelectedConceptId}
          onAnswer={updateMastery}
          onHint={() => setSession(prev => ({ ...prev, hints_used: prev.hints_used + 1 }))}
          onBack={() => setCurrentPage('dashboard')}
        />;
      case 'dashboard':
        return <Dashboard 
          session={session} 
          onStartModule={(id) => {
            setSelectedConceptId(id);
            setCurrentPage('concepts');
          }}
          onLogout={handleLogout}
        />;
      default:
        return <LandingPage onLogin={handleLogin} onGuestStart={() => setCurrentPage('intro')} />;
    }
  };

  return (
    <div className="min-h-screen bg-brand-light flex">
      {currentPage !== 'landing' && (
        <aside className="w-64 bg-white border-r border-slate-100 p-6 flex flex-col gap-8 sticky top-0 h-screen">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-brand-dark rounded-xl flex items-center justify-center text-white font-black">
              MP
            </div>
            <h1 className="text-xl font-black text-brand-dark tracking-tight">MathPatterns</h1>
          </div>

          <nav className="flex-1 space-y-2">
            <NavItem 
              icon={<LayoutDashboard size={20} />} 
              label="Dashboard" 
              active={currentPage === 'dashboard'} 
              onClick={() => setCurrentPage('dashboard')} 
              disabled={!session.level}
            />
            <NavItem 
              icon={<BrainCircuit size={20} />} 
              label="Diagnostic" 
              active={currentPage === 'diagnostic'} 
              onClick={() => setCurrentPage('diagnostic')} 
            />
            <NavItem 
              icon={<BookOpen size={20} />} 
              label="Learning Path" 
              active={currentPage === 'concepts'} 
              onClick={() => {
                if (selectedConceptId) setCurrentPage('concepts');
                else setCurrentPage('dashboard');
              }} 
              disabled={!session.level}
            />
          </nav>

          <div className="pt-6 border-t border-slate-100">
            <button 
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-red-500 font-bold hover:bg-red-50 transition-all"
            >
              <LogOut size={20} />
              Logout
            </button>
          </div>
        </aside>
      )}

      <main className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentPage + (selectedConceptId || '')}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className={currentPage === 'landing' ? '' : 'max-w-7xl mx-auto px-4 py-8'}
          >
            {renderPage()}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}

function NavItem({ icon, label, active, onClick, disabled = false }: { icon: React.ReactNode, label: string, active: boolean, onClick: () => void, disabled?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 ${
        active 
          ? 'bg-indigo-50 text-indigo-700 font-semibold shadow-sm' 
          : disabled 
            ? 'opacity-40 cursor-not-allowed' 
            : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
      }`}
    >
      {icon}
      <span className="text-sm">{label}</span>
      {active && <div className="ml-auto w-1.5 h-1.5 rounded-full bg-indigo-600"></div>}
    </button>
  );
}

// --- Page Components ---

function LandingPage({ onLogin, onGuestStart }: { onLogin: () => void, onGuestStart: () => void }) {
  const [tab, setTab] = useState<'login' | 'signup'>('login');

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-brand-light relative overflow-hidden">
      {/* Background blobs */}
      <div className="absolute top-0 left-0 w-96 h-96 bg-blue-100 rounded-full -translate-x-1/2 -translate-y-1/2 blur-3xl opacity-50"></div>
      <div className="absolute bottom-0 right-0 w-96 h-96 bg-amber-50 rounded-full translate-x-1/2 translate-y-1/2 blur-3xl opacity-50"></div>

      <div className="max-w-6xl w-full grid grid-cols-1 lg:grid-cols-2 gap-12 items-center relative z-10">
        {/* Left side */}
        <div className="space-y-8 p-8">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-white rounded-full shadow-sm border border-slate-100">
            <BrainCircuit size={16} className="text-brand-blue" />
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Adaptive Learning Workspace</span>
          </div>
          
          <h1 className="text-6xl font-black text-brand-dark leading-[1.1] tracking-tight">
            MathPatterns Learners.<br />Real Wins.
          </h1>
          
          <p className="text-xl text-slate-600 leading-relaxed max-w-lg">
            Your math journey adapts to how you learn best, from pre-test to post-test, with clear progress and smart remediation.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FeatureItem icon={<CheckCircle2 size={18} />} text="Personalized learning paths" />
            <FeatureItem icon={<BarChart3 size={18} />} text="Live performance insights" />
            <FeatureItem icon={<BookOpen size={18} />} text="Accessible reading modes" />
            <FeatureItem icon={<LayoutDashboard size={18} />} text="Game mechanics by preference" />
          </div>

          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm mt-12">
            <p className="text-slate-700 italic mb-4">
              "The mission flow keeps students engaged without overwhelming them. We finally see consistency in practice quality."
            </p>
            <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
              Learning Coordinator, MathPatterns Pilot School
            </p>
          </div>
        </div>

        {/* Right side - Auth Card */}
        <div className="glass-card p-10 space-y-8">
          <div className="flex items-center justify-between">
            <div className="w-12 h-12 bg-brand-blue rounded-2xl flex items-center justify-center text-white font-black text-xl shadow-lg shadow-brand-blue/30">
              MP
            </div>
            <div className="flex items-center gap-2 text-slate-400 text-xs font-bold uppercase tracking-widest">
              <HelpCircle size={14} />
              Secure Access
            </div>
          </div>

          <div className="space-y-2">
            <h2 className="text-3xl font-black text-brand-dark">
              {tab === 'login' ? 'Welcome back' : 'Create your account'}
            </h2>
            <p className="text-slate-500">
              {tab === 'login' ? 'Continue your mission where you left off.' : 'Set up your learner profile in under a minute.'}
            </p>
          </div>

          <div className="flex p-1 bg-slate-100 rounded-2xl">
            <button 
              onClick={() => setTab('login')}
              className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${tab === 'login' ? 'bg-white text-brand-dark shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Login
            </button>
            <button 
              onClick={() => setTab('signup')}
              className={`flex-1 py-3 rounded-xl text-sm font-bold transition-all ${tab === 'signup' ? 'bg-white text-brand-dark shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
            >
              Sign Up
            </button>
          </div>

          <div className="space-y-4">
            {tab === 'login' ? (
              <>
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-slate-400">Email or User ID</label>
                  <input type="text" placeholder="your@email.com or your_userid" className="input-field" />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-slate-400">Password</label>
                  <input type="password" placeholder="Enter password (min 8 characters)" className="input-field" />
                </div>
                <div className="flex justify-end">
                  <button className="text-xs font-bold text-slate-400 hover:text-brand-blue transition-colors">Forgot password?</button>
                </div>
              </>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-slate-400">Email</label>
                  <input type="email" placeholder="your@email.com" className="input-field" />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-slate-400">Unique User ID</label>
                  <input type="text" placeholder="e.g. riya_8a" className="input-field" />
                  <p className="text-[10px] text-slate-400 leading-tight">Choose a unique User ID. You will use it to log in.</p>
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-slate-400">Student Name</label>
                  <input type="text" placeholder="Enter your name" className="input-field" />
                </div>
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-slate-400">School Name (Optional)</label>
                  <input type="text" placeholder="Enter your school (optional)" className="input-field" />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-slate-400">Class & Section (Optional)</label>
                  <input type="text" placeholder="e.g. 8-A (optional)" className="input-field" />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-slate-400">Password</label>
                  <input type="password" placeholder="Enter password (min 8 characters)" className="input-field" />
                </div>
              </div>
            )}
          </div>

          <button 
            onClick={onLogin}
            className="w-full py-4 bg-white border-2 border-slate-100 rounded-2xl font-bold text-slate-700 hover:bg-slate-50 transition-all flex items-center justify-center gap-3 shadow-sm"
          >
            <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" alt="Google" className="w-5 h-5" />
            Login with Google
          </button>

          <div className="relative">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-100"></div></div>
            <div className="relative flex justify-center text-xs uppercase"><span className="bg-white px-2 text-slate-400 font-bold tracking-widest">Or continue with</span></div>
          </div>

          <button 
            onClick={onLogin}
            className="w-full btn-primary flex items-center justify-center gap-2"
          >
            {tab === 'login' ? 'Login to Mission' : 'Start Your Mission'}
          </button>

          <div className="text-center">
            <p className="text-sm text-slate-500">
              {tab === 'login' ? "Don't have an account? " : "Already have an account? "}
              <button 
                onClick={() => setTab(tab === 'login' ? 'signup' : 'login')}
                className="font-bold text-brand-dark hover:text-brand-blue transition-colors"
              >
                {tab === 'login' ? 'Sign Up' : 'Login'}
              </button>
            </p>
          </div>

          <div className="pt-4 border-t border-slate-100">
            <button 
              onClick={onGuestStart}
              className="w-full py-3 rounded-xl border-2 border-slate-100 text-slate-500 font-bold hover:bg-slate-50 transition-all"
            >
              Continue as Guest
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function FeatureItem({ icon, text }: { icon: React.ReactNode, text: string }) {
  return (
    <div className="flex items-center gap-3 text-slate-500 font-medium">
      <div className="w-8 h-8 rounded-full bg-blue-50 flex items-center justify-center text-brand-blue">
        {icon}
      </div>
      <span className="text-sm">{text}</span>
    </div>
  );
}

function ModuleIntro({ onStart }: { onStart: () => void }) {
  return (
    <div className="max-w-4xl mx-auto glass-card p-12 space-y-12">
      <div className="text-center space-y-4">
        <h2 className="text-4xl font-black text-brand-blue">Welcome!</h2>
        <p className="text-slate-500">Before you begin, here are the topics you will explore in this module:</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
        <div className="space-y-6">
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-brand-blue">Patterns in Numbers</h3>
            <ul className="space-y-1 text-sm text-slate-600 list-disc list-inside">
              <li>What is Mathematics? (Search for patterns)</li>
              <li>Number Sequences & Number Theory</li>
              <li>Counting, Odd, and Even Numbers</li>
              <li>Triangular & Square Numbers</li>
              <li>Cubes & Virahānka Numbers</li>
              <li>Powers of 2 and 3</li>
            </ul>
          </div>
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-brand-blue">Visualising & Relations</h3>
            <ul className="space-y-1 text-sm text-slate-600 list-disc list-inside">
              <li>Visualising Number Sequences with Pictures</li>
              <li>Hexagonal Numbers</li>
              <li>Relations among Number Sequences</li>
              <li>Adding Odd Numbers to get Squares</li>
              <li>Adding Up and Down Patterns</li>
              <li>Pictorial Explanations</li>
            </ul>
          </div>
        </div>
        <div className="space-y-6">
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-brand-blue">Patterns in Shapes</h3>
            <ul className="space-y-1 text-sm text-slate-600 list-disc list-inside">
              <li>Geometry: The Study of Patterns in Shapes</li>
              <li>Shape Sequences (1D, 2D, 3D)</li>
              <li>Regular Polygons (Triangle to Decagon)</li>
              <li>Complete Graphs (K2 to K6)</li>
              <li>Stacked Squares & Triangles</li>
              <li>Koch Snowflake Iterations</li>
            </ul>
          </div>
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-brand-blue">Connecting Shapes & Numbers</h3>
            <ul className="space-y-1 text-sm text-slate-600 list-disc list-inside">
              <li>Relation between Shapes and Numbers</li>
              <li>Counting Sides and Corners</li>
              <li>Predicting the Next Shape in a Sequence</li>
              <li>Mathematical Rules for Shape Patterns</li>
              <li>Real-world Applications of Patterns</li>
              <li>Final Mastery Review</li>
            </ul>
          </div>
        </div>
      </div>

      <button 
        onClick={onStart}
        className="w-full py-5 bg-brand-blue text-white rounded-2xl font-black text-xl hover:bg-blue-700 transition-all shadow-lg shadow-brand-blue/20 flex items-center justify-center gap-3"
      >
        Start Diagnostic →
      </button>
    </div>
  );
}

function Dashboard({ session, onStartModule, onLogout }: { 
  session: StudentSession, 
  onStartModule: (id: keyof Mastery) => void,
  onLogout: () => void 
}) {
  return (
    <div className="space-y-8">
      {/* Header */}
      <header className="glass-card p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-brand-dark rounded-xl flex items-center justify-center text-white font-black">
            MP
          </div>
          <h1 className="text-2xl font-black text-brand-dark">MathPatterns</h1>
        </div>
        <div className="flex items-center gap-4">
          <button className="flex items-center gap-2 px-4 py-2 bg-slate-100 rounded-full text-sm font-bold text-slate-600 hover:bg-slate-200 transition-all">
            <BarChart3 size={16} />
            Settings
          </button>
          <button 
            onClick={onLogout}
            className="flex items-center gap-2 px-4 py-2 text-sm font-bold text-red-500 hover:bg-red-50 rounded-full transition-all"
          >
            <LogOut size={16} />
            Logout
          </button>
        </div>
      </header>

      {/* Welcome & Progress */}
      <div className="glass-card p-8 space-y-6">
        <div className="space-y-1">
          <h2 className="text-2xl font-bold text-brand-dark">Welcome, {session.studentName || 'Learner'}.</h2>
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400">Mission Progress</p>
        </div>
        
        <div className="relative pt-4">
          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${(session.modules_completed / 6) * 100}%` }}
              className="bg-brand-blue h-full rounded-full"
            ></motion.div>
          </div>
          <motion.div 
            initial={{ left: 0 }}
            animate={{ left: `${(session.modules_completed / 6) * 100}%` }}
            className="absolute top-0 -translate-x-1/2 w-8 h-8 bg-white rounded-full shadow-md border border-slate-100 flex items-center justify-center text-brand-blue"
          >
            <BrainCircuit size={16} />
          </motion.div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
          <div className="p-6 rounded-3xl border border-slate-100 bg-slate-50/50 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Learner Profile</span>
              <button className="text-[10px] font-bold uppercase tracking-widest text-brand-blue hover:underline">View Path History</button>
            </div>
            <div className="space-y-1">
              <p className="text-lg font-bold text-brand-dark">Path: {session.level || 'Foundational'}</p>
              <p className="text-xs text-slate-500">Adaptive difficulty enabled</p>
            </div>
          </div>

          <div className="p-6 rounded-3xl border border-slate-100 bg-slate-50/50 space-y-4">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Progress Snapshot</span>
            <div className="flex items-center gap-8">
              <div className="space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Modules Done</p>
                <p className="text-2xl font-black text-brand-dark">{session.modules_completed}/6</p>
              </div>
              <div className="space-y-1">
                <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">XP Earned</p>
                <div className="flex items-center gap-2">
                  <Lightbulb size={20} className="text-amber-500" />
                  <p className="text-2xl font-black text-brand-dark">{session.xp_earned}</p>
                </div>
              </div>
            </div>
          </div>

          <div className="p-6 rounded-3xl border border-slate-100 bg-slate-50/50 space-y-4">
            <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Recommended</span>
            <div className="space-y-2">
              <p className="text-sm font-bold text-brand-dark leading-snug">
                Adaptive setup ({Math.round((session.diagnostic_score || 0) * 100)}% accuracy, {Math.round(Object.values(session.mastery).reduce((a,b)=>a+b,0)/6 * 100)}% confidence-adjusted mastery) - Focus: Number Theory & Shape Relations
              </p>
              <p className="text-[10px] font-bold text-brand-blue uppercase tracking-widest">Current: Balanced</p>
            </div>
          </div>
        </div>
      </div>

      {/* Journey Grid */}
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-3xl font-black text-brand-dark tracking-tight">Your Journey</h2>
          <div className="px-4 py-1.5 bg-slate-100 rounded-full text-[10px] font-bold uppercase tracking-widest text-slate-500">
            {session.modules_completed} of 6 completed
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {CONCEPTS.map((concept, idx) => {
            const isUnlocked = idx === 0 || (session.mastery[CONCEPTS[idx-1].id] >= 0.8);
            const isCompleted = session.mastery[concept.id] >= 0.8;

            return (
              <div 
                key={concept.id}
                className={`glass-card p-8 space-y-6 transition-all ${!isUnlocked ? 'opacity-50 grayscale' : 'hover:scale-[1.02]'}`}
              >
                <div className="flex items-center justify-between">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold ${isCompleted ? 'bg-green-100 text-green-600' : isUnlocked ? 'bg-blue-100 text-brand-blue' : 'bg-slate-100 text-slate-400'}`}>
                    {isCompleted ? <CheckCircle2 size={20} /> : !isUnlocked ? <User size={20} className="opacity-50" /> : idx + 1}
                  </div>
                </div>

                <div className="space-y-2">
                  <h3 className="text-xl font-bold text-brand-dark leading-tight">{concept.title}</h3>
                  <p className="text-xs text-slate-500">
                    {isCompleted ? 'Module completed!' : isUnlocked ? 'Ready to begin this mission now.' : 'Complete the previous module to unlock this one.'}
                  </p>
                </div>

                {isUnlocked && !isCompleted && (
                  <button 
                    onClick={() => onStartModule(concept.id)}
                    className="w-full py-3 rounded-full border-2 border-slate-100 flex items-center justify-center gap-2 text-sm font-bold text-brand-dark hover:bg-slate-50 transition-all"
                  >
                    <ArrowRight size={16} />
                    Start Module
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Final Milestone */}
      <div className="glass-card p-8 flex flex-col md:flex-row items-center justify-between gap-8">
        <div className="space-y-2 text-center md:text-left">
          <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Final Milestone</p>
          <h3 className="text-3xl font-black text-brand-dark">Ready for the Post-Test?</h3>
          <p className="text-sm text-slate-500">Complete all modules to unlock the final challenge and compare your growth.</p>
        </div>
        <div className={`px-8 py-4 rounded-full font-bold text-sm uppercase tracking-widest ${session.modules_completed === 6 ? 'bg-brand-blue text-white shadow-lg shadow-brand-blue/30 cursor-pointer' : 'bg-slate-100 text-slate-400'}`}>
          {session.modules_completed} of 6 Modules Complete
        </div>
      </div>
    </div>
  );
}

function DiagnosticQuiz({ onComplete }: { onComplete: (score: number, level: LearnerLevel) => void }) {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [answers, setAnswers] = useState<number[]>([]);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);

  const question = DIAGNOSTIC_QUESTIONS[currentIdx];

  const handleNext = () => {
    if (selectedOption === null) return;
    
    const newAnswers = [...answers, selectedOption];
    setAnswers(newAnswers);
    setSelectedOption(null);

    if (currentIdx < DIAGNOSTIC_QUESTIONS.length - 1) {
      setCurrentIdx(currentIdx + 1);
    } else {
      const correctCount = newAnswers.reduce((acc, val, idx) => 
        val === DIAGNOSTIC_QUESTIONS[idx].correctAnswer ? acc + 1 : acc, 0
      );
      const score = correctCount / DIAGNOSTIC_QUESTIONS.length;
      
      let level: LearnerLevel = 'Intermediate';
      if (score < 0.4) level = 'Foundational';
      else if (score >= 0.75) level = 'Advanced';
      
      onComplete(score, level);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-black text-brand-dark tracking-tight">Diagnostic Quiz</h2>
          <p className="text-slate-500 font-medium">Let's see what you already know!</p>
        </div>
        <div className="bg-blue-50 text-brand-blue px-6 py-2 rounded-full font-bold text-sm border border-blue-100">
          Question {currentIdx + 1} of {DIAGNOSTIC_QUESTIONS.length}
        </div>
      </div>

      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
        <div 
          className="bg-brand-blue h-full transition-all duration-500 ease-out" 
          style={{ width: `${((currentIdx + 1) / DIAGNOSTIC_QUESTIONS.length) * 100}%` }}
        ></div>
      </div>

      <div className="glass-card p-10 space-y-8">
        <h3 className="text-2xl font-bold text-brand-dark leading-relaxed">
          {question.text}
        </h3>

        <div className="grid grid-cols-1 gap-4">
          {question.options.map((option, idx) => (
            <button
              key={idx}
              onClick={() => setSelectedOption(idx)}
              className={`p-6 text-left rounded-2xl border-2 transition-all ${
                selectedOption === idx 
                  ? 'border-brand-blue bg-blue-50 text-brand-blue font-bold shadow-sm' 
                  : 'border-slate-100 hover:border-slate-300 text-slate-600'
              }`}
            >
              <div className="flex items-center gap-4">
                <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center text-sm font-black ${
                  selectedOption === idx ? 'border-brand-blue bg-brand-blue text-white' : 'border-slate-300'
                }`}>
                  {String.fromCharCode(65 + idx)}
                </div>
                {option}
              </div>
            </button>
          ))}
        </div>

        <button
          onClick={handleNext}
          disabled={selectedOption === null}
          className="w-full btn-primary flex items-center justify-center gap-2"
        >
          {currentIdx === DIAGNOSTIC_QUESTIONS.length - 1 ? 'Finish Quiz' : 'Next Question'}
          <ChevronRight size={20} />
        </button>
      </div>
    </div>
  );
}

function Concepts({ session, selectedId, onSelect, onAnswer, onHint, onBack }: { 
  session: StudentSession, 
  selectedId: keyof Mastery | null, 
  onSelect: (id: keyof Mastery) => void,
  onAnswer: (concept: keyof Mastery, correct: boolean) => void,
  onHint: () => void,
  onBack: () => void
}) {
  if (!selectedId) return null;

  const concept = CONCEPTS.find(c => c.id === selectedId)!;

  return (
    <div className="space-y-8">
      <button 
        onClick={onBack}
        className="flex items-center gap-2 text-brand-blue font-bold hover:underline transition-all"
      >
        <ArrowRight size={18} className="rotate-180" />
        Back to Dashboard
      </button>

      <div className="glass-card p-8 space-y-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-blue-50 text-brand-blue rounded-2xl flex items-center justify-center">
            <BookOpen size={24} />
          </div>
          <h2 className="text-3xl font-black text-brand-dark">{concept.title}</h2>
        </div>

        <div className="prose prose-slate max-w-none">
          <div className="bg-blue-50/50 p-6 rounded-2xl border border-blue-100">
            <h4 className="text-brand-blue font-bold mb-2 uppercase tracking-widest text-xs">Explanation</h4>
            <p className="text-slate-700 leading-relaxed">{concept.explanation}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
              <h4 className="text-slate-900 font-bold mb-2 uppercase tracking-widest text-xs">Example</h4>
              <p className="text-slate-700 font-mono text-sm">{concept.example}</p>
            </div>
            <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100">
              <h4 className="text-slate-900 font-bold mb-2 uppercase tracking-widest text-xs">The Rule</h4>
              <p className="text-slate-700 italic">{concept.rule}</p>
            </div>
          </div>
        </div>
      </div>

      <AdaptiveQuestion 
        question={concept.questions[0]} 
        level={session.level!} 
        onAnswer={(correct) => onAnswer(concept.id, correct)}
        onHint={onHint}
        onNext={onBack}
      />
    </div>
  );
}

function AdaptiveQuestion({ question, level, onAnswer, onHint, onNext }: { 
  question: Question, 
  level: LearnerLevel, 
  onAnswer: (correct: boolean) => void,
  onHint: () => void,
  onNext: () => void
}) {
  const [attempts, setAttempts] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error' | 'hint', message: string } | null>(null);
  const [isAnswered, setIsAnswered] = useState(false);

  const handleSubmit = () => {
    if (selectedOption === null) return;

    if (selectedOption === question.correctAnswer) {
      setFeedback({ type: 'success', message: 'Excellent! You got it right.' });
      setIsAnswered(true);
      onAnswer(true);
    } else {
      const newAttempts = attempts + 1;
      setAttempts(newAttempts);
      
      if (newAttempts === 1) {
        setFeedback({ type: 'error', message: 'Not quite. Try one more time!' });
      } else if (newAttempts === 2) {
        setFeedback({ type: 'hint', message: `Hint: ${question.hints.general}` });
        onHint();
      } else if (newAttempts === 3) {
        setFeedback({ type: 'hint', message: `Specific Hint: ${question.hints.specific}` });
        onHint();
      } else {
        setFeedback({ type: 'error', message: `Let's look at the explanation: ${question.hints.explanation}` });
        setIsAnswered(true);
        onAnswer(false);
      }
    }
  };

  return (
    <div className="glass-card p-8 space-y-8">
      <div className="flex items-center justify-between">
        <h3 className="text-xl font-black text-brand-dark">Check Your Understanding</h3>
        <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
          Attempt {attempts + 1}
        </div>
      </div>

      <p className="text-lg text-slate-700 leading-relaxed">{question.text}</p>

      <div className="grid grid-cols-1 gap-3">
        {question.options.map((option, idx) => (
          <button
            key={idx}
            disabled={isAnswered}
            onClick={() => setSelectedOption(idx)}
            className={`p-4 text-left rounded-xl border-2 transition-all ${
              selectedOption === idx 
                ? 'border-brand-blue bg-blue-50 text-brand-blue font-bold' 
                : 'border-slate-100 hover:border-slate-300 text-slate-600'
            } ${isAnswered ? 'opacity-70 cursor-default' : ''}`}
          >
            {option}
          </button>
        ))}
      </div>

      {feedback && (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className={`p-4 rounded-2xl flex items-start gap-3 ${
            feedback.type === 'success' ? 'bg-green-50 text-green-700 border border-green-100' :
            feedback.type === 'hint' ? 'bg-amber-50 text-amber-700 border border-amber-100' :
            'bg-red-50 text-red-700 border border-red-100'
          }`}
        >
          {feedback.type === 'success' ? <CheckCircle2 className="shrink-0" size={20} /> :
           feedback.type === 'hint' ? <Lightbulb className="shrink-0" size={20} /> :
           <XCircle className="shrink-0" size={20} />}
          <p className="text-sm font-medium leading-relaxed">{feedback.message}</p>
        </motion.div>
      )}

      {isAnswered ? (
        <button
          onClick={onNext}
          className="w-full py-4 bg-brand-blue text-white rounded-2xl font-black text-lg hover:bg-blue-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-brand-blue/20"
        >
          Continue to Next Concept
          <ArrowRight size={20} />
        </button>
      ) : (
        <button
          onClick={handleSubmit}
          disabled={selectedOption === null}
          className="w-full btn-primary"
        >
          Submit Answer
        </button>
      )}
    </div>
  );
}
