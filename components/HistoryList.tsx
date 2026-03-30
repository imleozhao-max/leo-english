import React, { useState } from 'react';
import { HistoryItem, GeneratedContent } from '../types';

interface HistoryListProps {
  items: HistoryItem[];
  onRestore: (item: HistoryItem, content?: GeneratedContent) => void;
  onToggleFavorite: (id: string) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}

export const HistoryList: React.FC<HistoryListProps> = ({ 
  items, 
  onRestore, 
  onToggleFavorite, 
  onDelete, 
  onClose 
}) => {
  const [filter, setFilter] = useState<'all' | 'favorites'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredItems = items.filter(item => {
      const matchesFilter = filter === 'all' || item.isFavorite;
      const matchesSearch = item.topic.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesFilter && matchesSearch;
  });

  const formatDate = (ts: number) => {
    return new Date(ts).toLocaleString('zh-CN', {
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="max-w-7xl mx-auto w-full px-4 py-8">
      {/* Header - Back Button Removed */}
      <div className="flex flex-col gap-6 mb-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                <svg className="w-7 h-7 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                学习历史 (History)
            </h2>
        </div>

        {/* Filters & Search */}
        <div className="flex flex-col md:flex-row gap-4">
            <div className="relative flex-grow max-w-md">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
                </span>
                <input 
                    type="text" 
                    placeholder="搜索历史主题..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                />
            </div>
            
            <div className="flex bg-slate-100 p-1 rounded-lg self-start">
                <button 
                    onClick={() => setFilter('all')}
                    className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${filter === 'all' ? 'bg-white shadow text-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}
                >
                    全部
                </button>
                <button 
                    onClick={() => setFilter('favorites')}
                    className={`px-4 py-1.5 text-sm font-medium rounded-md transition-all ${filter === 'favorites' ? 'bg-white shadow text-amber-500' : 'text-slate-500 hover:text-slate-700'}`}
                >
                    兴趣收藏
                </button>
            </div>
        </div>
      </div>

      {/* Grid */}
      {filteredItems.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-slate-300">
          <div className="inline-block p-4 bg-slate-50 rounded-full mb-4">
             <svg className="w-12 h-12 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
          </div>
          <h3 className="text-xl font-medium text-slate-700 mb-2">
            {searchQuery ? '未找到相关记录' : (filter === 'favorites' ? '还没有收藏的记录' : '暂无学习记录')}
          </h3>
          <p className="text-slate-500">
             {searchQuery ? '换个关键词试试？' : (filter === 'favorites' ? '在历史记录中点击星号即可收藏。' : '快去开始你的第一次学习吧！')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item) => {
             return (
                <div key={item.id} className="bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-md transition-all overflow-hidden flex flex-col group">
                    <div className="p-5 border-b border-slate-100 flex items-start justify-between bg-gradient-to-r from-white to-slate-50">
                        <div>
                            <h3 className="text-lg font-bold text-slate-800 line-clamp-1" title={item.topic}>{item.topic}</h3>
                            <div className="text-xs text-slate-400 mt-1 flex items-center gap-2">
                                <span>{formatDate(item.timestamp)}</span>
                                <span className="w-1 h-1 rounded-full bg-slate-300"></span>
                                <span>{item.vocabList.length} 词</span>
                            </div>
                        </div>
                        <button 
                            onClick={() => onToggleFavorite(item.id)}
                            className={`p-1.5 rounded-full transition-colors ${item.isFavorite ? 'text-amber-400 bg-amber-50' : 'text-slate-300 hover:bg-slate-100'}`}
                        >
                            <svg className="w-5 h-5" fill={item.isFavorite ? "currentColor" : "none"} stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                            </svg>
                        </button>
                    </div>
                    
                    <div className="p-5 flex-grow">
                         <div className="space-y-4">
                            <div>
                                <div className="flex items-center justify-between text-sm mb-2">
                                    <span className="text-slate-500 font-medium">包含单词</span>
                                </div>
                                <div className="text-sm text-slate-600 leading-relaxed bg-slate-50 p-2 rounded border border-slate-100 line-clamp-2 min-h-[3.5rem]">
                                    {item.vocabList.length > 0 
                                      ? (item.vocabList.slice(0, 8).map(v => v.word).join(', ') + (item.vocabList.length > 8 ? '...' : '')) 
                                      : <span className="text-slate-400 italic">无单词记录</span>
                                    }
                                </div>
                            </div>
                            
                            <div className="space-y-2">
                                {item.vocabList.length > 0 && (
                                    <button 
                                        onClick={() => onRestore(item)}
                                        className="w-full text-left px-3 py-2 rounded-lg bg-indigo-50 text-indigo-700 text-sm font-semibold hover:bg-indigo-100 transition-colors flex items-center justify-between"
                                    >
                                        <span>复习所有单词</span>
                                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" /></svg>
                                    </button>
                                )}
                                
                                {item.savedContents && item.savedContents.map((content, idx) => (
                                    <button 
                                        key={idx}
                                        onClick={() => onRestore(item, content)}
                                        className="w-full text-left px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 text-sm font-medium hover:border-indigo-300 hover:text-indigo-600 transition-colors flex items-center justify-between group/btn"
                                    >
                                        <span className="flex items-center gap-2 truncate">
                                             <span className={content.type === 'dialogue' ? "text-pink-500" : "text-indigo-500"}>
                                                {content.type === 'dialogue' ? '💬' : '📖'}
                                             </span>
                                            <span className="truncate group-hover/btn:text-indigo-600">{content.title || (content.type === 'dialogue' ? '常用对话' : '阅读文章')}</span>
                                        </span>
                                        <svg className="w-4 h-4 text-slate-300 group-hover/btn:text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" /></svg>
                                    </button>
                                ))}

                                {item.vocabList.length === 0 && (!item.savedContents || item.savedContents.length === 0) && (
                                    <div className="text-center text-xs text-red-300 py-2">
                                        内容数据缺失
                                    </div>
                                )}
                            </div>
                         </div>
                    </div>
                    
                    <div className="px-5 py-3 bg-slate-50 border-t border-slate-100 flex justify-end">
                        <button 
                            onClick={() => onDelete(item.id)}
                            className="text-xs text-red-400 hover:text-red-600 font-medium px-2 py-1 rounded hover:bg-red-50 transition-colors flex items-center gap-1"
                        >
                            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                            删除
                        </button>
                    </div>
                </div>
             );
          })}
        </div>
      )}
    </div>
  );
};