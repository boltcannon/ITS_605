export type LearnerLevel = 'Foundational' | 'Intermediate' | 'Advanced';

export interface Mastery {
  number_sequences: number;
  visualizing_patterns: number;
  sequence_relations: number;
  shape_patterns: number;
  shape_number_relations: number;
  mastery_revision: number;
}

export interface StudentSession {
  uid?: string;
  student_id: string;
  studentName?: string;
  schoolName?: string;
  classSection?: string;
  timestamp: string;
  diagnostic_score: number | null;
  level: LearnerLevel | null;
  answers: boolean[];
  attempts_per_question: Record<string, number>;
  hints_used: number;
  mastery: Mastery;
  total_questions_attempted: number;
  xp_earned: number;
  modules_completed: number;
}

export interface Question {
  id: string;
  concept: keyof Mastery;
  text: string;
  options: string[];
  correctAnswer: number;
  hints: {
    general: string;
    specific: string;
    explanation: string;
  };
  difficulty: LearnerLevel;
}

export interface ConceptContent {
  id: keyof Mastery;
  title: string;
  explanation: string;
  example: string;
  rule: string;
  questions: Question[];
}
