import React, { useState, useEffect } from 'react';
import { GeneratedContent } from '../types';
import { analyzeDocumentContent } from '../services/geminiService';
import * as pdfjsLib from 'pdfjs-dist';

// Set worker source for PDF.js
pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://esm.sh/pdfjs-dist@4.0.379/build/pdf.worker.min.mjs';

interface FileLearningModalProps {
  onClose: () => void;
  onFileLoaded: (content: GeneratedContent) => void;
  textModel: string; // Added prop
}

export const FileLearningModal: React.FC<FileLearningModalProps> = ({ onClose, onFileLoaded, textModel }) => {
  const [pastedText, setPastedText] = useState('');
  const [isFileLoading, setIsFileLoading] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsFileLoading(true);

    try {
        if (file.type === 'application/pdf') {
            const arrayBuffer = await file.arrayBuffer();
            const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
            let fullText = '';
            
            // Increased to 50 pages to support larger files
            const maxPages = Math.min(pdf.numPages, 50);
            
            for (let i = 1; i <= maxPages; i++) {
                const page = await pdf.getPage(i);
                const textContent = await page.getTextContent();
                const pageText = textContent.items.map((item: any) => item.str).join(' ');
                fullText += pageText + '\n';
            }
            
            if (fullText.trim()) {
                await processContent(fullText);
            } else {
                alert("无法从该 PDF 提取文字，可能是扫描件或图片 PDF。");
                setIsFileLoading(false);
            }
        } else {
            // Text based files
            const reader = new FileReader();
            reader.onload = async (event) => {
                const text = event.target?.result as string;
                if (text) {
                    await processContent(text);
                }
            };
            reader.readAsText(file);
        }
    } catch (err) {
        console.error("File read error", err);
        alert("文件读取失败，请重试。");
        setIsFileLoading(false);
    }
  };

  const processContent = async (text: string) => {
    // Only set loading if not already set (re-entry safety)
    if (!isFileLoading) setIsFileLoading(true);
    
    try {
      // Pass textModel to service
      const analyzedContent = await analyzeDocumentContent(text, textModel);
      onFileLoaded(analyzedContent);
      onClose();
    } catch (error) {
      alert("内容解析失败，请确保文件包含可读文本。");
    } finally {
      setIsFileLoading(false);
      setPastedText('');
    }
  };

  const handlePasteSubmit = () => {
    if (!pastedText.trim()) return;
    processContent(pastedText);
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in-95 relative">
        {/* Added Close Button */}
        <button 
           onClick={onClose}
           className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 p-2 rounded-full hover:bg-slate-100 transition-colors z-10"
        >
           <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" /></svg>
        </button>

        <div className="px-6 py-5 border-b border-slate-100 flex justify-center items-center bg-slate-50">
           <h3 className="text-xl font-bold text-slate-800">文件学习 (File Learning)</h3>
        </div>
        
        <div className="p-6">
          {isFileLoading ? (
             <div className="flex flex-col items-center justify-center py-12">
                <div className="w-12 h-12 border-4 border-indigo-200 border-t-indigo-600 rounded-full animate-spin mb-4"></div>
                <p className="text-slate-600 font-medium">AI 正在深度解析文档内容...</p>
                <p className="text-slate-400 text-xs mt-2">大型文档可能需要 30-60 秒</p>
             </div>
          ) : (
            <div className="space-y-6">
              <div className="border-2 border-dashed border-slate-300 rounded-xl p-6 text-center hover:border-indigo-400 hover:bg-indigo-50 transition-colors relative">
                  <input 
                    type="file" 
                    className="absolute inset-0 opacity-0 cursor-pointer w-full h-full"
                    accept=".txt,.md,.json,.csv,.pdf"
                    onChange={handleFileUpload}
                  />
                  <svg className="w-10 h-10 text-indigo-400 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>
                  <p className="text-sm font-bold text-slate-700">点击上传文件 (.pdf, .txt, .md)</p>
                  <p className="text-xs text-slate-400 mt-1">支持 50+ 页文档深度解析</p>
              </div>

              <div className="flex items-center gap-3">
                 <div className="h-px bg-slate-200 flex-grow"></div>
                 <span className="text-xs text-slate-400 uppercase font-bold">或者 (OR)</span>
                 <div className="h-px bg-slate-200 flex-grow"></div>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700 mb-2">直接粘贴内容:</label>
                <textarea 
                   className="w-full h-32 border border-slate-200 rounded-lg p-3 text-sm focus:ring-2 focus:ring-indigo-200 focus:border-indigo-400 outline-none resize-none"
                   placeholder="在此处粘贴 Word, PPT, 或网页中的英语文章内容..."
                   value={pastedText}
                   onChange={(e) => setPastedText(e.target.value)}
                ></textarea>
              </div>
              
              <button 
                onClick={handlePasteSubmit}
                disabled={!pastedText.trim()}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-xl shadow-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                开始解析
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};