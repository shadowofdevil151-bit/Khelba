import NotesChapterPage from "@/features/notes/pages/NotesChapterPage";

export default function Page({ params, searchParams }) {
    return <NotesChapterPage
        subjectCode={params.subject}
        chapterSlug={params.chapter}
        paperNumber={searchParams?.paper}
    />;
}
