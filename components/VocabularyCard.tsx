import React, { useState } from 'react';
import { VocabularyItem, DerivativeItem, VoiceProfile } from '../types';

interface VocabularyCardProps {
  item: VocabularyItem;
  isSaved?: boolean;
  onToggleSave?: (item: VocabularyItem) => void;
  voiceProfile?: VoiceProfile; // Optional
}

export const VocabularyCard: React.FC<VocabularyCardProps> = ({ item, isSaved = false, onToggleSave, voiceProfile }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeDerivative, setActiveDerivative] = useState<string | null>(null);

  const speak = (text: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    
    // Apply profile settings if available, otherwise default gentle
    utterance.rate = voiceProfile?.baseRate || 0.85; 
    utterance.pitch = 1.0; // Browser TTS pitch is relative, 1 is normal

    const voices = window.speechSynthesis.getVoices();
    const targetGender = voiceProfile?.gender || 'female';
    
    // Try to find a matching voice by name keywords
    const preferredVoice = voices.find(v => {
        if (!v.lang.startsWith('en')) return false;
        const name = v.name.toLowerCase();
        
        if (targetGender === 'female') {
            return name.includes('samantha') || name.includes('female') || (name.includes('google') && !name.includes('male'));
        } else {
            return name.includes('daniel') || name.includes('male');
        }
    });

    if (preferredVoice) utterance.voice = preferredVoice;

    window.speechSynthesis.speak(utterance);
  };

  const handleSave = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (onToggleSave) {
      onToggleSave(item);
    }
  };

  const toggleDerivative = (e: React.MouseEvent, word: string) => {
    e.stopPropagation();
    if (activeDerivative === word) {
      setActiveDerivative(null);
    } else {
      setActiveDerivative(word);
      speak(word);
    }
  };

  return (
    <div 
      className={`bg-white rounded-xl border transition-all duration-300 overflow-hidden cursor-pointer group ${
        isExpanded ? 'border-indigo-500 ring-1 ring-indigo-500 shadow-md' : 'border-slate-200 hover:border-indigo-300 hover:shadow-sm'
      }`}
      onClick={() => setIsExpanded(!isExpanded)}
    >
      <div className="p-4">
        {/* Header Row: Word, Phonetic, POS, Action Icons */}
        <div className="flex items-start justify-between">
            <div className="flex-grow pr-2">
                 <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-xl font-bold text-slate-900 leading-tight">{item.word}</h3>
                    <span className="text-xs font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-100">
                        {item.partOfSpeech}
                    </span>
                 </div>
                 
                 {/* Pronunciation Line */}
                 <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-slate-500">
                    <span className="font-mono">/{item.ipa}/</span>
                    <span className="text-xs bg-slate-100 px-1.5 py-0.5 rounded text-slate-500">
                        音译: {item.phonetic}
                    </span>
                 </div>

                 {/* Definition Preview - Emphasized Chinese Translation */}
                 <p className="text-slate-800 text-lg mt-2 font-bold tracking-wide">
                    {item.definition}
                 </p>
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-2 shrink-0">
                <button 
                    onClick={(e) => speak(item.word, e)}
                    className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-full transition-colors"
                    title="发音"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                    </svg>
                </button>
                {onToggleSave && (
                    <button 
                    onClick={handleSave}
                    className={`p-1.5 rounded-full transition-colors ${isSaved ? 'text-amber-400 hover:bg-amber-50' : 'text-slate-300 hover:text-amber-400 hover:bg-amber-50'}`}
                    title={isSaved ? "取消收藏" : "收藏单词"}
                    >
                    <svg className="w-5 h-5" fill={isSaved ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                    </svg>
                    </button>
                )}
            </div>
        </div>
      </div>

      {isExpanded && (
        <div className="px-4 pb-4 pt-0 bg-white mt-1 text-sm">
          <div className="pt-2 space-y-4">
            
            {/* Derivatives */}
            {item.derivatives && item.derivatives.length > 0 && (
                 <div className="space-y-2">
                    <div className="font-bold text-slate-500 text-xs uppercase">衍生词</div>
                    <div className="flex flex-wrap gap-2">
                        {item.derivatives.map((deriv, idx) => (
                            <div key={idx} className="relative">
                                <button 
                                    onClick={(e) => toggleDerivative(e, deriv.word)}
                                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all flex items-center gap-1 border ${
                                        activeDerivative === deriv.word 
                                        ? 'bg-indigo-600 text-white border-indigo-600' 
                                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-indigo-300'
                                    }`}
                                >
                                    {deriv.word}
                                    {activeDerivative === deriv.word && (
                                        <svg className="w-3 h-3 animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                                        </svg>
                                    )}
                                </button>
                                {/* Popover details for active derivative */}
                                {activeDerivative === deriv.word && (
                                    <div className="absolute top-full left-0 mt-2 w-80 p-4 bg-white rounded-lg shadow-xl border border-indigo-100 z-20 text-xs animate-in fade-in slide-in-from-top-2">
                                        <div className="flex justify-between items-baseline mb-2">
                                            <span className="font-bold text-indigo-700 text-base">{deriv.partOfSpeech}</span>
                                            <span className="font-mono text-slate-400">/{deriv.ipa}/</span>
                                        </div>
                                        <div className="font-medium text-slate-800 text-sm mb-3">{deriv.definition}</div>
                                        
                                        {/* New Format: Multiple Examples */}
                                        {deriv.examples && deriv.examples.length > 0 ? (
                                            <div className="space-y-2 max-h-48 overflow-y-auto">
                                                {deriv.examples.map((ex, i) => (
                                                    <div key={i} className="bg-slate-50 p-2 rounded border border-slate-100">
                                                        <p className="text-slate-700 italic mb-1">{ex.english}</p>
                                                        <p className="text-slate-500">{ex.chinese}</p>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            /* Legacy Format: Single String Example */
                                            deriv.example && (
                                                <div className="bg-slate-50 p-2 rounded border border-slate-100 text-slate-600 italic">
                                                    "{deriv.example}"
                                                </div>
                                            )
                                        )}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                 </div>
            )}

            {/* Examples (Multiple) */}
            <div className="space-y-2">
                <div className="font-bold text-indigo-400 text-xs uppercase tracking-wider">例句</div>
                <div className="space-y-2">
                    {item.exampleSentences.map((ex, i) => {
                        const english = typeof ex === 'string' ? ex : ex.english;
                        const chinese = typeof ex === 'string' ? null : ex.chinese;
                        
                        return (
                          <div key={i} className="bg-slate-50 p-3 rounded-lg border-l-4 border-indigo-300 flex flex-col gap-1">
                              <div className="flex gap-2">
                                  <span className="text-indigo-300 font-bold select-none">{i+1}.</span>
                                  <p className="text-slate-700 font-medium leading-relaxed italic">{english}</p>
                              </div>
                              {chinese && (
                                  <p className="text-slate-500 text-sm pl-6">{chinese}</p>
                              )}
                          </div>
                        );
                    })}
                </div>
            </div>

             {/* Memory Hook */}
             <div className="flex gap-2 items-start pt-2 border-t border-slate-100">
                <span className="font-bold text-amber-500 min-w-[60px] text-xs mt-0.5">中文记忆:</span>
                <span className="text-slate-600 text-xs">
                    {item.memoryHook}
                </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
