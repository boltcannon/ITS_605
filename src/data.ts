import { ConceptContent, Question } from './types';

export const DIAGNOSTIC_QUESTIONS: Question[] = [
  {
    id: 'diag_1',
    concept: 'number_sequences',
    text: 'What is the next number in the sequence: 1, 3, 5, 7, ...?',
    options: ['8', '9', '10', '11'],
    correctAnswer: 1,
    hints: { general: '', specific: '', explanation: '' },
    difficulty: 'Intermediate'
  },
  {
    id: 'diag_2',
    concept: 'visualizing_patterns',
    text: 'Which type of numbers can be represented by dots forming a triangle?',
    options: ['Square numbers', 'Triangular numbers', 'Cube numbers', 'Prime numbers'],
    correctAnswer: 1,
    hints: { general: '', specific: '', explanation: '' },
    difficulty: 'Intermediate'
  },
  {
    id: 'diag_3',
    concept: 'sequence_relations',
    text: 'What is the sum of the first three odd numbers (1 + 3 + 5)?',
    options: ['6', '8', '9', '12'],
    correctAnswer: 2,
    hints: { general: '', specific: '', explanation: '' },
    difficulty: 'Intermediate'
  },
  {
    id: 'diag_4',
    concept: 'shape_patterns',
    text: 'How many sides does a pentagon have?',
    options: ['4', '5', '6', '8'],
    correctAnswer: 1,
    hints: { general: '', specific: '', explanation: '' },
    difficulty: 'Intermediate'
  },
  {
    id: 'diag_5',
    concept: 'shape_number_relations',
    text: 'If the number of sides in a sequence of regular polygons follows the counting numbers starting at 3, what is the 4th shape in the sequence?',
    options: ['Square', 'Pentagon', 'Hexagon', 'Heptagon'],
    correctAnswer: 2,
    hints: { general: '', specific: '', explanation: '' },
    difficulty: 'Intermediate'
  },
  {
    id: 'diag_6',
    concept: 'mastery_revision',
    text: 'What is the result of adding counting numbers up and then down: 1 + 2 + 3 + 2 + 1?',
    options: ['7', '8', '9', '10'],
    correctAnswer: 2,
    hints: { general: '', specific: '', explanation: '' },
    difficulty: 'Intermediate'
  }
];

export const CONCEPTS: ConceptContent[] = [
  {
    id: 'number_sequences',
    title: 'Patterns in Numbers',
    explanation: 'Number sequences are the most basic and fascinating types of patterns. Examples include counting numbers, odd/even numbers, triangular numbers, squares, and cubes.',
    example: 'Counting numbers: 1, 2, 3, 4... | Square numbers: 1, 4, 9, 16, 25...',
    rule: 'A rule defines how each number in a sequence is formed from the previous ones or its position.',
    questions: [
      {
        id: 'num_seq_q1',
        concept: 'number_sequences',
        text: 'What are the next three numbers in the sequence of squares: 1, 4, 9, 16, ...?',
        options: ['20, 24, 28', '25, 36, 49', '25, 30, 35', '21, 26, 31'],
        correctAnswer: 1,
        hints: {
          general: 'Think about multiplying a number by itself.',
          specific: 'The next numbers are 5x5, 6x6, and 7x7.',
          explanation: 'Square numbers are formed by squaring counting numbers: 1², 2², 3², 4², so the next are 5²=25, 6²=36, 7²=49.'
        },
        difficulty: 'Intermediate'
      }
    ]
  },
  {
    id: 'visualizing_patterns',
    title: 'Visualising Number Sequences',
    explanation: 'Many number sequences can be visualised using pictures or diagrams. For example, triangular numbers form triangles, and square numbers form square grids.',
    example: 'Triangular numbers: 1 (one dot), 3 (three dots in a triangle), 6 (six dots in a larger triangle).',
    rule: 'Visualising helps understand the geometric properties of numbers.',
    questions: [
      {
        id: 'vis_pat_q1',
        concept: 'visualizing_patterns',
        text: 'How many dots are needed to represent the 4th triangular number?',
        options: ['8', '9', '10', '12'],
        correctAnswer: 2,
        hints: {
          general: 'The sequence is 1, 3, 6, ...',
          specific: 'Add the next counting number to the previous triangular number.',
          explanation: 'The 4th triangular number is 1 + 2 + 3 + 4 = 10 dots.'
        },
        difficulty: 'Intermediate'
      }
    ]
  },
  {
    id: 'sequence_relations',
    title: 'Relations among Number Sequences',
    explanation: 'Different number sequences can be related in surprising ways. For example, adding consecutive odd numbers starting from 1 always results in a square number.',
    example: '1 + 3 = 4 (2²), 1 + 3 + 5 = 9 (3²), 1 + 3 + 5 + 7 = 16 (4²).',
    rule: 'The sum of the first "n" odd numbers is always n².',
    questions: [
      {
        id: 'seq_rel_q1',
        concept: 'sequence_relations',
        text: 'What is the sum of the first 10 odd numbers?',
        options: ['50', '80', '100', '120'],
        correctAnswer: 2,
        hints: {
          general: 'Use the rule: sum of first n odd numbers is n².',
          specific: 'Calculate 10 squared.',
          explanation: 'According to the pattern, the sum of the first 10 odd numbers is 10² = 100.'
        },
        difficulty: 'Intermediate'
      }
    ]
  },
  {
    id: 'shape_patterns',
    title: 'Patterns in Shapes',
    explanation: 'Geometry studies patterns in shapes. Shape sequences include regular polygons (triangle, square, pentagon) and more complex ones like the Koch Snowflake.',
    example: 'Regular polygons: Triangle (3 sides), Quadrilateral (4 sides), Pentagon (5 sides).',
    rule: 'Shapes in a sequence often change by adding a side, a point, or a repeating sub-pattern.',
    questions: [
      {
        id: 'shape_pat_q1',
        concept: 'shape_patterns',
        text: 'In the sequence of regular polygons, what comes after a hexagon?',
        options: ['Pentagon', 'Heptagon', 'Octagon', 'Nonagon'],
        correctAnswer: 1,
        hints: {
          general: 'A hexagon has 6 sides.',
          specific: 'The next shape should have 7 sides.',
          explanation: 'The sequence follows the number of sides: 3, 4, 5, 6... so the next is 7 sides, which is a heptagon.'
        },
        difficulty: 'Intermediate'
      }
    ]
  },
  {
    id: 'shape_number_relations',
    title: 'Relation to Number Sequences',
    explanation: 'Shape sequences are often directly related to number sequences. The number of sides, corners, or line segments can form a predictable numerical pattern.',
    example: 'The number of sides in regular polygons (3, 4, 5, 6...) is a counting number sequence starting at 3.',
    rule: 'Identifying the numerical rule in a shape sequence allows us to predict future shapes.',
    questions: [
      {
        id: 'shape_num_rel_q1',
        concept: 'shape_number_relations',
        text: 'If a shape sequence follows the rule "number of lines = 3 times Powers of 4", what is the number of lines in the 2nd shape (starting with 3 lines)?',
        options: ['6', '9', '12', '16'],
        correctAnswer: 2,
        hints: {
          general: 'The sequence starts with 3. The next is 3 * 4.',
          specific: 'Calculate 3 times 4.',
          explanation: 'The Koch Snowflake sequence of lines is 3, 12, 48... so the 2nd shape has 12 lines.'
        },
        difficulty: 'Intermediate'
      }
    ]
  },
  {
    id: 'mastery_revision',
    title: 'Master Revision - Patterns',
    explanation: 'Reviewing all concepts of number sequences, visual patterns, and shape relations to ensure complete mastery of mathematical patterns.',
    example: 'Explaining why adding counting numbers up and down (1+2+3+2+1) results in a square number using a dot diagram.',
    rule: 'Patterns are everywhere in mathematics, and understanding them is the key to solving complex problems.',
    questions: [
      {
        id: 'rev_q1',
        concept: 'mastery_revision',
        text: 'Which of these is BOTH a triangular number and a square number?',
        options: ['16', '25', '36', '49'],
        correctAnswer: 2,
        hints: {
          general: 'Check which number appears in both sequences.',
          specific: '36 can be arranged as a 6x6 square and a triangle with base 8.',
          explanation: '36 is a square number (6²) and also a triangular number (1+2+3+4+5+6+7+8=36).'
        },
        difficulty: 'Intermediate'
      }
    ]
  }
];
