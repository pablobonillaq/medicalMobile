import { useEffect, useState, type ReactNode } from 'react'
import { Provider } from 'react-redux'
import { setSessionRejectedHandler } from '@/api/client'
import { sessionExpired } from './session-slice'
import { makeStore } from './store'

// One store for the life of the app. The sagas start with it and stop when it closes, and so
// does ending the session when the API no longer accepts it (a 401 to a request that carried it)
export function StoreProvider({ children }: { children: ReactNode }) {
  const [store] = useState(makeStore)

  useEffect(() => {
    const task = store.runSagas()
    setSessionRejectedHandler(() => store.dispatch(sessionExpired()))
    return () => {
      task.cancel()
      setSessionRejectedHandler(null)
    }
  }, [store])

  return <Provider store={store}>{children}</Provider>
}
