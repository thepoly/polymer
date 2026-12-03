import { SUMMARY_CLASS } from "@/components/summaryClass";
import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Article, Media, User } from '@/payload-types';
import { renderLexicalHeadline } from '@/utils/formatArticle';
import { ArticleByline } from './ArticleByline';
import { ArticleSectionLabel } from './ArticleSectionLabel';
import { photoAlt, photoCaption } from '@/lib/photoText';

type Props = {
  article: Article;
  scoreBand?: React.ReactNode;
};

export const ArticleHeader: React.FC<Props> = ({ article, scoreBand }) => {
  const featuredImage = article.featuredImage as Media | null;
  const writeInPhotographer = featuredImage
    ? ((featuredImage as unknown as Record<string, unknown>).writeInPhotographer as string | null | undefined)
    : null;
  const storyCaption = (article as unknown as Record<string, unknown>).imageCaption as string | undefined;
  // The story's own caption, else the photo's
  const imageCaption = photoCaption(featuredImage, storyCaption);
  const hasPhotographer = Boolean((featuredImage?.photographer && typeof featuredImage.photographer === 'object') || writeInPhotographer);
  // A photo with nothing under it: the byline keeps a clear gap, so it
  // isn't read as the photo's credit
  const photoWithoutCaptionLine = Boolean(featuredImage?.url) && !imageCaption && !hasPhotographer;
  const featuredImageWrapperClassName = 'relative aspect-[3/2] w-screen max-w-none bg-gray-100 dark:bg-zinc-800 overflow-hidden scroll-mt-20 left-1/2 right-1/2 -ml-[50vw] -mr-[50vw] md:left-auto md:right-auto md:ml-0 md:mr-0 md:w-full';

  return (
    <div className="flex flex-col gap-10 mb-8" style={{ paddingTop: '20px' }}>
      <div className="flex flex-col gap-4 max-w-[680px] w-full mx-auto">
        <ArticleSectionLabel section={article.section} kicker={article.kicker} />
        <h1 data-ie-field="title" className="font-normal [&_strong]:font-normal [&_b]:font-normal text-[39px] md:text-[34px] lg:text-[42px] text-text-main leading-[1.05] tracking-[-0.02em] transition-colors font-copy">
          {renderLexicalHeadline(article.title)}
        </h1>
        {article.subdeck && (
            <h2 data-ie-field="subdeck" className={`${SUMMARY_CLASS} text-xl md:text-2xl leading-snug transition-colors`}>
                {article.subdeck}
            </h2>
        )}
        {scoreBand}
      </div>

      {featuredImage?.url && (() => {
        const photographer = featuredImage.photographer && typeof featuredImage.photographer === 'object' ? featuredImage.photographer as User : null;
        return (
          <div className={`flex flex-col max-w-[680px] w-full mx-auto ${scoreBand ? '-mt-6 sm:-mt-4' : ''}`}>
            <div
              id={`media-${featuredImage.id}`}
              className={featuredImageWrapperClassName}
            >
              <Image
                src={featuredImage.url}
                alt={photoAlt(featuredImage, { caption: storyCaption, captionShown: true })}
                fill
                className="object-cover"
                sizes="(max-width: 768px) 100vw, 680px"
                priority
              />
            </div>
            {(imageCaption || photographer || writeInPhotographer) && (
              <p data-ie-field="imageCaption" className="mt-2 font-meta text-[12px] italic text-text-muted transition-colors">
                {imageCaption}
                {(photographer || writeInPhotographer) && (
                  <span className="not-italic text-[11px] tracking-[0.02em]">
                    {imageCaption ? ' ' : ''}
                    {photographer
                      ? <Link href={`/staff/${photographer.slug || photographer.id}`} className="hover:opacity-80 transition-opacity">{photographer.firstName} {photographer.lastName}/The Polytechnic</Link>
                      : writeInPhotographer}
                  </span>
                )}
              </p>
            )}
          </div>
        );
      })()}

      <div className={`max-w-[680px] w-full mx-auto ${photoWithoutCaptionLine ? '-mt-2' : '-mt-6'}`}>
        <ArticleByline article={article} />
      </div>

    </div>
  );
};
