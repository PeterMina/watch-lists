import { useEffect, useState } from 'react'
import { bibleSummary, readBibleState } from '../lists/bible/state'
import { bootdevSummary, readBootdevState } from '../lists/bootdev/state'
import { brilliantSummary, readBrilliantState } from '../lists/brilliant/state'
import { conanSummary, readConanState } from '../lists/conan/state'
import { coursesSummary, readCoursesState } from '../lists/courses/state'
import { deepstashSummary, readDeepstashState } from '../lists/deepstash/state'
import { countIn, DAYS, episodeOn } from '../lists/elnaharda/model'
import { readElnahardaState } from '../lists/elnaharda/state'
import { useToday } from '../lists/elnaharda/useToday'
import { englishSummary, readEnglishState } from '../lists/english/state'
import { Hang } from '../lists/kholysthenics/components/Plates'
import { summaryOf, useLog } from '../lists/kholysthenics/state'
import { marvelSummary, readMarvelState } from '../lists/marvel/state'
import { onePaceSummary, readOnePaceState } from '../lists/one-pace/state'
import type { ListId } from '../lists/registry'
import { useDay } from '../shared/clock'
import { onStored } from '../shared/storage'
import { useSync } from '../sync/context'
import type { Where } from './Worlds'

/** Reads every list's progress again when another tab, or the account, changes it. */
function useSummaries() {
  const read = () => ({
    conan: conanSummary(readConanState()),
    onePace: onePaceSummary(readOnePaceState()),
    marvel: marvelSummary(readMarvelState()),
    english: englishSummary(readEnglishState()),
    bootdev: bootdevSummary(readBootdevState()),
    brilliant: brilliantSummary(readBrilliantState()),
    deepstash: deepstashSummary(readDeepstashState()),
    courses: coursesSummary(readCoursesState()),
    elnaharda: readElnahardaState(),
    bible: bibleSummary(readBibleState()),
  })
  const [summaries, setSummaries] = useState(read)
  useEffect(() => {
    const onStorage = () => setSummaries(read())
    window.addEventListener('storage', onStorage)
    const stop = onStored(onStorage)
    return () => {
      window.removeEventListener('storage', onStorage)
      stop()
    }
  }, [])
  return summaries
}

/** Where I am in every list: for the cards, and for the tall pictures (`where`). */
export function usePlaces() {
  const { courses, ...summaries } = useSummaries()
  const { conan, onePace, marvel, english, bootdev, brilliant, deepstash, elnaharda, bible } = summaries
  const { isMe } = useSync()
  const mine = isMe ? courses : []
  const lesson = mine.find((c) => c.next)
  const episode = episodeOn(useToday())
  const log = useLog()
  const day = useDay()
  const training = isMe ? summaryOf(log, day) : null
  const where: Record<ListId, Where> = {
    'conan-pace': { ...conan, unit: 'episodes watched' },
    'one-pace-log': { ...onePace, unit: 'watched' },
    'marvel-pace': { ...marvel, unit: 'watched' },
    'english-log': { ...english, unit: 'lessons watched' },
    'bootdev-log': { ...bootdev, unit: 'chapters and projects done' },
    'brilliant-log': { ...brilliant, unit: 'courses finished' },
    'deepstash-log': { ...deepstash, unit: 'books finished' },
    'my-courses': mine.length
      ? {
          done: mine.reduce((n, c) => n + c.done, 0),
          total: mine.reduce((n, c) => n + c.total, 0),
          unit: 'lessons done',
          next: lesson?.next,
          arabic: lesson?.id === 'film',
        }
      : { done: 0, total: 2, unit: 'courses finished' },
    kholysthenics: training?.total
      ? {
          done: training.done,
          total: training.total,
          unit: 'sessions done in this block',
          next: training.next,
          art: <Hang kg={training.kg || 20} drop={190} />,
        }
      : { say: 'My weighted calisthenics log' },
    elnaharda: {
      // the days that move are extra: they aren't among the 365
      done: countIn(DAYS, elnaharda.watched),
      total: DAYS.length,
      unit: 'days watched',
      next: episode?.names[0],
      arabic: true,
    },
    'holy-bible': { ...bible, unit: 'episodes watched', arabic: true },
  }
  return { ...summaries, mine, training, episode, where }
}
export type Places = ReturnType<typeof usePlaces>
