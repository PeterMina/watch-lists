import { useNavigate } from 'react-router'
import { isoDay } from '../../../shared/format'
import { afterUndo, useDraft } from '../draft'
import { lastUndoable, undoLast } from '../rules'
import { readTraining, saveTraining } from '../state'
import type { TrainingSession } from '../training'
import { LOG_PATH } from '../urls'

/** Takes back the last day I logged or skipped, and opens it as I left it. Nothing when there's none to take back. */
export function Undo({ sessions, only }: { sessions: readonly TrainingSession[]; only?: string }) {
  const navigate = useNavigate()
  const [draft, setDraft] = useDraft()
  const last = lastUndoable(sessions)
  if (!last || (only !== undefined && last._id !== only)) return null

  const undo = () => {
    const undone = undoLast(readTraining().sessions)
    // another tab may have been faster
    if (undone?.id !== last._id || !saveTraining(undone.sessions)) return
    const s = undone.sessions.find((x) => x._id === undone.id)!
    setDraft(afterUndo(s, undone.entry, draft, isoDay()))
    navigate(LOG_PATH, { replace: only !== undefined })
  }
  return (
    <button type="button" className="quiet" onClick={undo}>
      {last.status === 'skipped' ? 'Skipped' : 'Logged'} it by mistake? Undo day {last.day}
    </button>
  )
}
