import { doctors, services } from '@mocks/catalog'
import { server } from '@mocks/node'
import { NavigationContainer } from '@react-navigation/native'
import { fireEvent, screen, within } from '@testing-library/react-native'
import { http, HttpResponse } from 'msw'
import { AccessibilityInfo } from 'react-native'
import { renderWithProviders } from '@/test/render'
import { HomeNavigator } from './home-navigator'

// The saga is not running: the status of the API is given
const online = { apiStatus: { status: 'online' as const, checking: false } }

const renderHome = (locale: 'es' | 'en' = 'es') =>
  renderWithProviders(
    <NavigationContainer>
      <HomeNavigator />
    </NavigationContainer>,
    { state: online, locale },
  )

const unavailable = (path: string) =>
  server.use(http.get(path, () => HttpResponse.json({ error: 'Failed' }, { status: 500 })))

describe('HomeNavigator', () => {
  it('presents the clinic and whether the service is available', async () => {
    await renderHome()

    expect(screen.getByRole('header', { name: 'Clínica' })).toBeOnTheScreen()
    expect(screen.getByText('Servicio disponible')).toBeOnTheScreen()
    expect(screen.getByRole('header', { name: 'Tu clínica, en línea' })).toBeOnTheScreen()
  })

  describe('services', () => {
    it('lists the services with how long each lasts', async () => {
      await renderHome()

      await fireEvent.press(screen.getByRole('button', { name: 'Ver servicios' }))

      expect(await screen.findByRole('header', { name: 'Ultrasonido' })).toBeOnTheScreen()
      expect(screen.getAllByRole('header')).toHaveLength(services.length)
      expect(screen.getByText('Registro de la actividad eléctrica del corazón.')).toBeOnTheScreen()
      expect(screen.getByText('Duración: 45 minutos')).toBeOnTheScreen()
    })

    it("goes to a service's doctors", async () => {
      await renderHome()
      await fireEvent.press(screen.getByRole('button', { name: 'Ver servicios' }))

      await fireEvent.press(await screen.findByRole('button', { name: 'Ver médicos de Pediatría' }))

      expect(await screen.findByText('1 médico')).toBeOnTheScreen()
      expect(screen.getByRole('radio', { name: 'Pediatría' })).toBeChecked()
      expect(screen.getByRole('header', { name: 'Sofía Morales' })).toBeOnTheScreen()
    })

    it('says when the API cannot give them, and tries again', async () => {
      unavailable('*/services')
      await renderHome()
      await fireEvent.press(screen.getByRole('button', { name: 'Ver servicios' }))

      expect(await screen.findByText('No pudimos cargar los servicios')).toBeOnTheScreen()

      server.resetHandlers()
      await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }))

      expect(await screen.findByRole('header', { name: 'Ultrasonido' })).toBeOnTheScreen()
      expect(screen.queryByText('No pudimos cargar los servicios')).not.toBeOnTheScreen()
    })

    it('says when the clinic has none', async () => {
      server.use(http.get('*/services', () => HttpResponse.json({ services: [] })))
      await renderHome()

      await fireEvent.press(screen.getByRole('button', { name: 'Ver servicios' }))

      expect(await screen.findByText('Por ahora no hay servicios disponibles.')).toBeOnTheScreen()
    })

    it('loads them again when pulled down', async () => {
      await renderHome()
      await fireEvent.press(screen.getByRole('button', { name: 'Ver servicios' }))
      await screen.findByRole('header', { name: 'Ultrasonido' })
      server.use(
        http.get('*/services', () => HttpResponse.json({ services: services.slice(0, 1) })),
      )

      await fireEvent(screen.getByTestId('services-screen'), 'refresh')

      expect(await screen.findByText('Duración: 30 minutos')).toBeOnTheScreen()
      expect(screen.queryByRole('header', { name: 'Ultrasonido' })).not.toBeOnTheScreen()
    })

    it('marks the catalog as Spanish when the app is in English', async () => {
      await renderHome('en')
      await fireEvent.press(screen.getByRole('button', { name: 'See services' }))

      expect(await screen.findByRole('header', { name: 'Ultrasonido' })).toHaveProp(
        'accessibilityLanguage',
        'es',
      )
      expect(screen.getByRole('button', { name: 'See doctors for Ultrasonido' })).toBeOnTheScreen()
    })
  })

  describe('doctors', () => {
    const openDoctors = async () => {
      await renderHome()
      await fireEvent.press(screen.getByRole('button', { name: 'Conocer a los médicos' }))
      await screen.findByText(`${doctors.length} médicos`)
    }

    it('lists every doctor, with their specialty, license and services', async () => {
      await openDoctors()

      expect(screen.getByRole('header', { name: 'Ana Garay' })).toBeOnTheScreen()
      expect(screen.getByText('Medicina general')).toBeOnTheScreen()
      expect(screen.getByText('Cédula profesional: 12345678')).toBeOnTheScreen()
      expect(screen.getAllByText('Consulta general').length).toBeGreaterThan(1)
      expect(screen.getByRole('radio', { name: 'Todos los servicios' })).toBeChecked()
    })

    it('filters them by service, and says how many are left', async () => {
      const announce = jest.spyOn(AccessibilityInfo, 'announceForAccessibility')
      await openDoctors()

      await fireEvent.press(screen.getByRole('radio', { name: 'Consulta general' }))

      expect(screen.getByText('2 médicos')).toBeOnTheScreen()
      expect(screen.queryByRole('header', { name: 'Luis Ruiz' })).not.toBeOnTheScreen()
      expect(announce).toHaveBeenLastCalledWith('2 médicos')

      await fireEvent.press(screen.getByRole('radio', { name: 'Ultrasonido' }))
      expect(announce).toHaveBeenLastCalledWith('1 médico')
    })

    it('says when no doctor offers the service', async () => {
      server.use(
        http.get('*/doctors', () =>
          HttpResponse.json({ doctors: [{ ...doctors[0], services: [] }] }),
        ),
      )
      await renderHome()
      await fireEvent.press(screen.getByRole('button', { name: 'Conocer a los médicos' }))
      await screen.findByText('1 médico')

      await fireEvent.press(screen.getByRole('radio', { name: 'Pediatría' }))

      expect(screen.getByText('Ningún médico ofrece este servicio por ahora.')).toBeOnTheScreen()
    })

    it('shows them without the filter when the services cannot be read', async () => {
      unavailable('*/services')
      await openDoctors()

      expect(screen.queryByRole('radiogroup')).not.toBeOnTheScreen()
      expect(screen.getByRole('header', { name: 'Luis Ruiz' })).toBeOnTheScreen()
    })

    it('says when the API cannot give them, and tries again', async () => {
      unavailable('*/doctors')
      await renderHome()
      await fireEvent.press(screen.getByRole('button', { name: 'Conocer a los médicos' }))

      expect(await screen.findByText('No pudimos cargar los médicos')).toBeOnTheScreen()

      server.resetHandlers()
      await fireEvent.press(screen.getByRole('button', { name: 'Reintentar' }))

      expect(await screen.findByText('3 médicos')).toBeOnTheScreen()
    })

    it('says when the clinic has none', async () => {
      server.use(http.get('*/doctors', () => HttpResponse.json({ doctors: [] })))
      await renderHome()

      await fireEvent.press(screen.getByRole('button', { name: 'Conocer a los médicos' }))

      expect(await screen.findByText('Por ahora no hay médicos disponibles.')).toBeOnTheScreen()
    })

    it('marks the catalog as Spanish when the app is in English', async () => {
      await renderHome('en')
      await fireEvent.press(screen.getByRole('button', { name: 'Meet the doctors' }))

      expect(await screen.findByText('Medicina general')).toHaveProp('accessibilityLanguage', 'es')
      expect(screen.getByRole('radio', { name: 'Ultrasonido' })).toBeOnTheScreen()
      expect(screen.getByText('3 doctors')).toBeOnTheScreen()
    })

    it('loads them again when pulled down', async () => {
      await openDoctors()
      server.use(http.get('*/doctors', () => HttpResponse.json({ doctors: doctors.slice(0, 1) })))

      await fireEvent(screen.getByTestId('doctors-screen'), 'refresh')

      expect(await screen.findByText('1 médico')).toBeOnTheScreen()
      expect(within(screen.getByTestId('doctors-screen')).queryByText('Luis Ruiz')).toBeNull()
    })
  })
})
