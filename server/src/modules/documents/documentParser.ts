import path from 'node:path';
import { PDFParse } from 'pdf-parse';
import { AppError } from '../../lib/errors';

export const MAX_DOCUMENT_CHARS = 50_000; // bounds AI token usage and cost per comparison
const MIN_DOCUMENT_CHARS = 10;

export interface ParsedDocument {
  fileName: string;
  mimeType: 'text/plain' | 'application/pdf';
  text: string;
}

/**
 * Validates an uploaded file and extracts plain text.
 * The browser-supplied MIME type is not trusted: type is decided by extension AND file content.
 */
export async function parseDocument(file: { originalname: string; buffer: Buffer }): Promise<ParsedDocument> {
  const fileName = sanitizeFileName(file.originalname);
  const ext = path.extname(fileName).toLowerCase();

  if (!file.buffer || file.buffer.length === 0) throw AppError.badRequest('The uploaded file is empty');

  let text: string;
  let mimeType: ParsedDocument['mimeType'];

  if (ext === '.pdf') {
    if (file.buffer.subarray(0, 5).toString('latin1') !== '%PDF-') {
      throw AppError.badRequest('File has a .pdf extension but is not a valid PDF');
    }
    text = await extractPdfText(file.buffer);
    mimeType = 'application/pdf';
    if (text.replace(/\s/g, '').length < MIN_DOCUMENT_CHARS) {
      throw AppError.badRequest('No readable text found in this PDF. Scanned/image-only PDFs are not supported.');
    }
  } else if (ext === '.txt') {
    text = decodeUtf8(file.buffer);
    mimeType = 'text/plain';
  } else {
    throw AppError.badRequest('Unsupported file type. Upload a .txt file or a text-based .pdf');
  }

  text = text.replace(/\r\n/g, '\n').trim();
  if (text.length < MIN_DOCUMENT_CHARS) throw AppError.badRequest('The document has no meaningful text content');
  if (text.length > MAX_DOCUMENT_CHARS) {
    throw AppError.badRequest(`Document is too long (${text.length} characters, max ${MAX_DOCUMENT_CHARS})`);
  }
  return { fileName, mimeType, text };
}

function decodeUtf8(buffer: Buffer): string {
  if (buffer.includes(0)) throw AppError.badRequest('File looks binary, not plain text');
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(buffer).replace(/^\uFEFF/, '');
  } catch {
    throw AppError.badRequest('Text file must be UTF-8 encoded');
  }
}

async function extractPdfText(buffer: Buffer): Promise<string> {
  const parser = new PDFParse({ data: new Uint8Array(buffer) });
  try {
    const result = await parser.getText({ pageJoiner: '' }); // no '-- 1 of N --' page markers
    return result.text;
  } catch {
    throw AppError.badRequest('Could not read this PDF (corrupted or password-protected)');
  } finally {
    await parser.destroy().catch(() => undefined);
  }
}

function sanitizeFileName(name: string): string {
  // Strip any path components and control characters; keep it short.
  const base = path.basename(name || 'document').replace(/[\u0000-\u001f\u007f]/g, '').trim();
  return (base || 'document').slice(0, 200);
}
