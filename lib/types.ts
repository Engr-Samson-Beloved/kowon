// ============================================================
// KÒ WÓN — Shared TypeScript Type Definitions
// Maps 1:1 with Supabase database tables
// ============================================================

export type UserRole = "customer" | "business" | "talent" | "admin" | "student" | "client";
export type DeliveryMode = "online" | "in_person" | "home_service" | "both";
export type ListingStatus = "draft" | "published" | "archived";
export type ServicePricingType = "fixed" | "starting_at" | "quote";
export type ProductDeliveryMode = "pickup" | "delivery" | "both";

export interface Profile {
  id: string;
  full_name: string;
  email: string | null;
  role: UserRole;
  slug: string | null;
  school: string | null;
  skill_category: string | null;
  company_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  portfolio_url: string | null;
  phone: string | null;
  location: string | null;
  service_area: string | null;
  operating_hours: string | null;
  delivery_mode: DeliveryMode | null;
  whatsapp_number: string | null;
  whatsapp_enabled: boolean;
  gallery_urls: string[];
  discovery_image_url?: string | null;
  storefront_theme?: "clay" | "indigo" | "forest";
  storefront_published?: boolean;
  rank: "Bronze" | "Silver" | "Gold Pro";
  is_verified: boolean;
  identity_verified: boolean;
  business_verified: boolean;
  is_subscribed: boolean;
  skills: string[];
  completed_jobs: number;
  avg_rating: number;
  total_reviews: number;
  total_earnings: number;
  total_spent: number;
  created_at: string;
  updated_at: string;
}

export interface Gig {
  id: string;
  artisan_id: string;
  title: string;
  description: string;
  category: string;
  skills: string[];
  starting_price: number;
  pricing_type: ServicePricingType;
  delivery_days: number;
  duration_label: string | null;
  delivery_mode: DeliveryMode;
  home_service: boolean;
  image_url: string | null;
  image_urls?: string[];
  video_url?: string | null;
  status: ListingStatus;
  is_active: boolean;
  avg_rating: number;
  total_reviews: number;
  total_orders: number;
  created_at: string;
  updated_at: string;
  // Joined relation
  artisan?: Profile;
}

export interface Product {
  id: string;
  artisan_id: string;
  title: string;
  description: string;
  category: string;
  price: number;
  image_url: string | null;
  image_urls?: string[];
  video_url?: string | null;
  in_stock: number;
  variants: string[];
  delivery_mode: ProductDeliveryMode;
  status: ListingStatus;
  is_active: boolean;
  total_sold: number;
  created_at: string;
  updated_at: string;
  // Joined relation
  artisan?: Profile;
}

export interface Project {
  id: string;
  client_id: string;
  title: string;
  description: string;
  category: string;
  budget: number;
  school_limit: string;
  deadline_days: number;
  status: "open" | "hired" | "completed" | "cancelled";
  created_at: string;
  updated_at: string;
  // Joined relations
  client?: Profile;
  proposals?: Proposal[] | { count: number }[];
}

export interface Proposal {
  id: string;
  project_id: string;
  artisan_id: string;
  bid_price: number;
  delivery_days: number;
  cover_letter: string;
  status: "pending" | "accepted" | "rejected" | "withdrawn";
  created_at: string;
  // Joined relations
  artisan?: Profile;
  project?: Project;
}

export interface Order {
  id: string;
  client_id: string;
  artisan_id: string;
  gig_id: string | null;
  product_id: string | null;
  project_id: string | null;
  proposal_id: string | null;
  title: string;
  amount: number;
  escrow_status: "locked" | "released" | "refunded" | "disputed";
  order_status: "in_progress" | "delivered" | "revision" | "completed" | "cancelled";
  milestone: string | null;
  delivery_deadline: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  // Joined relations
  client?: Profile;
  artisan?: Profile;
  gig?: Gig;
  product?: Product;
  project?: Project;
}

export interface Review {
  id: string;
  order_id: string;
  reviewer_id: string;
  reviewee_id: string;
  rating: number;
  comment: string | null;
  is_hidden?: boolean;
  created_at: string;
  // Joined relations
  reviewer?: Profile;
  reviewee?: Profile;
  order?: Order;
}

export interface Message {
  id: string;
  order_id: string;
  sender_id: string;
  content: string;
  attachment_url: string | null;
  attachment_name: string | null;
  is_system: boolean;
  created_at: string;
  // Joined relation
  sender?: Profile;
}

export interface VerificationRequest {
  id: string;
  user_id: string;
  verification_type: "identity" | "business";
  document_url: string;
  notes: string | null;
  status: "pending" | "approved" | "rejected";
  reviewed_at: string | null;
  created_at: string;
  user?: Profile;
}

export interface Enquiry {
  id: string;
  sender_id: string | null;
  recipient_id: string;
  sender_name: string;
  sender_email: string | null;
  sender_phone: string | null;
  listing_type: "profile" | "service" | "product";
  listing_id: string | null;
  listing_title: string | null;
  message: string;
  preferred_channel: "in_app" | "whatsapp";
  status: "new" | "replied" | "closed";
  created_at: string;
}

export interface Report {
  id: string;
  reporter_id: string | null;
  target_type: "profile" | "gig" | "product" | "project" | "review";
  target_id: string;
  reason: string;
  details: string | null;
  status: "open" | "reviewed" | "resolved" | "dismissed";
  admin_notes: string | null;
  created_at: string;
  reviewed_at: string | null;
}

export type BookingStatus =
  | "pending"
  | "accepted"
  | "rescheduled"
  | "declined"
  | "cancelled"
  | "in_progress"
  | "completed";

export interface Booking {
  id: string;
  customer_id: string;
  provider_id: string;
  gig_id: string | null;
  product_id: string | null;
  listing_title: string;
  customer_name: string;
  customer_phone: string | null;
  delivery_mode: "online" | "in_person" | "home_service";
  requested_date: string;
  requested_time: string;
  proposed_date: string | null;
  proposed_time: string | null;
  location_area: string | null;
  notes: string | null;
  provider_note: string | null;
  status: BookingStatus;
  arrival_confirmed_at: string | null;
  arrival_confirmed_by: string | null;
  completed_at: string | null;
  created_at: string;
  updated_at: string;
  customer?: Profile;
  provider?: Profile;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  type: "enquiry" | "booking" | "order" | "review" | "system";
  title: string;
  body: string | null;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

export interface ListingAnalytic {
  id: string;
  owner_id: string;
  target_type: "profile" | "gig" | "product";
  target_id: string;
  view_count: number;
  last_viewed_at: string;
}

// ============================================================
// UI Helper Types & Constants
// ============================================================

export type GigCategory =
  | "Code & Dev"
  | "Fashion & Crafts"
  | "Visual Media"
  | "Beauty & Style"
  | "Technical Services"
  | "Academics";

export const GIG_CATEGORIES: GigCategory[] = [
  "Code & Dev",
  "Fashion & Crafts",
  "Visual Media",
  "Beauty & Style",
  "Technical Services",
  "Academics",
];

export const SCHOOLS_FILTER = [
  "All",
  "UNILAG",
  "UI",
  "OAU",
  "UNIBEN",
  "FUTA",
  "UNILORIN",
  "ABU",
  "UNN",
  "LASU",
] as const;

export const NIGERIAN_UNIVERSITIES = [
  "University of Lagos (UNILAG)",
  "University of Ibadan (UI)",
  "Obafemi Awolowo University (OAU)",
  "Federal University of Technology Akure (FUTA)",
  "University of Benin (UNIBEN)",
  "University of Ilorin (UNILORIN)",
  "Ahmadu Bello University (ABU)",
  "University of Nigeria Nsukka (UNN)",
  "Lagos State University (LASU)",
  "Covenant University",
  "Babcock University",
  "Federal University of Technology Owerri (FUTO)",
] as const;

export const SKILL_CATEGORIES = [
  "Code & Web Development",
  "Tailoring & Fashion Design",
  "Photography & Editing",
  "Hairstyling & Makeup Glam",
  "Tutoring & Academic Writing",
  "Electrical & PC Repair",
  "Graphic Design & Branding",
  "Content Writing & Digital Marketing",
  "Catering & Events",
  "Cleaning & Home Maintenance",
] as const;

export const BUSINESS_CATEGORIES = [
  "Retail & E-Commerce",
  "Fashion & Apparel",
  "Technology & Software",
  "Media, Events & Creative Agency",
  "Food, Catering & Hospitality",
  "Beauty & Wellness",
  "Barber & Hair Salon",
  "Repairs & Trades",
  "Transport & Delivery",
  "Education & Training",
  "Real Estate & Construction",
  "Cleaning & Home Services",
  "Professional & Consulting Services",
  "Other Business",
] as const;

export const DELIVERY_MODE_LABELS: Record<DeliveryMode, string> = {
  online: "Online / Remote",
  in_person: "In-person / Walk-in",
  home_service: "Home service",
  both: "Online & In-person",
};
