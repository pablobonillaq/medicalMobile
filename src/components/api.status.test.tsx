import { server } from '@mocks/node'
import { act, fireEvent, screen } from '@testing-library/react-native'
import { http } from 'msw'
import { AccessibilityInfo } from 'react-native'
import { statusChecked } from '@/store/api-status-slice'
import { renderWithProviders } from '@/test/render'
import { ApiStatus } from './api-status'

const announce = () => jest.spyOn(AccessibilityInfo, 'announceForAccessibility')

describe('ApiStatus', () => {
  it('says it is checking before the first answer', async () => {
    await renderWithProviders(<ApiStatus />)

    expect(screen.getByText('Comprobando el servicio…')).toBeOnTheScreen()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('says the service is available, in the language of the app', async () => {
    await renderWithProviders(<ApiStatus />, {
      locale: 'en',
      state: { apiStatus: { status: 'online', checking: false } },
    })

    expect(screen.getByText('Service available')).toBeOnTheScreen()
  })

  it('lets the person try again when the service does not answer', async () => {
    await renderWithProviders(<ApiStatus />, {
      state: { apiStatus: { status: 'offline', checking: false } },
    })
    expect(screen.getByText('Servicio no disponible')).toBeOnTheScreen()

    await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }))

    expect(await screen.findByText('Servicio disponible')).toBeOnTheScreen()
  })

  it('says it is busy while trying again', async () => {
    server.use(http.get('*/health', () => new Promise<Response>(() => {})))
    await renderWithProviders(<ApiStatus />, {
      state: { apiStatus: { status: 'offline', checking: false } },
    })

    await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }))

    expect(screen.getByRole('button', { name: 'Reintentar, Comprobando el servicio…' })).toBeBusy()
  })

  it('announces when the service is lost and when it comes back', async () => {
    const announcements = announce()
    const { store } = await renderWithProviders(<ApiStatus />)

    await act(() => store.dispatch(statusChecked('online')))
    expect(announcements).not.toHaveBeenCalled()
    await act(() => store.dispatch(statusChecked('offline')))
    await act(() => store.dispatch(statusChecked('online')))

    expect(announcements.mock.calls).toEqual([
      ['Se perdió la conexión con el servicio'],
      ['La conexión con el servicio volvió'],
    ])
  })

  it('says nothing when it learns the service is down at the start', async () => {
    const announcements = announce()
    const { store } = await renderWithProviders(<ApiStatus />)

    await act(() => store.dispatch(statusChecked('offline')))

    expect(announcements).not.toHaveBeenCalled()
  })
})
