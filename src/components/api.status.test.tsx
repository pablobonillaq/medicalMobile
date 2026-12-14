import { render, screen } from '@testing-library/react-native'
import { getApiStatus } from '@/api/health'
import { ApiStatus } from './api-status'

jest.mock('@/api/health', () => ({ getApiStatus: jest.fn() }))

describe('ApiStatus', () => {
  it('says whether the service answers', async () => {
    jest.mocked(getApiStatus).mockResolvedValue('down')

    await render(<ApiStatus />)

    expect(await screen.findByText('Servicio no disponible')).toBeOnTheScreen()
  })

  it('says it is checking while the API has not answered', async () => {
    jest.mocked(getApiStatus).mockReturnValue(new Promise(() => {}))

    await render(<ApiStatus />)

    expect(screen.getByText('Comprobando el servicio…')).toBeOnTheScreen()
  })

  it('ignores an answer that arrives after the screen closed', async () => {
    let answer: (status: 'up') => void = () => {}
    jest.mocked(getApiStatus).mockReturnValue(new Promise((resolve) => (answer = resolve)))
    const errors = jest.spyOn(console, 'error')

    const { unmount } = await render(<ApiStatus />)
    await unmount()
    answer('up')
    await new Promise<void>((resolve) => setTimeout(resolve, 0))

    expect(errors).not.toHaveBeenCalled()
  })
})
