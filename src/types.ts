/* Shared types. The shapes match what the app stores in localStorage and in backups,
   so changing a field here means changing saved data (needs a new key version or a migration). */
import type { Domain, ExamMode, FontSize, MotionSetting, NewQuestionShare, Rating } from "./config";

export type RoundMode = "mixed" | "mistakes" | "starred" | "weak" | "diagnostic";

/* Catalogs */
export interface SourceEntry {
  label: string;
  quote?: string;
  url?: string;
}

export interface Scenario {
  id: string;
  title: string;
  description: string;
}

export interface Question {
  id: string;
  domain: Domain;
  question: string;
  options: string[];
  correct: number[]; // indexes into options, more than one means "Select N"
  optionExplanations: string[]; // one text per option
  explanation?: string;
  source?: SourceEntry;
  docs?: SourceEntry[]; // missing in built-in data, the round builder then uses an empty list
  objectives?: string[]; // ids from the score-report objectives (docs/exam-objectives.json)
  taskStatement?: string; // for example "1.3"
  scenario?: string; // scenario id
}

/* Result of the second AI review of one question (not a check by a person), kept in data/question-reviews.ts */
export interface QuestionReview {
  at: string; // "YYYY-MM-DD", the day of the review
}

/* A fact card for the flashcards screen. Nothing about a card is stored, so ids only need to be unique. */
export interface Flashcard {
  id: string; // stable, for example "fc-d1-001"
  domain: Domain;
  front: string;
  back: string;
  source: string; // file name in the docs cache the fact comes from
  taskId?: string; // task statement, for example "1.3"
}

export interface GlossaryTerm {
  id: string; // stable, for example "gl-d2-004"; part of the key in the progress, never change it
  domain: Domain;
  taskId: string; // task statement the term belongs to, for the link to its study note
  term: string; // for example "stop_reason" or "CLAUDE.md"
  definition: string;
  remember: string; // one sentence to keep in mind
  example?: string;
  source: string; // file name in the docs cache the text was written from
}

export interface Catalog {
  id: string;
  title: string;
  description: string;
  createdAt?: string;
  sourcesCheckedAt?: string;
  basedOn?: string;
  scenarios?: Scenario[];
  questions: Question[];
  progressId?: string; // a catalog made from another one shares that one's progress
  imported?: boolean; // loaded from a JSON import, not built in
  fixedRound?: boolean; // small catalog: every round uses all questions, no length or domain choice, no exam
  noExam?: boolean; // the exam simulation needs questions from every domain, so a domain catalog has none
}

/* A question as shown in a round or exam: options in shuffled order, each with its original index */
export interface RoundOption {
  originalIndex: number;
  text: string;
  explanation: string;
  isCorrect: boolean;
}

export interface RoundQuestion {
  id: string;
  domain: Domain;
  question: string;
  source: SourceEntry | undefined;
  explanation: string | null;
  docs: SourceEntry[];
  scenario: string | null;
  options: RoundOption[];
  isRepeat: boolean;
  repeatNumber: number; // 0 for a normal question, 1 to MAX_REPEATS for repeats of a wrong one
}

/* Learning rounds */
export interface Answer {
  selected: number[]; // positions in the shuffled options
  isCorrect: boolean;
  rating: Rating | null; // null until a right answer is rated
}

export interface Round {
  catalog: Catalog;
  questions: RoundQuestion[];
  answers: (Answer | undefined)[];
  currentIndex: number;
  domainFilter: string; // "all", a domain or "scenario:s3"
  requestedLength: number;
  repeatWrong: boolean;
  mode: RoundMode;
}

export interface SavedRoundQuestion {
  id: string;
  repeat: number;
  optionOrder: number[];
  answer: number[] | null;
  rating: Rating | null;
}

export interface SavedRound {
  catalogId: string;
  currentIndex: number;
  domainFilter: string;
  requestedLength: number;
  repeatWrong: boolean;
  mode: RoundMode;
  questions: SavedRoundQuestion[];
}

export interface RoundResults {
  total: number;
  correct: number;
  wrong: number;
  guessed: number;
  percent: number;
  perDomain: Partial<Record<Domain, { correct: number; wrong: number }>>;
  wrongQuestions: { question: RoundQuestion; selected: number[] }[];
  ratingCounts: Record<Rating, number>;
  questionIds: string[];
}

/* Exams */
export interface Exam {
  catalog: Catalog;
  questions: RoundQuestion[];
  answers: (number[] | null)[];
  marked: boolean[];
  currentIndex: number;
  startedAt: number;
  mode: ExamMode;
  endTime: number | null; // null: no time limit
  pausedAt: number | null; // the timer stands still while this is set
  wasPaused: boolean; // a timed exam was paused, shown in the result
  checked: boolean[]; // review mode: the answer was checked and is locked
  spent: number[]; // milliseconds spent on each question
  visitStart: number | null; // when the current question was shown, not saved
}

export interface SavedExamQuestion {
  id: string;
  optionOrder: number[];
  answer: number[] | null;
  marked: boolean;
  checked: boolean;
  spent: number;
}

export interface SavedExam {
  catalogId: string;
  startedAt: number;
  endTime: number | null;
  pausedAt: number | null;
  wasPaused: boolean;
  mode: ExamMode;
  currentIndex: number;
  questions: SavedExamQuestion[];
}

export interface ExamResult {
  t: number;
  catalogId: string;
  total: number;
  correct: number;
  percent: number;
  perDomain: Partial<Record<Domain, { correct: number; total: number }>>;
  timedOut: boolean;
  mode: ExamMode;
  durationSeconds: number;
}

/* Stored progress */
export interface DeviceCount {
  right: number;
  wrong: number;
}

// The star on a question. It keeps its own time, so a merge of two backups can tell which device changed it last.
export interface Bookmark {
  on: boolean;
  t: number;
}

export interface ProgressEntry {
  box: number; // 0 = never answered, 1 to MAX_BOX
  right: number; // sum over all devices
  wrong: number; // sum over all devices
  last: number; // time of the last answer
  byDevice: Record<string, DeviceCount>; // counters per device id, "legacy" for data from before devices
  bookmark?: Bookmark; // missing = never starred. A starred question that was never answered has box 0 and last 0.
}

export type ProgressMap = Record<string, ProgressEntry>; // key: dataId::questionId

export interface HistoryEntry {
  t: number;
  catalogId: string;
  questionId: string;
  domain: Domain;
  correct: boolean;
  mode: "learn" | "exam";
}

export interface RoundRecord {
  t: number;
  catalogId: string;
  length: number;
  correct: number;
  percent: number;
}

export interface DiagnosticEntry {
  t: number;
  perDomain: Partial<Record<Domain, { correct: number; wrong: number }>>;
}

export interface FlagEntry {
  catalogId: string;
  questionId: string;
  note: string;
  t: number;
}

export interface Settings {
  length: number;
  domain: string;
  checkFirst: boolean; // single choice: tap selects, "Check answer" confirms
  examMode: ExamMode;
  shortcuts: boolean;
  repeat: Record<string, boolean>; // per catalog id
  examDate: string | null; // "YYYY-MM-DD", local calendar day
  repeatDefault: boolean; // repeat wrong questions in catalogs without an own choice in `repeat`
  newQuestionShare: NewQuestionShare;
  fontSize: FontSize;
  reduceMotion: MotionSetting;
  backupReminder: boolean; // the start page reminds of a backup when the last one is old
  notesDomain: string | null; // domain the Notes page showed last ("D1" to "D5"), null until one was chosen
}

export interface BackupInfo {
  lastExportAt: string | null;
}

export type Theme = "light" | "dark";
// "device": nothing is saved and the system setting decides
export type ThemeSource = "saved" | "device";

/* Backup file (version 1) */
export interface BackupFile {
  format: "ccarf-backup";
  version: 1;
  exportedAt: string;
  appVersion: string;
  data: {
    progress: ProgressMap;
    history: HistoryEntry[];
    rounds: RoundRecord[];
    examResults: ExamResult[];
    flags: Record<string, FlagEntry>;
    practice: Record<string, number>;
    diagnostic: Record<string, DiagnosticEntry>;
    importedCatalogs: Record<string, unknown>;
  };
}

/* Exam scoring */
export interface ExamPace {
  averageMs: number;
  slowest: { number: number; ms: number; marked: boolean }[];
  markedMs: number;
  markedCount: number;
}

export interface ExamScore {
  total: number;
  correct: number;
  wrong: number;
  unanswered: number;
  percent: number;
  isAbovePass: boolean;
  perDomain: Partial<Record<Domain, { correct: number; total: number }>>;
  wrongQuestions: { question: RoundQuestion; selected: number[] | null }[];
  timedOut: boolean;
  wasPaused: boolean;
  mode: ExamMode;
  pace: ExamPace;
  durationSeconds: number;
}

/* Study notes ("Learn" screen), one object per domain */
export interface StudyTrap {
  wrong: string; // a wrong answer that sounds right
  why: string;
}

export interface StudyTopic {
  id: string; // task statement id, for example "1.1"
  title: string;
  points: string[];
  current?: string | null; // where the docs differ from the Exam Guide, null when they do not
  docs: SourceEntry[];
  traps: StudyTrap[];
}

/* Second level of a study note (see data/learn-extra.ts): only some task statements have it */
export interface DeepDiveSection {
  heading: string;
  paragraphs: string[];
}

export interface DeepDive {
  checked: string; // date (YYYY-MM-DD) of the docs the text was checked against
  sections: DeepDiveSection[];
}

export interface BuildItStep {
  action: string;
  why: string;
  expected: string; // what the learner should see when the step worked
  hint: string; // a nudge, not the solution
}

export interface BuildIt {
  goal: string;
  minutes: number;
  outcomes: string[];
  steps: BuildItStep[];
}

export interface TopicExtras {
  deepDive?: DeepDive;
  buildIt?: BuildIt;
}

export interface StudyTable {
  title: string;
  headers: string[];
  rows: string[][];
}

// The id is stored in ccarf.practice.v1 when ticked: never change it once published
export interface PracticeExercise {
  id: string;
  text: string;
}

export interface DomainNotes {
  checked: string; // date the notes were checked against the docs
  topics: StudyTopic[];
  guides: StudyTable[];
  practice: PracticeExercise[];
}
