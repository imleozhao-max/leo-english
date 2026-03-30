
export interface DerivativeItem {
  word: string;
  partOfSpeech: string;
  definition: string;
  ipa: string;
  example?: string; // Legacy support
  examples?: ExampleSentence[]; // New standard: multiple examples
}

export interface ExampleSentence {
  english: string;
  chinese: string;
}

export interface VocabularyItem {
  word: string;
  ipa: string;
  phonetic: string;
  partOfSpeech: string;
  definition: string;
  etymology: string;
  memoryHook: string;
  exampleSentences: (string | ExampleSentence)[]; 
  derivatives: DerivativeItem[]; 
}

export interface VocabularyBook {
  id: string;
  name: string;
  words: VocabularyItem[];
  createdAt: number;
}

export type PracticeType = 'article' | 'dialogue';
export type DifficultyLevel = 'beginner' | 'intermediate' | 'advanced';

export interface WordAnalysis {
  text: string;
  translation: string;
  partOfSpeech: string; // e.g., 'n', 'v', 'adj'
  grammarTag: string; // e.g., 'Subject', 'Verb', 'Object', 'Determiner'
  ipa?: string; // Added IPA for sentence word analysis
}

export interface SentenceAnalysis {
  english: string;
  chinese: string;
  words: WordAnalysis[];
}

export interface GeneratedContent {
  type: PracticeType;
  title: string;
  sentences: SentenceAnalysis[]; // Structured data for intensive reading
}

export interface GrammarExplanation {
  grammarPoint: string;
  explanation: string;
  structureAnalysis: string;
  similarExamples: ExampleSentence[];
}

export interface HistoryItem {
  id: string;
  topic: string;
  timestamp: number;
  vocabList: VocabularyItem[];
  savedContents: GeneratedContent[];
  isFavorite: boolean;
}

export enum AppState {
  IDLE = 'IDLE',
  LOADING_VOCAB = 'LOADING_VOCAB',
  VOCAB_READY = 'VOCAB_READY',
  LOADING_CONTENT = 'LOADING_CONTENT',
  FULL_READY = 'FULL_READY',
  ERROR = 'ERROR',
  COLLECTION = 'COLLECTION',
  HISTORY = 'HISTORY'
}

export const PRESET_TOPICS = {
  "最常见": ["自我介绍", "天气闲聊", "表达感谢", "时间日期", "家庭成员", "性格描述", "问路", "点餐"],
  "日常高频": ["超市购物", "去医院", "预订酒店", "乘坐地铁", "去理发店", "接打电话", "租房", "银行办事"],
  "职场商务": ["薪资谈判", "项目汇报", "商务邮件", "求职面试", "团队合作", "产品介绍", "客户投诉", "休假申请"],
  "全球旅游": ["机场通关", "购买机票", "景点打卡", "紧急求助", "租车自驾", "购买纪念品", "海关检查", "退税办理"],
  "恋爱交友": ["搭讪开场", "约会邀请", "花式赞美", "表达爱意", "化解矛盾", "分手告别", "相亲介绍", "异地恋情"],
  "兴趣爱好": ["健身运动", "音乐鉴赏", "手机摄影", "烹饪美食", "电子竞技", "阅读分享", "乐器演奏", "电影评论"],
  "户外出行": ["露营装备", "自驾路线", "野外生存", "滑雪冲浪", "登山技巧", "钓鱼", "观星", "潜水"],
  "科技前沿": ["人工智能", "网络安全", "智能家居", "太空探索", "区块链", "社交媒体", "移动支付", "虚拟现实"]
};

export interface ScriptLine {
  speaker: string;
  timestamp: number;
  english: string;
  chinese: string;
}

export interface VideoScript {
  title: string;
  lines: ScriptLine[];
}

export interface VoiceProfile {
  id: string;
  name: string;
  gender: 'female' | 'male';
  geminiModel: string; // 'Kore', 'Zephyr', etc.
  baseRate: number; // 0.8 to 1.2
  detune: number; // -200 to 200 cents
  description: string;
}
