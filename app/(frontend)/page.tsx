import HomePage from '@/components/Pages/HomePage';
import { homeMetadata } from '@/components/Pages/HomePage';

export const revalidate = 60;

export const generateMetadata = homeMetadata;

export default async function Home() {
  return HomePage({});
}
