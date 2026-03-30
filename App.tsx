import React, { useState, useEffect } from 'react';
import { AppState, VocabularyItem, GeneratedContent, PracticeType, VocabularyBook, DifficultyLevel, VoiceProfile } from './types';
import { generateVocabulary, generatePracticeContent, generateCommonPhrases } from './services/minimaxService';
import { TopicSelector } from './components/TopicSelector';
import { VocabularyCard } from './components/VocabularyCard';
import { PracticeGenerator } from './components/PracticeGenerator';
import { CollectionList } from './components/CollectionList';
import { HistoryList } from './components/HistoryList';
import { FileLearningModal } from './components/FileLearningModal';
import { IntensiveReadingView } from './components/IntensiveReadingView';

// 10 Distinct Voice Profiles created by mapping 5 Gemini models with pitch/rate tuning
const VOICE_PROFILES: VoiceProfile[] = [
  // Females
  { id: 'f1', name: 'Amber', gender: 'female', geminiModel: 'Kore', baseRate: 0.9, detune: 0, description: '温柔治愈 (Gentle)' },
  { id: 'f2', name: 'Crystal', gender: 'female', geminiModel: 'Zephyr', baseRate: 0.95, detune: 50, description: '清澈明亮 (Clear)' },
  { id: 'f3', name: 'Luna', gender: 'female', geminiModel: 'Kore', baseRate: 0.85, detune: -50, description: '舒缓知性 (Calm)' },
  { id: 'f4', name: 'Star', gender: 'female', geminiModel: 'Zephyr', baseRate: 0.9, detune: 0, description: '标准美音 (Standard)' },
  { id: 'f5', name: 'Nova', gender: 'female', geminiModel: 'Kore', baseRate: 1.0, detune: 100, description: '活泼轻快 (Bright)' },
  // Males
  { id: 'm1', name: 'Jasper', gender: 'male', geminiModel: 'Charon', baseRate: 0.9, detune: 0, description: '温暖磁性 (Warm)' },
  { id: 'm2', name: 'Onyx', gender: 'male', geminiModel: 'Fenrir', baseRate: 0.9, detune: -100, description: '深沉稳重 (Deep)' },
  { id: 'm3', name: 'Flint', gender: 'male', geminiModel: 'Puck', baseRate: 0.95, detune: 50, description: '阳光亲切 (Playful)' },
  { id: 'm4', name: 'Slate', gender: 'male', geminiModel: 'Fenrir', baseRate: 1.0, detune: 0, description: '专业权威 (Pro)' },
  { id: 'm5', name: 'Quartz', gender: 'male', geminiModel: 'Charon', baseRate: 0.85, detune: -50, description: '慢速叙事 (Story)' },
];

const App: React.FC = () => {
  const [appState, setAppState] = useState<AppState>(AppState.IDLE);
  const [mode, setMode] = useState<'vocab' | 'phrases'>('vocab'); 
  
  // Settings State
  const [voiceProfile, setVoiceProfile] = useState<VoiceProfile>(VOICE_PROFILES[0]);
  const [showVoiceSelector, setShowVoiceSelector] = useState(false);
  const [difficultyLevel, setDifficultyLevel] = useState<DifficultyLevel>('intermediate');
  const [textModel, setTextModel] = useState<string>('gemini-3-pro-preview'); // Default model

  // Vocab State
  const [currentTopic, setCurrentTopic] = useState<string>('');
  const [vocabList, setVocabList] = useState<VocabularyItem[]>([]);
  const [generatedContent, setGeneratedContent] = useState<GeneratedContent | null>(null);

  // UI State lifted for Global Navigation
  const [showFileModal, setShowFileModal] = useState(false);
  const [showIntensiveReader, setShowIntensiveReader] = useState(false);
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null); 

  const [errorMsg, setErrorMsg] = useState<string>('');
  
  // New Collection State
  const [books, setBooks] = useState<VocabularyBook[]>([
    { id: 'default', name: '默认生词本', words: [], createdAt: Date.now() }
  ]);

  const [historyItems, setHistoryItems] = useState<any[]>([]); 

  useEffect(() => {
    // Migration logic for old 'savedWords'
    const oldSaved = localStorage.getItem('leoEnglish_savedWords');
    const savedBooks = localStorage.getItem('leoEnglish_books');

    if (savedBooks) {
      try {
        setBooks(JSON.parse(savedBooks));
      } catch (e) {
        console.error("Failed to parse books", e);
      }
    } else if (oldSaved) {
      // Migrate old data to default book
      try {
        const oldWords = JSON.parse(oldSaved);
        setBooks([{ id: 'default', name: '默认生词本', words: oldWords, createdAt: Date.now() }]);
      } catch (e) {
        console.error("Failed to migrate old words", e);
      }
    }
    
    // Load history
    const history = localStorage.getItem('leoEnglish_history');
    if (history) {
        try {
            setHistoryItems(JSON.parse(history));
        } catch(e) {
            console.error("Failed to parse history", e);
        }
    }

    // Load Voice Preference
    const savedVoiceId = localStorage.getItem('leoEnglish_voiceId');
    if (savedVoiceId) {
        const found = VOICE_PROFILES.find(v => v.id === savedVoiceId);
        if (found) setVoiceProfile(found);
    }
  }, []);

  // Save books to local storage whenever they change
  useEffect(() => {
    localStorage.setItem('leoEnglish_books', JSON.stringify(books));
  }, [books]);

  // Save history to local storage
  useEffect(() => {
      localStorage.setItem('leoEnglish_history', JSON.stringify(historyItems));
  }, [historyItems]);

  const handleVoiceChange = (profile: VoiceProfile) => {
      setVoiceProfile(profile);
      localStorage.setItem('leoEnglish_voiceId', profile.id);
      setShowVoiceSelector(false);
  };

  const toggleSaveWord = (item: VocabularyItem) => {
    setBooks(prevBooks => {
      const defaultBook = prevBooks.find(b => b.id === 'default') || prevBooks[0];
      const otherBooks = prevBooks.filter(b => b.id !== defaultBook.id);
      
      const exists = defaultBook.words.some(w => w.word === item.word);
      let updatedWords;
      
      if (exists) {
        updatedWords = defaultBook.words.filter(w => w.word !== item.word);
      } else {
        updatedWords = [...defaultBook.words, item];
      }

      const updatedDefaultBook = { ...defaultBook, words: updatedWords };
      
      return [updatedDefaultBook, ...otherBooks].sort((a,b) => a.createdAt - b.createdAt);
    });
  };

  const createBook = (name: string) => {
    const newBook: VocabularyBook = {
      id: Date.now().toString(),
      name,
      words: [],
      createdAt: Date.now()
    };
    setBooks(prev => [...prev, newBook]);
  };

  const deleteBook = (id: string) => {
    setBooks(prev => prev.filter(b => b.id !== id));
  };

  const isWordSaved = (word: string) => {
    const defaultBook = books.find(b => b.id === 'default');
    return defaultBook ? defaultBook.words.some(w => w.word.toLowerCase() === word.toLowerCase()) : false;
  };

  const addToHistory = (topic: string, vocab: VocabularyItem[], initialContent: GeneratedContent[] = []) => {
      const newItem = {
          id: Date.now().toString(),
          topic,
          timestamp: Date.now(),
          vocabList: vocab,
          savedContents: initialContent,
          isFavorite: false
      };
      setHistoryItems(prev => [newItem, ...prev]);
  };

  const updateHistoryWithContent = (content: GeneratedContent) => {
      setHistoryItems(prev => {
          if (prev.length === 0) return prev;
          const currentHistoryItem = prev[0]; 
          if (currentHistoryItem.topic !== currentTopic) return prev; 

          const updatedItem = {
              ...currentHistoryItem,
              savedContents: [...currentHistoryItem.savedContents, content]
          };
          return [updatedItem, ...prev.slice(1)];
      });
  };

  // Main Search Handler
  const handleSearch = async (topic: string) => {
    setCurrentTopic(topic);
    setErrorMsg('');
    
    if (mode === 'vocab') {
        try {
            setAppState(AppState.LOADING_VOCAB);
            // Pass textModel
            const vocab = await generateVocabulary(topic, difficultyLevel, textModel);
            setVocabList(vocab);
            setGeneratedContent(null);
            addToHistory(topic, vocab);
            setAppState(AppState.VOCAB_READY);
        } catch (err) {
            setAppState(AppState.ERROR);
            setErrorMsg('生成词汇失败，请重试或检查网络连接。');
        }
    } else {
        // Phrases Mode
        try {
            setAppState(AppState.LOADING_CONTENT);
            // Pass textModel
            const content = await generateCommonPhrases(topic, difficultyLevel, textModel);
            setGeneratedContent(content);
            
            const displayTopic = topic + " (常用语句)";
            setCurrentTopic(displayTopic);
            
            const tempHistoryItem = {
                id: Date.now().toString(),
                topic: displayTopic,
                timestamp: Date.now(),
                vocabList: [],
                savedContents: [content],
                isFavorite: false
            };
            setHistoryItems(prev => [tempHistoryItem, ...prev]);
            
            setVocabList([]); 
            setShowIntensiveReader(true);
            setAppState(AppState.FULL_READY);
        } catch (err) {
            setAppState(AppState.ERROR);
            setErrorMsg('生成常用语句失败，请重试。');
        }
    }
  };

  const handleGenerateContent = async (type: PracticeType) => {
    try {
      setAppState(AppState.LOADING_CONTENT);
      // Pass textModel
      const content = await generatePracticeContent(currentTopic, vocabList, type, difficultyLevel, textModel);
      setGeneratedContent(content);
      updateHistoryWithContent(content);
      setAppState(AppState.FULL_READY);
    } catch (err) {
      setAppState(AppState.VOCAB_READY);
      alert("内容生成失败，请重试。");
    }
  };

  const handleFileLoaded = (content: GeneratedContent) => {
     const topic = "文件学习: " + (content.title || "File Content");
     setCurrentTopic(topic);
     setVocabList([]); 
     setGeneratedContent(content);
     addToHistory(topic, [], [content]); 
     setAppState(AppState.FULL_READY);
  };

  const resetContent = () => {
    setGeneratedContent(null);
    setAppState(AppState.VOCAB_READY);
  };

  const goHome = () => {
    setAppState(AppState.IDLE);
    setVocabList([]);
    setCurrentTopic('');
    setGeneratedContent(null);
    setShowIntensiveReader(false);
    setShowFileModal(false);
  };

  const goToCollection = () => {
    setAppState(AppState.COLLECTION);
  };

  const goToHistory = () => {
      setAppState(AppState.HISTORY);
  };

  const restoreHistoryItem = (item: any, content?: GeneratedContent) => {
      setCurrentTopic(item.topic);
      setVocabList(item.vocabList);
      setGeneratedContent(content || null);
      setMode('vocab'); 
      setAppState(content ? AppState.FULL_READY : AppState.VOCAB_READY);
      if (content) setShowIntensiveReader(true);
  };

  const toggleHistoryFavorite = (id: string) => {
      setHistoryItems(prev => prev.map(item => 
          item.id === id ? { ...item, isFavorite: !item.isFavorite } : item
      ));
  };
  
  const getCurrentHistoryItem = () => {
      return historyItems.find(item => item.topic === currentTopic);
  };

  const toggleCurrentContentFavorite = () => {
      const item = getCurrentHistoryItem();
      if (item) {
          toggleHistoryFavorite(item.id);
      }
  };

  const deleteHistoryItem = (id: string) => {
      setHistoryItems(prev => prev.filter(item => item.id !== id));
  };

  const handleGlobalBack = () => {
    if (showFileModal) {
      setShowFileModal(false);
      return;
    }
    if (showIntensiveReader) {
      setShowIntensiveReader(false);
      if (mode === 'phrases') {
        goHome();
      }
      return;
    }
    if (appState === AppState.COLLECTION) {
      if (selectedBookId) {
        setSelectedBookId(null);
        return;
      }
      if (vocabList.length > 0 || generatedContent) {
        setAppState(AppState.FULL_READY);
      } else {
        setAppState(AppState.IDLE);
      }
      return;
    }
    if (appState === AppState.HISTORY) {
       if (vocabList.length > 0) {
          setAppState(AppState.VOCAB_READY);
       } else {
          setAppState(AppState.IDLE);
       }
       return;
    }
    
    if (appState === AppState.VOCAB_READY || appState === AppState.FULL_READY) {
      goHome();
      return;
    }
  };

  const totalSavedWords = books.reduce((acc, book) => acc + book.words.length, 0);
  const showBackButton = appState !== AppState.IDLE || showFileModal || showIntensiveReader;

  const showTopicSelector = (
    appState === AppState.IDLE || 
    appState === AppState.LOADING_VOCAB || 
    (appState === AppState.LOADING_CONTENT && (mode === 'phrases' || vocabList.length === 0)) ||
    (appState === AppState.VOCAB_READY && mode === 'phrases')
  ) && !showIntensiveReader;

  const showDashboard = (
    appState === AppState.VOCAB_READY || 
    appState === AppState.FULL_READY || 
    (appState === AppState.LOADING_CONTENT && mode === 'vocab' && vocabList.length > 0)
  ) && mode === 'vocab';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans">
      
      {/* Voice Selector Modal */}
      {showVoiceSelector && (
          <div className="fixed inset-0 z-[100] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in" onClick={() => setShowVoiceSelector(false)}>
              <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95" onClick={e => e.stopPropagation()}>
                  <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-indigo-50/50">
                      <h3 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                          <span className="text-2xl">🎙️</span>
                          AI 语音设置
                      </h3>
                      <button onClick={() => setShowVoiceSelector(false)} className="p-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100">
                          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
                      </button>
                  </div>
                  <div className="p-6 overflow-y-auto max-h-[70vh]">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {VOICE_PROFILES.map(profile => (
                              <button 
                                key={profile.id}
                                onClick={() => handleVoiceChange(profile)}
                                className={`flex items-center gap-4 p-4 rounded-xl border-2 transition-all ${
                                    voiceProfile.id === profile.id 
                                    ? 'border-indigo-500 bg-indigo-50 shadow-md ring-2 ring-indigo-200' 
                                    : 'border-slate-100 bg-white hover:border-indigo-300 hover:bg-slate-50'
                                }`}
                              >
                                  <div className={`w-12 h-12 rounded-full flex items-center justify-center text-xl shrink-0 ${profile.gender === 'female' ? 'bg-pink-100' : 'bg-blue-100'}`}>
                                      {profile.gender === 'female' ? '👩' : '👨'}
                                  </div>
                                  <div className="text-left flex-grow">
                                      <div className="font-bold text-slate-800 flex items-center gap-2">
                                          {profile.name}
                                          {voiceProfile.id === profile.id && <svg className="w-4 h-4 text-indigo-600" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>}
                                      </div>
                                      <div className="text-sm text-slate-500">{profile.description}</div>
                                  </div>
                              </button>
                          ))}
                      </div>
                  </div>
              </div>
          </div>
      )}

      {/* Global File Learning Modal */}
      {showFileModal && (
        <FileLearningModal 
          onClose={() => setShowFileModal(false)}
          onFileLoaded={handleFileLoaded}
          textModel={textModel} // Pass textModel
        />
      )}

      {/* Global Intensive Reader Overlay */}
      {showIntensiveReader && generatedContent && (
         <IntensiveReadingView 
            content={generatedContent}
            topic={currentTopic}
            onClose={() => {
                setShowIntensiveReader(false);
                if (mode === 'phrases') goHome();
            }}
            vocabList={vocabList}
            savedWords={books.find(b => b.id === 'default')?.words || []}
            onToggleSaveWord={toggleSaveWord}
            isFavorite={getCurrentHistoryItem()?.isFavorite || false}
            onToggleFavorite={toggleCurrentContentFavorite}
            voiceProfile={voiceProfile}
            textModel={textModel} // Pass textModel
         />
      )}

      {/* Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button 
              onClick={goHome} 
              className="font-bold text-xl tracking-tight flex items-center gap-2 group whitespace-nowrap"
            >
              <span className="bg-indigo-600 text-white w-8 h-8 rounded-lg flex items-center justify-center font-serif italic text-lg shadow-sm group-hover:bg-indigo-700 transition-colors">L</span>
              <span className="text-slate-800">Leo English</span>
            </button>

            {/* Global Back Button (Icon Only) */}
            {showBackButton && (
              <button 
                onClick={handleGlobalBack}
                className="w-10 h-10 flex items-center justify-center rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
                title="返回"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
              </button>
            )}
          </div>
          
          <div className="flex items-center gap-3 md:gap-4">
            
            {/* Voice Settings Trigger */}
            <button 
                onClick={() => setShowVoiceSelector(true)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 text-slate-600 hover:bg-indigo-50 hover:text-indigo-600 transition-colors text-sm font-bold border border-transparent hover:border-indigo-200"
                title="音色设置"
            >
                <span>{voiceProfile.gender === 'female' ? '👩' : '👨'}</span>
                <span className="hidden md:inline">{voiceProfile.name}</span>
                <svg className="w-4 h-4 opacity-50" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
            </button>

            <button
                onClick={goToHistory}
                className={`w-10 h-10 flex items-center justify-center rounded-full transition-all ${appState === AppState.HISTORY ? 'bg-indigo-50 text-indigo-600' : 'text-slate-400 hover:bg-slate-100'}`}
                title="历史记录"
            >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
            </button>

            <button 
              onClick={goToCollection}
              className={`flex items-center justify-center gap-1.5 px-3 md:px-4 py-2 rounded-full transition-all border ${
                appState === AppState.COLLECTION 
                ? 'bg-amber-50 border-amber-200 text-amber-700' 
                : 'bg-white border-slate-200 text-slate-600 hover:border-amber-300 hover:text-amber-600'
              }`}
            >
              <svg className={`w-5 h-5 ${appState === AppState.COLLECTION ? 'fill-amber-500' : 'fill-none'}`} stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
              </svg>
              <span className="font-semibold text-sm hidden md:inline">生词本 ({totalSavedWords})</span>
              <span className="font-semibold text-sm md:hidden">({totalSavedWords})</span>
            </button>
          </div>
        </div>
      </header>

      <main className="flex-grow flex flex-col">
        
        {/* State: IDLE / LOADING / SELECTOR */}
        {showTopicSelector && (
          <div className="flex-grow flex items-center justify-center bg-gradient-to-b from-white to-slate-50">
            <TopicSelector 
              onSearch={handleSearch} 
              isLoading={appState === AppState.LOADING_VOCAB || appState === AppState.LOADING_CONTENT}
              difficultyLevel={difficultyLevel}
              onDifficultyChange={setDifficultyLevel}
              textModel={textModel} // Pass model state
              onTextModelChange={setTextModel} // Pass model setter
              mode={mode}
              onModeChange={setMode}
              onFileClick={() => setShowFileModal(true)}
            />
          </div>
        )}

        {/* State: COLLECTION VIEW */}
        {appState === AppState.COLLECTION && (
          <div className="flex-grow bg-slate-50">
            <CollectionList 
              books={books} 
              onToggleSave={toggleSaveWord}
              onCreateBook={createBook}
              onDeleteBook={deleteBook}
              onClose={() => setAppState(AppState.IDLE)} 
              selectedBookId={selectedBookId}
              onSelectBook={setSelectedBookId}
              voiceProfile={voiceProfile}
            />
          </div>
        )}

        {/* State: HISTORY VIEW */}
        {appState === AppState.HISTORY && (
            <div className="flex-grow bg-slate-50">
                <HistoryList 
                    items={historyItems}
                    onRestore={restoreHistoryItem}
                    onToggleFavorite={toggleHistoryFavorite}
                    onDelete={deleteHistoryItem}
                    onClose={() => setAppState(AppState.IDLE)}
                />
            </div>
        )}

        {/* State: ERROR */}
        {appState === AppState.ERROR && (
          <div className="flex-grow flex flex-col items-center justify-center p-4">
            <div className="bg-red-50 text-red-700 p-8 rounded-2xl max-w-md text-center border border-red-200 shadow-sm">
              <svg className="w-16 h-16 mx-auto mb-4 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <h3 className="text-xl font-bold mb-2">出错了</h3>
              <p className="mb-6 text-red-600/80">{errorMsg}</p>
              <button 
                onClick={goHome}
                className="bg-red-600 text-white px-6 py-2.5 rounded-xl font-medium hover:bg-red-700 transition-colors shadow-sm hover:shadow"
              >
                重试
              </button>
            </div>
          </div>
        )}

        {/* State: DASHBOARD */}
        {showDashboard && (
          <div className="max-w-7xl mx-auto w-full px-4 py-6 h-[calc(100vh-64px)] relative">
            {vocabList.length > 0 ? (
              <div className="w-full h-full flex flex-col overflow-hidden">
                <div className="flex items-center justify-between mb-4 px-1">
                  <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                    <span className="bg-indigo-100 text-indigo-700 text-xs px-2 py-1 rounded-md font-extrabold uppercase tracking-wide">TOP 30</span>
                    核心词汇
                  </h2>
                  <span className="text-xs text-slate-400 font-medium">点击卡片查看详情</span>
                </div>
                
                <div className="flex-grow overflow-y-auto space-y-3 pb-32 scroll-smooth">
                  {vocabList.map((item, idx) => (
                    <VocabularyCard 
                      key={idx} 
                      item={item} 
                      isSaved={isWordSaved(item.word)}
                      onToggleSave={toggleSaveWord}
                      voiceProfile={voiceProfile}
                    />
                  ))}
                </div>
              </div>
            ) : (
               <div className="w-full h-full flex flex-col items-center justify-center text-slate-400 pb-32">
                  <svg className="w-16 h-16 mb-4 opacity-20" fill="currentColor" viewBox="0 0 24 24"><path d="M4 6a2 2 0 012-2h12a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2V6z" /></svg>
                  <p>当前为沉浸阅读模式</p>
                  <button onClick={() => setShowIntensiveReader(true)} className="mt-4 text-indigo-600 font-bold hover:underline">
                      返回阅读
                  </button>
               </div>
            )}

            <PracticeGenerator 
              onGenerate={handleGenerateContent}
              isLoading={appState === AppState.LOADING_CONTENT}
              content={generatedContent}
              reset={resetContent}
              currentTopic={currentTopic}
              vocabList={vocabList}
              savedWords={books.find(b => b.id === 'default')?.words || []}
              onToggleSaveWord={toggleSaveWord}
              onOpenReader={() => setShowIntensiveReader(true)}
            />
          </div>
        )}
      </main>
    </div>
  );
};

export default App;