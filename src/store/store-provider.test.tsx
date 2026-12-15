import { render, screen } from '@testing-library/react-native'
import { Text } from 'react-native'
import { selectApiStatus } from './api-status-slice'
import { useAppSelector } from './hooks'
import { StoreProvider } from './store-provider'

function Status() {
  return <Text>{useAppSelector(selectApiStatus)}</Text>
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
})
