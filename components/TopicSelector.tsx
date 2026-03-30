import React, { useState } from 'react';
import { PRESET_TOPICS, DifficultyLevel } from '../types';

interface TopicSelectorProps {
  onSearch: (topic: string) => void;
  isLoading: boolean;
  difficultyLevel: DifficultyLevel;
  onDifficultyChange: (level: DifficultyLevel) => void;
  textModel: string;
  onTextModelChange: (model: string) => void;
  mode: 'vocab' | 'phrases';
  onModeChange: (mode: 'vocab' | 'phrases') => void;
  onFileClick: () => void;
}

export const TopicSelector: React.FC<TopicSelectorProps> = ({ 
  onSearch, 
  isLoading, 
  difficultyLevel,
  onDifficultyChange,
  textModel,
  onTextModelChange,
  mode,
  onModeChange,
  onFileClick
}) => {
  const [inputValue, setInputValue] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputValue.trim()) {
      onSearch(inputValue.trim());
    }
  };

  const getIconForCategory = (category: string) => {
    switch(category) {
      case "最常见": return "🔥";
      case "日常高频": return "🌟";
      case "职场商务": return "💼";
      case "全球旅游": return "✈️";
      case "恋爱交友": return "❤️";
      case "兴趣爱好": return "🎨";
      case "户外出行": return "⛺";
      case "科技前沿": return "🤖";
      default: return "📌";
    }
  };

  return (
    <div className="w-full max-w-4xl mx-auto px-4 py-8">
      <div className="text-center mb-10">
        <h1 className="text-5xl font-extrabold text-slate-800 mb-4 tracking-tight">
          Leo <span className="text-indigo-600">English</span>
        </h1>
        <p className="text-slate-500 text-lg md:text-xl leading-relaxed font-medium">
          <span className="block md:inline">AI英语学习助手</span>
          <span className="hidden md:inline mx-1"> </span>
          <span className="block md:inline mt-1 md:mt-0">
             根据成人英语学习习惯开发。
          </span>
        </p>
      </div>

      {/* Settings Row */}
      <div className="flex flex-wrap justify-center mb-8 gap-4">
        
        {/* Difficulty Selector */}
        <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-full shadow-sm border border-slate-200">
           <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">难度:</span>
           <select 
              value={difficultyLevel}
              onChange={(e) => onDifficultyChange(e.target.value as DifficultyLevel)}
              className="text-sm font-bold text-amber-600 bg-transparent border-none outline-none focus:ring-0 cursor-pointer"
              disabled={isLoading}
           >
             <option value="beginner">🟢 初级 (Simple)</option>
             <option value="intermediate">🔵 普通 (Daily)</option>
             <option value="advanced">🟣 高级 (Elegant)</option>
           </select>
        </div>

        {/* AI Model Selector */}
        <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-full shadow-sm border border-slate-200">
           <span className="text-sm font-bold text-slate-500 uppercase tracking-wider">AI模型:</span>
           <select 
              value={textModel}
              onChange={(e) => onTextModelChange(e.target.value)}
              className="text-sm font-bold text-indigo-600 bg-transparent border-none outline-none focus:ring-0 cursor-pointer"
              disabled={isLoading}
           >
             <option value="gemini-3-pro-preview">🧠 Gemini 3.0 Pro (最强)</option>
             <option value="gemini-2.5-flash">⚡ Gemini 2.5 Flash (极速)</option>
             <option value="gemini-2.0-flash">🐢 Gemini 2.0 Flash (稳定)</option>
           </select>
        </div>
      </div>

      {/* Mode Switcher Tabs */}
      <div className="flex justify-center mb-8">
        <div className="bg-slate-100 p-1 rounded-xl flex gap-1">
          <button
            onClick={() => onModeChange('vocab')}
            className={`px-6 py-2 rounded-lg font-bold text-sm transition-all ${
              mode === 'vocab' 
                ? 'bg-white text-indigo-600 shadow-sm' 
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            📚 核心词汇
          </button>
          <button
            onClick={onFileClick}
            className={`px-6 py-2 rounded-lg font-bold text-sm transition-all text-slate-500 hover:text-slate-700 hover:bg-white/50`}
          >
            📂 文件学习
          </button>
          <button
            onClick={() => onModeChange('phrases')}
            className={`px-6 py-2 rounded-lg font-bold text-sm transition-all ${
              mode === 'phrases' 
                ? 'bg-white text-pink-600 shadow-sm' 
                : 'text-slate-500 hover:text-slate-700'
            }`}
          >
            💬 常用语句
          </button>
        </div>
      </div>

      {/* Search Bar */}
      <form onSubmit={handleSubmit} className="relative mb-12 max-w-2xl mx-auto w-full">
        <div className={`flex w-full shadow-lg rounded-full overflow-hidden border border-slate-200 bg-white hover:shadow-xl transition-shadow duration-300 focus-within:ring-2 ${mode === 'phrases' ? 'focus-within:ring-pink-100' : 'focus-within:ring-indigo-100'}`}>
          
          <input
            type="text"
            className="flex-grow min-w-0 px-4 md:px-6 py-4 text-base md:text-lg text-slate-900 bg-transparent outline-none placeholder:text-slate-400"
            placeholder={mode === 'vocab' ? "例如：跨境电商、独自旅行..." : "例如：商务谈判、餐厅点餐、面试..."}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={isLoading || !inputValue.trim()}
            className={`flex-shrink-0 ${mode === 'phrases' ? 'bg-pink-500 hover:bg-pink-600' : 'bg-indigo-600 hover:bg-indigo-700'} text-white font-semibold px-4 md:px-8 py-3 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center`}
          >
            {isLoading ? (
              <div className="flex items-center gap-2">
                <svg className="animate-spin h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                <span className="hidden md:inline">{mode === 'vocab' ? '生成中' : '搜索中'}</span>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                 <svg className={`w-5 h-5 ${mode === 'vocab' ? 'hidden' : 'block md:hidden'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
                 <span className={`${mode === 'vocab' ? 'block' : 'hidden md:block'} whitespace-nowrap`}>{mode === 'vocab' ? '开始学习' : '搜索语句'}</span>
              </div>
            )}
          </button>
        </div>
      </form>

      {/* Preset Tags Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {Object.entries(PRESET_TOPICS).map(([category, topics]) => (
          <div key={category} className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-800 uppercase tracking-wider mb-4 border-b border-slate-100 pb-2">
              <span className="text-xl">{getIconForCategory(category)}</span>
              {category}
            </h3>
            <div className="flex flex-wrap gap-2">
              {topics.map((topic) => (
                <button
                  key={topic}
                  onClick={() => onSearch(topic)}
                  disabled={isLoading}
                  className="bg-slate-50 border border-slate-200 text-slate-600 hover:border-indigo-300 hover:text-indigo-600 hover:bg-indigo-50 px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200"
                >
                  {topic}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};