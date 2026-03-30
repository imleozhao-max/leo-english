import React, { useState, useEffect, useRef } from 'react';
import { VideoScript } from '../types';

interface VideoPlayerProps {
  script: VideoScript;
  thumbnailPrompt: string;
  onClose: () => void;
  videoId?: string; // Real Youtube ID
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({ script, thumbnailPrompt, onClose, videoId }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [showSubtitles, setShowSubtitles] = useState(true);
  const [showTranslation, setShowTranslation] = useState(false);
  const [currentLineIndex, setCurrentLineIndex] = useState(0);

  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  // Stop audio on unmount
  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  const playLine = (index: number) => {
    window.speechSynthesis.cancel();
    if (index >= script.lines.length) {
      setIsPlaying(false);
      setCurrentLineIndex(0);
      return;
    }

    const line = script.lines[index];
    setCurrentLineIndex(index);
    
    // Create new utterance - Force gentle female voice
    const utterance = new SpeechSynthesisUtterance(line.english);
    utterance.lang = 'en-US';
    utterance.rate = 0.85; // Slightly slower, gentle
    utterance.pitch = 0.9; // Lower pitch, soothing
    
    const voices = window.speechSynthesis.getVoices();
    const femaleVoice = voices.find(v => 
        (v.name.includes('Google US English') && !v.name.includes('Male')) || 
        v.name.includes('Samantha') || 
        v.name.includes('Female') ||
        v.name.includes('Zira')
    );
    if (femaleVoice) utterance.voice = femaleVoice;

    utterance.onend = () => {
       if (isPlaying) {
           playLine(index + 1);
       }
    };

    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
  };

  const togglePlay = () => {
    if (isPlaying) {
      window.speechSynthesis.cancel();
      setIsPlaying(false);
    } else {
      setIsPlaying(true);
      if (!videoId) {
        playLine(currentLineIndex);
      }
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black flex flex-col animate-in fade-in duration-300">
      {/* Header - Added Back Button */}
      <div className="absolute top-0 left-0 right-0 p-4 z-50 flex justify-between items-center bg-gradient-to-b from-black/80 to-transparent">
        <button 
           onClick={onClose}
           className="w-10 h-10 flex items-center justify-center bg-white/20 backdrop-blur-sm rounded-full text-white hover:bg-white/30 transition-colors"
        >
             <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" /></svg>
        </button>

        <h3 className="text-white font-bold text-lg drop-shadow-md truncate max-w-xs md:max-w-lg pointer-events-auto">{script.title}</h3>
        
        <div className="w-10"></div> {/* Spacer */}
      </div>

      {/* Video Area */}
      <div className="flex-grow relative flex items-center justify-center bg-slate-900 overflow-hidden group">
          {videoId ? (
            <iframe 
              className="w-full h-full"
              src={`https://www.youtube.com/embed/${videoId}?autoplay=1`}
              title="YouTube video player"
              frameBorder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            ></iframe>
          ) : (
            <>
              {/* Simulated Video Content */}
              <img 
                src={`https://image.pollinations.ai/prompt/${encodeURIComponent(thumbnailPrompt + " cinematic 4k movie scene photorealistic")}`} 
                alt="Video Scene"
                className={`w-full h-full object-cover transition-transform duration-[20s] ease-linear ${isPlaying ? 'scale-110' : 'scale-100'}`} 
              />
              
              {/* Play/Pause Overlay for Simulation */}
              <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/40 transition-colors">
                  <button 
                    onClick={togglePlay}
                    className="w-20 h-20 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center hover:scale-110 transition-transform hover:bg-white/30"
                  >
                      {isPlaying ? (
                          <svg className="w-10 h-10 text-white fill-current" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" /></svg>
                      ) : (
                          <svg className="w-10 h-10 text-white fill-current ml-1" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                      )}
                  </button>
              </div>
            </>
          )}

          {/* Subtitles Overlay */}
          {!videoId && showSubtitles && (
              <div className="absolute bottom-20 left-0 right-0 px-8 text-center pointer-events-none">
                  <div className="inline-block bg-black/60 backdrop-blur-md px-6 py-4 rounded-xl max-w-2xl">
                       <p className="text-white text-xl font-bold leading-relaxed drop-shadow-md">
                           {script.lines[currentLineIndex].english}
                       </p>
                       {showTranslation && (
                           <p className="text-yellow-300 text-lg mt-2 font-medium drop-shadow-md animate-in fade-in slide-in-from-bottom-2">
                               {script.lines[currentLineIndex].chinese}
                           </p>
                       )}
                  </div>
              </div>
          )}
      </div>

      {/* Script Reader Bar */}
      <div className="bg-slate-900 border-t border-slate-800 p-6 pb-10 flex flex-col gap-4">
           {!videoId && (
             <div className="flex items-center justify-center gap-4 mb-2">
                <button 
                  onClick={() => setShowSubtitles(!showSubtitles)}
                  className={`px-4 py-2 rounded-lg font-bold text-sm transition-colors ${showSubtitles ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400'}`}
                >
                    字幕 {showSubtitles ? 'ON' : 'OFF'}
                </button>
                <button 
                  onClick={() => setShowTranslation(!showTranslation)}
                  disabled={!showSubtitles}
                  className={`px-4 py-2 rounded-lg font-bold text-sm transition-colors ${showTranslation ? 'bg-pink-600 text-white' : 'bg-slate-800 text-slate-400'} disabled:opacity-50`}
                >
                    翻译 {showTranslation ? 'ON' : 'OFF'}
                </button>
             </div>
           )}

           {/* Script Scroll View */}
           <div className="h-32 overflow-y-auto bg-slate-800/50 rounded-xl p-4 space-y-3 custom-scrollbar">
              {script.lines.map((line, idx) => (
                  <div key={idx} className={`p-2 rounded ${currentLineIndex === idx && !videoId ? 'bg-indigo-900/50 border-l-2 border-indigo-500' : ''}`}>
                      <div className="flex justify-between text-xs text-slate-500 mb-1">
                          <span>{line.speaker}</span>
                          <span>{Math.floor(line.timestamp / 60)}:{String(Math.floor(line.timestamp % 60)).padStart(2, '0')}</span>
                      </div>
                      <div className="text-slate-200 text-sm">{line.english}</div>
                      <div className="text-slate-400 text-xs mt-1">{line.chinese}</div>
                  </div>
              ))}
           </div>
      </div>
    </div>
  );
};