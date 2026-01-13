import React, { useState, useEffect, useCallback } from 'react';
import { GameState, PlayerProfile } from './types';
import { LEVELS, CHARACTERS, WEAPONS, SKILLS, CANVAS_WIDTH } from './constants';
import { audioService } from './audioService';
import GameEngine from './GameEngine';
import { GoogleGenAI } from "@google/genai";

const INITIAL_PROFILE: PlayerProfile = {
  name: '',
  coins: 0,
  stars: 0,
  xp: 0,
  currentLevel: 1,
  unlockedLevels: 1,
  unlockedCharacters: ['male'],
  unlockedSkills: ['trap'],
  unlockedWeapons: ['net'],
  selectedCharacter: 'male',
  selectedWeapon: 'net',
};

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>('INTRO');
  const [profile, setProfile] = useState<PlayerProfile>(INITIAL_PROFILE);
  const [isPaused, setIsPaused] = useState(false);
  const [guideMessage, setGuideMessage] = useState<string>("Namaste dost! Main hoon Spirit Guide. Spirit world mein welcome! Bhoot pakdo bhai!");

  // Load persistence
  useEffect(() => {
    const saved = localStorage.getItem('spirit_hunter_save');
    if (saved) {
      const parsed = JSON.parse(saved);
      setProfile(parsed);
    }
  }, []);

  // Save persistence
  useEffect(() => {
    if (profile.name) {
      localStorage.setItem('spirit_hunter_save', JSON.stringify(profile));
    }
  }, [profile]);

  // Use Gemini to fetch a personalized welcoming message when the game starts
  useEffect(() => {
    if (gameState === 'INTRO') {
      const fetchGuideMsg = async () => {
        try {
          const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
          const response = await ai.models.generateContent({
            model: 'gemini-3-flash-preview',
            contents: 'Say a short, energetic, and slightly spooky intro message in Hinglish (Hindi + English) as a Spirit Guide for a ghost hunter game. Be charismatic!',
            config: {
              systemInstruction: 'You are a wise and friendly Indian Spirit Guide who speaks in a mix of Hindi and English. Your tone is like a cool elder brother. Keep it under 20 words.',
            }
          });
          
          if (response.text) {
            setGuideMessage(response.text.trim());
          }
        } catch (e) {
          console.error("Gemini Guide Fetch Error:", e);
          // Fallback is already set in state
        }
      };
      fetchGuideMsg();
    }
  }, [gameState]);

  const handleStartGame = () => {
    audioService.init();
    audioService.startMusic();
    if (profile.name) {
      setGameState('MAIN_MENU');
    } else {
      setGameState('NAME_INPUT');
    }
  };

  const handleNameSubmit = (name: string) => {
    if (!name.trim()) return;
    const newProfile = { ...profile, name: name.trim() };
    setProfile(newProfile);
    setGameState('MAIN_MENU');
  };

  const winLevel = () => {
    audioService.playSFX('win');
    const nextLvl = profile.currentLevel + 1;
    const unlocked = Math.max(profile.unlockedLevels, nextLvl);
    setProfile(prev => ({
      ...prev,
      currentLevel: nextLvl,
      unlockedLevels: unlocked,
      coins: prev.coins + 100,
      stars: prev.stars + 1,
      xp: prev.xp + 50
    }));
    setGameState('WIN');
  };

  const gameOver = () => {
    audioService.playSFX('damage');
    setGameState('MAIN_MENU');
  };

  return (
    <div className="w-screen h-screen flex items-center justify-center p-4 bg-[#050505]">
      <div className="w-full max-w-[800px] aspect-[4/3] bg-black text-white pixel-border overflow-hidden relative shadow-2xl">
        
        {/* Screen: Intro Cutscene */}
        {gameState === 'INTRO' && (
          <div className="w-full h-full flex flex-col items-center justify-center text-center p-8 bg-gradient-to-b from-[#0a0a1a] to-[#000]">
            <div className="w-24 h-24 mb-6 bg-blue-400/20 rounded-full animate-pulse flex items-center justify-center border-4 border-blue-500/30">
               <span className="text-5xl drop-shadow-[0_0_10px_rgba(59,130,246,0.8)]">👻</span>
            </div>
            <h1 className="text-xl mb-6 text-blue-300 tracking-widest">SPIRIT GUIDE</h1>
            <p className="text-sm mb-10 leading-loose whitespace-pre-wrap italic text-blue-100 max-w-md">
              "{guideMessage}"
            </p>
            <button 
              onClick={handleStartGame}
              className="bg-blue-600 hover:bg-blue-500 active:translate-y-1 transition-all text-white px-8 py-4 pixel-border"
            >
              SHURU KAREIN!
            </button>
            <div className="absolute bottom-4 text-[10px] opacity-40 font-mono">
               A Game by Anmol & Anshul Raj
            </div>
          </div>
        )}

        {/* Screen: Name Input */}
        {gameState === 'NAME_INPUT' && (
          <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-[#0a0a0a]">
            <h2 className="text-lg mb-8 text-blue-400">APNA NAAM LIKHO:</h2>
            <input 
              type="text" 
              placeholder="Hunter Name..."
              className="bg-gray-900 border-4 border-white p-4 mb-8 text-center uppercase focus:outline-none w-72 text-xl tracking-tighter"
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleNameSubmit((e.target as HTMLInputElement).value);
              }}
              autoFocus
            />
            <p className="text-[10px] opacity-50 animate-pulse">Press Enter to Confirm</p>
          </div>
        )}

        {/* Screen: Main Menu */}
        {gameState === 'MAIN_MENU' && (
          <div className="w-full h-full flex flex-col items-center justify-center p-8 gap-4 bg-[url('https://images.unsplash.com/photo-1509248961158-e54f6934749c?auto=format&fit=crop&q=40&w=800')] bg-cover bg-center">
            <div className="absolute inset-0 bg-black/80 backdrop-blur-sm"></div>
            <div className="relative z-10 flex flex-col items-center gap-5">
              <h1 className="text-3xl text-blue-500 mb-10 drop-shadow-[0_0_15px_rgba(59,130,246,0.5)] text-center">SPIRIT WORLD<br/><span className="text-white text-xl">HUNTER</span></h1>
              <button onClick={() => setGameState('LEVEL_SELECT')} className="w-72 py-4 bg-blue-700 hover:bg-blue-600 pixel-border transition-colors uppercase text-sm">Hunting Ground</button>
              <button onClick={() => setGameState('CHAR_SELECT')} className="w-72 py-4 bg-purple-800 hover:bg-purple-700 pixel-border transition-colors uppercase text-sm">Hunters Lounge</button>
              <button onClick={() => setGameState('STATS')} className="w-72 py-4 bg-gray-800 hover:bg-gray-700 pixel-border transition-colors uppercase text-sm">Dashboard</button>
              <div className="mt-8 text-[10px] flex gap-6 bg-black/60 p-3 pixel-border">
                <span>💰 {profile.coins}</span>
                <span>⭐ {profile.stars}</span>
                <span>🔥 Lvl {profile.currentLevel}</span>
              </div>
            </div>
          </div>
        )}

        {/* Screen: Stats Dashboard */}
        {gameState === 'STATS' && (
          <div className="w-full h-full p-8 flex flex-col bg-[#0d0d0d]">
            <h2 className="text-lg text-center mb-8 border-b-4 border-blue-900 pb-4 tracking-widest text-blue-400">PLAYER DASHBOARD</h2>
            <div className="grid grid-cols-2 gap-4 text-[10px] mb-8">
               <div className="p-4 bg-gray-900 pixel-border flex flex-col gap-2">
                 <span className="opacity-50">PLAYER NAME</span>
                 <span className="text-lg text-yellow-500">{profile.name}</span>
               </div>
               <div className="p-4 bg-gray-900 pixel-border flex flex-col gap-2">
                 <span className="opacity-50">SPIRIT XP</span>
                 <span className="text-lg text-green-500">{profile.xp}</span>
               </div>
               <div className="p-4 bg-gray-900 pixel-border flex flex-col gap-2">
                 <span className="opacity-50">GLOBAL RANK</span>
                 <span className="text-lg text-blue-500">#{(10000 - profile.xp / 10).toFixed(0)}</span>
               </div>
               <div className="p-4 bg-gray-900 pixel-border flex flex-col gap-2">
                 <span className="opacity-50">STARS</span>
                 <span className="text-lg text-yellow-400">{"⭐".repeat(Math.min(profile.stars, 5))}</span>
               </div>
            </div>
            <button onClick={() => setGameState('MAIN_MENU')} className="mt-auto py-3 bg-red-900 hover:bg-red-800 pixel-border text-xs">BACK TO MENU</button>
          </div>
        )}

        {/* Screen: Level Select */}
        {gameState === 'LEVEL_SELECT' && (
          <div className="w-full h-full p-8 overflow-y-auto bg-[#050510]">
             <h2 className="text-lg mb-8 text-blue-400 text-center tracking-widest">MISSION SELECT</h2>
             <div className="grid grid-cols-5 gap-4">
                {LEVELS.map(lvl => (
                  <button 
                    key={lvl.id}
                    disabled={lvl.id > profile.unlockedLevels}
                    onClick={() => {
                        setProfile(p => ({ ...p, currentLevel: lvl.id }));
                        setGameState('PLAYING');
                    }}
                    className={`aspect-square flex items-center justify-center text-xs pixel-border transition-all
                      ${lvl.id <= profile.unlockedLevels ? 'bg-blue-900 hover:bg-blue-600 cursor-pointer scale-100 hover:scale-105' : 'bg-gray-900 opacity-40 cursor-not-allowed'}`}
                  >
                    {lvl.id <= profile.unlockedLevels ? lvl.id : "🔒"}
                  </button>
                ))}
             </div>
             <button onClick={() => setGameState('MAIN_MENU')} className="mt-12 py-3 w-full bg-red-900 pixel-border text-xs">ABORT MISSION</button>
          </div>
        )}

        {/* Screen: Character Select */}
        {gameState === 'CHAR_SELECT' && (
          <div className="w-full h-full p-8 flex flex-col bg-[#080808]">
             <h2 className="text-lg mb-8 text-center text-purple-400 tracking-widest">HUNTER SELECTION</h2>
             <div className="flex-1 grid grid-cols-2 gap-4 overflow-y-auto pr-2">
                {CHARACTERS.map(c => {
                   const isUnlocked = profile.unlockedCharacters.includes(c.id);
                   const isSelected = profile.selectedCharacter === c.id;
                   return (
                     <div key={c.id} className={`p-4 pixel-border flex flex-col items-center gap-3 transition-all ${isSelected ? 'border-yellow-400 bg-yellow-400/10 scale-105 z-10' : 'bg-gray-900 opacity-80'}`}>
                        <div className="w-14 h-14 shadow-[0_0_10px_rgba(255,255,255,0.2)]" style={{ backgroundColor: c.color }}></div>
                        <div className="text-[10px] font-bold text-white tracking-widest">{c.name}</div>
                        <div className="text-[8px] opacity-60 text-center leading-relaxed px-2">{c.desc}</div>
                        {isUnlocked ? (
                          <button 
                            onClick={() => setProfile(p => ({ ...p, selectedCharacter: c.id }))}
                            className={`mt-auto text-[8px] py-2 px-6 pixel-border transition-colors ${isSelected ? 'bg-green-700' : 'bg-blue-700 hover:bg-blue-600'}`}
                          >
                            {isSelected ? 'ACTIVE' : 'SELECT'}
                          </button>
                        ) : (
                          <button className="mt-auto text-[8px] py-2 px-6 bg-gray-800 pixel-border cursor-not-allowed text-gray-500">LOCKED</button>
                        )}
                     </div>
                   );
                })}
             </div>
             <button onClick={() => setGameState('MAIN_MENU')} className="mt-6 py-3 bg-red-900 pixel-border text-xs">BACK TO MENU</button>
          </div>
        )}

        {/* Screen: Gameplay */}
        {gameState === 'PLAYING' && (
          <GameEngine 
            profile={profile} 
            isPaused={isPaused}
            onUpdateProfile={setProfile}
            onWinLevel={winLevel}
            onGameOver={gameOver}
          />
        )}

        {/* Screen: Level Win */}
        {gameState === 'WIN' && (
          <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-black/95">
             <h1 className="text-3xl text-yellow-400 mb-6 animate-bounce tracking-tighter">MISSION ACCOMPLISHED!</h1>
             <p className="text-xs mb-10 text-gray-400">Excellent work, Hunter {profile.name}!</p>
             <div className="flex gap-12 mb-14">
                <div className="flex flex-col items-center gap-3">
                   <span className="text-4xl drop-shadow-[0_0_8px_gold]">💰</span>
                   <span className="text-sm font-bold">+100</span>
                </div>
                <div className="flex flex-col items-center gap-3">
                   <span className="text-4xl drop-shadow-[0_0_8px_white]">⭐</span>
                   <span className="text-sm font-bold">+1</span>
                </div>
             </div>
             {profile.currentLevel >= 21 ? (
                <button onClick={() => setGameState('CREDITS')} className="py-5 px-10 bg-green-700 hover:bg-green-600 pixel-border text-sm">FINAL VICTORY</button>
             ) : (
                <button onClick={() => setGameState('LEVEL_SELECT')} className="py-5 px-10 bg-blue-700 hover:bg-blue-600 pixel-border text-sm">CONTINUE HUNT</button>
             )}
          </div>
        )}

        {/* Screen: Credits */}
        {gameState === 'CREDITS' && (
           <div className="w-full h-full flex flex-col items-center justify-center text-center p-8 bg-black relative">
              <div className="absolute inset-0 bg-blue-900/10 animate-pulse"></div>
              <h1 className="text-2xl text-yellow-500 mb-8 z-10 drop-shadow-md">LEGENDARY HUNTER</h1>
              <p className="text-sm mb-6 z-10 text-blue-200">The Spirit World is finally at peace.</p>
              <p className="text-xs mb-14 z-10 opacity-70">Total Coins: {profile.coins} | XP: {profile.xp}</p>
              
              <div className="z-10 mb-12">
                <h2 className="text-md text-blue-400 mb-4 tracking-widest">DEVELOPMENT TEAM</h2>
                <p className="text-[10px] leading-relaxed">Lead Design & Code:<br/><span className="text-white text-sm">Anmol & Anshul Raj</span></p>
                <p className="text-[8px] mt-4 opacity-50">Powered by Gemini AI Engine</p>
              </div>

              <button 
                onClick={() => { setProfile(INITIAL_PROFILE); setGameState('INTRO'); }}
                className="py-4 px-10 bg-red-700 hover:bg-red-600 pixel-border z-10 text-xs transition-colors"
              >RESTART ODYSSEY</button>
           </div>
        )}
      </div>
    </div>
  );
};

export default App;