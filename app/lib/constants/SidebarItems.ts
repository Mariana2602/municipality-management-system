import { ChartColumnDecreasing, Users, Building2, CalendarCheck2, HandPlatter, User, UserCheck, Star, Tag, MapPin, Table2, Map } from "lucide-react";

export const menuItems = [
  {
    id: 'Dashboard',
    label: 'Dashboard',
    icon: ChartColumnDecreasing,
    to: '/dashboard',
    active: true
  },
  {
    id: 'Dashboard VIP',
    label: 'Dashboard VIP',
    icon: Star,
    to: '/dashboard/vip'
  },
  {
    id: 'Ciudadanos',
    label: 'Ciudadanos',
    icon: Users,
    to: '/dashboard/citizen'
  },
  {
    id: 'Promotores',
    label: 'Promotores',
    icon: UserCheck,
    to: '/dashboard/promoters'
  },
  {
    id: 'Sectores',
    label: 'Sectores',
    icon: Building2,
    to: '/dashboard/community'
  },
  {
    id: 'Ubicaciones',
    label: 'Ubicaciones',
    icon: MapPin,
    to: '/dashboard/location'
  },
  {
    id: "Mapa",
    label: "Mapa",
    icon: Map,
    to: "/dashboard/map"
  },
  {
    id: 'Eventos',
    label: 'Eventos',
    icon: CalendarCheck2,
    to: '/dashboard/event'
  },
  {
    id: 'Servicio',
    label: 'Servicios',
    icon: HandPlatter,
    to: '/dashboard/service'
  },
  {
    id: 'Etiquetas',
    label: 'Etiquetas',
    icon: Tag,
    to: '/dashboard/tag'
  },
  {
    id: 'Usuario',
    label: 'Usuarios',
    icon: User,
    to: '/dashboard/users'
  },
  {
    id: 'Sectores Crudos',
    label: 'Sectores Crudos',
    icon: Table2,
    to: '/dashboard/sectores-crudo'
  }
];
