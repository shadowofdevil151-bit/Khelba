import NotesHome from "@/features/notes/pages/NotesHome";

export const metadata = {
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true }
  }
};

export default function Page() {
  return <NotesHome/>;
}