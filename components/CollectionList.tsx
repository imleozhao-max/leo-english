import React, { useState } from 'react';
import { VocabularyItem, VocabularyBook, VoiceProfile } from '../types';
import { VocabularyCard } from './VocabularyCard';

interface CollectionListProps {
  books: VocabularyBook[];
  onToggleSave: (item: VocabularyItem) => void;
  onClose: () => void;
  onCreateBook: (name: string) => void;
  onDeleteBook: (id: string) => void;
  selectedBookId: string | null;
  onSelectBook: (id: string | null) => void;
  voiceProfile?: VoiceProfile; // Added
}

export const CollectionList: React.FC<CollectionListProps> = ({ 
  books, 
  onToggleSave, 
  onClose,
  onCreateBook,
  onDeleteBook,
  selectedBookId,
  onSelectBook,
  voiceProfile
}) => {
  const [isCreating, setIsCreating] = useState(false);
  const [newBookName, setNewBookName] = useState('');

  const activeBook = selectedBookId ? books.find(b => b.id === selectedBookId) : null;

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newBookName.trim()) {
      onCreateBook(newBookName.trim());
      setNewBookName('');
      setIsCreating(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto w-full px-4 py-8">
      {/* Header - Buttons Removed */}
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
            <svg className="w-7 h-7 text-amber-400" fill="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
            </svg>
            我的生词本 (My Collection)
        </h2>
      </div>

      {/* Book List View */}
      {!selectedBookId && (
        <>
          {/* Create Book Form */}
          <div className="mb-8">
             {isCreating ? (
                <form onSubmit={handleCreateSubmit} className="flex gap-2 items-center max-w-md animate-in fade-in">
                   <input 
                      type="text" 
                      autoFocus
                      placeholder="输入生词本名称..."
                      value={newBookName}
                      onChange={e => setNewBookName(e.target.value)}
                      className="flex-grow px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-amber-400 outline-none"
                   />
                   <button type="submit" className="bg-amber-500 text-white px-4 py-2 rounded-lg font-bold hover:bg-amber-600">确定</button>
                   <button type="button" onClick={() => setIsCreating(false)} className="text-slate-500 hover:text-slate-700 px-2">取消</button>
                </form>
             ) : (
                <button 
                   onClick={() => setIsCreating(true)}
                   className="flex items-center gap-2 text-indigo-600 font-bold bg-indigo-50 px-4 py-3 rounded-xl hover:bg-indigo-100 transition-colors border border-indigo-100"
                >
                   <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" /></svg>
                   新建生词本
                </button>
             )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
             {books.map((book) => (
               <div 
                 key={book.id}
                 onClick={() => onSelectBook(book.id)}
                 className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-md hover:border-amber-300 cursor-pointer transition-all group relative"
               >
                  <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                      {book.id !== 'default' && (
                        <button 
                          onClick={(e) => { e.stopPropagation(); onDeleteBook(book.id); }}
                          className="text-slate-400 hover:text-red-500 p-1"
                          title="删除生词本"
                        >
                           <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                        </button>
                      )}
                  </div>
                  <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center mb-4 text-amber-500">
                      <svg className="w-7 h-7" fill="currentColor" viewBox="0 0 24 24"><path d="M4 6a2 2 0 012-2h12a2 2 0 012 2v12a2 2 0 01-2 2H6a2 2 0 01-2-2V6z" opacity="0.3" /><path fillRule="evenodd" d="M12 4a1 1 0 011 1v1.586l2.293-2.293a1 1 0 011.414 1.414L13.414 9H16a1 1 0 110 2h-4a1 1 0 01-1-1V6a1 1 0 011-1z" clipRule="evenodd" /></svg>
                  </div>
                  <h3 className="font-bold text-lg text-slate-800 mb-1">{book.name}</h3>
                  <p className="text-slate-500 text-sm">{book.words.length} 个单词</p>
               </div>
             ))}
          </div>
        </>
      )}

      {/* Single Book Details View */}
      {activeBook && (
        <div className="animate-in slide-in-from-right-10 duration-200">
           <div className="mb-6 flex items-baseline gap-3">
              <h3 className="text-xl font-bold text-slate-700">{activeBook.name}</h3>
              <span className="text-sm text-slate-400">({activeBook.words.length})</span>
           </div>

           {activeBook.words.length === 0 ? (
            <div className="text-center py-20 bg-white rounded-3xl border border-dashed border-slate-300">
               <div className="inline-block p-4 bg-slate-50 rounded-full mb-4">
                  <svg className="w-12 h-12 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
               </div>
               <p className="text-slate-500">这个生词本还是空的，快去学习添加吧！</p>
            </div>
           ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {activeBook.words.map((item, idx) => (
                <VocabularyCard 
                  key={`${item.word}-${idx}`} 
                  item={item} 
                  isSaved={true} 
                  onToggleSave={onToggleSave}
                  voiceProfile={voiceProfile} 
                />
              ))}
            </div>
           )}
        </div>
      )}
    </div>
  );
};
