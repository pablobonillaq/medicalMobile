import { server } from '@mocks/node'
import { act, render, screen } from '@testing-library/react-native'
import { http, HttpResponse } from 'msw'
import { Text } from 'react-native'
import { apiRequest, setSessionToken } from '@/api/client'
import { selectApiStatus } from './api-status-slice'
import { useAppSelector } from './hooks'
import { selectExpiryStatus } from './session-slice'
import { StoreProvider } from './store-provider'

function Status() {
  return (
    <>
      <Text>{useAppSelector(selectApiStatus)}</Text>
      <Text>{`session ${useAppSelector(selectExpiryStatus)}`}</Text>
    </>
  )
}

describe('StoreProvider', () => {
  it('gives the app one store and starts its sagas, which check the API at once', async () => {
    const { unmount } = await render(
      <StoreProvider>
        <Status />
      </StoreProvider>,
    )

    expect(await screen.findByText('online')).toBeOnTheScreen()
    // Closing the app cancels the sagas, which stop waiting for the next check
    await unmount()
  })

  it('ends the session when the API no longer accepts it', async () => {
    server.use(
      http.get('*/auth/me', () =>
        HttpResponse.json({ error: 'Invalid or expired session' }, { status: 401 }),
      ),
    )
    await render(
      <StoreProvider>
        <Status />
      </StoreProvider>,
    )
    setSessionToken('header.payload.signature')

    await act(() => expect(apiRequest('/auth/me')).rejects.toMatchObject({ status: 401 }))

    expect(screen.getByText('session expired')).toBeOnTheScreen()
  })
})
