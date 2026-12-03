import { notFound } from 'next/navigation'
import React from 'react'
import { LabSwitcher, type DirectionSlug } from '@/components/NewsroomLab/Chrome'
import { SCREENS } from '@/components/NewsroomLab/registry'

export default async function LabStory({ params }: { params: Promise<{ direction: string }> }) {
  const { direction } = await params
  const screens = SCREENS[direction as DirectionSlug]
  if (!screens) notFound()
  const Story = screens.story
  return (
    <>
      <Story />
      <LabSwitcher current={direction as DirectionSlug} screen="story" />
    </>
  )
}
