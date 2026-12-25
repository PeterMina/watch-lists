import { Link } from 'react-router'
import { useSync } from '../../../sync/context'

/** Where the day is kept: until I log it, only on this device. */
function kept(status: string, logged: boolean) {
  if (!logged) return status === 'offline' ? 'No internet. Kept on this device.' : 'Kept on this device until I log it'
  if (status === 'saved') return 'Saved in my account'
  if (status === 'saving' || status === 'starting') return 'Saving…'
  if (status === 'offline') return 'No internet. Saved on this device for now.'
  if (status === 'error') return "Couldn't save to my account. It's safe on this device."
  return 'Saved in this browser'
}

export function LogBar({ logged = false }: { logged?: boolean }) {
  const { status } = useSync()
  const waits = ['offline', 'error'].includes(status)
  return (
    <div className="bar">
      <Link to="/kholysthenics">My page</Link>
      <p className={waits ? 'kept waits' : 'kept'} role="status">
        {kept(status, logged)}
      </p>
    </div>
  )
}
