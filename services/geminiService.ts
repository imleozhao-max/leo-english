import { GoogleGenAI, Type, Schema, Modality } from "@google/genai";
import { VocabularyItem, GeneratedContent, PracticeType, DifficultyLevel, GrammarExplanation, SentenceAnalysis } from "../types";

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// System instruction for text generation
const SYSTEM_INSTRUCTION_TEXT = 'You are an expert English teacher for Chinese students.';

const getLevelInstruction = (level: DifficultyLevel) => {
    switch (level) {
        case 'beginner':
            return `
            STRICT LEVEL REQUIREMENT: **BEGINNER / ELEMENTARY (初级)**
            1. VOCABULARY: Use ONLY simple, foundational words (CEFR A1-A2). Avoid idiomatic or complex expressions.
            2. GRAMMAR: Use very basic grammar structures (simple tenses, basic sentence patterns).
            3. SENTENCES: Keep sentences short, direct, and very easy to understand.
            `;
        case 'advanced':
            return `
            STRICT LEVEL REQUIREMENT: **ADVANCED / PROFICIENCY (高级)**
            1. VOCABULARY: Use sophisticated, academic, or literary vocabulary (CEFR C1-C2). Use precise and nuanced words.
            2. GRAMMAR: Use complex, varied, and advanced grammar structures.
            3. SENTENCES: Create elegant, beautifully constructed, and expressive sentences. Showcase mastery of the language.
            `;
        case 'intermediate':
        default:
            return `
            STRICT LEVEL REQUIREMENT: **INTERMEDIATE / DAILY CONVERSATIONAL (普通/中级)**
            1. VOCABULARY: Use natural, practical, daily spoken English vocabulary (CEFR B1-B2). This is what people actually say in US/UK.
            2. GRAMMAR: Use standard, natural grammar found in everyday conversations.
            3. SENTENCES: Natural flow, standard length, focus on communication.
            `;
    }
};

const vocabSchema: Schema = {
  type: Type.ARRAY,
  items: {
    type: Type.OBJECT,
    properties: {
      word: { type: Type.STRING },
      ipa: { type: Type.STRING },
      phonetic: { type: Type.STRING },
      partOfSpeech: { type: Type.STRING },
      definition: { type: Type.STRING, description: "Chinese translation. Include MULTIPLE meanings/POS if applicable (e.g. n. xxx; v. xxx)." },
      etymology: { type: Type.STRING },
      memoryHook: { type: Type.STRING, description: "A creative memory aid in Chinese." },
      exampleSentences: { 
        type: Type.ARRAY, 
        items: { 
          type: Type.OBJECT,
          properties: {
            english: { type: Type.STRING },
            chinese: { type: Type.STRING }
          },
          required: ["english", "chinese"]
        },
        description: "Exactly 3 representative example sentences." 
      },
      derivatives: { 
        type: Type.ARRAY, 
        items: { 
          type: Type.OBJECT,
          properties: {
            word: { type: Type.STRING, description: "Single word only (no phrases)." },
            partOfSpeech: { type: Type.STRING },
            definition: { type: Type.STRING },
            ipa: { type: Type.STRING },
            examples: {
                type: Type.ARRAY,
                items: {
                    type: Type.OBJECT,
                    properties: {
                        english: { type: Type.STRING },
                        chinese: { type: Type.STRING }
                    },
                    required: ["english", "chinese"]
                },
                description: "3 example sentences."
            }
          },
          required: ["word", "partOfSpeech", "definition", "ipa", "examples"]
        },
        description: "List 3-5 related derivatives/forms. Maximize quantity."
      }
    },
    required: ["word", "ipa", "phonetic", "partOfSpeech", "definition", "etymology", "memoryHook", "exampleSentences", "derivatives"],
  },
};

export const generateVocabulary = async (topic: string, level: DifficultyLevel = 'intermediate', model: string = 'gemini-3-pro-preview'): Promise<VocabularyItem[]> => {
  try {
    const levelInstruction = getLevelInstruction(level);
    
    // Decreased to 2 batches of 10 words = 20 words total (to accomodate more examples)
    const generateBatch = async (batchFocus: string) => {
        const prompt = `
          Topic: "${topic}".
          Generate **10** highly relevant English vocabulary words specific to this topic.
          Batch Focus: ${batchFocus}
          
          ${levelInstruction}
          
          For each word, provide:
          1. IPA pronunciation.
          2. Chinese Transliteration.
          3. Part of speech.
          4. Definition: **Comprehensive Chinese Translation**. IMPORTANT: If the word has multiple common parts of speech (e.g., noun and verb), list them all (e.g., "n. 桌子; v. 将...搁置").
          5. Etymology (Very Brief).
          6. Memory Hook: **MUST BE CHINESE** (中文记忆法).
          7. **Three (3)** excellent Example Sentences (En+Zh).
          8. Derivatives: **3 to 5** items. For EACH derivative, provide **3** example sentences.
          
          Output JSON only.
        `;

        return ai.models.generateContent({
          model: model,
          contents: prompt,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION_TEXT,
            responseMimeType: "application/json",
            responseSchema: vocabSchema,
            temperature: 0.7,
          },
        });
    };

    const [res1, res2] = await Promise.all([
        generateBatch("Core, fundamental, and most frequent words for this topic."),
        generateBatch("Extension, scenario-specific, or descriptive words. Do NOT repeat core words.")
    ]);

    let words: VocabularyItem[] = [];
    if (res1.text) words = [...words, ...JSON.parse(res1.text)];
    if (res2.text) words = [...words, ...JSON.parse(res2.text)];

    // Deduplicate and limit to 20
    const seen = new Set();
    return words.filter(w => {
        const lower = w.word.toLowerCase();
        if (seen.has(lower)) return false;
        seen.add(lower);
        return true;
    }).slice(0, 20);

  } catch (error) {
    console.error("Vocabulary generation error:", error);
    throw error;
  }
};

const contentSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    sentences: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          english: { type: Type.STRING },
          chinese: { type: Type.STRING },
          words: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                text: { type: Type.STRING },
                translation: { type: Type.STRING },
                partOfSpeech: { type: Type.STRING },
                grammarTag: { type: Type.STRING, description: "Grammatical role in CHINESE (e.g., 主语, 谓语, 宾语, 定语, 状语)" },
                ipa: { type: Type.STRING, description: "IPA pronunciation for this specific word context" }
              },
              required: ["text", "translation", "partOfSpeech", "grammarTag", "ipa"]
            }
          }
        },
        required: ["english", "chinese", "words"]
      }
    }
  },
  required: ["title", "sentences"]
};

export const generatePracticeContent = async (
  topic: string,
  words: VocabularyItem[],
  type: PracticeType,
  level: DifficultyLevel = 'intermediate',
  model: string = 'gemini-3-pro-preview'
): Promise<GeneratedContent> => {
  try {
    const levelInstruction = getLevelInstruction(level);
    const wordListString = words.slice(0, 20).map(w => w.word).join(", "); 
    
    const prompt = `
      Topic: "${topic}".
      Target Vocabulary: [${wordListString}].
      
      Task: Create a ${type === 'article' ? 'short story (about 12-15 sentences)' : 'role-play dialogue (about 12-15 lines)'}.
      
      ${levelInstruction}
      
      REQUIREMENTS:
      1. Use target vocabulary naturally.
      2. Return a structured JSON where the content is broken down sentence by sentence.
      3. For EACH sentence, provide:
         - The full English text.
         - The full Chinese translation.
         - A word-by-word analysis.
    `;

    const response = await ai.models.generateContent({
      model: model,
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION_TEXT,
        responseMimeType: "application/json",
        responseSchema: contentSchema,
      },
    });

    if (response.text) {
      const data = JSON.parse(response.text);
      return {
        type,
        title: data.title,
        sentences: data.sentences
      };
    }
    throw new Error("No content generated");
  } catch (error) {
    console.error("Content generation error:", error);
    throw error;
  }
};

export const analyzeDocumentContent = async (text: string, model: string = 'gemini-3-pro-preview'): Promise<GeneratedContent> => {
  try {
    // Increased chunk size to reduce sentence fragmentation
    // 2500 chars is roughly 500-800 words, which fits well within the 8k output token limit for analysis
    const CHUNK_SIZE = 2500; 
    const MAX_CHUNKS = 50; // Increased limit
    
    const chunks: string[] = [];
    let remaining = text.trim(); 
    
    for (let i = 0; i < MAX_CHUNKS; i++) {
        if (remaining.length === 0) break;
        
        let end = Math.min(remaining.length, CHUNK_SIZE);
        
        // Smarter splitting logic
        if (remaining.length > CHUNK_SIZE) {
            // Try to find ANY strong sentence terminator in the valid range
            const p1 = remaining.lastIndexOf('.', end);
            const p2 = remaining.lastIndexOf('?', end);
            const p3 = remaining.lastIndexOf('!', end);
            const p4 = remaining.lastIndexOf('\n', end);
            // Chinese punctuation support
            const p5 = remaining.lastIndexOf('。', end);
            const p6 = remaining.lastIndexOf('！', end);
            const p7 = remaining.lastIndexOf('？', end);
            
            const breakPoint = Math.max(p1, p2, p3, p4, p5, p6, p7);
            
            // If we found a valid breakpoint (even if it's early in the chunk), use it
            // This prevents cutting a sentence in half at index 2500 if the last period was at index 2000
            if (breakPoint > 0) { 
                end = breakPoint + 1;
            }
            // If no punctuation found at all in 2500 chars (unlikely), we fall back to hard cut at 2500
        }
        
        chunks.push(remaining.substring(0, end));
        remaining = remaining.substring(end).trim();
    }

    const processChunk = async (chunkText: string, index: number) => {
        const prompt = `
          Task: Analyze the following text segment (Part ${index + 1}).
          
          [TEXT START]
          ${chunkText}
          [TEXT END]
          
          Requirements:
          1. Break down the text into meaningful sentences. 
          2. Provide a suitable Title for this content (Only for Part 1, otherwise ignore).
          3. For EACH sentence, provide:
             - The full English text.
             - The full Chinese translation.
             - A word-by-word analysis.
          
          Return structured JSON.
        `;

        let retries = 3;
        let delay = 1000;
        
        while (retries > 0) {
            try {
                const response = await ai.models.generateContent({
                  model: model,
                  contents: prompt,
                  config: {
                    systemInstruction: SYSTEM_INSTRUCTION_TEXT,
                    responseMimeType: "application/json",
                    responseSchema: contentSchema,
                  },
                });
                return response.text ? JSON.parse(response.text) : null;
            } catch (e) {
                console.warn(`Chunk ${index} failed, retries left: ${retries - 1}`, e);
                retries--;
                if (retries === 0) return null;
                await new Promise(r => setTimeout(r, delay)); 
                delay *= 2; 
            }
        }
    };

    const CONCURRENCY_LIMIT = 3;
    const results: any[] = [];
    
    for (let i = 0; i < chunks.length; i += CONCURRENCY_LIMIT) {
        const batch = chunks.slice(i, i + CONCURRENCY_LIMIT);
        const batchPromises = batch.map((chunk, batchIdx) => 
            processChunk(chunk, i + batchIdx)
        );
        const batchResults = await Promise.all(batchPromises);
        results.push(...batchResults);
    }
    
    const validResults = results.filter(r => r !== null);
    if (validResults.length === 0) throw new Error("Failed to analyze content");

    const mergedSentences = validResults.flatMap(r => r.sentences);
    const mainTitle = validResults[0].title || "Imported Content";

    return {
      type: 'article',
      title: mainTitle,
      sentences: mergedSentences
    };

  } catch (error) {
    console.error("Document analysis error:", error);
    throw error;
  }
};

const getRecentSentencesContext = (topic: string): string => {
  if (typeof window === 'undefined') return "";
  try {
    const stored = localStorage.getItem('leoEnglish_history');
    if (!stored) return "";
    const history: any[] = JSON.parse(stored);
    
    const now = Date.now();
    const oneHour = 60 * 60 * 1000;
    
    const recentSentences = history
      .filter(item => 
        item.topic && 
        item.topic.trim().toLowerCase() === topic.trim().toLowerCase() && 
        (now - item.timestamp) < oneHour
      )
      .flatMap(item => 
        item.savedContents?.flatMap((c: any) => c.sentences?.map((s: any) => s.english)) || []
      );

    if (recentSentences.length === 0) return "";
    
    const distinct = Array.from(new Set(recentSentences)).slice(-40);
    if (distinct.length === 0) return "";

    return `\nIMPORTANT CONSTRAINT - AVOID DUPLICATION: The user has already learned the following sentences in the last hour. You MUST generate DIFFERENT content. Do NOT repeat these:\n[${distinct.join('; ')}]`;
  } catch (e) {
    return "";
  }
};

export const generateCommonPhrases = async (topic: string, level: DifficultyLevel = 'intermediate', model: string = 'gemini-3-pro-preview'): Promise<GeneratedContent> => {
  try {
    const levelInstruction = getLevelInstruction(level);
    const historyContext = getRecentSentencesContext(topic);
    
    const generateBatch = async (batchDesc: string) => {
        const prompt = `
          Topic: "${topic}".
          Task: Generate a list of high-frequency conversation sentences (or Q&A pairs) related to this topic.
          Batch Focus: ${batchDesc}.
          Format: "One Question, One Answer" (一问一答) pairs.
          Quantity: Generate exactly **9 pairs** (18 sentences).
          
          ${levelInstruction}
          ${historyContext}
          
          REQUIREMENTS:
          1. Strictly follow the Q&A format.
          2. Return a structured JSON compatible with the schema, breaking down sentence by sentence.
          3. For EACH sentence, provide:
             - The full English text.
             - The full Chinese translation.
             - A word-by-word analysis.
          
          Generate exactly 9 pairs.
        `;
        
        return ai.models.generateContent({
          model: model,
          contents: prompt,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION_TEXT,
            responseMimeType: "application/json",
            responseSchema: contentSchema, 
          },
        });
    };

    const [response1, response2, response3] = await Promise.all([
        generateBatch("Set A: Essential daily interactions (Q&A)"),
        generateBatch("Set B: Specific scenarios or different expressions (Q&A)"),
        generateBatch("Set C: Advanced expressions, idioms, or alternative ways to say it (Q&A)")
    ]);

    let mergedSentences: SentenceAnalysis[] = [];
    let title = `${topic} - 常用语句`;

    if (response1.text) {
        const d = JSON.parse(response1.text);
        mergedSentences = [...mergedSentences, ...d.sentences];
        if (d.title) title = d.title;
    }
    if (response2.text) mergedSentences = [...mergedSentences, ...JSON.parse(response2.text).sentences];
    if (response3.text) mergedSentences = [...mergedSentences, ...JSON.parse(response3.text).sentences];

    if (mergedSentences.length > 0) {
      return {
        type: 'dialogue', 
        title: title,
        sentences: mergedSentences
      };
    }
    throw new Error("No content generated");
  } catch (error) {
    console.error("Common phrases generation error:", error);
    throw error;
  }
};

// Generate high-quality speech using Gemini TTS (Model is fixed for TTS)
export const generateSpeech = async (text: string, voiceName: string = 'Kore'): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: text }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: voiceName }, 
            },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (base64Audio) {
      return base64Audio;
    }
    throw new Error("No audio data returned");
  } catch (error) {
    console.error("Speech generation error:", error);
    throw error;
  }
};

const explanationSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    grammarPoint: { type: Type.STRING, description: "The main grammatical concept (e.g., Present Perfect Tense, Relative Clause)" },
    explanation: { type: Type.STRING, description: "Detailed explanation in Chinese." },
    structureAnalysis: { type: Type.STRING, description: "Breakdown of the sentence structure (Subject + Verb + Object...)" },
    similarExamples: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          english: { type: Type.STRING },
          chinese: { type: Type.STRING }
        },
        required: ["english", "chinese"]
      },
      description: "3 example sentences using the same grammar structure."
    }
  },
  required: ["grammarPoint", "explanation", "structureAnalysis", "similarExamples"]
};

export const explainSentenceGrammar = async (sentence: string, topic: string, model: string = 'gemini-3-pro-preview'): Promise<GrammarExplanation> => {
    try {
        const prompt = `
          Analyze the grammar of the following sentence within the context of topic "${topic}".
          Sentence: "${sentence}"
          
          Provide:
          1. The Main Grammar Point involved.
          2. A clear explanation of the grammar rule and usage in Chinese.
          3. Structural analysis (e.g. S+V+O).
          4. Three (3) similar example sentences using the same grammar pattern with Chinese translations.
        `;

        const response = await ai.models.generateContent({
            model: model,
            contents: prompt,
            config: {
                systemInstruction: SYSTEM_INSTRUCTION_TEXT,
                responseMimeType: "application/json",
                responseSchema: explanationSchema,
            }
        });

        if (response.text) {
            return JSON.parse(response.text) as GrammarExplanation;
        }
        throw new Error("No explanation generated");
    } catch (error) {
        console.error("Grammar explanation error:", error);
        throw error;
    }
}
