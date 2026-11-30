export type Locale = 'en' | 'bn';

export interface LocalizedText {
  en: string;
  bn: string;
}

export interface ImageAsset {
  url: string;
  publicId: string;
  altText?: LocalizedText;
  originalFilename?: string;
  resourceType?: 'image';
  width?: number | null;
  height?: number | null;
  format?: string;
  bytes?: number | null;
}

export interface Seo {
  metaTitle: LocalizedText;
  metaDescription: LocalizedText;
  keywords: string[];
  ogImage: ImageAsset;
}

export interface ScheduleItem {
  day: string;
  startTime: string;
  endTime: string;
  room: string;
  isAvailable: boolean;
}

export interface OpeningHour {
  day: string;
  open: string;
  close: string;
  closed: boolean;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  pagination?: Pagination;
}

export type ContentStatus = 'published' | 'draft' | 'archived';
export type ActiveStatus = 'active' | 'inactive';
export type MessageStatus = 'new' | 'read' | 'resolved' | 'archived';

export interface DepartmentRef {
  id: string;
  name: LocalizedText;
  slug: string;
  status?: ActiveStatus;
}

export interface Department {
  id: string;
  name: LocalizedText;
  slug: string;
  description: LocalizedText;
  image: ImageAsset;
  icon: string;
  status: ActiveStatus;
  displayOrder: number;
  code?: string;
  featured?: boolean;
  /** Number of published diagnostic tests in this department, when known. */
  testCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface Doctor {
  id: string;
  name: LocalizedText;
  slug: string;
  department: DepartmentRef | null;
  designation: LocalizedText;
  qualification: LocalizedText;
  specialization: LocalizedText;
  biography: LocalizedText;
  experienceYears: number;
  registrationNumber: string;
  registrationCouncil: string;
  image: ImageAsset;
  visitingSchedule: ScheduleItem[];
  appointmentPhone: string;
  whatsapp: string;
  email: string;
  featured: boolean;
  status: ContentStatus;
  displayOrder: number;
  seo: Seo;
  createdAt: string;
  updatedAt: string;
}

export interface TestCategoryRef {
  id: string;
  name: LocalizedText;
  slug: string;
  status?: ActiveStatus;
}

export interface TestCategory {
  id: string;
  name: LocalizedText;
  slug: string;
  description: LocalizedText;
  image: ImageAsset;
  status: ActiveStatus;
  displayOrder: number;
  departmentId?: DepartmentRef | string | null;
  code?: string;
  featured?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DiagnosticTest {
  id: string;
  name: LocalizedText;
  slug: string;
  image?: ImageAsset;
  code?: string;
  category: TestCategoryRef | null;
  departmentId?: DepartmentRef | null;
  categoryIds?: TestCategoryRef[];
  price: number | null;
  discountPrice: number | null;
  /** Whether a price is explicitly configured (vs "contact for pricing"). */
  priceConfigured?: boolean;
  description: LocalizedText;
  preparation: LocalizedText;
  /** Plain-text preparation instructions (English). */
  preparationInstructions?: string;
  /** Plain-text preparation instructions (Bangla). */
  preparationInstructionsBn?: string;
  sampleType: string;
  specimenType?: string;
  sampleRequirements?: string;
  reportingTime: string;
  reportDeliveryTime?: string;
  reportDeliveryMinutes?: number | null;
  fastingDuration?: number | null;
  fastingRequired: boolean;
  fastingHours: number;
  keywords: string[];
  featured: boolean;
  popular?: boolean;
  availability?: boolean;
  status: ContentStatus;
  displayOrder: number;
  seo: Seo;
  createdAt: string;
  updatedAt: string;
}

export type TestCompleteness = 'complete' | 'incomplete';
export type TestReviewStatus = 'needs_review' | 'reviewed' | 'not_reviewed';
export type TestQualityField =
  | 'price'
  | 'sampleType'
  | 'sampleRequirements'
  | 'reportReadyTime'
  | 'image';
export type TestQualityExemptionField = 'sampleRequirements' | 'image';

export interface TestQualityExemption {
  field: TestQualityExemptionField;
  reason: string;
}

export interface TestDataQuality {
  completeness: TestCompleteness;
  reviewStatus: TestReviewStatus;
  missingFields: TestQualityField[];
  notApplicable: TestQualityExemption[];
  relationshipIssues: string[];
  reviewReason: string;
}

export interface TestQualitySummary {
  total: number;
  complete: number;
  incomplete: number;
  needsReview: number;
  reviewed: number;
  notReviewed: number;
  missingPrice: number;
  missingSampleType: number;
  missingSampleRequirements: number;
  missingReportReadyTime: number;
  missingImage: number;
  invalidRelationships: number;
  notApplicableSampleRequirements: number;
  notApplicableImage: number;
}

export interface Service {
  id: string;
  title: LocalizedText;
  slug: string;
  shortDescription: LocalizedText;
  description: LocalizedText;
  image: ImageAsset;
  icon: string;
  status: ContentStatus;
  featured: boolean;
  displayOrder: number;
  seo: Seo;
  createdAt: string;
  updatedAt: string;
}

export type PageType =
  | 'about'
  | 'contact'
  | 'patient-guide'
  | 'privacy-policy'
  | 'terms'
  | 'custom';

export interface Page {
  id: string;
  title: LocalizedText;
  slug: string;
  type: PageType;
  excerpt: LocalizedText;
  content: LocalizedText;
  seo: Seo;
  status: 'published' | 'draft';
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface GalleryItem {
  id: string;
  title: LocalizedText;
  category: string;
  image: ImageAsset;
  caption: LocalizedText;
  displayOrder: number;
  status: ActiveStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Faq {
  id: string;
  question: LocalizedText;
  answer: LocalizedText;
  category: string;
  displayOrder: number;
  status: 'published' | 'draft';
  createdAt: string;
  updatedAt: string;
}

export type TestimonialStatus = 'pending' | 'approved' | 'rejected';

export interface Testimonial {
  id: string;
  name: string;
  designation: LocalizedText;
  message: LocalizedText;
  rating: number;
  image: ImageAsset;
  isVisible: boolean;
  status?: TestimonialStatus;
  source?: 'patient' | 'admin';
  email?: string;
  publicationConsent?: boolean;
  consentedAt?: string | null;
  submittedAt?: string;
  reviewedAt?: string | null;
  reviewedBy?: string;
  rejectionReason?: string;
  moderationNotes?: string;
  publishedAt?: string | null;
  displayOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface TestimonialStats {
  total: number;
  pending: number;
  approved: number;
  published: number;
  rejected: number;
}

export interface HealthPackage {
  id?: string;
  slug: string;
  name: LocalizedText;
  audience: LocalizedText;
  description: LocalizedText;
  details: LocalizedText;
  image: ImageAsset;
  tests: DiagnosticTest[];
  price: number;
  discountPrice: number | null;
  status: ContentStatus;
  displayOrder: number;
}

export interface DoctorHeroSlide {
  doctor: Doctor;
  description: LocalizedText;
  enabled: boolean;
  displayOrder: number;
}

export interface FeatureItem {
  title: LocalizedText;
  description: LocalizedText;
  icon: string;
}

export interface NavigationItem {
  label: LocalizedText;
  href: string;
  enabled: boolean;
  displayOrder: number;
}

export interface Homepage {
  id: string;
  key: string;
  hero: {
    title: LocalizedText;
    subtitle: LocalizedText;
    description: LocalizedText;
    image: ImageAsset;
    imageAlt: LocalizedText;
    ctaLabel: LocalizedText;
    ctaLink: string;
    secondaryCtaLabel: LocalizedText;
    secondaryCtaLink: string;
  };
  about: {
    overview: LocalizedText;
    mission: LocalizedText;
    vision: LocalizedText;
    image: ImageAsset;
    imageAlt: LocalizedText;
  };
  doctorHeroSlides: DoctorHeroSlide[];
  navigation: NavigationItem[];
  seo: Seo;
  featuredDoctors: Doctor[];
  featuredTests: DiagnosticTest[];
  services: Service[];
  whyChooseUs: FeatureItem[];
  facilities: FeatureItem[];
  gallery: GalleryItem[];
  testimonials: Testimonial[];
  faqs: Faq[];
  healthPackages: HealthPackage[];
  sectionOrder: string[];
  status: ContentStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Settings {
  centerName: string;
  address: LocalizedText;
  phone: string;
  whatsapp: string;
  email: string;
  openingHours: OpeningHour[];
  socialLinks: {
    facebook?: string;
    instagram?: string;
    youtube?: string;
    linkedin?: string;
    x?: string;
  };
  logo: ImageAsset;
  favicon: ImageAsset;
  defaultLanguage: Locale;
  testCatalogDefaultSort?:
    | 'recommended'
    | 'name-asc'
    | 'price-asc'
    | 'price-desc'
    | 'popular'
    | 'newest'
    | 'fastest-report';
  currency: string;
  mapLink: string;
  updatedBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  status: MessageStatus;
  adminNotes: string;
  readAt: string | null;
  resolvedAt: string | null;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image?: string | null;
  role: string;
  banned: boolean;
  banReason?: string | null;
  banExpires?: string | null;
  phone?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Role {
  id: string;
  name: string;
  label: string;
  description: string;
  permissions: string[];
  isSystem: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ActivityLog {
  id: string;
  actorId: string;
  actorName: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  resource: string;
  resourceId: string;
  description: string;
  metadata: Record<string, unknown>;
  ip: string;
  userAgent: string;
  createdAt: string;
}

export interface DashboardCounts {
  doctors: { total: number; published: number };
  departments: number;
  tests: number;
  testStatuses: { published: number; draft: number; archived: number };
  testAvailability: { available: number; unavailable: number };
  testCategories: number;
  services: number;
  pages: number;
  gallery: number;
  faqs: number;
  testimonials: number;
  messages: { total: number; new: number };
  activityLogs: number;
  users: { total: number; activeAdmins: number };
}

export interface DashboardData {
  counts: DashboardCounts;
  recentActivity: ActivityLog[];
  recentMessages: ContactMessage[];
}

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: string;
  emailVerified?: boolean;
  banned?: boolean;
  phone?: string;
}

export interface MeResponse {
  user: SessionUser;
  session: { id: string; expiresAt: string };
  permissions?: string[];
}

export interface UploadResult {
  url: string;
  publicId: string;
  format?: string;
  width?: number;
  height?: number;
}
