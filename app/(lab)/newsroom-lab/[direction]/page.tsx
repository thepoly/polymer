import { notFound } from 'next/navigation'
import React from 'react'
import { LabSwitcher, type DirectionSlug } from '@/components/NewsroomLab/Chrome'
import { SCREENS } from '@/components/NewsroomLab/registry'

export default async function LabToday({ params }: { params: Promise<{ direction: string }> }) {
  const { direction } = await params
  const screens = SCREENS[direction as DirectionSlug]
  if (!screens) notFound()
  const Today = screens.today
  return (
    <>
      <Today />
      <LabSwitcher current={direction as DirectionSlug} screen="today" />
    </>
  )
}
