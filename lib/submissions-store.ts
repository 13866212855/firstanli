import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {
  ExpertReviewData,
  LessonDesignData,
  PptDeckData,
  TeacherBasicInfo,
  TeachingInspiration,
  UnitPlanData,
  WorksheetData,
} from '@/types/case-study';

export type SubmissionStatus = '待审核' | '初审通过' | '需修改' | '已归档';

export const SUBMISSION_STATUSES: readonly SubmissionStatus[] = [
  '待审核',
  '初审通过',
  '需修改',
  '已归档',
];

export interface CaseSubmissionSnapshot {
  basicInfo: TeacherBasicInfo;
  inspiration: TeachingInspiration;
  unitPlan: UnitPlanData | null;
  lessonDesign: LessonDesignData | null;
  pptDeck: PptDeckData | null;
  worksheet: WorksheetData | null;
  expertReview: ExpertReviewData | null;
}

export interface CaseSubmissionRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
  processedAt: string | null;
  status: SubmissionStatus;
  adminNote: string;
  teacherName: string;
  province: string;
  city: string;
  schoolName: string;
  jobTitle: string;
  phone: string;
  email: string;
  topic: string;
  gradeBook: string;
  textbookVersion: string;
  unitName: string;
  lessonName: string;
  caseTitle: string;
  expertScore: number | null;
  hasUnitPlan: boolean;
  hasLessonDesign: boolean;
  hasPptDeck: boolean;
  hasWorksheet: boolean;
  snapshot: CaseSubmissionSnapshot;
}

const DATA_DIR = path.join(process.cwd(), 'data');
const SUBMISSIONS_FILE = path.join(DATA_DIR, 'submissions.json');

function readAllRaw(): CaseSubmissionRecord[] {
  try {
    if (!fs.existsSync(SUBMISSIONS_FILE)) {
      return [];
    }
    const raw = fs.readFileSync(SUBMISSIONS_FILE, 'utf8');
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as CaseSubmissionRecord[]) : [];
  } catch (err) {
    console.error('[submissions-store] failed to read submissions:', err);
    return [];
  }
}

function writeAllRaw(records: CaseSubmissionRecord[]): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(SUBMISSIONS_FILE, JSON.stringify(records, null, 2), 'utf8');
}

function generateRecordId(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `AL-${y}${m}${d}-${suffix}`;
}

export function listSubmissions(): CaseSubmissionRecord[] {
  const list = readAllRaw();
  return list.sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1));
}

export function createSubmission(snapshot: CaseSubmissionSnapshot): CaseSubmissionRecord {
  const now = new Date().toISOString();
  const { basicInfo, inspiration, unitPlan, lessonDesign, pptDeck, worksheet, expertReview } =
    snapshot;

  const record: CaseSubmissionRecord = {
    id: generateRecordId(),
    createdAt: now,
    updatedAt: now,
    processedAt: null,
    status: '待审核',
    adminNote: '',
    teacherName: basicInfo.teacherName.trim(),
    province: basicInfo.province.trim(),
    city: basicInfo.city.trim(),
    schoolName: basicInfo.schoolName.trim(),
    jobTitle: basicInfo.jobTitle.trim(),
    phone: basicInfo.phone.trim(),
    email: basicInfo.email.trim(),
    topic: basicInfo.topic,
    gradeBook: basicInfo.gradeBook,
    textbookVersion: basicInfo.textbookVersion.trim(),
    unitName: inspiration.unitName.trim(),
    lessonName: inspiration.lessonName.trim(),
    caseTitle: inspiration.caseTitle.trim(),
    expertScore: typeof expertReview?.totalScore === 'number' ? expertReview.totalScore : null,
    hasUnitPlan: Boolean(unitPlan),
    hasLessonDesign: Boolean(lessonDesign),
    hasPptDeck: Boolean(pptDeck),
    hasWorksheet: Boolean(worksheet),
    snapshot,
  };

  const list = readAllRaw();
  list.unshift(record);
  writeAllRaw(list);
  return record;
}

export function updateSubmissionStatus(
  id: string,
  patch: { status?: SubmissionStatus; adminNote?: string }
): CaseSubmissionRecord | null {
  const list = readAllRaw();
  const idx = list.findIndex((item) => item.id === id);
  if (idx === -1) return null;

  const now = new Date().toISOString();
  const current = list[idx];
  const updated: CaseSubmissionRecord = {
    ...current,
    status: patch.status ?? current.status,
    adminNote: typeof patch.adminNote === 'string' ? patch.adminNote : current.adminNote,
    updatedAt: now,
    processedAt: now,
  };
  list[idx] = updated;
  writeAllRaw(list);
  return updated;
}

export function deleteSubmission(id: string): boolean {
  const list = readAllRaw();
  const next = list.filter((item) => item.id !== id);
  if (next.length === list.length) return false;
  writeAllRaw(next);
  return true;
}
