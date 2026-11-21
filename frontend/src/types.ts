export type Category = 'PERSONAGENS' | 'LUGARES' | 'DICAS' | 'CURIOSIDADES';
export type Entry = {
  id: string; title: string; subtitle: string; description: string; image: string;
  category: Category; spoiler: boolean; badge: string; source: string; sourceLabel: string;
  paragraphs: string[]; mapX?: number; mapY?: number; readingMinutes?: number;
  sections?: { title: string; paragraphs: string[]; bullets: string[] }[];
  tags?: string[]; relatedIds?: string[]; editorial?: boolean; searchTerms?: string[];
};
export type Note = { id: string; title: string; body: string; regionId: string; entryId: string; spoiler: boolean; createdAt: string; updatedAt: string };
export type QuizRun = { id: string; topic: string; score: number; total: number; date: string };
export type Preferences = {
  favorites: string[]; visited: string[]; checklist: string[]; spoilers: boolean;
  read: string[]; itinerary: string[]; planName: string; notes: Note[];
  challenges: string[]; quizHistory: QuizRun[]; largeText: boolean;
};
export type Page = 'home' | 'wiki' | 'map' | 'notebook' | 'tools' | 'entry' | 'community' | 'discoveries';
export type Route = { page: Page; section: string; entryId: string };
export type CatalogStatus = 'loading' | 'online' | 'offline' | 'error';
export type QuizQuestion = { id: string; topic: string; prompt: string; options: string[]; correctIndex?: number; explanation?: string; entryId?: string };
export type QuizResult = { correct: boolean; correctIndex: number; explanation: string; entryId: string };
