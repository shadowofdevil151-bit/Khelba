import { sscSubjects } from '@/data/SSC';
import { hscSubjects } from '@/data/HSC';
import { ACADEMIC_RESOURCE_TYPES, getAcademicResource } from '@/data/academicResources';

export const noteStreams = [
    { id: 'SCIENCE', name: 'বিজ্ঞান' },
    { id: 'ARTS', name: 'মানবিক' },
    { id: 'COMMERCE', name: 'ব্যবসায় শিক্ষা' }
];

const noteFolderAliases = {
    HSC: {
        AGR: 'AS',
        BIO: 'BLG',
        CCG: 'CGG',
        ECO: 'ECN',
        FBI: 'FIB',
        HIS: 'HST',
        HMT: 'MAT',
        LOG: 'LGC',
        SWK: 'SW'
    },
    SSC: {
        BUS: 'ent',
        CIV: 'cvc',
        HIN: 'hnd',
        HMS: 'hom',
        HMT: 'him'
    }
};

const hscSectionFolders = {
    extra: 'sohopath',
    poem: 'poetry',
    prose: 'prose'
};

function getSubjectsForLevel(level) {
    if (level === 'SSC') return sscSubjects;
    if (level === 'HSC') return hscSubjects;
    return [];
}

export function notesSubjectsForStream(stream, level = 'HSC') {
    const normalizedStream = String(stream ?? '').toUpperCase();
    const subjects = getSubjectsForLevel(level);
    const seen = new Map();

    for (const subject of subjects) {
        const matchingPapers = subject.papers.filter(paper =>
            hasAcademicNotes(paper) && paper.streams?.includes(normalizedStream)
        );

        if (matchingPapers.length > 0 && !seen.has(subject.shortCode)) {
            seen.set(subject.shortCode, {
                ...subject,
                papers: matchingPapers.map(withAvailableNoteChapters)
            });
        }
    }

    return [...seen.values()];
}

export function notesPapersForSubject(shortCode, level = 'HSC', stream = null) {
    const normalized = String(shortCode).toUpperCase();
    const subjects = getSubjectsForLevel(level);

    const subject = subjects.find(s => s.shortCode === normalized);
    if (!subject) return [];

    let papers = subject.papers.filter(hasAcademicNotes).map(withAvailableNoteChapters);

    if (stream) {
        const normalizedStream = String(stream).toUpperCase();
        papers = papers.filter(paper => paper.streams?.includes(normalizedStream));
    }

    return [...papers].sort((a, b) => a.paper - b.paper);
}

export function findNotesSubject(code, level = 'HSC', stream = null) {
    const normalized = String(code ?? '').trim().toUpperCase();
    const subjects = getSubjectsForLevel(level);

    const subject = subjects.find(s =>
        s.shortCode === normalized ||
        s.papers.some(p => p.code === normalized)
    );

    if (!subject || !subject.papers.some(hasAcademicNotes)) return null;

    if (stream) {
        const normalizedStream = String(stream).toUpperCase();
        const hasMatchingPaper = subject.papers.some(p =>
            hasAcademicNotes(p) && p.streams?.includes(normalizedStream)
        );
        if (!hasMatchingPaper) return null;
    }

    return subject;
}

function getNotesFileCandidates(subjectCode, paper, chapter, level) {
    const notesResource = getAcademicResource(paper, ACADEMIC_RESOURCE_TYPES.NOTES);
    if (!notesResource?.folder) return [];

    const folders = notesResource.folder.replace(/^\/+/, '').split('/');
    const alias = noteFolderAliases[level]?.[subjectCode];

    if (alias) {
        folders[folders.length - 1] = level === 'HSC'
            ? `${alias}-${paper.paper === 1 ? '1st' : '2nd'}`
            : alias;
    }

    const folder = folders.join('/');
    const candidates = [`${folder}/${chapter.number}.md`];

    if (level === 'HSC') {
        const resolvedFolderName = folders[folders.length - 1];
        const subjectPrefix = resolvedFolderName
            .replace(/-(?:1st|2nd)$/i, '')
            .toLowerCase();
        const filename = `${subjectPrefix}-${chapter.number}.md`;
        const sectionFolder = hscSectionFolders[chapter.section];

        if (sectionFolder) {
            const sectionNumber = paper.chapters
                .filter(item => item.section === chapter.section)
                .findIndex(item => item.number === chapter.number) + 1;
            candidates.push(`${folder}/${sectionFolder}/${subjectPrefix}-${sectionNumber}.md`);
            candidates.push(`${folder}/${sectionFolder}/${filename}`);
        }
        candidates.push(`${folder}/${filename}`);
    }

    return [...new Set(candidates)];
}

function hasAcademicNotes(paper) {
    return notesChaptersForPaper(paper).length > 0;
}

function notesChaptersForPaper(paper) {
    const resource = getAcademicResource(paper, ACADEMIC_RESOURCE_TYPES.NOTES);
    if (!resource) return [];

    const chapters = paper.chapters || [];
    if (!Array.isArray(resource.chapterNumbers)) return chapters;

    const availableChapterNumbers = new Set(resource.chapterNumbers.map(Number));
    return chapters.filter(chapter => availableChapterNumbers.has(Number(chapter.number)));
}

function withAvailableNoteChapters(paper) {
    return {
        ...paper,
        chapters: notesChaptersForPaper(paper)
    };
}

export function findNotesChapter(subject, slug, paperNumber = null, level = 'HSC') {
    if (!subject) return null;
    const normalized = String(slug ?? "").trim().toLowerCase();
    const papers = paperNumber == null
        ? subject.papers.filter(hasAcademicNotes)
        : subject.papers.filter(paper =>
            paper.paper === Number(paperNumber) && hasAcademicNotes(paper)
        );

    for (const paper of papers) {
        const chapter = notesChaptersForPaper(paper).find(ch =>
            String(ch.number).toLowerCase() === normalized ||
            ch.title.toLowerCase().includes(normalized)
        );
        if (chapter) {
            const fileCandidates = getNotesFileCandidates(subject.shortCode, paper, chapter, level);
            if (fileCandidates.length === 0) return null;
            return {
                ...chapter,
                paper: paper.paper,
                file: fileCandidates[0],
                fileCandidates
            };
        }
    }
    return null;
}