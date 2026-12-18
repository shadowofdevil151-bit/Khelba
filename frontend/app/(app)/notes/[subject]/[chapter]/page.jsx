import NotesChapterPage from "@/features/notes/pages/NotesChapterPage";
import { findNotesSubject, findNotesChapter } from "@/lib/notesData";

export async function generateMetadata({ params, searchParams }) {
  const code = params.subject.toUpperCase();
  // Default to HSC for metadata generation if user is not logged in
  const subject = findNotesSubject(code, "HSC"); 
  const chapter = subject ? findNotesChapter(subject, params.chapter, searchParams?.paper, "HSC") : null;
  
  const subjectName = subject?.name || code;
  const chapterTitle = chapter?.title || `অধ্যায় ${params.chapter}`;
  
  return {
    title: `${chapterTitle} — ${subjectName} নোটস | Khelba`,
    description: `${subjectName} এর ${chapterTitle} এর সম্পূর্ণ নোটস পড়ুন। গণিত সূত্র, ব্যাখ্যা এবং গুছানো পাঠ্য সহ।`,
    robots: { index: true, follow: true },
  };
}

export default function Page({ params, searchParams }) {
  return (
    <NotesChapterPage
      subjectCode={params.subject}
      chapterSlug={params.chapter}
      paperNumber={searchParams?.paper}
    />
  );
}