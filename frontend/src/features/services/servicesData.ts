import {
  Car,
  Package,
  Droplets,
  Zap,
  Sparkles,
  Home as HomeIcon,
  Building2,
} from 'lucide-react'

export interface Service {
  slug: string
  name: string
  icon: typeof Car
  tagline: string
  description: string
  prestations: string[]
  /** Paramètres transmis au wizard de demande. */
  params: string
}

/** Catalogue des prestations — CDC §2A. */
export const services: Service[] = [
  {
    slug: 'transport-courses',
    name: 'Transport & courses',
    icon: Car,
    tagline: 'Achats et courses pour vous, avec reçu et preuves.',
    description: 'Un coursier se rend au magasin ou au marché pour vous et revient avec vos articles. Chaque achat est justifié par un reçu et des photos — vous suivez la course en temps réel.',
    prestations: ['Courses supermarché', 'Achat de produits', 'Reçu d’achat fourni', 'Suivi en temps réel'],
    params: 'type=course&mode=achat',
  },
  {
    slug: 'course-vehicule',
    name: 'Course en véhicule',
    icon: Car,
    tagline: 'Transport payant au kilomètre : moto, tricycle ou taxi.',
    description: 'Déplacez-vous en Zémidjan, Kékéh ou Taxi. Le prix est estimé avant le départ selon la distance et le tarif configuré par l’équipe — le montant est figé à la commande.',
    prestations: ['Zémidjan, kékéh ou taxi', 'Prix estimé avant de partir', 'Tarif configuré par l’équipe', 'Distance et montant conservés'],
    params: 'type=course&mode=transport',
  },
  {
    slug: 'recuperation-colis',
    name: 'Récupération de colis',
    icon: Package,
    tagline: 'Retrait et livraison d’un colis, sans achat.',
    description: 'Nous récupérons votre colis (marchandise, document, bagage) à un point donné et le livrons à l’adresse indiquée. Pas de reçu d’achat à fournir — un code de remise sécurise la livraison.',
    prestations: ['Retrait au point relais', 'Livraison à domicile', 'Pas de reçu à fournir', 'Code de remise'],
    params: 'type=course&mode=colis',
  },
  {
    slug: 'plomberie',
    name: 'Plomberie',
    icon: Droplets,
    tagline: 'Fuites, installations et dépannages plomberie.',
    description: 'Dépannage rapide ou travaux planifiés : fuite, installation sanitaire, débouchage. L’intervenant documente son passage avec un rapport et des photos.',
    prestations: ['Réparation de fuite', 'Installation sanitaire', 'Débouchage', 'Rapport avec photos'],
    params: 'type=service&category=plomberie',
  },
  {
    slug: 'electricite',
    name: 'Électricité',
    icon: Zap,
    tagline: 'Dépannage et installations électriques.',
    description: 'Court-circuit, panne, installation de tableau ou pose de prises : un électricien qualifié intervient et vous remet un rapport détaillé.',
    prestations: ['Dépannage court-circuit', 'Installation tableau', 'Pose de prises', 'Rapport avec photos'],
    params: 'type=service&category=electricite',
  },
  {
    slug: 'menage-entretien',
    name: 'Ménage & entretien',
    icon: Sparkles,
    tagline: 'Nettoyage et entretien de votre logement.',
    description: 'Ménage complet, nettoyage après chantier ou entretien régulier de votre logement. Des photos de suivi vous sont transmises après chaque passage.',
    prestations: ['Ménage complet', 'Nettoyage de chantier', 'Entretien régulier', 'Preuves photo'],
    params: 'type=service&category=menage',
  },
  {
    slug: 'garde-maison',
    name: 'Garde de maison',
    icon: HomeIcon,
    tagline: 'Votre logement surveillé et alimenté pendant votre absence.',
    description: 'Pendant vos voyages ou absences prolongées, un gardien passe régulièrement : surveillance, arrosage des plantes, relevé du courrier, photos de suivi.',
    prestations: ['Présence régulière', 'Arrosage des plantes', 'Relevé de courrier', 'Photos de suivi'],
    params: 'type=house',
  },
  {
    slug: 'construction',
    name: 'Construction & chantier',
    icon: Building2,
    tagline: 'Suivi de travaux avec jalons et preuves datées.',
    description: 'Construction neuve, rénovation ou gros œuvre : le chantier est découpé en jalons, chaque étape est prouvée par des photos datées et le paiement est échelonné.',
    prestations: ['Construction neuve', 'Rénovation', 'Suivi par jalons', 'Paiement échelonné'],
    params: 'type=construction',
  },
]

export function getService(slug: string | undefined) {
  return services.find((s) => s.slug === slug)
}
