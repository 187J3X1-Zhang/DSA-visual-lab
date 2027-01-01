import type { ComponentType } from 'react';

export type ModuleStatus = 'ready' | 'planned';

export interface ComplexityMetric {
  label: string;
  formula: string;
  note?: string;
  tone?: 'good' | 'warn' | 'bad' | 'neutral';
}

export interface AlgorithmMeta {
  id: string;
  chapterId: string;
  sectionCode: string; // e.g., "14-A2 · A6 · A7"
  groupTitle: string;  // e.g., "14-A 快速排序"
  title: string;
  subtitle: string;
  coreIdea: string;    // One sharp sentence capturing the essence
  status: ModuleStatus;
  interactiveMode: 'interactive' | 'guided-animation';
  complexityHighlights: ComplexityMetric[];
  component?: ComponentType;
}

export interface PlannedAlgorithmStub {
  sectionCode: string;
  title: string;
  focus: string;
}

export interface ChapterMeta {
  id: string;
  number: number;
  title: string;
  englishTitle: string;
  inExamScope: boolean;
  status: ModuleStatus;
  summary: string;
  algorithms: AlgorithmMeta[];
  plannedOutline?: PlannedAlgorithmStub[];
}
