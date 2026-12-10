/**
 * embed/vacancy-request/page.tsx
 * WAT:    Kale versie van de publieke vacature-aanvraag, bedoeld om via een iframe op een
 *         andere website te plaatsen (zie public/embed.js). Geen header/nav-chrome.
 *         Padding en breedte: zie EmbedFrame.
 */

import { listFormQuestions } from '@/services/form-answers'
import { listInterviewQuestions, listJobCategories } from '@/services/queries'
import { PublicVacancyRequestForm } from '@/components/client/PublicVacancyRequestForm'
import { EmbedFrame } from '@/components/candidate/EmbedFrame'
import { EmbedResizeReporter } from '@/components/candidate/EmbedResizeReporter'

export default async function EmbedVacancyRequestPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; error?: string }>
}) {
  const { saved, error } = await searchParams
  const [jobCategories, workExperienceQuestions, customQuestions] = await Promise.all([
    listJobCategories(),
    listInterviewQuestions('work_experience'),
    listFormQuestions('staffing'),
  ])
  const scopeCategories = [...new Set(workExperienceQuestions.map((q) => q.category ?? q.text))]

  return (
    <EmbedFrame>
      <EmbedResizeReporter />
      <PublicVacancyRequestForm
        jobCategories={jobCategories}
        scopeCategories={scopeCategories}
        customQuestions={customQuestions}
        saved={saved === '1'}
        error={error === '1'}
        redirectTo="/embed/vacancy-request"
      />
    </EmbedFrame>
  )
}
