// The clinic's catalog in the fake API, as medical-web's fake API has it (fictitious data)
const service = (
  id: number,
  name: string,
  description: string | null,
  durationMinutes: number,
) => ({
  id: `0190a7b2-1111-7000-8000-00000000000${id}`,
  name,
  description,
  durationMinutes,
  active: true,
})

export const services = [
  service(1, 'Consulta general', 'Valoración médica de primera vez o de seguimiento.', 30),
  service(2, 'Electrocardiograma', 'Registro de la actividad eléctrica del corazón.', 20),
  service(3, 'Pediatría', 'Consulta para niñas, niños y adolescentes.', 30),
  service(4, 'Ultrasonido', null, 45),
]

const offering = (...numbers: number[]) =>
  numbers.map((number) => ({ id: services[number - 1].id, name: services[number - 1].name }))

const doctor = (
  id: number,
  firstName: string,
  lastName: string,
  specialty: string,
  licenseNumber: string,
  serviceNumbers: number[],
) => ({
  id: `0190a7b2-2222-7000-8000-00000000000${id}`,
  firstName,
  lastName,
  specialty,
  licenseNumber,
  services: offering(...serviceNumbers),
})

// Sorted by last name, as the API sorts them
export const doctors = [
  doctor(1, 'Ana', 'Garay', 'Medicina general', '12345678', [1, 2]),
  doctor(2, 'Sofía', 'Morales', 'Pediatría', '23456789', [1, 3]),
  doctor(3, 'Luis', 'Ruiz', 'Radiología', '7654321', [4]),
]
