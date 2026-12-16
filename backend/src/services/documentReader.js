import zlib from 'node:zlib';
import path from 'node:path';

/**
 * Extracts readable paragraph text from a .docx Buffer using Node built-in zlib
 * without requiring native or external ZIP dependencies.
 */
export function extractDocxText(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 30) return '';

  // Locate ZIP End of Central Directory (PK\x05\x06)
  let eocdOffset = -1;
  const minOffset = Math.max(0, buffer.length - 65557);
  for (let i = buffer.length - 22; i >= minOffset; i -= 1) {
    if (
      buffer[i] === 0x50 &&
      buffer[i + 1] === 0x4b &&
      buffer[i + 2] === 0x05 &&
      buffer[i + 3] === 0x06
    ) {
      eocdOffset = i;
      break;
    }
  }
  if (eocdOffset === -1) return '';

  const cdCount = buffer.readUInt16LE(eocdOffset + 10);
  const cdOffset = buffer.readUInt32LE(eocdOffset + 16);
  let pos = cdOffset;
  let xmlString = '';

  for (let entry = 0; entry < cdCount && pos + 46 <= buffer.length; entry += 1) {
    if (
      buffer[pos] !== 0x50 ||
      buffer[pos + 1] !== 0x4b ||
      buffer[pos + 2] !== 0x01 ||
      buffer[pos + 3] !== 0x02
    ) {
      break;
    }

    const compressionMethod = buffer.readUInt16LE(pos + 10);
    const compressedSize = buffer.readUInt32LE(pos + 20);
    const nameLen = buffer.readUInt16LE(pos + 28);
    const extraLen = buffer.readUInt16LE(pos + 30);
    const commentLen = buffer.readUInt16LE(pos + 32);
    const localHeaderOffset = buffer.readUInt32LE(pos + 42);
    const entryName = buffer.toString('utf8', pos + 46, pos + 46 + nameLen);

    if (entryName === 'word/document.xml') {
      const localNameLen = buffer.readUInt16LE(localHeaderOffset + 26);
      const localExtraLen = buffer.readUInt16LE(localHeaderOffset + 28);
      const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
      const rawSlice = buffer.subarray(dataStart, dataStart + compressedSize);

      if (compressionMethod === 0) {
        xmlString = rawSlice.toString('utf8');
      } else if (compressionMethod === 8) {
        xmlString = zlib.inflateRawSync(rawSlice).toString('utf8');
      }
      break;
    }

    pos += 46 + nameLen + extraLen + commentLen;
  }

  if (!xmlString) return '';

  // Convert WordprocessingML paragraphs and text runs cleanly to plain paragraphs
  const decoded = xmlString
    .replace(/<w:tab[^>]*\/>/g, '\t')
    .replace(/<w:br[^>]*\/>/g, '\n')
    .replace(/<\/w:p>/g, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return decoded;
}

/**
 * Extracts readable text from text, code, JSON, HTML, or DOCX material files on disk.
 */
export function readMaterialText(buffer, fileName = '') {
  const ext = path.extname(String(fileName)).toLowerCase();
  if (ext === '.docx') {
    const docxText = extractDocxText(buffer);
    if (docxText) return docxText;
  }
  if (ext === '.html' || ext === '.htm') {
    return buffer
      .toString('utf8')
      .replace(/<script[\s\S]*?<\/script>/gi, '')
      .replace(/<style[\s\S]*?<\/style>/gi, '')
      .replace(/<\/(p|div|h[1-6]|li|tr)>/gi, '\n')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+\n/g, '\n')
      .trim();
  }
  if (ext === '.pdf') {
    return '';
  }
  return buffer.toString('utf8');
}

/**
 * Converts raw material text into multi-format structures for Book, Word, Flashcard, and Slide views.
 */
export function buildMultiFormatMaterial({ title, course, category, fileType, rawText }) {
  const text = (rawText || '').trim() || `${title}\n\nCourse: ${course}\nCategory: ${category}\nFormat: ${fileType}`;
  const rawParagraphs = text
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const paragraphs = rawParagraphs.length > 0
    ? rawParagraphs
    : text.split(/\n/).map((p) => p.trim()).filter(Boolean);

  // Book pages (~180 words per page or 4 paragraphs max)
  const pages = [];
  let currentChunk = [];
  let wordCount = 0;

  for (const para of paragraphs) {
    const words = para.split(/\s+/).length;
    if (currentChunk.length >= 4 || (wordCount + words > 180 && currentChunk.length > 0)) {
      pages.push({
        pageNumber: pages.length + 1,
        chapterTitle: currentChunk[0].split('\n')[0].slice(0, 68),
        body: currentChunk.join('\n\n'),
      });
      currentChunk = [para];
      wordCount = words;
    } else {
      currentChunk.push(para);
      wordCount += words;
    }
  }
  if (currentChunk.length > 0) {
    pages.push({
      pageNumber: pages.length + 1,
      chapterTitle: currentChunk[0].split('\n')[0].slice(0, 68),
      body: currentChunk.join('\n\n'),
    });
  }

  // Interactive Study Flashcards
  const sourceBlocks = paragraphs.length >= 2 ? paragraphs : text.split(/\n/).filter(Boolean);
  const flashcards = sourceBlocks.slice(0, 16).map((block, idx) => {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    let front = `${course} — Concept #${idx + 1}`;
    let back = block;

    if (lines.length > 1) {
      front = lines[0].replace(/^[#*\-\d.]+\s*/, '').slice(0, 100);
      back = lines.slice(1).join('\n');
    } else if (block.includes(':') && block.indexOf(':') < 72) {
      const colonIdx = block.indexOf(':');
      front = block.slice(0, colonIdx).trim();
      back = block.slice(colonIdx + 1).trim() || block;
    } else {
      const firstSentenceEnd = block.search(/[.!?]\s/);
      if (firstSentenceEnd > 12 && firstSentenceEnd < 90) {
        front = `Explain: ${block.slice(0, firstSentenceEnd + 1)}`;
        back = block.slice(firstSentenceEnd + 1).trim() || block;
      }
    }

    return {
      id: idx + 1,
      front,
      back,
      tag: `${course} • Card ${idx + 1}`,
    };
  });

  // Presentation Slides
  const slides = pages.map((page, idx) => {
    const lines = page.body.split('\n').map((l) => l.trim()).filter(Boolean);
    return {
      slideNumber: idx + 1,
      title: lines[0]?.replace(/^[#*]+\s*/, '').slice(0, 80) || `${title} — Slide ${idx + 1}`,
      bullets: lines.slice(1, 7).length > 0 ? lines.slice(1, 7) : [page.body.slice(0, 240)],
    };
  });

  return {
    rawText: text,
    paragraphs,
    pages,
    flashcards,
    slides,
  };
}
