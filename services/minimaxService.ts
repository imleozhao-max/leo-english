import OpenAI from 'openai';
import { VocabularyItem, GeneratedContent, PracticeType, DifficultyLevel, GrammarExplanation, SentenceAnalysis } from '../types';

// Use OpenAI-compatible API with MiniMax endpoint
const openai = new OpenAI({
  apiKey: 'sk-api-Gfisi6yks_MN5rp-d-J8ZhmocTRr_dMq8hi6689zLkOPHhJIaMOtT1ecA9x2rQGiCk_54nAlw0zxcFLDu12xX6VupQ6eULRhLLtRt3nuVtYBKhlD7iyJvBc',
  baseURL: 'https://api.minimax.chat/v1',
});

const SYSTEM_INSTRUCTION_TEXT = 'You are an expert English teacher for Chinese students.';

const getLevelInstruction = (level: DifficultyLevel) => {
    switch (level) {
        case 'beginner':
            return `STRICT LEVEL: BEGINNER (CEFR A1-A2) - Simple words, basic grammar, short sentences.`;
        case 'advanced':
            return `STRICT LEVEL: ADVANCED (CEFR C1-C2) - Sophisticated vocabulary, complex grammar, elegant sentences.`;
        case 'intermediate':
        default:
            return `STRICT LEVEL: INTERMEDIATE (CEFR B1-B2) - Natural daily English, standard grammar.`;
    }
};

export const generateVocabulary = async (topic: string, level: DifficultyLevel = 'intermediate', model: string = 'MiniMax-M2.1'): Promise<VocabularyItem[]> => {
  try {
    const levelInstruction = getLevelInstruction(level);
    
    const generateBatch = async (batchFocus: string) => {
        const prompt = `
Topic: "${topic}".
Generate 10 English vocabulary words for this topic.
${levelInstruction}

Output JSON array with objects containing:
- word, ipa, phonetic, partOfSpeech, definition, etymology, memoryHook (Chinese)
- exampleSentences: [{english, chinese}] (3 items)
- derivatives: [{word, partOfSpeech, definition, ipa, examples: [{english, chinese}]}] (3-5 items)
        `;

        const completion = await openai.chat.completions.create({
          model: 'MiniMax-M2.1',
          messages: [
            { role: 'system', content: SYSTEM_INSTRUCTION_TEXT },
            { role: 'user', content: prompt }
          ],
          temperature: 0.7,
          response_format: { type: 'json_object' }
        });

        return completion.choices[0]?.message?.content || '';
    };

    const [res1, res2] = await Promise.all([
        generateBatch("Core words"),
        generateBatch("Extended words")
    ]);

    let words: VocabularyItem[] = [];
    if (res1) words = [...words, ...JSON.parse(res1)];
    if (res2) words = [...words, ...JSON.parse(res2)];

    const seen = new Set();
    return words.filter(w => {
        const lower = w.word?.toLowerCase();
        if (!lower || seen.has(lower)) return false;
        seen.add(lower);
        return true;
    }).slice(0, 20);

  } catch (error) {
    console.error("Vocabulary generation error:", error);
    throw error;
  }
};

export const generatePracticeContent = async (
  topic: string,
  words: VocabularyItem[],
  type: PracticeType,
  level: DifficultyLevel = 'intermediate',
  model: string = 'MiniMax-M2.1'
): Promise<GeneratedContent> => {
  try {
    const levelInstruction = getLevelInstruction(level);
    const wordListString = words.slice(0, 20).map(w => w.word).join(", "); 
    
    const prompt = `
Topic: "${topic}".
Target Vocabulary: [${wordListString}].
Create a ${type === 'article' ? 'short story (12-15 sentences)' : 'dialogue (12-15 lines)'}.
${levelInstruction}

Output JSON: {title, sentences: [{english, chinese, words: [{text, translation, partOfSpeech, grammarTag, ipa}]}]}
    `;

    const completion = await openai.chat.completions.create({
      model: 'MiniMax-M2.1',
      messages: [
        { role: 'system', content: SYSTEM_INSTRUCTION_TEXT },
        { role: 'user', content: prompt }
      ],
      temperature: 0.7,
      response_format: { type: 'json_object' }
    });

    const content = completion.choices[0]?.message?.content;
    if (content) {
      const data = JSON.parse(content);
      return { type, title: data.title, sentences: data.sentences };
    }
    throw new Error("No content generated");
  } catch (error) {
    console.error("Content generation error:", error);
    throw error;
  }
};

export const generateCommonPhrases = async (topic: string, level: DifficultyLevel = 'intermediate', model: string = 'MiniMax-M2.1'): Promise<GeneratedContent> => {
  try {
    const levelInstruction = getLevelInstruction(level);
    
    const prompt = `
Topic: "${topic}".
Generate 9 Q&A pairs (18 sentences) - high-frequency conversation.
${levelInstruction}

Output JSON: {title, sentences: [{english, chinese, words: [{text, translation, partOfSpeech, grammarTag, ipa}]}]}
    `;

    const completion = await openai.chat.completions.create({
      model: 'MiniMax-M2.1',
      messages: [
        { role: 'system', content: SYSTEM_INSTRUCTION_TEXT },
        { role: 'user', content: prompt }
      ],
      temperature: 0.7,
      response_format: { type: 'json_object' }
    });

    const content = completion.choices[0]?.message?.content;
    if (content) {
      const data = JSON.parse(content);
      return { type: 'dialogue', title: data.title || `${topic} - 常用语句`, sentences: data.sentences };
    }
    throw new Error("No content generated");
  } catch (error) {
    console.error("Common phrases generation error:", error);
    throw error;
  }
};

export const explainSentenceGrammar = async (sentence: string, topic: string, model: string = 'MiniMax-M2.1'): Promise<GrammarExplanation> => {
    try {
        const prompt = `
Analyze grammar of: "${sentence}"
Context: "${topic}"

Output JSON: {grammarPoint, explanation (Chinese), structureAnalysis, similarExamples: [{english, chinese}]}
        `;

        const completion = await openai.chat.completions.create({
          model: 'MiniMax-M2.1',
          messages: [
            { role: 'system', content: SYSTEM_INSTRUCTION_TEXT },
            { role: 'user', content: prompt }
          ],
          temperature: 0.7,
          response_format: { type: 'json_object' }
        });

        const content = completion.choices[0]?.message?.content;
        if (content) return JSON.parse(content) as GrammarExplanation;
        throw new Error("No explanation generated");
    } catch (error) {
        console.error("Grammar explanation error:", error);
        throw error;
    }
};

export const generateSpeech = async (text: string, voiceName: string = 'male-qn-jingying'): Promise<string> => {
  console.log("TTS requested:", text, voiceName);
  return '';
};
