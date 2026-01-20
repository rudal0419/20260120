
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from './supabaseClient';
import { 
  Trophy, 
  Play, 
  RotateCcw, 
  History, 
  Timer, 
  Target, 
  User, 
  ChevronRight,
  TrendingUp,
  AlertCircle,
  Medal
} from 'lucide-react';

// --- Types ---
interface ScoreRecord {
  id: string;
  player_name: string;
  attempts: number;
  time_taken_seconds: number;
  created_at: string;
}

enum GameStatus {
  IDLE = 'IDLE',
  PLAYING = 'PLAYING',
  WON = 'WON'
}

// --- Helper Components ---

const StatusBadge: React.FC<{ text: string; color: string }> = ({ text, color }) => (
  <span className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider ${color}`}>
    {text}
  </span>
);

const HistoryItem: React.FC<{ guess: number; hint: string }> = ({ guess, hint }) => (
  <div className="flex items-center justify-between p-3 mb-2 rounded-lg bg-slate-800/50 border border-slate-700">
    <div className="flex items-center gap-3">
      <div className="w-8 h-8 flex items-center justify-center rounded-full bg-indigo-500/20 text-indigo-400 font-bold text-sm">
        {guess}
      </div>
      <span className="text-slate-300 text-sm">Your Guess</span>
    </div>
    <span className={`font-medium text-sm ${hint.includes('High') ? 'text-red-400' : hint.includes('Low') ? 'text-blue-400' : 'text-emerald-400'}`}>
      {hint}
    </span>
  </div>
);

// --- Main App ---

export default function App() {
  const [status, setStatus] = useState<GameStatus>(GameStatus.IDLE);
  const [playerName, setPlayerName] = useState('');
  const [targetNumber, setTargetNumber] = useState(0);
  const [currentGuess, setCurrentGuess] = useState('');
  const [guesses, setGuesses] = useState<{ value: number; hint: string }[]>([]);
  const [startTime, setStartTime] = useState<number | null>(null);
  const [elapsedTime, setElapsedTime] = useState(0);
  const [leaderboard, setLeaderboard] = useState<ScoreRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  const timerRef = useRef<number | null>(null);

  // Fetch Top Records (Sorted by Attempts ASC, then Time ASC)
  const fetchLeaderboard = async () => {
    setIsLoading(true);
    try {
      const { data, error } = await supabase
        .from('leaderboard')
        .select('*')
        .order('attempts', { ascending: true })
        .order('time_taken_seconds', { ascending: true })
        .limit(5);

      if (!error && data) {
        setLeaderboard(data);
      }
    } catch (err) {
      console.error('Error fetching leaderboard:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  // Timer Logic
  useEffect(() => {
    if (status === GameStatus.PLAYING && startTime) {
      timerRef.current = window.setInterval(() => {
        setElapsedTime((Date.now() - startTime) / 1000);
      }, 100);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [status, startTime]);

  const startGame = () => {
    if (!playerName.trim()) {
      alert('Please enter your name to start!');
      return;
    }
    setTargetNumber(Math.floor(Math.random() * 100) + 1);
    setGuesses([]);
    setElapsedTime(0);
    setStartTime(Date.now());
    setStatus(GameStatus.PLAYING);
    setFeedback(null);
  };

  const handleGuess = (e: React.FormEvent) => {
    e.preventDefault();
    const guessNum = parseInt(currentGuess);
    if (isNaN(guessNum) || guessNum < 1 || guessNum > 100) {
      setFeedback('Enter a number between 1 and 100');
      return;
    }

    let hint = '';
    if (guessNum < targetNumber) hint = 'Too Low! ⬆️';
    else if (guessNum > targetNumber) hint = 'Too High! ⬇️';
    else hint = 'Correct! 🎉';

    const newGuesses = [{ value: guessNum, hint }, ...guesses];
    setGuesses(newGuesses);
    setCurrentGuess('');
    setFeedback(null);

    if (guessNum === targetNumber) {
      handleWin(newGuesses.length);
    }
  };

  const handleWin = async (attempts: number) => {
    setStatus(GameStatus.WON);
    const finalTime = (Date.now() - (startTime || 0)) / 1000;
    
    // Always record the result to Supabase
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('leaderboard')
        .insert([
          { 
            player_name: playerName, 
            attempts, 
            time_taken_seconds: Number(finalTime.toFixed(2))
          }
        ]);
      
      if (!error) {
        await fetchLeaderboard();
      } else {
        console.error("Save error:", error.message);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const resetGame = () => {
    setStatus(GameStatus.IDLE);
    setGuesses([]);
    setCurrentGuess('');
    setStartTime(null);
    setElapsedTime(0);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 md:p-8">
      {/* Background Decor */}
      <div className="fixed inset-0 overflow-hidden -z-10">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-indigo-500/10 blur-[120px] rounded-full"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-emerald-500/10 blur-[120px] rounded-full"></div>
      </div>

      <div className="max-w-4xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column: Leaderboard & Stats */}
        <div className="lg:col-span-5 space-y-6">
          <div className="glass rounded-2xl p-6 shadow-2xl overflow-hidden relative">
            <h2 className="text-xl font-bold mb-6 flex items-center gap-2">
              <Trophy className="text-yellow-400" size={20} />
              Hall of Fame (Top 5)
            </h2>
            
            {isLoading ? (
              <div className="animate-pulse space-y-3">
                {[1, 2, 3].map(i => (
                  <div key={i} className="h-16 bg-slate-700/50 rounded-xl"></div>
                ))}
              </div>
            ) : leaderboard.length > 0 ? (
              <div className="space-y-3">
                {leaderboard.map((record, index) => (
                  <div 
                    key={record.id} 
                    className={`flex items-center justify-between p-4 rounded-xl border transition-all ${
                      index === 0 ? 'bg-yellow-500/10 border-yellow-500/30' : 'bg-slate-800/40 border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-4">
                      <div className={`w-8 h-8 flex items-center justify-center rounded-lg font-bold ${
                        index === 0 ? 'bg-yellow-500 text-slate-900' : 
                        index === 1 ? 'bg-slate-300 text-slate-900' :
                        index === 2 ? 'bg-amber-700 text-white' : 'bg-slate-700 text-slate-400'
                      }`}>
                        {index + 1}
                      </div>
                      <div>
                        <p className="font-bold text-white leading-tight">{record.player_name}</p>
                        <p className="text-[10px] text-slate-500 uppercase tracking-tighter">
                          {new Date(record.created_at).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center justify-end gap-1 text-sm font-semibold text-indigo-400">
                        <Target size={12} />
                        <span>{record.attempts}</span>
                      </div>
                      <div className="flex items-center justify-end gap-1 text-xs text-slate-400">
                        <Timer size={10} />
                        <span>{record.time_taken_seconds.toFixed(2)}s</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-10 text-slate-500 bg-slate-800/20 rounded-xl border border-dashed border-slate-700">
                <Medal className="mx-auto mb-2 opacity-30" size={40} />
                <p>No legends yet.</p>
                <p className="text-xs">Be the first to claim #1!</p>
              </div>
            )}
          </div>

          <div className="glass rounded-2xl p-6 shadow-xl">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <TrendingUp className="text-indigo-400" size={18} />
              Current Session
            </h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800">
                <p className="text-[10px] text-slate-500 uppercase font-bold tracking-widest mb-1">Attempts</p>
                <p className="text-2xl font-black text-indigo-400">{guesses.length}</p>
              </div>
              <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800">
                <p className="text-[10px] text-slate-500 uppercase font-bold tracking-widest mb-1">Timer</p>
                <p className="text-2xl font-black text-emerald-400">{elapsedTime.toFixed(1)}s</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Game Area */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          <div className="glass rounded-3xl p-8 md:p-12 shadow-2xl relative overflow-hidden flex flex-col justify-center min-h-[400px]">
            
            {status === GameStatus.IDLE && (
              <div className="text-center space-y-8 animate-in fade-in zoom-in duration-500">
                <div>
                  <h1 className="text-5xl md:text-7xl font-black bg-gradient-to-br from-white via-slate-200 to-slate-600 bg-clip-text text-transparent italic tracking-tighter">
                    SPEED GUESS
                  </h1>
                  <p className="text-slate-400 mt-3 text-lg">Master the probability. Beat the clock.</p>
                </div>

                <div className="max-w-sm mx-auto space-y-4">
                  <div className="relative group">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500 group-focus-within:text-indigo-400 transition-colors" size={18} />
                    <input 
                      type="text" 
                      placeholder="Identify yourself..." 
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl py-4 pl-12 pr-4 focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all placeholder:text-slate-700 font-medium"
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                    />
                  </div>
                  <button 
                    onClick={startGame}
                    className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-black py-4 rounded-xl shadow-lg shadow-indigo-500/20 flex items-center justify-center gap-2 transition-all transform hover:scale-[1.02] active:scale-95"
                  >
                    <Play size={22} fill="currentColor" />
                    ENTER THE ARENA
                  </button>
                </div>
              </div>
            )}

            {status === GameStatus.PLAYING && (
              <div className="animate-in slide-in-from-bottom-8 duration-500">
                <div className="flex justify-between items-center mb-12">
                  <div className="flex flex-col gap-1">
                    <StatusBadge text="Active Hunt" color="bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" />
                    <h2 className="text-3xl font-black">Guess 1-100</h2>
                  </div>
                  <button onClick={resetGame} className="p-3 bg-slate-800/50 hover:bg-slate-700 rounded-xl transition-all hover:rotate-180 duration-500">
                    <RotateCcw size={20} className="text-slate-400" />
                  </button>
                </div>

                <form onSubmit={handleGuess} className="space-y-10">
                  <div className="flex flex-col items-center gap-6">
                    <div className="relative">
                      <input 
                        autoFocus
                        type="number" 
                        value={currentGuess}
                        onChange={(e) => setCurrentGuess(e.target.value)}
                        placeholder="--"
                        className="w-48 text-center text-8xl font-black bg-transparent border-b-8 border-slate-800 focus:border-indigo-500 focus:outline-none transition-all pb-4 placeholder:text-slate-800"
                      />
                    </div>
                    {feedback && (
                      <div className="bg-red-500/10 px-4 py-2 rounded-lg border border-red-500/20">
                         <p className="text-red-400 text-sm font-bold flex items-center gap-2">
                           <AlertCircle size={16} /> {feedback}
                         </p>
                      </div>
                    )}
                    <button 
                      type="submit"
                      className="group px-16 bg-white text-slate-900 font-black py-4 rounded-full hover:bg-indigo-50 transition-all flex items-center gap-2 shadow-xl hover:shadow-indigo-500/10"
                    >
                      LOCK IT IN <ChevronRight size={20} className="group-hover:translate-x-1 transition-transform" />
                    </button>
                  </div>
                </form>
              </div>
            )}

            {status === GameStatus.WON && (
              <div className="text-center space-y-8 animate-in zoom-in duration-500">
                <div className="relative inline-block">
                  <div className="absolute inset-0 bg-emerald-500 blur-3xl opacity-20 rounded-full animate-pulse"></div>
                  <div className="relative p-6 rounded-3xl bg-emerald-500/20 text-emerald-400">
                    <Trophy size={64} />
                  </div>
                </div>
                
                <div>
                  <h2 className="text-5xl font-black mb-2 tracking-tighter uppercase italic">Victory!</h2>
                  <p className="text-slate-400">The secret number was <span className="text-white font-bold">{targetNumber}</span></p>
                </div>

                <div className="grid grid-cols-2 gap-px bg-slate-800/50 rounded-2xl overflow-hidden border border-slate-800">
                  <div className="bg-slate-900 p-6">
                    <p className="text-[10px] text-slate-500 uppercase font-bold tracking-widest mb-1">Efficiency</p>
                    <p className="text-3xl font-black text-indigo-400">{guesses.length} Tries</p>
                  </div>
                  <div className="bg-slate-900 p-6">
                    <p className="text-[10px] text-slate-500 uppercase font-bold tracking-widest mb-1">Velocity</p>
                    <p className="text-3xl font-black text-emerald-400">{elapsedTime.toFixed(2)}s</p>
                  </div>
                </div>

                <div className="space-y-4 pt-4">
                  <button 
                    onClick={startGame}
                    className="w-full max-w-sm mx-auto bg-indigo-600 hover:bg-indigo-500 text-white font-black py-4 rounded-xl shadow-lg flex items-center justify-center gap-2 transition-all transform hover:translate-y-[-2px]"
                  >
                    <RotateCcw size={20} />
                    PLAY ANOTHER
                  </button>
                  <button 
                    onClick={resetGame}
                    className="text-slate-500 hover:text-white transition-colors text-sm font-bold flex items-center gap-1 mx-auto"
                  >
                    Log Out as {playerName}
                  </button>
                </div>
              </div>
            )}

          </div>

          {/* History Section */}
          <div className="glass rounded-2xl p-6 shadow-xl flex-1 max-h-[350px] flex flex-col">
            <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
              <History className="text-slate-500" size={18} />
              Trial History
            </h2>
            <div className="overflow-y-auto pr-2 custom-scrollbar flex-1">
              {guesses.length > 0 ? (
                <div className="space-y-2">
                  {guesses.map((g, idx) => (
                    <HistoryItem key={guesses.length - idx} guess={g.value} hint={g.hint} />
                  ))}
                </div>
              ) : (
                <div className="h-full flex flex-col items-center justify-center text-slate-700 py-10 border-2 border-dashed border-slate-800 rounded-xl">
                  <History className="opacity-20 mb-2" size={32} />
                  <p className="text-xs font-medium uppercase tracking-widest">No guesses logged</p>
                </div>
              )}
            </div>
          </div>
        </div>

      </div>

      <footer className="mt-12 text-slate-700 text-[10px] font-bold uppercase tracking-[0.2em] flex items-center gap-4">
        <span>Supabase Integrated</span>
        <span className="w-1 h-1 rounded-full bg-slate-800"></span>
        <span>Real-time Leaderboard</span>
        <span className="w-1 h-1 rounded-full bg-slate-800"></span>
        <span>Reactive UI</span>
      </footer>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 5px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #1e293b;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #334155;
        }
        input[type=number]::-webkit-inner-spin-button, 
        input[type=number]::-webkit-outer-spin-button { 
          -webkit-appearance: none; 
          margin: 0; 
        }
      `}</style>
    </div>
  );
}
