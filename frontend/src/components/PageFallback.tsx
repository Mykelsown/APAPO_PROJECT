import { Skeleton } from './ui'

/** Shown while a route's code is still loading. */
export function PageFallback() {
  return (
    <div className="space-y-4 pt-2" aria-busy="true" aria-label="Loading page">
      <Skeleton className="h-9 w-52 rounded-[14px]" />
      <Skeleton className="h-44 w-full rounded-[22px]" />
      <Skeleton className="h-56 w-full rounded-[19px]" />
    </div>
  )
}
