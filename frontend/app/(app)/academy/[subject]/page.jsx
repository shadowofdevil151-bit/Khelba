import SubjectPage from "@/features/academy/pages/SubjectPage";
import { sscSubjects } from "@/data/SSC";
import { hscSubjects } from "@/data/HSC";

export async function generateMetadata({ params }) {
  const code = params.subject.toUpperCase();
  const allSubjects = [...sscSubjects, ...hscSubjects];
  const subject = allSubjects.find(s => s.shortCode === code);
  const name = subject?.name || code;
  
  return {
    title: `${name} অনুশীলন ও প্রশ্ন | Khelba একাডেমি`,
    description: `${name} বিষয়ের অধ্যায়ভিত্তিক MCQ ও CQ অনুশীলন করুন। Khelba একাডেমিতে ${name} এর সম্পূর্ণ প্রস্তুতি নিন।`,
    robots: { index: true, follow: true },
  };
}

export default function Page() {
  return <SubjectPage />;
}