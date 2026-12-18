import NotesSubjectPage from "@/features/notes/pages/NotesSubjectPage";
import { sscSubjects } from "@/data/SSC";
import { hscSubjects } from "@/data/HSC";

export async function generateMetadata({ params }) {
  const code = params.subject.toUpperCase();
  const allSubjects = [...sscSubjects, ...hscSubjects];
  const subject = allSubjects.find(s => s.shortCode === code);
  const name = subject?.name || code;
  
  return {
    title: `${name} নোটস | Khelba`,
    description: `${name} বিষয়ের অধ্যায়ভিত্তিক সম্পূর্ণ নোটস পড়ুন। SSC ও HSC এর ${name} এর গুছানো নোট এবং দ্রুত রিভিশন।`,
    robots: { index: true, follow: true },
  };
}

export default function Page({ params }) {
  return <NotesSubjectPage subjectCode={params.subject} />;
}