/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface FileAttachment {
  id: string;
  data: string; // base64 DataURL
  type: "pdf" | "image";
  name: string;
}

export interface Chapter {
  title: string;
  file?: string; // Published file path for hosted users
}

export interface PersonalNote {
  title: string;
  file?: string; // Published file path for hosted users
}

export interface Subject {
  id: string;
  name: string;
  icon: string;
  chapters: Chapter[];
  personalNotes: PersonalNote[];
}

export interface ItemState {
  reviewed: boolean;
  reviewedOn: string | null; // YYYY-MM-DD
  text: string;
  files: FileAttachment[];
}

export interface MetaState {
  activeDays: string[]; // YYYY-MM-DD
  dailyTarget: number | null;
  dailyTargetSnapshotDay: string | null;
  dailyTargetSnapshotCount: number | null;
  soundOn: boolean;
  focusSessionsByDay: Record<string, number>; // YYYY-MM-DD -> count
  achievementsUnlocked: string[];
}

export interface AppState {
  [key: string]: ItemState | MetaState | any;
  _meta?: MetaState;
}

export interface SearchItem {
  type: "subject" | "chapter" | "note";
  subjectId: string;
  kind?: "chapters" | "personalNotes";
  index?: number;
  title: string;
  sub: string;
  icon: string;
  status: "done" | "progress" | "";
}

export interface Achievement {
  id: string;
  icon: string;
  title: string;
  description: string;
}
