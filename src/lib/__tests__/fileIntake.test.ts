import { describe, expect, it } from 'vitest';
import {
  documentType,
  moveEntry,
  parsePageRange,
  plainLoadError,
  sortDroppedFiles,
  uniqueNames,
  withoutExtension,
} from '../fileIntake';

describe('file intake', () => {
  it('puts loose pictures together and keeps documents apart', () => {
    const files = [
      { name: 'b.PNG', type: '' },
      { name: 'book.pdf', type: 'application/pdf' },
      { name: 'scan', type: 'image/webp' },
      { name: 'comic.cbz', type: '' },
    ];
    const out = sortDroppedFiles(files);
    expect(out.pictures.map((f) => f.name)).toEqual(['b.PNG', 'scan']);
    expect(out.documents.map((f) => f.name)).toEqual(['book.pdf', 'comic.cbz']);
  });

  it('reads the type and title from the file name', () => {
    expect(documentType('A.XTCH')).toBe('xtch');
    expect(documentType('a.xtc')).toBe('xtc');
    expect(documentType('a.zip')).toBe('zip');
    expect(withoutExtension('Vol. 1.cbz')).toBe('Vol. 1');
  });

  it('explains in plain words why a file cannot be used', () => {
    const zip = new Error("Can't find end of central directory : is this a zip file ?");
    expect(plainLoadError('a.cbz', zip)).toBe('This file is damaged, or it is not a real .cbz file.');
    expect(plainLoadError('a.pdf', new Error('Invalid PDF structure.'))).toContain('real .pdf file');
    expect(plainLoadError('a.pdf', new Error('No password given'))).toContain('password');
    expect(plainLoadError('notes.docx', new Error('x'))).toContain('cannot be converted');
    expect(plainLoadError('a.zip', new Error('No comic images found inside "a.zip".'))).toBe(
      'No comic images found inside "a.zip".'
    );
  });

  it('reads page ranges, in any order and only within the book', () => {
    expect([...parsePageRange('3-1, 5, 9-20', 10)]).toEqual([1, 2, 3, 5, 9, 10]);
    expect(parsePageRange('x, -, 0', 10).size).toBe(0);
  });

  it('moves one entry and ignores impossible moves', () => {
    const list = ['a', 'b', 'c'];
    expect(moveEntry(list, 0, 2)).toEqual(['b', 'c', 'a']);
    expect(moveEntry(list, 0, -1)).toBe(list);
    expect(moveEntry(list, 2, 3)).toBe(list);
  });

  it('keeps two books with the same name apart in a .zip', () => {
    expect(uniqueNames(['A.epub', 'a.epub', 'A.xtch', 'A.epub'])).toEqual([
      'A.epub',
      'a (2).epub',
      'A.xtch',
      'A (3).epub',
    ]);
  });
});
