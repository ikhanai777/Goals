import type { ReactNode } from 'react'
/** Exhibit beside a reading panel on wide screens; exhibit above panel on phones and tablets in portrait. */
export const LearnLayout = ({ stage, panel }: { stage: ReactNode; panel: ReactNode }) => (
  <div className="flex h-full flex-col pt-14 lg:flex-row lg:pt-16">
    <section className="relative h-[42svh] flex-none lg:h-auto lg:min-w-0 lg:flex-1" aria-label="Exhibit">{stage}</section>
    <section className="glass min-h-0 flex-1 overflow-y-auto border-x-0 border-b-0 px-4 pt-4 pb-24 sm:px-6 lg:m-4 lg:mt-1 lg:ml-0 lg:w-[440px] lg:flex-none lg:rounded-2xl lg:border lg:pb-8 xl:w-[480px]" aria-label="Learning panel" id="panel">{panel}</section>
  </div>
)
