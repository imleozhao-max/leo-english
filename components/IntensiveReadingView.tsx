import React, { useState, useEffect, useRef } from 'react';
import { GeneratedContent, VocabularyItem, WordAnalysis, GrammarExplanation, VoiceProfile } from '../types';
import { generateSpeech, explainSentenceGrammar } from '../services/geminiService';

interface IntensiveReadingViewProps {
  content: GeneratedContent;
  topic: string;
  onClose: () => void;
  vocabList: VocabularyItem[];
  savedWords: VocabularyItem[];
  onToggleSaveWord: (item: VocabularyItem) => void;
  isFavorite: boolean;
  onToggleFavorite: () => void;
  voiceProfile?: VoiceProfile; 
  textModel: string; // Added prop
}

type ViewMode = 'none' | 'analysis'; 

const GRAMMAR_MAP: Record<string, string> = {
  'subject': '主语', 'predicate': '谓语', 'object': '宾语',
  'attribute': '定语', 'adverbial': '状语', 'complement': '补语',
  'determiner': '限定词', 'preposition': '介词', 'conjunction': '连词',
  'interjection': '感叹词', 'modal verb': '情态动词', 'pronoun': '代词',
  'verb': '动词', 'noun': '名词', 'adjective': '形容词'
};

const getChineseGrammarTag = (tag: string) => {
  if (!tag) return '';
  const lower = tag.toLowerCase();
  if (GRAMMAR_MAP[lower]) return GRAMMAR_MAP[lower];
  for (const key in GRAMMAR_MAP) {
      if (lower.includes(key)) return GRAMMAR_MAP[key];
  }
  return tag;
};

export const IntensiveReadingView: React.FC<IntensiveReadingViewProps> = ({ 
  content, 
  topic, 
  onClose,
  vocabList,
  savedWords,
  onToggleSaveWord,
  isFavorite,
  onToggleFavorite,
  voiceProfile,
  textModel
}) => {
  const [playingIndex, setPlayingIndex] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<ViewMode>('none');
  const [selectedWord, setSelectedWord] = useState<{word: string, details: VocabularyItem | null, basic: WordAnalysis | null} | null>(null);
  
  const [currentIdx, setCurrentIdx] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [recordedAudioUrl, setRecordedAudioUrl] = useState<string | null>(null);
  
  const [isPlayingAll, setIsPlayingAll] = useState(false);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);

  const [explainingIndex, setExplainingIndex] = useState<number | null>(null);
  const [explanationData, setExplanationData] = useState<GrammarExplanation | null>(null);
  const [isExplanationLoading, setIsExplanationLoading] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const sentenceRefs = useRef<(HTMLDivElement | null)[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const currentSourceRef = useRef<AudioBufferSourceNode | null>(null);
  
  const recordingMimeTypeRef = useRef<string>('');
  const audioCache = useRef<Map<string, string>>(new Map());

  // Use voice settings or fallback
  const currentModel = voiceProfile?.geminiModel || 'Kore';
  const currentRate = voiceProfile?.baseRate || 0.9;
  const currentDetune = voiceProfile?.detune || 0;

  useEffect(() => {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioContextClass) {
        audioContextRef.current = new AudioContextClass({sampleRate: 24000});
    }
    return () => {
      audioContextRef.current?.close();
    };
  }, []);

  const playAudioData = async (base64: string, rate: number = 1.0, detune: number = 0): Promise<void> => {
    if (!audioContextRef.current) return;
    
    if (audioContextRef.current.state === 'suspended') {
        try {
            await audioContextRef.current.resume();
        } catch (e) {
            console.error("Failed to resume audio context", e);
        }
    }
    
    if (currentSourceRef.current) {
      try { currentSourceRef.current.stop(); } catch (e) {}
    }

    try {
        const binaryString = atob(base64);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
            bytes[i] = binaryString.charCodeAt(i);
        }
        
        const dataInt16 = new Int16Array(bytes.buffer);
        const buffer = audioContextRef.current.createBuffer(1, dataInt16.length, 24000);
        const channelData = buffer.getChannelData(0);
        
        for (let i = 0; i < dataInt16.length; i++) {
             channelData[i] = dataInt16[i] / 32768.0;
        }

        return new Promise((resolve) => {
            const source = audioContextRef.current!.createBufferSource();
            source.buffer = buffer;
            source.playbackRate.value = rate; 
            if (source.detune) {
                source.detune.value = detune;
            }
            source.connect(audioContextRef.current!.destination);
            source.onended = () => resolve();
            currentSourceRef.current = source;
            source.start();
        });
    } catch (e) {
        console.error("Audio decode error", e);
        return new Promise(resolve => {
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance("Error playing audio.");
            utterance.onend = () => resolve();
            window.speechSynthesis.speak(utterance);
        });
    }
  };

  const fetchAudio = async (text: string) => {
      // Cache key includes model to differentiate voices
      const key = `${currentModel}:${text}`;
      if (audioCache.current.has(key)) {
          return audioCache.current.get(key)!;
      }
      const base64 = await generateSpeech(text, currentModel);
      audioCache.current.set(key, base64);
      return base64;
  };

  const getBestFallbackVoice = () => {
      const voices = window.speechSynthesis.getVoices();
      const targetGender = voiceProfile?.gender || 'female';
      return voices.find(v => 
        v.lang.startsWith('en') && 
        (v.name.toLowerCase().includes(targetGender) || 
         (targetGender === 'female' ? v.name.includes('Samantha') || v.name.includes('Google US English') : v.name.includes('Daniel') || v.name.includes('Google UK English Male')))
    );
  };

  const playSentenceAudio = async (text: string) => {
      try {
          setIsLoadingAudio(true);
          const base64 = await fetchAudio(text);
          setIsLoadingAudio(false);
          await playAudioData(base64, currentRate, currentDetune);
      } catch (e) {
          console.error("TTS Gen Error", e);
          setIsLoadingAudio(false);
          // Enhanced fallback respecting gender/rate
          return new Promise<void>(resolve => {
             const u = new SpeechSynthesisUtterance(text);
             u.lang = 'en-US';
             u.rate = currentRate; 
             const bestVoice = getBestFallbackVoice();
             if (bestVoice) u.voice = bestVoice;
             u.onend = () => resolve();
             window.speechSynthesis.speak(u);
          });
      }
  };

  useEffect(() => {
    let isMounted = true;

    const playSequence = async () => {
        if (!isPlayingAll || !isMounted) return;
        
        const currentSentence = content.sentences[currentIdx];
        const textToSpeak = currentSentence.english;
        
        const nextIdx = currentIdx + 1;
        if (nextIdx < content.sentences.length) {
            const nextText = content.sentences[nextIdx].english;
            fetchAudio(nextText).catch(err => console.debug("Prefetch failed", err));
        }

        setPlayingIndex(currentIdx);
        
        await playSentenceAudio(textToSpeak);
        
        if (!isMounted || !isPlayingAll) {
             setPlayingIndex(null);
             return; 
        }

        setPlayingIndex(null);
        if (currentIdx < content.sentences.length - 1) {
            setCurrentIdx(prev => prev + 1);
        } else {
            setIsPlayingAll(false);
        }
    };

    if (isPlayingAll) {
        playSequence();
    } else {
        if (currentSourceRef.current) {
            try { currentSourceRef.current.stop(); } catch(e) {}
        }
        window.speechSynthesis.cancel();
        setPlayingIndex(null);
        setIsLoadingAudio(false);
    }

    return () => { isMounted = false; };
  }, [isPlayingAll, currentIdx, voiceProfile?.id]); // Added voiceProfile dependency

  useEffect(() => {
    if (sentenceRefs.current[currentIdx]) {
      sentenceRefs.current[currentIdx]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    setRecordedAudioUrl(null);
    setIsRecording(false);
  }, [currentIdx]);

  const handleManualPlay = async (text: string, index: number) => {
    setIsPlayingAll(false);
    if (currentSourceRef.current) {
        try { currentSourceRef.current.stop(); } catch(e) {}
    }
    
    setPlayingIndex(index);
    await playSentenceAudio(text);
    setPlayingIndex(null);
  };

  // UPDATED: AI TTS for single words to respect global voice settings
  const speakWord = async (text: string) => {
    if (isPlayingAll) setIsPlayingAll(false);
    if (currentSourceRef.current) {
        try { currentSourceRef.current.stop(); } catch(e) {}
    }
    // Use playSentenceAudio to leverage Gemini TTS and voice profile
    await playSentenceAudio(text);
  };

  const handleWordClick = (word: string, analysis: WordAnalysis) => {
    if (isPlayingAll) setIsPlayingAll(false);

    const cleanWord = word.replace(/[.,!?;:()"']/g, '').trim();
    if (!cleanWord) return;
    
    // Search in current vocab list first, then in global saved words to find details
    const found = vocabList.find(v => v.word.toLowerCase() === cleanWord.toLowerCase()) || 
                  savedWords.find(v => v.word.toLowerCase() === cleanWord.toLowerCase());

    setSelectedWord({
        word: cleanWord,
        details: found || null,
        basic: analysis
    });
  };

  const isSaved = (word: string) => {
      return savedWords.some(w => w.word.toLowerCase() === word.toLowerCase());
  };

  const toggleRecording = async () => {
    if (isPlayingAll) setIsPlayingAll(false);

    if (isRecording) {
      if (mediaRecorderRef.current) {
        mediaRecorderRef.current.stop();
        setIsRecording(false);
      }
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        
        let mimeType = '';
        if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) {
            mimeType = 'audio/webm;codecs=opus';
        } else if (MediaRecorder.isTypeSupported('audio/webm')) {
            mimeType = 'audio/webm';
        } else if (MediaRecorder.isTypeSupported('audio/mp4')) {
            mimeType = 'audio/mp4';
        }

        const options = mimeType ? { mimeType } : undefined;
        recordingMimeTypeRef.current = mimeType;

        const mediaRecorder = new MediaRecorder(stream, options);
        mediaRecorderRef.current = mediaRecorder;
        audioChunksRef.current = [];

        mediaRecorder.ondataavailable = (event) => {
          if (event.data.size > 0) {
            audioChunksRef.current.push(event.data);
          }
        };

        mediaRecorder.onstop = () => {
          const blobType = recordingMimeTypeRef.current || 'audio/webm';
          const audioBlob = new Blob(audioChunksRef.current, { type: blobType });
          const audioUrl = URL.createObjectURL(audioBlob);
          setRecordedAudioUrl(audioUrl);
          stream.getTracks().forEach(track => track.stop());
        };

        mediaRecorder.start();
        setIsRecording(true);
        setRecordedAudioUrl(null);
      } catch (err) {
        console.error("Microphone access error:", err);
        alert("无法访问麦克风，请检查浏览器权限。");
      }
    }
  };

  const playRecording = () => {
    if (isPlayingAll) setIsPlayingAll(false);
    if (recordedAudioUrl) {
      const audio = new Audio(recordedAudioUrl);
      audio.play().catch(e => {
          console.error("Recording playback failed", e);
          alert("播放录音失败，请重试");
      });
    }
  };

  const togglePlayPause = () => {
      if (isPlayingAll) {
          setIsPlayingAll(false);
      } else {
          if (currentIdx >= content.sentences.length - 1) {
              setCurrentIdx(0);
          }
          setIsPlayingAll(true);
      }
  };

  const handleAIExplain = async (sentence: string, index: number, e: React.MouseEvent) => {
      e.stopPropagation();
      setIsPlayingAll(false);
      setExplainingIndex(index);
      setIsExplanationLoading(true);
      setExplanationData(null);
      try {
          // Pass the selected textModel to the service
          const data = await explainSentenceGrammar(sentence, topic, textModel);
          setExplanationData(data);
      } catch (e) {
          alert("AI 解析失败，请重试");
          setExplainingIndex(null);
      } finally {
          setIsExplanationLoading(false);
      }
  };

  const getDisplayIPA = () => {
    if (selectedWord?.details?.ipa) return selectedWord.details.ipa;
    if (selectedWord?.basic?.ipa) return selectedWord.basic.ipa;
    return '...';
  };

  return (
    <div className="fixed inset-0 z-[60] bg-white flex flex-col animate-in slide-in-from-bottom-5 duration-300">
      
      {/* Grammar Explanation Modal */}
      {(explainingIndex !== null) && (
          <div className="fixed inset-0 z-[100] bg-black/40 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4 animate-in fade-in" onClick={() => setExplainingIndex(null)}>
              <div 
                className="bg-white w-full md:max-w-2xl rounded-t-2xl md:rounded-2xl shadow-2xl overflow-hidden animate-in slide-in-from-bottom-10 h-[85vh] md:h-auto md:max-h-[90vh] flex flex-col" 
                onClick={e => e.stopPropagation()}
              >
                  {/* Modal Header */}
                  <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-indigo-50 to-white">
                      <div className="flex items-center gap-2">
                           <span className="bg-indigo-600 text-white p-1.5 rounded-lg">
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" /></svg>
                           </span>
                           <h3 className="font-bold text-lg text-slate-800">AI 语法精讲</h3>
                      </div>
                      <button onClick={() => setExplainingIndex(null)} className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full">
                          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                      </button>
                  </div>

                  {/* Modal Content */}
                  <div className="flex-grow overflow-y-auto p-6">
                       {isExplanationLoading ? (
                           <div className="flex flex-col items-center justify-center py-12 space-y-4">
                               <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin"></div>
                               <p className="text-slate-500 font-medium animate-pulse">AI 老师正在分析语法结构...</p>
                           </div>
                       ) : explanationData ? (
                           <div className="space-y-6">
                               {/* Target Sentence */}
                               <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                                   <p className="text-lg font-serif text-slate-800 mb-2">{content.sentences[explainingIndex].english}</p>
                                   <p className="text-slate-500 text-sm">{content.sentences[explainingIndex].chinese}</p>
                               </div>

                               {/* Grammar Point */}
                               <div>
                                   <h4 className="text-sm font-bold text-indigo-600 uppercase tracking-wider mb-2">核心语法 (Core Grammar)</h4>
                                   <h2 className="text-2xl font-bold text-slate-800">{explanationData.grammarPoint}</h2>
                               </div>

                               {/* Explanation */}
                               <div>
                                   <h4 className="text-sm font-bold text-indigo-600 uppercase tracking-wider mb-2">详解 (Explanation)</h4>
                                   <p className="text-slate-700 leading-relaxed bg-white">{explanationData.explanation}</p>
                               </div>

                               {/* Structure */}
                               <div>
                                   <h4 className="text-sm font-bold text-indigo-600 uppercase tracking-wider mb-2">结构分析 (Structure)</h4>
                                   <div className="bg-indigo-50 text-indigo-900 px-4 py-3 rounded-lg font-mono text-sm font-bold">
                                       {explanationData.structureAnalysis}
                                   </div>
                               </div>

                               {/* Similar Examples */}
                               <div>
                                   <h4 className="text-sm font-bold text-indigo-600 uppercase tracking-wider mb-3">举一反三 (Examples)</h4>
                                   <div className="space-y-3">
                                       {explanationData.similarExamples.map((ex, i) => (
                                           <div key={i} className="flex gap-3">
                                               <span className="flex-shrink-0 w-6 h-6 rounded-full bg-slate-100 text-slate-500 text-xs font-bold flex items-center justify-center">{i+1}</span>
                                               <div>
                                                   <p className="text-slate-800 font-medium">{ex.english}</p>
                                                   <p className="text-slate-500 text-sm">{ex.chinese}</p>
                                               </div>
                                           </div>
                                       ))}
                                   </div>
                               </div>
                           </div>
                       ) : null}
                  </div>
              </div>
          </div>
      )}

      {/* Quick Word Popup - Updated with Card Design */}
      {selectedWord && (
          <div className="fixed inset-0 z-[90] bg-black/40 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200" onClick={() => setSelectedWord(null)}>
              <div 
                className="bg-white rounded-lg shadow-2xl border border-indigo-100 p-6 relative w-full max-w-sm max-h-[80vh] flex flex-col" 
                onClick={e => e.stopPropagation()}
              >
                  {/* Close Button */}
                  <button 
                    onClick={() => setSelectedWord(null)}
                    className="absolute top-3 right-3 text-slate-300 hover:text-slate-500 transition-colors z-10"
                  >
                     <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                  </button>

                  {/* Word Title */}
                  <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight mb-2">{selectedWord.word}</h3>

                  {/* Header Row: POS | IPA | Audio - mimicking derivative card layout */}
                  <div className="flex items-center gap-3 mb-3">
                       <span className="font-bold text-indigo-700 text-base">
                           {selectedWord.details?.partOfSpeech || selectedWord.basic?.partOfSpeech || 'unknown'}
                       </span>
                       <div className="flex items-center gap-2 cursor-pointer group" onClick={() => speakWord(selectedWord.word)}>
                           <span className="font-mono text-slate-400 text-sm">/{getDisplayIPA()}/</span>
                           <svg className="w-4 h-4 text-indigo-400 group-hover:text-indigo-600 transition-colors" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                           </svg>
                       </div>
                  </div>

                  {/* Definition */}
                  <div className="font-medium text-slate-800 text-sm mb-4 leading-relaxed">
                       {selectedWord.details?.definition || selectedWord.basic?.translation || '暂无释义'}
                  </div>

                  {/* Examples List */}
                  <div className="overflow-y-auto custom-scrollbar flex-grow pr-1 space-y-2 mb-4">
                      {selectedWord.details?.exampleSentences && selectedWord.details.exampleSentences.length > 0 ? (
                          selectedWord.details.exampleSentences.map((ex, i) => {
                              const en = typeof ex === 'string' ? ex : ex.english;
                              const cn = typeof ex === 'string' ? '' : ex.chinese;
                              return (
                                  <div key={i} className="bg-slate-50 p-2 rounded border border-slate-100">
                                      <p className="text-slate-700 italic mb-1 text-sm">{en}</p>
                                      {cn && <p className="text-slate-500 text-xs">{cn}</p>}
                                  </div>
                              );
                          })
                      ) : (
                           <div className="text-slate-300 text-xs italic text-center py-2">暂无例句</div>
                      )}
                  </div>

                  {/* Footer Action: Save Button */}
                  <div className="pt-2 border-t border-slate-50 mt-auto">
                     {selectedWord.details ? (
                        <button 
                          onClick={() => onToggleSaveWord(selectedWord.details!)}
                          className={`w-full flex items-center justify-center gap-2 text-sm font-bold py-3 rounded-lg transition-all ${
                              isSaved(selectedWord.word) 
                              ? 'bg-amber-50 text-amber-600 border border-amber-100' 
                              : 'bg-slate-900 text-white hover:bg-slate-800'
                          }`}
                        >
                            <svg className="w-4 h-4" fill={isSaved(selectedWord.word) ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" /></svg>
                            {isSaved(selectedWord.word) ? '已收藏' : '收藏'}
                        </button>
                     ) : (
                         <button 
                          onClick={() => {
                              const tempItem: VocabularyItem = {
                                  word: selectedWord.word,
                                  ipa: selectedWord.basic?.ipa || '',
                                  phonetic: '',
                                  partOfSpeech: selectedWord.basic?.partOfSpeech || 'unknown',
                                  definition: selectedWord.basic?.translation || '',
                                  etymology: '',
                                  memoryHook: '',
                                  exampleSentences: [],
                                  derivatives: []
                              };
                              onToggleSaveWord(tempItem);
                          }}
                          className={`w-full flex items-center justify-center gap-2 text-sm font-bold py-3 rounded-lg transition-all ${
                              isSaved(selectedWord.word) 
                              ? 'bg-amber-50 text-amber-600 border border-amber-100' 
                              : 'bg-slate-900 text-white hover:bg-slate-800'
                          }`}
                        >
                            <svg className="w-4 h-4" fill={isSaved(selectedWord.word) ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" /></svg>
                            {isSaved(selectedWord.word) ? '已收藏' : '添加'}
                        </button>
                     )}
                  </div>
              </div>
          </div>
      )}

      {/* Header - Added Back Button & Favorite */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-white shrink-0 z-50">
        <button 
            onClick={onClose}
            className="w-10 h-10 flex items-center justify-center text-slate-500 hover:bg-slate-100 rounded-full transition-colors"
        >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7" /></svg>
        </button>

        <div className="font-bold text-base text-slate-800 line-clamp-1 flex flex-col items-center">
             <span>阅读 ({currentIdx + 1}/{content.sentences.length})</span>
             <span className="w-4 h-1 bg-indigo-500 rounded-full"></span>
        </div>

        <button 
            onClick={onToggleFavorite}
            className={`w-10 h-10 flex items-center justify-center rounded-full transition-colors ${isFavorite ? 'text-amber-400 bg-amber-50' : 'text-slate-400 hover:bg-slate-100'}`}
        >
             <svg className="w-6 h-6" fill={isFavorite ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" /></svg>
        </button>
      </div>

      {/* Content */}
      <div className="flex-grow overflow-y-auto bg-white pb-32">
        <div className="w-full relative">
             <img 
               src={`https://image.pollinations.ai/prompt/${encodeURIComponent(content.title + " " + topic + " illustration detailed vivid storybook style")}`} 
               alt={topic}
               className="w-full h-auto max-h-60 object-cover"
               onError={(e) => {
                   (e.target as HTMLImageElement).src = 'https://placehold.co/800x400/e2e8f0/94a3b8?text=Scene';
               }}
             />
        </div>

        <div className="px-4 py-4 flex gap-3 overflow-x-auto no-scrollbar border-b border-slate-50 sticky top-0 bg-white/95 backdrop-blur z-40">
             <button 
                onClick={() => setViewMode('none')}
                className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${viewMode === 'none' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'}`}
             >
                 无
             </button>
             <button 
                onClick={() => setViewMode('analysis')}
                className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${viewMode === 'analysis' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-600'}`}
             >
                 解析
             </button>
        </div>

        <div className="px-4 py-2 space-y-4">
            {content.sentences.map((sentence, idx) => (
                <div 
                    key={idx} 
                    ref={el => { sentenceRefs.current[idx] = el; }}
                    onClick={() => setCurrentIdx(idx)}
                    className={`border-b border-slate-100 pb-6 pt-4 last:border-0 transition-all rounded-xl px-2 cursor-pointer relative group flex items-center min-h-[110px] ${currentIdx === idx ? 'bg-indigo-50/50 ring-1 ring-indigo-100' : 'hover:bg-slate-50'}`}
                >
                    {/* Sentence Content - Added min height and centering to match buttons */}
                    <div className="flex-grow pr-12"> 
                        {viewMode === 'analysis' ? (
                            <div className="flex flex-wrap gap-2 mb-3 items-center">
                                {sentence.words.map((word, wIdx) => (
                                    <div key={wIdx} className="flex flex-col border border-slate-200 rounded-lg overflow-hidden cursor-pointer hover:border-indigo-400 transition-colors" onClick={(e) => { e.stopPropagation(); handleWordClick(word.text, word); }}>
                                        <div className="bg-slate-50 text-[10px] text-slate-400 text-center py-0.5 px-1 uppercase tracking-tighter">
                                            {getChineseGrammarTag(word.grammarTag)}
                                        </div>
                                        <div className={`text-lg font-medium text-center px-2 py-1 ${
                                            word.grammarTag?.toLowerCase().includes('subject') ? 'text-blue-600' :
                                            word.grammarTag?.toLowerCase().includes('verb') ? 'text-red-500' :
                                            word.grammarTag?.toLowerCase().includes('object') ? 'text-green-600' : 'text-slate-800'
                                        }`}>
                                            {word.text}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : (
                            <div className="text-2xl font-medium text-slate-800 leading-relaxed mb-3">
                                {sentence.words.map((word, wIdx) => {
                                    return (
                                        <span 
                                            key={wIdx} 
                                            onClick={(e) => { e.stopPropagation(); handleWordClick(word.text, word); }}
                                            className="inline-block mr-1.5 cursor-pointer hover:bg-indigo-50 rounded px-0.5 transition-colors"
                                        >
                                            {word.text}
                                        </span>
                                    );
                                })}
                            </div>
                        )}
                        
                        {viewMode !== 'none' && (
                            <div className="text-lg text-slate-600">
                                {sentence.chinese}
                            </div>
                        )}
                    </div>

                    {/* Action Buttons Column - Centered Vertically */}
                    <div className="absolute right-0 top-0 bottom-0 w-12 flex flex-col items-center justify-center gap-4">
                        {/* Play Button */}
                        <button 
                            onClick={(e) => { e.stopPropagation(); handleManualPlay(sentence.english, idx); }}
                            className={`p-2 rounded-full hover:bg-slate-200 transition-colors ${playingIndex === idx ? 'text-green-500' : 'text-indigo-400'}`}
                            title="播放句子"
                        >
                            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M11 5L6 9H2v6h4l5 4V5z M15.5 12c0-1.33-.58-2.53-1.5-3.35v6.69c.92-.81 1.5-2.02 1.5-3.34z M18.5 12c0-2.31-1.06-4.38-2.72-5.81l-1.09 1.09C16.03 8.32 16.75 10.06 16.75 12c0 1.94-.72 3.68-2.06 4.72l1.09 1.09C17.44 16.38 18.5 14.31 18.5 12z" /></svg>
                        </button>

                        {/* AI Explanation Button */}
                        <button 
                            onClick={(e) => handleAIExplain(sentence.english, idx, e)}
                            className="p-2 rounded-full text-indigo-500 hover:text-indigo-700 hover:bg-indigo-100 transition-colors"
                            title="AI 语法讲解"
                        >
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19.428 15.428a2 2 0 00-1.022-.547l-2.387-.477a6 6 0 00-3.86.517l-.318.158a6 6 0 01-3.86.517L6.05 15.21a2 2 0 00-1.806.547M8 4h8l-1 1v5.172a2 2 0 00.586 1.414l5 5c1.26 1.26.367 3.414-1.415 3.414H4.828c-1.782 0-2.674-2.154-1.414-3.414l5-5A2 2 0 009 10.172V5L8 4z" />
                            </svg>
                        </button>
                    </div>
                </div>
            ))}
        </div>
      </div>
      
      {/* Bottom Action Bar */}
      <div className="absolute bottom-0 left-0 right-0 bg-white border-t border-slate-200 p-4 pb-8 flex justify-center gap-12 shadow-[0_-5px_15px_rgba(0,0,0,0.05)] z-50">
         <div className="flex flex-col items-center gap-2 cursor-pointer" onClick={togglePlayPause}>
            <button className={`w-14 h-14 rounded-full text-white flex items-center justify-center shadow-lg transition-all ${isPlayingAll ? 'bg-orange-400 shadow-orange-200' : 'bg-cyan-400 shadow-cyan-200'}`}>
                {isLoadingAudio ? (
                    <svg className="w-6 h-6 animate-spin" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                ) : isPlayingAll ? (
                   <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" /></svg>
                ) : (
                   <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
                )}
            </button>
            <span className="text-xs text-slate-500">{isPlayingAll ? '暂停' : '听原声'}</span>
         </div>

         <div className="flex flex-col items-center gap-2 -mt-6 cursor-pointer" onClick={toggleRecording}>
            <button className={`w-20 h-20 rounded-full text-white flex items-center justify-center shadow-xl border-4 border-white hover:scale-105 transition-all ${isRecording ? 'bg-red-500 shadow-red-300 animate-pulse' : 'bg-blue-500 shadow-blue-300'}`}>
                {isRecording ? (
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 10a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1h-4a1 1 0 01-1-1v-4z" /></svg>
                ) : (
                    <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" /></svg>
                )}
            </button>
            <span className="text-xs text-blue-600 font-bold">{isRecording ? '点击结束' : '按住跟读'}</span>
         </div>

         <div className="flex flex-col items-center gap-2 cursor-pointer" onClick={playRecording}>
            <button 
                className={`w-14 h-14 rounded-full flex items-center justify-center transition-all ${recordedAudioUrl ? 'bg-indigo-500 text-white shadow-lg shadow-indigo-300 hover:scale-105' : 'bg-slate-200 text-slate-400 cursor-not-allowed'}`}
                disabled={!recordedAudioUrl}
            >
                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
            </button>
            <span className="text-xs text-slate-500">听录音</span>
         </div>
      </div>
    </div>
  );
};