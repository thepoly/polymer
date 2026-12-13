import SectionRoutePage, { sectionMetadata } from '@/components/Pages/SectionPage';

export const revalidate = 60;

type Args = { params: Promise<{ section: string }> };

export const generateMetadata = ({ params }: Args) => sectionMetadata({ params });

export default async function SectionPageRoute({ params }: Args) {
  const { section } = await params;
  return SectionRoutePage({ section });
}
