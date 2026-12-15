import { useEffect, useState, type ReactNode } from 'react'
import { Provider } from 'react-redux'
import { makeStore } from './store'

// One store for the life of the app. The sagas start with it and stop when it closes
export function StoreProvider({ children }: { children: ReactNode }) {
  const [store] = useState(makeStore)

  useEffect(() => {
    const task = store.runSagas()
    return () => {
      task.cancel()
    }
  }, [store])

  return <Provider store={store}>{children}</Provider>
}
