import React from 'react';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import SubmitForm, { type SubmitPreset } from '@/components/SubmitForm';
import { isSubmissionKind } from '@/lib/callouts';
import type { Metadata } from 'next';
import { getSeo } from '@/lib/getSeo';

export async function generateMetadata(): Promise<Metadata> {
  const seo = await getSeo()

  return {
    title: seo.pages.submitTitle,
    description: seo.pages.submitDescription,
    alternates: { canonical: '/submit' },
  }
}

type Asked = Record<string, string | string[] | undefined>;

/** What the form starts with, out of its link: /submit?type=tip, with title, text, date, time and anonymous=1 if wanted. */
const presetOf = (asked: Asked): SubmitPreset => {
  const say = (key: string, most: number) => (typeof asked[key] === 'string' ? asked[key].slice(0, most) : undefined);
  return {
    kind: isSubmissionKind(asked.type) ? asked.type : 'tip',
    title: say('title', 300),
    content: say('text', 5000),
    date: say('date', 10),
    time: say('time', 60),
    anonymous: asked.anonymous === '1',
  };
};

export default async function SubmitPage({ searchParams }: { searchParams: Promise<Asked> }) {
  const preset = presetOf(await searchParams);
  return (
    <main className="min-h-screen bg-bg-main transition-colors duration-300 flex flex-col">
      <Header />
      <div className="flex-1">
        <SubmitForm key={preset.kind} preset={preset} />
      </div>
      <Footer />
    </main>
  );
}
