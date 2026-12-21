import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useEffect } from 'react'
import { CATALOG_LANGUAGE } from '@/catalog/catalog'
import { formatMinutes } from '@/catalog/format'
import { CatalogStatus } from '@/components/catalog-status'
import { AppText } from '@/components/ui/app-text'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Screen } from '@/components/ui/screen'
import { useI18n } from '@/i18n/i18n'
import type { HomeStackParamList } from '@/navigation/home-navigator'
import { fetchServices, selectServices } from '@/store/catalog-slice'
import { useAppDispatch, useAppSelector } from '@/store/hooks'

type ServicesScreenProps = NativeStackScreenProps<HomeStackParamList, 'Services'>

// The clinic's services and how long each one lasts, as medical-web's services page, each one
// with a way to its doctors. Read once from the API, and again by pulling down
export function ServicesScreen({ navigation }: ServicesScreenProps) {
  const { t, locale } = useI18n()
  const labels = t.servicesPage
  const dispatch = useAppDispatch()
  const { items, status } = useAppSelector(selectServices)
  const catalogLang = locale === CATALOG_LANGUAGE ? undefined : CATALOG_LANGUAGE

  useEffect(() => {
    if (status === 'idle') dispatch(fetchServices())
  }, [status, dispatch])

  const refresh = () => {
    dispatch(fetchServices())
  }

  return (
    <Screen
      withHeader
      onRefresh={refresh}
      refreshing={status === 'loading' && items.length > 0}
      testID="services-screen"
    >
      <AppText variant="muted">{labels.intro}</AppText>
      <CatalogStatus status={status} empty={items.length === 0} labels={labels} onRetry={refresh} />
      {items.map((service) => (
        <Card key={service.id}>
          <AppText variant="heading" accessibilityLanguage={catalogLang}>
            {service.name}
          </AppText>
          {service.description && (
            <AppText variant="muted" accessibilityLanguage={catalogLang}>
              {service.description}
            </AppText>
          )}
          <AppText>
            {labels.duration}: {formatMinutes(locale, service.durationMinutes)}
          </AppText>
          {/* Named with the service, so each button says where it goes: "Ver médicos de
              Ultrasonido" */}
          <Button
            variant="secondary"
            accessibilityLabel={`${labels.seeDoctors} ${labels.seeDoctorsFor} ${service.name}`}
            testID={`services-doctors-${service.id}`}
            onPress={() => navigation.navigate('Doctors', { serviceId: service.id })}
          >
            {labels.seeDoctors}
          </Button>
        </Card>
      ))}
    </Screen>
  )
}
