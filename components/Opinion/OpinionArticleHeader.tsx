import React from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Article, Media, User } from '@/payload-types';
import { opinionTypeLabels } from './opinionTypeLabels';
import { renderLexicalHeadline } from '@/utils/formatArticle';
import { ArticleByline } from '@/components/Article';
import { ArticleSectionLabel } from '@/components/Article/ArticleSectionLabel';
import { photoAlt, photoCaption } from '@/lib/photoText';

type Props = {
  article: Article;
};

export const OpinionArticleHeader: React.FC<Props> = ({ article }) => {
  const featuredImage = article.featuredImage as Media | null;
  const opinionType = (article as unknown as Record<string, unknown>).opinionType as string | undefined;
  const storyCaption = (article as unknown as Record<string, unknown>).imageCaption as string | undefined;
  // The story's own caption, else the photo's
  const imageCaption = photoCaption(featuredImage, storyCaption);
  const typeLabel = opinionTypeLabels[opinionType || 'opinion'] || 'Op-Ed';
  const hasFeaturedImage = Boolean(featuredImage?.url);
  const writeInPhotographer = featuredImage
    ? ((featuredImage as unknown as Record<string, unknown>).writeInPhotographer as string | null | undefined)
    : null;
  const hasCaptionLine = Boolean(
    imageCaption || (featuredImage?.photographer && typeof featuredImage.photographer === 'object') || writeInPhotographer,
  );

  return (
    <div
      className="flex flex-col items-center mb-8 gap-4"
      style={{ paddingTop: '9px' }}
    >
      <ArticleSectionLabel
        section={article.section}
        kicker={article.kicker?.trim() || (opinionType && opinionType !== 'opinion' ? typeLabel : null)}
      />

      {/* Title */}
      <div className="flex flex-col gap-4 max-w-[680px] w-full mx-auto">
        <h1 data-ie-field="title" className="font-copy font-normal [&_strong]:font-normal [&_b]:font-normal text-[39px] md:text-[40px] lg:text-[48px] text-text-main leading-[1.1] text-center">
          {renderLexicalHeadline(article.title)}
        </h1>
      </div>

      {/* Date */}
      {article.publishedDate && (
        <div className="font-meta text-[15px] font-medium tracking-[0.06em] text-text-muted mb-1">
          {new Date(article.publishedDate).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
        </div>
      )}

      {/* Featured Image + Caption + Credit */}
      {featuredImage?.url && (() => {
        const photographer = featuredImage.photographer && typeof featuredImage.photographer === 'object' ? featuredImage.photographer as User : null;
        return (
          <div className="flex flex-col max-w-[680px] w-full mx-auto">
            <div className="relative aspect-[3/2] w-screen max-w-none bg-gray-100 dark:bg-zinc-800 overflow-hidden left-1/2 right-1/2 -ml-[50vw] -mr-[50vw] md:left-auto md:right-auto md:ml-0 md:mr-0 md:w-full">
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

      {/* A photo with nothing under it: a clear gap, so the byline isn't
          read as the photo's credit */}
      <div className={`w-full max-w-[680px] mx-auto ${!hasFeaturedImage ? '-mt-1' : hasCaptionLine ? '' : 'mt-4'}`}>
        <ArticleByline article={article} showDate={false} />
      </div>
    </div>
  );
};
