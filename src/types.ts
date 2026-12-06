export type NoteType = 'md' | 'txt' | 'code' | 'html' | 'csv';
export interface Note {
  id: string | number;
  text: string;
  updated: number;
  pinned?: boolean;
  type?: NoteType;
  lang?: string;
  name?: string;
}
export type Images = Record<string, string>;
