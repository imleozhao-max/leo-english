import React, { useState } from 'react';
import { GeneratedContent, PracticeType, VocabularyItem } from '../types';

interface PracticeGeneratorProps {
  onGenerate: (type: PracticeType) => void;
  isLoading: boolean;
  content: GeneratedContent | null;
  reset: () => void;
  currentTopic: string;
  vocabList: VocabularyItem[];
  savedWords: VocabularyItem[];
  onToggleSaveWord: (item: VocabularyItem) => void;
  onOpenReader: () => void; // New callback
}

export const PracticeGenerator: React.FC<PracticeGeneratorProps> = ({ 
  onGenerate, 
  isLoading, 
  content,
  onOpenReader
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <>
      <div className="fixed bottom-6 right-6 z-40 flex flex-col items-end gap-3 pointer-events-none">
        
        {/* Expanded Menu */}
        {isExpanded && !isLoading && (
          <div className="flex flex-col gap-3 mb-2 pointer-events-auto animate-in slide-in-from-bottom-5 fade-in duration-200">
             <button
               onClick={() => { onGenerate('article'); setIsExpanded(false); }}
               className="bg-white text-indigo-600 px-5 py-3 rounded-2xl shadow-xl font-bold flex items-center gap-3 hover:bg-indigo-50 transition-colors border border-indigo-100"
             >
                <span className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-lg">📝</span>
                生成短文
             </button>
             <button
               onClick={() => { onGenerate('dialogue'); setIsExpanded(false); }}
               className="bg-white text-pink-600 px-5 py-3 rounded-2xl shadow-xl font-bold flex items-center gap-3 hover:bg-pink-50 transition-colors border border-pink-100"
             >
                <span className="w-8 h-8 rounded-full bg-pink-100 flex items-center justify-center text-lg">💬</span>
                生成对话
             </button>
          </div>
        )}

        {/* Main Trigger Button */}
        <div className="pointer-events-auto flex items-center gap-3">
          {content && !isLoading && (
              <button 
                  onClick={onOpenReader}
                  className="bg-green-500 text-white px-5 py-4 rounded-full shadow-xl font-bold hover:scale-105 transition-transform flex items-center gap-2 animate-in fade-in"
              >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
                  阅读内容
              </button>
          )}
          
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            disabled={isLoading}
            className={`w-16 h-16 rounded-full shadow-2xl flex items-center justify-center transition-all hover:scale-105 ${
              isLoading 
               ? 'bg-slate-100 text-slate-400 cursor-wait' 
               : isExpanded ? 'bg-slate-800 text-white rotate-45' : 'bg-indigo-600 text-white'
            }`}
          >
            {isLoading ? (
               <svg className="w-8 h-8 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
            ) : (
               <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
            )}
          </button>
        </div>
      </div>
    </>
  );
};