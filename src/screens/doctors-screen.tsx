import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import { useEffect, useState } from 'react'
import { AccessibilityInfo, StyleSheet, View } from 'react-native'
import { CATALOG_LANGUAGE, type Doctor } from '@/catalog/catalog'
import { CatalogStatus } from '@/components/catalog-status'
import { AppText } from '@/components/ui/app-text'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { ChoiceGroup } from '@/components/ui/choice-group'
import { Screen } from '@/components/ui/screen'
import { useI18n } from '@/i18n/i18n'
import type { HomeStackParamList } from '@/navigation/home-navigator'
import { fetchDoctors, fetchServices, selectDoctors, selectServices } from '@/store/catalog-slice'
import { useAppDispatch, useAppSelector } from '@/store/hooks'
import { space } from '@/theme/tokens'

type DoctorsScreenProps = NativeStackScreenProps<HomeStackParamList, 'Doctors'>

// All services
const ALL = ''

// The clinic's doctors, filtered by service, as medical-web's doctor directory. The filter only
// picks from the doctors already read: it asks the API nothing
export function DoctorsScreen({ route }: DoctorsScreenProps) {
  const { t, locale } = useI18n()
  const labels = t.doctorsPage
  const dispatch = useAppDispatch()
  const doctors = useAppSelector(selectDoctors)
  const services = useAppSelector(selectServices)
  const [serviceId, setServiceId] = useState(route.params?.serviceId ?? ALL)
  const catalogLang = locale === CATALOG_LANGUAGE ? undefined : CATALOG_LANGUAGE

  useEffect(() => {
    if (doctors.status === 'idle') dispatch(fetchDoctors())
    if (services.status === 'idle') dispatch(fetchServices())
  }, [doctors.status, services.status, dispatch])

  const refresh = () => {
    dispatch(fetchDoctors())
    dispatch(fetchServices())
  }

  const offering = (id: string) =>
    id === ALL
      ? doctors.items
      : doctors.items.filter((doctor) => doctor.services.some((service) => service.id === id))
  // "1 médico", "3 médicos"
  const countOf = (shown: Doctor[]) =>
    shown.length === 0
      ? labels.noMatch
      : shown.length === 1
        ? labels.results.one
        : labels.results.other.replace('{count}', String(shown.length))
  const shown = offering(serviceId)

  // Screen readers hear how many doctors the filter left
  const filterBy = (id: string) => {
    setServiceId(id)
    AccessibilityInfo.announceForAccessibility(countOf(offering(id)))
  }

  return (
    <Screen
      withHeader
      onRefresh={refresh}
      refreshing={doctors.status === 'loading' && doctors.items.length > 0}
      testID="doctors-screen"
    >
      <AppText variant="muted">{labels.intro}</AppText>
      <CatalogStatus
        status={doctors.status}
        empty={doctors.items.length === 0}
        labels={labels}
        onRetry={refresh}
      />
      {doctors.items.length > 0 && (
        <>
          {/* Without the services (the API failed for them only), there is nothing to filter by */}
          {services.items.length > 0 && (
            <ChoiceGroup
              label={labels.filterLabel}
              value={serviceId}
              onChange={filterBy}
              options={[
                { value: ALL, label: labels.allServices },
                ...services.items.map((service) => ({
                  value: service.id,
                  label: service.name,
                  lang: catalogLang,
                })),
              ]}
            />
          )}
          <AppText variant="muted">{countOf(shown)}</AppText>
        </>
      )}
      {shown.map((doctor) => (
        <Card key={doctor.id}>
          <AppText variant="heading">
            {doctor.firstName} {doctor.lastName}
          </AppText>
          <AppText variant="muted" accessibilityLanguage={catalogLang}>
            {doctor.specialty}
          </AppText>
          <AppText>
            {labels.license}: {doctor.licenseNumber}
          </AppText>
          {doctor.services.length > 0 && (
            <View style={styles.services}>
              {doctor.services.map((service) => (
                <Badge key={service.id} lang={catalogLang}>
                  {service.name}
                </Badge>
              ))}
            </View>
          )}
        </Card>
      ))}
    </Screen>
  )
}

const styles = StyleSheet.create({
  services: { flexDirection: 'row', flexWrap: 'wrap', gap: space[2] },
})
