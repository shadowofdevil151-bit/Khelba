import { sscSubjects } from '@/data/SSC';
import { hscSubjects } from '@/data/HSC';
import { ACADEMIC_RESOURCE_TYPES, hasAcademicResource } from '@/data/academicResources';

function getSubjectsForLevel(level) {
  if (level === 'SSC') return sscSubjects;
  if (level === 'HSC') return hscSubjects;
  return [];
}

export function academySubjectsForLevel(level, stream) {
  const normalizedStream = String(stream ?? '').toUpperCase();
  const subjects = getSubjectsForLevel(level);
  const groups = new Map();
  
  for (const subject of subjects) {
    const mcqPapers = subject.papers.filter(paper => 
      hasAcademicResource(paper, ACADEMIC_RESOURCE_TYPES.MCQ) &&
      paper.streams?.includes(normalizedStream)
    );
    
    if (mcqPapers.length > 0) {
      if (!groups.has(subject.shortCode)) {
        groups.set(subject.shortCode, {
          code: subject.shortCode,
          shortCode: subject.shortCode,
          name: subject.name,
          streams: [],
          papers: []
        });
      }
      
      const group = groups.get(subject.shortCode);
      group.streams = [...new Set([...group.streams, ...subject.papers.flatMap(p => p.streams || [])])];
      group.papers.push(...mcqPapers.map(paper => ({
        ...paper,
        totalChapters: paper.chapters.length,
        chapters: paper.chapters.map(ch => ch.title),
        chapterNumbers: paper.chapters.map(ch => ch.number),
        chapterSections: paper.chapters.map(ch => ch.section || null)
      })));
    }
  }
  
  return [...groups.values()].map(subject => ({
    ...subject,
    papers: subject.papers.sort((a, b) => a.paper - b.paper),
    totalChapters: subject.papers.reduce((count, paper) => count + paper.totalChapters, 0)
  }));
}

export function academyPapersForLevelSubject(code, level, stream = null) {
  const normalized = String(code ?? '').trim().toUpperCase();
  const subjects = getSubjectsForLevel(level);
  
  const subject = subjects.find(s => 
    s.shortCode === normalized || 
    s.papers.some(p => p.code === normalized)
  );
  
  if (!subject) return [];
  
  let papers = subject.papers.filter(p => hasAcademicResource(p, ACADEMIC_RESOURCE_TYPES.MCQ));
  
  if (stream) {
    const normalizedStream = String(stream).toUpperCase();
    papers = papers.filter(p => p.streams?.includes(normalizedStream));
  }
  
  return papers.map(paper => ({
    ...paper,
    totalChapters: paper.chapters.length,
    chapters: paper.chapters.map(ch => ch.title),
    chapterNumbers: paper.chapters.map(ch => ch.number),
    chapterSections: paper.chapters.map(ch => ch.section || null),
    shortCode: subject.shortCode,
    name: subject.name
  })).sort((a, b) => a.paper - b.paper);
}

export function academySubjectByCode(code, level, stream = null) {
  const normalized = String(code ?? '').trim().toUpperCase();
  const subjects = getSubjectsForLevel(level);
  
  const subject = subjects.find(s => 
    s.shortCode === normalized || 
    s.papers.some(p => p.code === normalized)
  );
  
  if (!subject) return null;
  
  if (stream) {
    const normalizedStream = String(stream).toUpperCase();
    const hasMCQPaper = subject.papers.some(p => 
      hasAcademicResource(p, ACADEMIC_RESOURCE_TYPES.MCQ) &&
      p.streams?.includes(normalizedStream)
    );
    if (!hasMCQPaper) return null;
  }
  
  return subject;
}

export function academySubjectCodeForPaper(code, paper, level, stream = null) {
  const papers = academyPapersForLevelSubject(code, level, stream);
  const selectedPaper = Number(paper);
  
  return papers.find(p => p.paper === selectedPaper)?.code ||
    academySubjectByCode(code, level, stream)?.papers[0]?.code ||
    String(code ?? '').trim().toUpperCase();
}

export function academyChapterTitle(code, chapter, level) {
  const subjects = getSubjectsForLevel(level);
  const normalized = String(code ?? '').trim().toUpperCase();
  
  const subject = subjects.find(s => 
    s.shortCode === normalized || 
    s.papers.some(p => p.code === normalized)
  );
  
  if (!subject) return `অধ্যায় ${chapter}`;
  
  for (const paper of subject.papers) {
    const ch = paper.chapters.find(c => c.number === Number(chapter));
    if (ch) return ch.title;
  }
  
  return `অধ্যায় ${chapter}`;
}