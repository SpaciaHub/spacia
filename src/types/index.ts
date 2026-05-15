export type UserRole = 'student' | 'landlord' | 'agent' | 'admin'

export type VerificationStatus = 'unverified' | 'pending' | 'verified' | 'suspended'

export type PropertyType = 'single_room' | 'self_contain' | 'mini_flat' | 'flat' | 'shared_room'

export type FurnishingStatus = 'furnished' | 'semi_furnished' | 'unfurnished'

export type GenderPolicy = 'mixed' | 'female_only' | 'male_only'

export type ListingStatus = 'active' | 'pending' | 'rented' | 'expired' | 'flagged'

export interface User {
  id: string
  email: string
  full_name: string
  phone: string
  role: UserRole
  avatar_url?: string
  created_at: string
}

export interface Student extends User {
  role: 'student'
  university: string
  level: string
  student_id?: string
}

export interface Landlord extends User {
  role: 'landlord' | 'agent'
  business_name?: string
  nin?: string
  cac_number?: string
  verification_status: VerificationStatus
  universities: string[]
  rating: number
  total_reviews: number
}

export interface Listing {
  id: string
  landlord_id: string
  landlord: Landlord
  title: string
  property_type: PropertyType
  address: string
  nearest_university: string
  distance_minutes: number
  price_per_year: number
  availability_date: string
  min_stay_months: number
  rooms_available: number
  bathroom_type: 'shared' | 'private'
  furnishing: FurnishingStatus
  gender_policy: GenderPolicy
  utilities: string[]
  amenities: string[]
  house_rules: string
  photos: string[]
  has_360_tour: boolean
  tour_url?: string
  video_url?: string
  status: ListingStatus
  views: number
  inquiries: number
  created_at: string
}

export interface Message {
  id: string
  conversation_id: string
  sender_id: string
  content: string
  created_at: string
}

export interface Conversation {
  id: string
  listing_id: string
  listing: Listing
  student_id: string
  landlord_id: string
  last_message?: Message
  created_at: string
}

export interface ViewingRequest {
  id: string
  conversation_id: string
  listing_id: string
  student_id: string
  preferred_date: string
  message?: string
  status: 'pending' | 'confirmed' | 'declined'
  created_at: string
}

export interface Review {
  id: string
  listing_id: string
  landlord_id: string
  student_id: string
  student: Student
  rating: number
  accuracy_rating: number
  responsiveness_rating: number
  value_rating: number
  safety_rating: number
  comment: string
  created_at: string
}

export interface Report {
  id: string
  reporter_id: string
  reported_user_id?: string
  reported_listing_id?: string
  reason: 'scam' | 'misleading' | 'harassment' | 'fake_listing' | 'hidden_fee' | 'wrong_location' | 'already_rented' | 'unsafe_agent' | 'price_changed' | 'photos_dont_match' | 'other'
  evidence_url?: string
  status: 'pending' | 'reviewing' | 'resolved' | 'dismissed'
  created_at: string
}
