export interface LaptopSpecs {
  cpu: string;
  ram: string;
  gpu: string;
  display: string;
  storage: string;
}

export interface Laptop {
  id: string;
  name: string;
  brand?: string;
  price: number;
  specs: LaptopSpecs;
  matchScore: number;
  confidenceScore?: number;
  verdict: string;
  advantages: string[];
  risks: string[];
  image?: string;
  edition?: string;
  tags?: string[];
  badge?: 'bestValue' | 'topPick' | 'trending' | null;
  caseSimulations?: string[];
  battery?: number;
  weight?: number;
  rating?: number;
  buy_link?: string;
  coding_score?: number;
  gaming_score?: number;
  value_score?: number;
}

export interface Message {
  role: 'user' | 'model';
  content: string;
  timestamp: any;
}

export interface FilterState {
  budgetMin: number;
  budgetMax: number;
  usage: string;
  brand: string;
  ram: string;
  storage: string;
  gpu: string;
  portability: number;
}

export interface SearchHistoryEntry {
  query: string;
  filters: FilterState;
  timestamp: number;
}

export type AspectRatio = '1:1' | '3:4' | '4:3' | '9:16' | '16:9';
