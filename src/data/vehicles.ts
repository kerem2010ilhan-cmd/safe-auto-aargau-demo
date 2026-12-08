/**
 * VEHICLE INVENTORY
 * -----------------
 * Everything below is FICTIONAL DEMO DATA (isDemo: true) used only to show how
 * the showroom works. None of these vehicles, prices or figures are offered by
 * Safe Auto Aargau.
 *
 * To publish real inventory: replace the entries in `vehicles` with real ones,
 * set `isDemo: false`, and add real photos via `images` (put files in
 * /public/fahrzeuge/ and reference them as '/fahrzeuge/datei.jpg').
 * Without `images`, a neutral illustration of the body type is shown.
 */

export type Fuel = 'Benzin' | 'Diesel' | 'Hybrid' | 'Elektro'
export type Transmission = 'Automat' | 'Manuell'
export type BodyType = 'Limousine' | 'SUV' | 'Kombi' | 'Coupé' | 'Kompakt'

export interface Vehicle {
  id: string                 // URL slug, unique
  name: string
  bodyType: BodyType
  year: number
  mileageKm: number
  priceChf: number
  fuel: Fuel
  transmission: Transmission
  powerPs: number
  drive: 'Frontantrieb' | 'Heckantrieb' | 'Allradantrieb'
  colorName: string
  paint: string              // hex colour for the illustration
  seats: number
  doors: number
  description: string
  features: string[]
  images?: string[]          // real photos (optional)
  isDemo: boolean
}

export const vehicles: Vehicle[] = [
  {
    id: 'beispiel-executive-limousine',
    name: 'Executive Limousine',
    bodyType: 'Limousine',
    year: 2021,
    mileageKm: 48500,
    priceChf: 38900,
    fuel: 'Diesel',
    transmission: 'Automat',
    powerPs: 190,
    drive: 'Heckantrieb',
    colorName: 'Graphitgrau metallic',
    paint: '#4a4f57',
    seats: 5,
    doors: 4,
    description: 'Fiktives Beispiel für eine komfortorientierte Limousine. Der Text zeigt, wie eine ausführliche Fahrzeugbeschreibung im Detailbereich dargestellt wird.',
    features: ['Navigationssystem', 'Sitzheizung vorne', 'Einparkhilfe vorne und hinten', 'LED-Scheinwerfer', 'Tempomat adaptiv'],
    isDemo: true,
  },
  {
    id: 'beispiel-cross-suv',
    name: 'Cross SUV',
    bodyType: 'SUV',
    year: 2022,
    mileageKm: 31200,
    priceChf: 45500,
    fuel: 'Hybrid',
    transmission: 'Automat',
    powerPs: 245,
    drive: 'Allradantrieb',
    colorName: 'Polarweiss',
    paint: '#d9dbde',
    seats: 5,
    doors: 5,
    description: 'Fiktives Beispiel für einen SUV mit Hybridantrieb. Dient ausschliesslich zur Demonstration der Filter- und Detailfunktionen.',
    features: ['Anhängerkupplung', 'Rückfahrkamera', 'Panoramadach', 'Spurhalteassistent', 'Elektrische Heckklappe'],
    isDemo: true,
  },
  {
    id: 'beispiel-touring-kombi',
    name: 'Touring Kombi',
    bodyType: 'Kombi',
    year: 2019,
    mileageKm: 89400,
    priceChf: 21900,
    fuel: 'Diesel',
    transmission: 'Manuell',
    powerPs: 150,
    drive: 'Frontantrieb',
    colorName: 'Tiefseeblau',
    paint: '#1f3550',
    seats: 5,
    doors: 5,
    description: 'Fiktives Beispiel für einen praktischen Kombi. Alle Angaben sind frei erfunden.',
    features: ['Dachreling', 'Klimaautomatik', 'Bluetooth-Freisprechanlage', 'Einparkhilfe hinten'],
    isDemo: true,
  },
  {
    id: 'beispiel-gran-coupe',
    name: 'Gran Coupé',
    bodyType: 'Coupé',
    year: 2020,
    mileageKm: 42800,
    priceChf: 52900,
    fuel: 'Benzin',
    transmission: 'Automat',
    powerPs: 340,
    drive: 'Heckantrieb',
    colorName: 'Signalrot',
    paint: '#8f1424',
    seats: 4,
    doors: 2,
    description: 'Fiktives Beispiel für ein sportliches Coupé. Zeigt, wie leistungsstarke Fahrzeuge präsentiert werden können.',
    features: ['Sportsitze', 'Adaptives Fahrwerk', 'Premium-Soundsystem', 'Head-up-Display', 'Keyless Go'],
    isDemo: true,
  },
  {
    id: 'beispiel-city-kompakt',
    name: 'City Kompakt',
    bodyType: 'Kompakt',
    year: 2023,
    mileageKm: 12600,
    priceChf: 19800,
    fuel: 'Benzin',
    transmission: 'Manuell',
    powerPs: 110,
    drive: 'Frontantrieb',
    colorName: 'Silber metallic',
    paint: '#9ea3aa',
    seats: 5,
    doors: 5,
    description: 'Fiktives Beispiel für einen wendigen Kompaktwagen für Stadt und Pendelverkehr.',
    features: ['Apple CarPlay / Android Auto', 'Klimaanlage', 'Notbremsassistent', 'Sitzheizung'],
    isDemo: true,
  },
  {
    id: 'beispiel-electric-suv',
    name: 'Electric SUV',
    bodyType: 'SUV',
    year: 2023,
    mileageKm: 18900,
    priceChf: 49900,
    fuel: 'Elektro',
    transmission: 'Automat',
    powerPs: 299,
    drive: 'Allradantrieb',
    colorName: 'Mitternachtsschwarz',
    paint: '#17191c',
    seats: 5,
    doors: 5,
    description: 'Fiktives Beispiel für einen elektrischen SUV. Reichweiten- und Ladeangaben werden bewusst nicht genannt.',
    features: ['Wärmepumpe', '360°-Kamera', 'Matrix-LED', 'Induktives Laden Smartphone', 'Glasdach'],
    isDemo: true,
  },
  {
    id: 'beispiel-sport-limousine',
    name: 'Sport Limousine',
    bodyType: 'Limousine',
    year: 2018,
    mileageKm: 104300,
    priceChf: 24500,
    fuel: 'Benzin',
    transmission: 'Automat',
    powerPs: 252,
    drive: 'Allradantrieb',
    colorName: 'Platinsilber',
    paint: '#b7bbc1',
    seats: 5,
    doors: 4,
    description: 'Fiktives Beispiel für eine sportliche Limousine mit höherer Laufleistung.',
    features: ['Ledersitze', 'Sportfahrwerk', 'Navigationssystem', 'Sitzheizung vorne und hinten'],
    isDemo: true,
  },
  {
    id: 'beispiel-family-kombi',
    name: 'Family Kombi',
    bodyType: 'Kombi',
    year: 2021,
    mileageKm: 56700,
    priceChf: 29900,
    fuel: 'Hybrid',
    transmission: 'Automat',
    powerPs: 204,
    drive: 'Allradantrieb',
    colorName: 'Olivgrün metallic',
    paint: '#3f4a3c',
    seats: 7,
    doors: 5,
    description: 'Fiktives Beispiel für einen geräumigen Familienkombi mit sieben Sitzplätzen.',
    features: ['Dritte Sitzreihe', 'Anhängerkupplung', 'Standheizung', 'Rückfahrkamera'],
    isDemo: true,
  },
]

export const getVehicle = (id: string) => vehicles.find(v => v.id === id)
export const hasDemoVehicles = vehicles.some(v => v.isDemo)
