export interface Citizen {
  citizen_id?: number;
  first_name: string;
  last_name: string;
  dni: string;
  sex?: string;
  birthdate?: string;
  occupation?: string;
  email?: string;
  phone_number?: string;
  sector?: string;
  municipality?: string;
  address?: string;
  polling_station?: string;
  promoter_name?: string;
  vip?: boolean;
  id_community?: number;
  community?: { name: string };
  campaigns?: { title: string }[];
  tags?: Tag[];
}

export interface UserType {
  user_id?: number;
  first_name: string;
  last_name: string;
  email: string;
  password?: string;
  role_id?: number;
  role?: string;
  is_active?: boolean;
  created_by?: string | number | null;
  updated_by?: string | number | null;
}

export interface RoleType {
  role_id?: number;
  role_name: string;
  description?: string | null;
}

export interface CommunityType {
  community_id?: number;
  community_number: string;
  short_name: string;
  full_name?: string | null;
  google_maps_link?: string | null;
  location_id?: number;
  location?: string;
  sector_id?: number;
  sector?: string | null;
}

export interface SectorType {
  sector_id?: number;
  name: string;
  created_at?: string;
  _count?: { communities: number };
}

export interface EventType {
  event_id?: number;
  event_name: string;
  event_date: string;
  event_type?: string | null;
  description?: string | null;
  community_id?: number;
  community?: string;
  promoter?: string | null;
  promoter_id?: number | null;
}

export type CampaignType = EventType

export interface ServiceType {
  service_id?: number;
  service_name: string;
  description?: string | null;
  promoter?: string | null;
  promoter_id?: number | null;
}

export interface EventServiceType {
  event_id: number;
  service_id: number;
  notes?: string | null;
  event?: string;
  service?: string;
}

export interface CitizenServiceParticipationType {
  citizen_id: number;
  event_id: number;
  service_id: number;
  participation_date?: string | null;
  notes?: string | null;
  event?: string;
  service?: string;
  citizen?: string;
}

export interface LocationType {
  location_id?: number;
  location_name: string;
  google_maps_link: string;
  address?: string | null;
  classification_id?: number | null;
  classification?: string | null;
  community_id?: number | null;
  community_name?: string | null;
  community_number?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  created_at?: string;
}

export interface LocationClassificationType {
  classification_id?: number;
  name: string;
  created_at?: string;
  _count?: { locations: number };
}

export interface PetType {
  pet_id?: number;
  name: string;
  species: string;
  breed?: string | null;
  birthdate?: string | null;
  sex?: string | null;
  vaccination_status?: string | null;
  qr_card?: string | null;
  description?: string | null;
  status?: string | null;
  is_missing?: boolean | null;
  citizen_id?: number;
  owner?: string;
}

export interface Tag {
  tag_id?: number;
  tag_name: string;
  created_at?: string;
  updated_at?: string;
}
