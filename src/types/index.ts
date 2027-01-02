/**
 * DTOs mirroring the Spring Boot REST API. Enum values use the
 * UPPER_SNAKE_CASE that Jackson serializes Java enums to by default.
 * Dates are ISO-8601 strings (LocalDateTime / Instant).
 */

import { t } from '@/lib/t'
import type { BusinessKind } from '../lib/staff'

/** Canonical category/skill set for gigs, gigsters and gigster services. */
export type JobCategory =
  | 'ERRANDS_DELIVERY'
  | 'HOME_REPAIR'
  | 'CLEANING'
  | 'EVENTS'
  | 'DIGITAL_ADMIN'
  | 'BEAUTY_GROOMING'
  | 'APPLIANCE_AIRCON'
  | 'MOVING_HAULING'
  | 'CAREGIVING_PET'
  | 'TUTORING_LESSONS'
  | 'PHOTOGRAPHY_MEDIA'
  | 'OTHER'

/** Background of a gig without a photo. */
export type CardColor = 'GREEN' | 'TEAL' | 'BLUE' | 'PURPLE' | 'PINK' | 'RED' | 'ORANGE' | 'BLACK'
export type CardDesign = 'PAPER' | 'HILLS' | 'BUBBLES' | 'ICONS'

export type CompensationType = 'FIXED' | 'HOURLY'

/** Rate type preference for gigsters — displayed without any currency/peso amounts. */
export type GigsterRateType = 'hourly' | 'per_gig' | 'both'

export type PaymentMethod = 'CASH' | 'GCASH'

export type JobTiming = 'URGENT' | 'SCHEDULED' | 'FLEXIBLE'

export type JobStatus = 'OPEN' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED'

export type ApplicationStatus = 'INVITED' | 'PENDING' | 'SCREENING' | 'OFFERED' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED'

export type ReportStatus = 'PENDING' | 'APPEALED' | 'REFUNDED' | 'RESOLVED' | 'REJECTED'

export type ReportType = 'GIG_REPORT' | 'CHAT_REPORT' | 'USER_REPORT' | 'LISTING_REPORT'

export type AppealStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

export type Role = 'USER' | 'ADMIN'
export type GigSourceType = 'STANDARD' | 'MERCHANT' | 'SERVICE'
export type GigVisibility = 'PUBLIC' | 'DIRECT'
export type MerchantCategory = 'FOOD' | 'DRINKS' | 'RETAIL' | 'BAKERY' | 'OTHER'
export type ServiceCategory = 'PLUMBING' | 'AIRCON' | 'ELECTRICAL' | 'CLEANING' | 'CARPENTRY' | 'PAINTING' | 'APPLIANCE_REPAIR' | 'OTHER'

export type ChatMessageType = 'text' | 'photo' | 'system' | 'marker' | 'report' | 'appeal'

export interface Pin {
  lat: number
  lng: number
  label?: string | null
  barangay?: string | null
  city?: string | null
}

/** A report filed against the other party of a gig or chat thread. */
export interface ReportDTO {
  id: number
  reporterId: number
  targetUserId: number
  jobId: number
  applicationId: number | null
  type?: ReportType
  /** USER_REPORT / LISTING_REPORT only. */
  targetKind?: 'GIG' | 'MERCHANT' | 'SERVICE' | 'PROPERTY' | null
  targetId?: number | null
  reason: string
  note?: string
  status: ReportStatus
  /** When the report was filed. */
  reportedAt: string | null
  /** reportedAt + 24 hours for client-reported gigster cancellations / no-shows. */
  appealDeadline: string | null
  appealReason?: string
  appealedAt: string | null
  refunded: boolean
  refundedAt: string | null
}

/** Evidence attached to an appeal (stored as data URLs in the mock layer). */
export interface AppealEvidence {
  id: string
  name: string
  type: string
  size: number
  url: string
}

export interface AppealDTO {
  id: number
  reportId: number
  appellantId: number
  reason: string
  evidence: AppealEvidence[]
  status: AppealStatus
  createdAt: string
  reviewedAt: string | null
}

/** Lightweight user projection embedded in jobs, applications and reviews. */
export interface UserSummaryDTO {
  id: number
  fullName: string
  firstName: string
  lastName: string
  avatarUrl: string | null
  barangay: string
  city: string
  phoneVerified: boolean
  idVerified?: boolean
  ratingAverage: number
  ratingCount: number
  completedGigs?: number
  isNegotiable?: boolean
  availableDays?: string[]
  rateType?: GigsterRateType
  /** 0 = active now, else minutes since they last used wegotcha. Nothing when hidden or over 30 days. */
  activeMinutesAgo?: number | null
}

export interface UserDTO extends UserSummaryDTO {
  /** Off = others do not see when this person is active. Only on the user's own profile. */
  showActive?: boolean
  /** False when they joined with Google and have not set a password. */
  hasPassword?: boolean
  email: string | null
  phone?: string | null
  /** Raw backend avatar field. `avatarUrl` is derived from this in the mapper. */
  profileImage?: string | null
  bio: string
  role: Role
  enabled: boolean
  skills: string[]
  viberNumber?: string | null
  whatsappNumber?: string | null
  messengerUsername?: string | null
  /** A username, or a mobile number that starts with 09. */
  telegram?: string | null
  gigCoins: number
  createdAt: string
  /** Home pin — only populated on /users/me; never on public user DTOs. */
  homeLat?: number | null
  homeLng?: number | null
  /** Legal version the user accepted; compared with LEGAL_VERSION by the terms gate. */
  acceptedTermsVersion?: string | null
  /** Where people pay this person; only on the user's own /users/me. */
  gcashAccountName?: string | null
  gcashNumber?: string | null
  gcashQrUrl?: string | null
}

/** Only returned by the API once an application has been SCREENING or ACCEPTED. */
export interface ContactInfoDTO {
  phoneNumber: string
  viberNumber: string | null
  whatsappNumber?: string | null
  messengerUsername: string | null
  telegram?: string | null
  /** The hired person's GCash, only while the gig is in progress. */
  gcashAccountName?: string | null
  gcashNumber?: string | null
  gcashQrUrl?: string | null
}

export interface JobPostDTO {
  id: number
  title: string
  description: string
  category: JobCategory
  compensationType: CompensationType
  /** Pesos. Fixed total or hourly rate depending on compensationType. */
  amount: number
  paymentMethods: PaymentMethod[]
  barangay: string
  city: string
  /** False: the gig has no fixed place. The exact place is `location`, sent only after both accept. */
  hasPlace?: boolean | null
  landmark: string
  timing: JobTiming
  scheduledAt: string | null
  estimatedDuration: string | null
  status: JobStatus
  poster: UserSummaryDTO
  applicantCount: number
  acceptedApplicationId: number | null
  images: string[]
  /** Null: the category's color. */
  cardColor?: CardColor | null
  cardDesign?: CardDesign | null
  createdAt: string
  updatedAt: string
  isNegotiable?: boolean
  /** Set when a cancellation/no-show report has been filed on this gig. */
  reportId?: number
  /** When the report was filed (client-reported gigster cancellations / no-shows). */
  reportedAt?: string | null
  /** reportedAt + 24 hours; the appeal window for the reported party. */
  appealDeadline?: string | null
  /** Whether 1 GigCoin was already refunded for this cancellation. */
  gigCoinRefunded?: boolean
  /** The booked provider or gigster declined this direct booking. */
  declinedAt?: string | null
  /** When the client's arrival code was used; no-show reports stop here. */
  arrivedAt?: string | null
  /** When the client last said the work is not finished, which stops the automatic closing. */
  notFinishedAt?: string | null
  /** When the worker said the work is done. The client then has 24 hours to object. */
  workerDoneAt?: string | null
  /** Hourly gigs: the hours the pay and the fee are counted with. */
  hoursWorked?: number | null
  /** Poster only: the question to answer on the gig page. */
  ownerPrompt?: 'STILL_NEEDED' | 'NO_APPLICANTS' | null
  refundedAt?: string | null
  /** Whether the current viewer (poster) already submitted a no-show report for this gig. */
  reportedByMe?: boolean
  sourceType?: GigSourceType
  visibility?: GigVisibility
  targetProviderId?: number | null
  /** Set on a direct booking made from a gigster's service list. */
  targetGigsterId?: number | null
  /** Who and what a direct booking is for, in my own lists. The number comes only to the client, while the work is on. */
  booked?: { name: string; avatarUrl: string | null; photo: string | null; phone: string | null } | null
  orderItems?: OrderItemDTO[]
  itemSubtotal?: number
  serviceFee?: number
  /** Provider service jobs: saved service fee percent, peso amount, and service rate + fee. */
  platformFeePercent?: number | null
  platformFee?: number
  clientTotal?: number | null
  isScreened?: boolean
  screeningUnlockCost?: number | null
  screeningFeePaid?: number | null
  screeningUnlockedAt?: string | null
  /** Venue pin for a service, gigster or open gig. Poster, admin, booked worker and accepted applicant only. */
  location?: Pin | null
  distanceKm?: number | null
}

export interface ScreeningUnlockResponse {
  job: JobPostDTO
  currentBalance: number
  screeningFee: number
}

export type SavedKind = 'GIG' | 'GIGSTER' | 'MERCHANT' | 'SERVICE' | 'PROPERTY'

/** Something a person saved to find again. */
export interface FavoriteDTO {
  kind: SavedKind
  id: number
  name: string
  image: string | null
  /** Null for a gig: its place is a pin, not an address. */
  area: string | null
  ratingAverage: number | null
  ratingCount: number | null
  /** What a gig pays; null for the rest. */
  amount: number | null
  /** False for a gig that was taken or closed. */
  open: boolean
}

/** Profile > Invites and promo codes. `on` is false while the admin has both amounts at 0. */
export interface InviteDTO {
  on: boolean
  code: string
  inviterCoins: number
  friendCoins: number
  joined: number
  finished: number
  earned: number
}

export interface OrderItemDTO {
  productId: number
  productName: string
  quantity: number
  unitPrice: number
  notes?: string | null
}

export interface MerchantProductDTO {
  id: number
  merchantId: number
  name: string
  description: string | null
  image: string | null
  price: number
  inStock: boolean
  sortOrder: number
}

export interface MerchantDTO {
  id: number
  ownerId: number
  name: string
  tagline: string | null
  bannerImage: string | null
  categories: MerchantCategory[]
  barangay: string
  city: string
  isOpen: boolean
  isVerified: boolean
  isActive: boolean
  ratingAverage: number
  ratingCount: number
  prepTimeMin: number
  prepTimeMax: number
  /** "HH:mm", Manila time. */
  openTime: string
  /** "HH:mm", Manila time. */
  closeTime: string
  /** True when the store accepts orders any time its open switch is on. */
  open24Hours: boolean
  /** The open switch is on and the current Manila time is inside the open window. */
  acceptingOrders: boolean
  /** False while the store has no GCash details. */
  canReceivePayment?: boolean
  /** Only on the store's own page: a rider was last seen close enough to deliver from here. */
  ridersNearby?: boolean | null
  /** Owner only (GET /merchants/me); never sent on the public store page. */
  gcashAccountName?: string | null
  gcashNumber?: string | null
  gcashQrUrl?: string | null
  /** Per-merchant gig post cost override; null falls back to the standard gig post cost. */
  gigPostCost: number | null
  screeningUnlockCost: number | null
  /** Store pin; null until the owner sets it, and ordering is hidden until then. */
  lat: number | null
  lng: number | null
  /** Percent of the item total charged in GigCoins when an order is delivered. */
  completionFeePercent: number
  createdAt: string
  updatedAt: string
  products: MerchantProductDTO[]
}

export interface ServicePackageDTO {
  id: number
  providerId: number
  name: string
  description: string | null
  image: string | null
  rate: number
  estimatedDuration: string | null
  isActive: boolean
  sortOrder: number
}

/** A gigster's own priced service item shown on the Gigsters tab. */
export interface GigsterServiceDTO {
  id: number
  gigsterId: number
  name: string
  /** Skill this service belongs to; null on services created before skills were linked. */
  skill: JobCategory | null
  description: string | null
  image: string | null
  /** More photos of past work, after the main one. */
  photos?: string[]
  rate: number
  estimatedDuration: string | null
  isActive: boolean
  sortOrder: number
}

export interface GigsterServiceRequest {
  name: string
  skill: JobCategory
  description?: string | null
  image?: string | null
  photos?: string[]
  rate: number
  estimatedDuration?: string | null
  isActive?: boolean
  sortOrder?: number
}

export interface ServiceProviderDTO {
  /** Straight-line km from the caller's home pin; the provider's own pin is never sent. */
  distanceKm?: number | null
  id: number
  ownerId: number
  name: string
  bio: string | null
  thumbnailImage: string | null
  category: ServiceCategory
  barangay: string
  city: string
  lat?: number | null
  lng?: number | null
  isAvailable: boolean
  isVerified: boolean
  isActive: boolean
  ratingAverage: number
  ratingCount: number
  responseTimeEstimate: string | null
  startingRate: number
  /** Service fee percent the client pays on top. */
  serviceFeePercent?: number | null
  /** Per-service gig post cost override; null falls back to the standard gig post cost. */
  gigPostCost: number | null
  createdAt: string
  updatedAt: string
  packages: ServicePackageDTO[]
}

export type PropertyType = 'APARTMENT' | 'HOTEL' | 'RESORT'
export type StayStatus = 'PENDING' | 'AWAITING_PAYMENT' | 'CONFIRMED' | 'CHECKED_IN' | 'COMPLETED' | 'CANCELLED' | 'NO_SHOW'

export interface PropertySearchParams {
  q?: string
  type?: PropertyType
  city?: string
  barangay?: string
  /** ISO dates; both are needed to filter by availability. checkOut is exclusive. */
  checkIn?: string
  checkOut?: string
  guests?: number
  page?: number
  size?: number
  /** Only stays the viewer saved. */
  saved?: boolean
}

export interface RoomTypeDTO {
  id: number
  name: string
  description: string | null
  photos: string[]
  pricePerNight: number
  maxGuests: number
  unitCount: number
  isActive: boolean
  /** Free rooms for the requested dates; null when no dates were sent. */
  freeUnits: number | null
  /** Nights ("YYYY-MM-DD") with no room left; only on the stay's own page. */
  bookedNights?: string[] | null
}

export interface PropertyDTO {
  id: number
  ownerId: number
  ownerName: string
  name: string
  type: PropertyType
  description: string | null
  thumbnailImage: string | null
  photos: string[]
  barangay: string
  city: string
  lat: number | null
  lng: number | null
  checkInTime: string | null
  checkOutTime: string | null
  isVerified: boolean
  isActive: boolean
  ratingAverage: number
  ratingCount: number
  /** Cheapest active room price per night; null when no active room. */
  fromPrice: number | null
  /** Service fee percent the guest pays on top of the stay total (default 10). */
  completionFeePercent?: number | null
  /** Part of the stay paid up front: 0, 20, 30 or 50. Missing on an older server. */
  downpaymentPercent?: number
  rooms: RoomTypeDTO[]
}

export interface CreatePropertyRequest {
  name: string
  type: PropertyType
  description?: string | null
  thumbnailImage?: string | null
  photos?: string[]
  barangay: string
  city: string
  lat?: number | null
  lng?: number | null
  checkInTime?: string | null
  checkOutTime?: string | null
  downpaymentPercent?: number
}

export type UpdatePropertyRequest = CreatePropertyRequest & { isActive?: boolean }

export interface RoomTypeRequest {
  name: string
  description?: string | null
  photos?: string[]
  pricePerNight: number
  maxGuests: number
  unitCount: number
  isActive?: boolean
}

export interface RoomBlockDTO {
  id: number
  roomTypeId: number
  startDate: string
  endDate: string
  units: number
  note: string | null
}

export interface RoomBlockRequest {
  startDate: string
  endDate: string
  units: number
  note?: string | null
}

export interface CreateStayRequest {
  roomTypeId: number
  checkIn: string
  checkOut: string
  quantity: number
  guests: number
  paymentMethod: PaymentMethod
}

export interface StayBookingDTO {
  id: number
  status: StayStatus
  property: {
    id: number
    name: string
    type: PropertyType
    thumbnailImage: string | null
    city: string
    barangay: string
    checkInTime: string | null
    checkOutTime: string | null
    /** For directions; only while the stay is confirmed or checked in. Null: the stay has no pin. Missing on an older server. */
    location?: { lat: number; lng: number } | null
  }
  /** photo: missing on an older server. */
  roomType: { id: number; name: string; photo?: string | null }
  /** phone: only for the host, while the stay is confirmed or checked in. */
  guest: { id: number; fullName: string; avatarUrl: string | null; phone?: string | null }
  ownerId: number
  quantity: number
  guests: number
  checkIn: string
  checkOut: string
  nights: number
  totalPrice: number
  serviceFeePercent: number | null
  /** Service fee in pesos included in clientTotal; 0 on old bookings. */
  serviceFee: number
  /** totalPrice + serviceFee: what the guest pays the host. */
  clientTotal: number
  /** Pending counter price (booking stays PENDING while countered); null when none. */
  counterTotal: number | null
  /** Who sent the pending counter. */
  counterParty: 'OWNER' | 'GUEST' | null
  /** Counters made so far; 0 = none. Send back with counter/accept (stale -> 409). */
  counterRound: number
  /** Price the guest first requested. */
  originalTotal: number
  /** Counters are only allowed when true. */
  negotiable: boolean
  paymentMethod: PaymentMethod
  downpaymentPercent: number
  downpaymentAmount: number
  paymentDeadline: string | null
  paymentSubmittedAt: string | null
  paymentReference: string | null
  paymentProofUrl: string | null
  paymentConfirmedAt: string | null
  /** Pesos the host must return; 0 when the host keeps it, null when nothing was paid. */
  downpaymentRefund: number | null
  /** The host's GCash: only for the guest, from accepted until check-out. */
  hostGcashAccountName: string | null
  hostGcashNumber: string | null
  hostGcashQrUrl: string | null
  /** When the guest said "I was there" about a no-show. */
  noShowDisputedAt?: string | null
  cancelReason: string | null
  cancelledByOwner: boolean
  threadId: number | null
  createdAt: string
}

export interface CancelStayRequest {
  /** Required when the property owner cancels. */
  reason?: string
}

export interface PropertyBookingDTO {
  id: number
  roomTypeId: number
  roomTypeName: string
  guestId: number
  guestName: string
  quantity: number
  checkIn: string
  checkOut: string
  guests: number
  paymentMethod: PaymentMethod
  totalPrice: number
  status: StayStatus
}

export interface AdminStayDTO {
  id: number
  status: StayStatus
  propertyId: number
  propertyName: string
  ownerId: number
  ownerName: string
  guestId: number
  guestName: string
  roomTypeName: string
  quantity: number
  checkIn: string
  checkOut: string
  totalPrice: number
  paymentMethod: PaymentMethod
  downpaymentAmount: number
  paymentReference: string | null
  paymentProofUrl: string | null
  paymentConfirmedAt: string | null
  downpaymentRefund: number | null
  /** To compare with the host's ID-checked name. */
  ownerGcashName: string | null
  cancelReason: string | null
  cancelledByOwner: boolean
  createdAt: string
}

export interface AdminOrderSearchParams {
  /** Order number, store or customer name. */
  q?: string
  status?: MerchantOrderStatus
  startDate?: string
  endDate?: string
  page?: number
  size?: number
}

export interface AdminProductSearchParams {
  q?: string
  inStock?: boolean
  merchantId?: number
  page?: number
  size?: number
}

export interface AdminProductDTO {
  id: number
  name: string
  image: string | null
  price: number
  inStock: boolean
  updatedAt: string | null
  merchantId: number
  merchantName: string
}

export interface AdminStaySearchParams {
  status?: StayStatus
  propertyId?: number
  from?: string
  to?: string
  q?: string
  page?: number
  size?: number
}

export interface ApplicantDTO extends UserSummaryDTO {
  skills: string[]
  completedGigs?: number
}

export type OfferParty = 'POSTER' | 'APPLICANT'
export type OfferStatus = 'PENDING_POSTER' | 'PENDING_APPLICANT' | 'ACCEPTED' | 'REJECTED'

export interface OfferEntry {
  senderRole: OfferParty
  amount: number
  note: string | null
  createdAt: string
  status: 'PENDING' | 'SUPERSEDED' | 'ACCEPTED' | 'REJECTED' | 'WITHDRAWN'
}

export interface ApplicationDTO {
  id: number
  jobId: number
  /** Embedded on "Applied by me" responses so the list can render without extra calls. */
  job: JobPostDTO | null
  applicant: ApplicantDTO
  applicantCompletedGigs?: number
  pitch: string
  /** Price currently on the table (the gigster's opening quote or the latest counteroffer); null = posted budget. */
  quoteAmount: number | null
  /** Who proposed quoteAmount. */
  offerBy?: OfferParty | null
  /** Whose turn it is in the price negotiation, or how it ended. Null when no price was ever quoted. */
  offerStatus?: OfferStatus | null
  /** Counteroffers made so far; capped at maxOfferRounds. */
  offerRound?: number
  maxOfferRounds?: number
  /** Send back with accept/counter/withdraw; the server rejects it if the price has changed since. */
  activeOfferId?: number | null
  offerHistory?: OfferEntry[]
  status: ApplicationStatus
  /** Applicant contact, visible to the poster when SCREENING or ACCEPTED. */
  applicantContact: ContactInfoDTO | null
  /** Poster contact, visible to the applicant when SCREENING or ACCEPTED. */
  posterContact: ContactInfoDTO | null
  createdAt: string
  /** True when the current viewer (applicant) already submitted a no-show report for this application. */
  reportedByMe?: boolean
}

/**
 * A 1:1 live chat between the client (job poster) and a jobseeker
 * (applicant). One thread per application, so `id === applicationId`.
 */
export interface ChatThreadDTO {
  id: number
  jobId: number
  jobTitle: string
  jobStatus: JobStatus
  applicationId: number
  applicationStatus: ApplicationStatus
  posterId: number
  otherUser: UserSummaryDTO
  lastMessage: string | null
  lastMessageAt: string | null
  unreadCount: number
  updatedAt: string
  /** True when the thread carries a cancellation/no-show report or appeal notice. */
  hasReportNotice?: boolean
  /** False until a human message or price marker exists; the Inbox hides such threads. Undefined counts as true. */
  hasConversation?: boolean
  /** Set once the conversation auto-closed (6 h after it ended); the thread is then read-only. */
  closedAt?: string | null
  /** The caller is staff answering for the business owner. */
  asStaff?: boolean | null
  /** A provider or gigster was booked, rather than a gig posted. Null for stays and orders. */
  serviceBooking?: boolean | null
}

export interface ChatMessageDTO {
  id: number
  threadId: number
  senderId: number
  body: string
  createdAt: string
  /** ISO timestamp when the recipient read the message, or null if unread. */
  readAt: string | null
  /** `text` for ordinary chat messages; `system`/`report`/`appeal` for notification cards. */
  type?: ChatMessageType
  /** Structured payload for photo/system/report/appeal messages (JSON string). */
  data?: string
}

export interface ReviewDTO {
  id: number
  workType: 'STANDARD' | 'INVITE' | 'DIRECT_BOOKING'
  workId: number
  reviewer: UserSummaryDTO
  revieweeId: number
  rating: number
  comment: string
  photos?: string[] | null
  createdAt: string
}

/** GET /notifications row. `type` is APPLICATION, OFFER, GIG, NEARBY_GIG, NEARBY_DELIVERY, SERVICE, STAY, ORDER, WALLET, REPORT, ACCOUNT or RIDER_JOB. */
export interface NotificationDTO {
  id: number
  type: string
  title: string
  body: string
  link: string | null
  readAt: string | null
  createdAt: string
  /** The person behind it. Null for messages from wegotcha itself. */
  actorId?: number | null
  actorName?: string | null
  actorAvatarUrl?: string | null
}

/** POST /push/subscribe body (from PushSubscription.toJSON()). */
export interface PushSubscriptionRequest {
  endpoint: string
  keys: { p256dh: string; auth: string }
}

/** Shape of org.springframework.data.domain.Page<T> serialized by Jackson. */
export interface Page<T> {
  content: T[]
  totalElements: number
  totalPages: number
  number: number
  size: number
  first: boolean
  last: boolean
  numberOfElements: number
  empty: boolean
}

/** Default Spring Boot error body. */
export interface ApiErrorDTO {
  timestamp: string
  status: number
  error: string
  message: string
  path: string
}

// ---------- Requests ----------

export interface LoginRequest {
  /** Email address (backend expects email). */
  email: string
  password: string
}

export interface RegisterRequest {
  email: string
  password: string
  firstName: string
  lastName: string
  /** The user ticked that they are 18 or older. */
  adult: boolean
  /** The 6-digit code from requestEmailCode. */
  emailCode: string
  /** Must equal LEGAL_VERSION; the backend rejects a missing or stale value with 400. */
  acceptedTermsVersion?: string
}

/** POST /reports/target — a user profile or listing report. */
export interface CreateTargetReportRequest {
  type?: 'USER_REPORT' | 'LISTING_REPORT'
  targetUserId?: number
  /** GIG, MERCHANT, SERVICE or PROPERTY. Listing reports only. */
  targetKind?: 'GIG' | 'MERCHANT' | 'SERVICE' | 'PROPERTY'
  targetId?: number
  reason: string
  note?: string
}

/** One problem the app or website hit, however many times. */
export interface PromoCodeDTO {
  id: number
  code: string
  coins: number
  maxUses: number
  used: number
  lastDay: string | null
  active: boolean
}

export interface CrashReportDTO {
  id: number
  source: 'APP' | 'WEB'
  version: string | null
  place: string | null
  message: string
  stack: string | null
  seenCount: number
  firstSeenAt: string
  lastSeenAt: string
}

export interface ForgotPasswordRequest {
  email: string
}

export interface GoogleLoginRequest {
  idToken: string
  firstName?: string
  lastName?: string
  adult?: boolean
  acceptedTermsVersion?: string
  emailCode?: string
}

/** NEW: ask for name, age and terms. CODE_NEEDED: a code was emailed. auth comes only with SIGNED_IN. */
export interface GoogleLoginResponse {
  status: 'SIGNED_IN' | 'NEW' | 'CODE_NEEDED'
  auth: AuthResponse | null
  email: string
  firstName: string
  lastName: string
}

/** What proves that the owner is deleting the account. */
export type DeleteProof = { password: string } | { googleIdToken: string }

export interface AuthResponse {
  accessToken: string
  tokenType: 'Bearer'
  expiresIn: number
  user: UserDTO
}

/**
 * Body for `PUT /users/me`. Mirrors the backend `UpdateUserRequest` exactly.
 * Every field is optional; the backend only overwrites non-null values.
 * NOTE: `email`, `contact`, `viberNumber` and `messengerUsername` are NOT
 * part of the contract and therefore cannot be changed here.
 */
export interface UpdateUserRequest {
  /** Contacts: an empty text removes one. The server cleans numbers and pasted links. */
  viberNumber?: string
  whatsappNumber?: string
  messengerUsername?: string
  telegram?: string
  firstName?: string
  lastName?: string
  phone?: string
  barangay?: string
  city?: string
  profileImage?: string | null
  bio?: string
  availableDays?: string[]
  rateType?: GigsterRateType
  isNegotiable?: boolean
  showActive?: boolean
}

export interface CreateJobPostRequest {
  title: string
  description: string
  category: JobCategory
  compensationType: CompensationType
  amount: number
  paymentMethods: PaymentMethod[]
  landmark: string
  /** Venue pin: optional. Blank for a remote or flexible gig; defaults to the poster's home pin. */
  locationLat?: number
  locationLng?: number
  /** "No fixed place": without it the server uses the home pin. */
  noVenue?: true
  timing: JobTiming
  scheduledAt: string | null
  estimatedDuration: string | null
  images: string[]
  cardColor?: CardColor
  cardDesign?: CardDesign
  isNegotiable?: boolean
}

export interface CatalogSearchParams {
  q?: string
  category?: ServiceCategory
  categories?: (MerchantCategory | ServiceCategory)[]
  barangay?: string
  city?: string
  isOpen?: boolean
  isAvailable?: boolean
  page?: number
  size?: number
  /** Only places the viewer saved. */
  saved?: boolean
}

export interface MerchantProfileRequest {
  name: string
  tagline?: string | null
  bannerImage?: string | null
  categories: MerchantCategory[]
  barangay: string
  city: string
  isOpen?: boolean
  prepTimeMin?: number
  prepTimeMax?: number
  /** "HH:mm". Defaults to 08:00 on create. */
  openTime?: string
  /** "HH:mm". Defaults to 21:00 on create. */
  closeTime?: string
  /** True ignores the open/close window. */
  open24Hours?: boolean
  /** Store pin; required before customers can order. */
  lat?: number | null
  lng?: number | null
}

export interface MerchantProductRequest {
  name: string
  description?: string | null
  image?: string | null
  price: number
  inStock?: boolean
  sortOrder?: number
}

export interface ServiceProviderProfileRequest {
  name: string
  bio?: string | null
  thumbnailImage?: string | null
  category: ServiceCategory
  barangay: string
  city: string
  isAvailable?: boolean
  responseTimeEstimate?: string | null
  startingRate?: number
  /** Base pin (stored only; not exposed on public DTOs yet). */
  lat?: number | null
  lng?: number | null
}

export interface ServicePackageRequest {
  name: string
  description?: string | null
  image?: string | null
  rate: number
  estimatedDuration?: string | null
  isActive?: boolean
  sortOrder?: number
}

export interface UpdateLocationRequest {
  lat: number
  lng: number
}

export interface CreateGigsterBookingRequest {
  gigsterId: number
  serviceIds: number[]
  paymentMethods: PaymentMethod[]
  landmark?: string
  /** Optional. Defaults to the poster's home pin on the server. */
  locationLat?: number
  locationLng?: number
  timing: JobTiming
  scheduledAt?: string | null
  estimatedDuration?: string | null
  isNegotiable?: boolean
}

export interface CreateServiceGigRequest {
  providerId: number
  packageIds: number[]
  paymentMethods: PaymentMethod[]
  landmark?: string
  /** Venue pin: where the service happens. Defaults to the poster's home pin. */
  locationLat?: number
  locationLng?: number
  timing: JobTiming
  scheduledAt?: string | null
  estimatedDuration?: string | null
  isNegotiable?: boolean
}

export interface UpdateJobPostRequest {
  title: string
  description: string
  category: JobCategory
  compensationType: CompensationType
  amount: number
  paymentMethods: PaymentMethod[]
  landmark: string
  timing: JobTiming
  scheduledAt: string | null
  estimatedDuration: string | null
  images: string[]
  /** Left out: the saved color stays. */
  cardColor?: CardColor
  cardDesign?: CardDesign
  isNegotiable?: boolean
  /** Venue pin, both together. Omit all three to keep the stored place; noVenue clears it. */
  locationLat?: number
  locationLng?: number
  noVenue?: boolean
}

export interface CreateApplicationRequest {
  pitch: string
  /** Optional price the gigster asks for; omitted means "at the posted budget". */
  quoteAmount?: string
}

/** A place saved besides home, like work. Only its owner sees it. */
export interface SavedPinDTO {
  id: number
  name: string
  lat: number
  lng: number
}

export interface CreateReviewRequest {
  rating: number
  comment: string
  photos?: string[]
}

export interface CreateReportRequest {
  jobId: number
  applicationId?: number
  reason: string
  note?: string
}

export interface SendMessageRequest {
  body: string
}

export interface JobSearchParams {
  q?: string
  category?: JobCategory
  minPay?: number
  timing?: JobTiming[]
  compensationTypes?: CompensationType[]
  isNegotiable?: boolean
  page?: number
  size?: number
  sort?: string
  /** Only gigs within this many km of the viewer's home pin. */
  maxKm?: number
  /** Only gigs the viewer saved. */
  saved?: boolean
}

export interface NearbyGigsterDTO {
  id: number
  fullName: string
  avatarUrl: string | null
  bio: string | null
  /** Whole km from the viewer's home pin; null without both pins. */
  distanceKm?: number | null
  barangay: string
  city: string
  ratingAverage: number
  ratingCount: number
  completedGigs: number
  phoneVerified: boolean
  idVerified?: boolean
  skills: string[]
  availableDays: string[]
  rateType: GigsterRateType | null
  isNegotiable: boolean
  activeMinutesAgo?: number | null
  /** Active service items with pictures and rates; empty when the gigster has not added any. */
  services: GigsterServiceDTO[]
}

export interface SearchNearbyGigstersRequest {
  category?: JobCategory
  /** Barangay and city of the logged-in user (defaults to the caller's profile on the server). */
  barangay?: string
  city?: string
  /** Search all locations instead of defaulting omitted location fields to the caller's profile. */
  anyLocation?: boolean
  /** 50 people a page, from 0. */
  page?: number
}

export interface SearchNearbyGigstersResponse {
  gigsters: NearbyGigsterDTO[]
  count: number
}

// ---------- Admin ----------

/** Per-barangay/city aggregation row on the admin overview. */
export interface BarangayStatsDTO {
  barangay: string
  city: string
  userCount: number
  gigCount: number
  completedGigCount: number
}

/** Aggregated KPI payload returned by `GET /admin/overview`. */
export interface AdminOverviewDTO {
  totalUsers: number
  activeUsers: number
  suspendedUsers: number
  totalClients: number
  totalGigsters: number
  totalGigs: number
  openGigs: number
  inProgressGigs: number
  completedGigs: number
  cancelledGigs: number
  merchantGigs: number
  serviceGigs: number
  totalMerchants: number
  activeMerchants: number
  openMerchants: number
  pendingMerchants: number
  totalServiceProviders: number
  activeServiceProviders: number
  verifiedServiceProviders: number
  pendingServiceProviders: number
  urgentGigsToday: number
  totalApplications: number
  applicationsByStatus: Partial<Record<ApplicationStatus, number>>
  totalGigCoinsInCirculation: number
  totalCompletedGigValuePhp: number
  openReportsCount: number
  pendingAppealsCount: number
  pendingIdChecks?: number
  pendingPhoneChecks?: number
  pendingTopups?: number
  openHelpRequests?: number
  crashReports?: number
  pendingRiders?: number
  /** Waiting items only, each counted once. */
  pendingDisputes?: number
  pendingComplaints?: number
  ordersToCheck?: number
  topBarangays: BarangayStatsDTO[]
  totalProperties?: number
  activeProperties?: number
  pendingProperties?: number
  staysByStatus?: Partial<Record<StayStatus, number>>
  /** Gig Coins charged to owners when stays completed. */
  stayGigCoinsEarned?: number
}

/** `GET /admin/numbers`: totals only. `days` holds just the days with something in them. */
export interface AdminNumbersDTO {
  from: string
  to: string
  countFrom: string | null
  days: {
    day: string
    newUsers: number
    gigs: number
    services: number
    orders: number
    stays: number
    value: number
    deliveryFees: number
    feesGc: number
    moneyPhp: number
  }[]
  totalUsers: number
  peopleWhoUsedIt: number
  endedWithoutCompleting: number
  partners: { stores: number; services: number; properties: number; riders: number }
  averageRating: number | null
  ratingCount: number
  areas: { barangay: string; city: string; users: number; completed: number }[]
}

/** Admin gigs list item: a gig plus the poster's name/email. */
export interface AdminGigDTO extends JobPostDTO {
  posterName: string | null
  posterEmail: string | null
  posterPhone?: string | null
  posterEnabled?: boolean | null
  assignedGigsterName?: string | null
  assignedGigsterEmail?: string | null
  assignedGigsterPhone?: string | null
  assignedApplicationStatus?: ApplicationStatus | null
}

export interface AdminApplicationDTO {
  id: number
  gigId: number | null
  gigTitle: string | null
  barangay: string | null
  city: string | null
  gigAmount: number | null
  compensationType: CompensationType | null
  gigStatus: JobStatus | null
  applicantId: number | null
  applicantName: string | null
  applicantEmail: string | null
  posterId: number | null
  posterName: string | null
  posterEmail: string | null
  status: ApplicationStatus
  createdAt: string | null
}

/** Admin users list item. */
export interface AdminUserDTO {
  id: number
  email: string | null
  firstName: string | null
  lastName: string | null
  fullName: string | null
  gcashAccountName?: string | null
  role: Role
  barangay: string | null
  city: string | null
  profileImage: string | null
  gigCoins: number
  completedGigs: number
  ratingAverage: number
  enabled: boolean
  isMerchant: boolean
  isServiceProvider: boolean
  createdAt: string
}

export type AdminUserActivity = 'CLIENTS' | 'GIGSTERS'
export type AdminGigCoinFilter = 'ALL' | 'POSITIVE' | 'ZERO'

/** Admin reports/disputes list item (with reporter/target/job names). */
export interface AdminReportDTO {
  id: number
  reporterId: number | null
  reporterName: string | null
  targetUserId: number | null
  targetName: string | null
  /** The reported user's Partner Rider record, when they have one (order reports). */
  riderId: number | null
  jobId: number | null
  jobTitle: string | null
  applicationId: number | null
  type?: ReportType | null
  targetKind?: 'GIG' | 'MERCHANT' | 'SERVICE' | 'PROPERTY' | 'MERCHANT_ORDER' | 'STAY_BOOKING' | null
  targetId?: number | null
  chatThreadId?: number | null
  chatSnapshot?: string | null
  /** Links of the reported photos that still exist. */
  chatPhotos?: string[] | null
  reason: string
  note?: string | null
  adminNote?: string | null
  status: ReportStatus
  reportedAt: string | null
  appealDeadline: string | null
  appealedAt: string | null
  /** Present on the detail endpoint. */
  appealReason?: string | null
  appealStatus?: AppealStatus | null
  /** Present on the detail endpoint when the appeal included evidence. */
  appealEvidences?: AppealEvidence[] | null
  refunded: boolean
  refundedAt: string | null
}

export interface ResolveReportRequest {
  action: 'CONFIRM' | 'REJECT' | 'RESOLVE' | 'DISMISS'
  note?: string
  /** User/listing reports: also suspend the reported user. */
  disableTarget?: boolean
}

export interface CreateChatReportRequest {
  reason: string
  note?: string
}

export interface AdjustGigCoinsRequest {
  amount: number
  reason?: string
}

export interface AdminGigSearchParams {
  status?: JobStatus
  urgentToday?: boolean
  scheduled?: boolean
  flexible?: boolean
  startDate?: string
  endDate?: string
  timeStartSeconds?: number
  timeEndSeconds?: number
  timeEndInclusive?: boolean
  q?: string
  barangay?: string
  city?: string
  page?: number
  size?: number
}

export interface AdminApplicationSearchParams {
  q?: string
  status?: ApplicationStatus | 'DECLINED'
  startDate?: string
  endDate?: string
  timeStartSeconds?: number
  timeEndSeconds?: number
  timeEndInclusive?: boolean
  page?: number
  size?: number
}

export interface AdminUserSearchParams {
  q?: string
  role?: Role
  enabled?: boolean
  activity?: AdminUserActivity
  hasGigCoins?: boolean
  zeroGigCoins?: boolean
  startDate?: string
  endDate?: string
  timeStartSeconds?: number
  timeEndSeconds?: number
  timeEndInclusive?: boolean
  page?: number
  size?: number
}

export interface AdminCatalogPartnerSearchParams {
  q?: string
  verified?: boolean
  active?: boolean
  page?: number
  size?: number
}

export interface AdminCatalogItemDTO {
  id: number
  name: string
  description: string | null
  image: string | null
  price: number
  available: boolean
  estimatedDuration?: string | null
}

export interface AdminCatalogPartnerDTO {
  id: number
  ownerId: number
  ownerName: string
  ownerEmail: string
  name: string
  categories: MerchantCategory[] | ServiceCategory[]
  barangay: string
  city: string
  isVerified: boolean
  isActive: boolean
  isAvailable: boolean
  catalogItemCount: number
  createdAt: string
  catalogItems: AdminCatalogItemDTO[]
  completionGigCoinsDeduction: number
  completionFeePercent?: number | null
  gigCoinsBalance: number
  gigPostCost: number | null
  screeningUnlockCost: number | null
  /** Properties only: how many upcoming stays the owner cancelled. */
  ownerCancellationCount?: number | null
}

export interface UpdateAdminCatalogModerationRequest {
  isVerified: boolean
  isActive: boolean
}

export interface SystemSettingsDTO {
  newAccountFreeGigCoins: number
  standardGigPostCost: number
  standardScreeningUnlockCost: number
  /** Minimum peso amount a client may set when posting a gig. */
  minGigRate: number
  merchantsEnabled: boolean
  servicesEnabled: boolean
  propertiesEnabled: boolean
  /** GCash QR code image URL configured by the admin (nullable). */
  gcashQrUrl: string | null
  /** Optional GCash account name shown on the top-up screen. */
  gcashAccountName: string | null
  /** Optional GCash mobile number shown on the top-up screen. */
  gcashMobileNumber: string | null
  /** GigCoins credited per ₱1 paid through GCash (server-priced, defaults to 1). */
  gcashGigCoinsPerPhp: number
  riderBaseFee: number
  riderBaseKm: number
  riderFeePerTenthKm: number
  riderMaxKm: number
  codUnlockOrders: number
  codMaxOrderTotal: number
  merchantResponseMinutes: number
  paymentWindowMinutes: number
  riderSearchMinutes: number
  riderDispatchRadiusKm: number
  riderDispatchExclusiveMinutes: number
  riderMaxActiveOrders: number
  riderConfirmMinutes: number
  riderStaleHours: number
  ridersEnabled: boolean
  /** On: a store takes orders only while an approved rider is near it. */
  riderNearRequired: boolean
  /** Percent of the gig's price charged to the hired gigster, in GigCoins, when the gig completes. */
  gigsterFeePercent: number
  inviteInviterCoins: number
  inviteFriendCoins: number
  /** Manually cropped Display QR image URL configured by the admin (nullable). */
  displayQrUrl: string | null
  /** Work before this Manila day is left out of Numbers. */
  countFrom: string | null
  /** The four limits: 0 means no limit. */
  maxActiveGigs: number
  gigPhotosPerDay: number
  profilePhotosPerDay: number
  reviewPhotosPerDay: number
  updatedAt: string
  updatedBy: string | null
}

export interface UpdateSystemSettingsRequest {
  newAccountFreeGigCoins?: number
  standardGigPostCost?: number
  standardScreeningUnlockCost?: number
  minGigRate?: number
  merchantsEnabled?: boolean
  servicesEnabled?: boolean
  propertiesEnabled?: boolean
  gcashQrUrl?: string | null
  gcashAccountName?: string | null
  gcashMobileNumber?: string | null
  gcashGigCoinsPerPhp?: number
  displayQrUrl?: string | null
  riderBaseFee?: number
  riderBaseKm?: number
  riderFeePerTenthKm?: number
  riderMaxKm?: number
  codUnlockOrders?: number
  codMaxOrderTotal?: number
  merchantResponseMinutes?: number
  paymentWindowMinutes?: number
  riderSearchMinutes?: number
  riderDispatchRadiusKm?: number
  riderDispatchExclusiveMinutes?: number
  riderMaxActiveOrders?: number
  riderConfirmMinutes?: number
  riderStaleHours?: number
  ridersEnabled?: boolean
  riderNearRequired?: boolean
  gigsterFeePercent?: number
  inviteInviterCoins?: number
  inviteFriendCoins?: number
  /** YYYY-MM-DD; empty clears it. */
  countFrom?: string
  maxActiveGigs?: number
  gigPhotosPerDay?: number
  profilePhotosPerDay?: number
  reviewPhotosPerDay?: number
}

export interface UpdateCompletionDeductionRequest {
  completionGigCoinsDeduction?: number
  /** Percent service fee: merchant item total, service job amount, or final stay total. */
  completionFeePercent?: number
}

export interface UpdateGigPostCostRequest {
  /** Per-partner gig post cost; null clears the override and falls back to the standard gig post cost. */
  gigPostCost: number | null
}

export interface UpdateScreeningUnlockCostRequest {
  screeningUnlockCost: number | null
}

export interface AdminReportSearchParams {
  q?: string
  status?: ReportStatus
  /** TARGET = user and listing reports only (the Reports tab). */
  scope?: 'TARGET'
  /** Inclusive local start and exclusive local end date-time bounds. */
  startDate?: string
  endDate?: string
  timeStartSeconds?: number
  timeEndSeconds?: number
  timeEndInclusive?: boolean
  page?: number
  size?: number
}

// ---------- GCash GigCoin top-up ----------

export type TopupStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

export const TOPUP_STATUS_LABELS: Record<TopupStatus, string> = {
  PENDING: t('Pending'),
  APPROVED: t('Approved'),
  REJECTED: t('Rejected'),
}

export const TOPUP_STATUS_TONES: Record<TopupStatus, 'gray' | 'green' | 'blue' | 'amber' | 'red'> = {
  PENDING: 'amber',
  APPROVED: 'green',
  REJECTED: 'red',
}

/** A manual GCash GigCoin top-up request (returned to the requesting user). */
export interface GigcoinTopupRequestDTO {
  id: number
  userId: number
  gigcoinsAmount: number
  amountPhp: number
  paymentMethod: string
  referenceNumber: string
  proofUrl: string | null
  status: TopupStatus
  adminNote: string | null
  createdAt: string | null
  reviewedAt: string | null
}

/** Admin projection of a top-up request with the requesting user's details. */
export interface WalletTransactionDTO {
  id: number
  type: string
  amount: number
  balanceAfter: number | null
  description: string | null
  createdAt: string | null
}

export interface AdminTopupRequestDTO extends GigcoinTopupRequestDTO {
  userName: string | null
  userEmail: string | null
  userPhone: string | null
  reviewedByName: string | null
}

/** POST /api/v1/topups body. */
export interface CreateGigcoinTopupRequest {
  gigcoinsAmount: number
  amountPhp: number
  referenceNumber: string
  proofUrl?: string | null
}

/** POST /api/v1/admin/topups/{id}/reject body. */
export interface ReviewGigcoinTopupRequest {
  note?: string
}

export type MerchantOrderStatus =
  | 'PENDING_MERCHANT'
  | 'SEARCHING_RIDER'
  | 'PENDING_PAYMENT'
  | 'PREPARING'
  | 'READY_FOR_PICKUP'
  | 'PICKED_UP'
  | 'DELIVERED'
  | 'REJECTED_BY_MERCHANT'
  | 'CANCELLED'
  | 'EXPIRED'
export type RiderPaymentMethod = 'ONLINE_PAYMENT' | 'COD'
export type RiderVehicleType = 'MOTORCYCLE' | 'BICYCLE' | 'E_BIKE' | 'OTHER'
export type PartnerRiderStatus = 'PENDING_ADMIN' | 'APPROVED' | 'REJECTED' | 'SUSPENDED'

/** GET /merchant-orders/{id}/route: road lines as [lat, lng] points. */
export interface OrderRouteDTO {
  toStore: [number, number][] | null
  toDropoff: [number, number][] | null
  estimated: boolean
  etaMinutes: number | null
}

export interface RiderLocationDTO {
  lat: number
  lng: number
  updatedAt: string
}

/** Narrow rider view for order screens. The client pays the store, so no payment details here. */
export interface RiderView {
  id: number
  name: string
  avatarUrl: string | null
  vehicleType: RiderVehicleType
  plateNumber: string | null
  idVerified?: boolean
  ratingAverage?: number
  ratingCount?: number
}

/** Fields shared by rider orders. */
interface RiderOrderBase {
  id: number
  clientId: number
  clientName: string
  /** Only for the assigned rider, while the order is active. */
  clientPhone?: string | null
  paymentMethod: RiderPaymentMethod
  distanceKm: number
  distanceEstimated: boolean
  deliveryFee: number
  totalPayable: number
  rider: RiderView | null
  dropoffLat: number
  dropoffLng: number
  dropoffLabel: string | null
  barangay: string
  city: string
  landmark: string | null
  referenceNumber: string | null
  proofUrl: string | null
  searchStartedAt: string | null
  riderAcceptedAt: string | null
  paymentDeadline: string | null
  paymentSubmittedAt: string | null
  paymentConfirmedAt: string | null
  statusChangedAt: string | null
  /** The rider says it was handed over; the client still has to confirm. */
  riderDeliveredAt?: string | null
  /** The rider is at the client's pin and nobody came: the wait and its end. */
  waitStartedAt?: string | null
  waitEndsAt?: string | null
  /** The rider's phone went quiet during the wait, so the client can report the order again. */
  waitSilent?: boolean
  /** The wait is over: the rider brings the order back, then the store says it has the items. */
  returnStartedAt?: string | null
  returnedAt?: string | null
  /** A rider handed the order back after it was paid or cooking: where it goes on with the next rider. */
  resumeStatus?: string | null
  deliveredAt: string | null
  flaggedAt: string | null
  flagReason: string | null
  /** The store handed the delivery fee to the rider in cash. */
  riderFeePaidAt: string | null
  /** The rider says the store did not hand the fee over. */
  riderFeeReportedAt: string | null
  /** The rider's photo of the closed store; only an admin gets it. */
  notTherePhotoUrl?: string | null
  /** The rider's photo of the items at the store. */
  pickupPhotoUrl?: string | null
  notReceivedCount: number
  /** The client has paid (or it is COD), so they can report a rider who goes quiet. */
  canReportRider: boolean
  /** The viewing client already rated this order's rider. */
  riderRated?: boolean | null
  storeRated?: boolean | null
  /** Chat between the client and the rider; null until a rider is attached. */
  chatThreadId: number | null
  /** Only for the order's client and the merchant owner while a rider is attached and the order is active. */
  riderLocation: RiderLocationDTO | null
  createdAt: string
  updatedAt: string
}

export interface MerchantOrderDTO extends RiderOrderBase {
  merchantId: number
  merchantName: string
  /** The store's banner. This and the two pictures below are missing on an older server. */
  merchantImage?: string | null
  /** The first ordered product that has a picture. */
  photo?: string | null
  clientAvatarUrl?: string | null
  merchantPrepTimeMin: number | null
  merchantPrepTimeMax: number | null
  /** The store's GCash: filled only for the order's client while the order waits for payment. */
  merchantGcashAccountName: string | null
  merchantGcashNumber: string | null
  merchantGcashQrUrl: string | null
  items: OrderItemDTO[]
  itemSubtotal: number
  feePercent: number
  feeGigCoins: number
  /** Service fee in pesos included in totalPayable; 0 on old orders. */
  serviceFee: number
  merchantLat: number
  merchantLng: number
  status: MerchantOrderStatus
  declineReason: string | null
  merchantDeadline: string | null
  /** Chat between the client and the store; null for others, or once it closed. */
  storeChatThreadId?: number | null
  /** The rider with the store; only those two get it. */
  riderStoreChatThreadId?: number | null
}

/** One job in a rider's feed. */
export interface RiderJobDTO {
  kind: 'DELIVERY'
  id: number
  pickupLabel: string | null
  pickupLat: number
  pickupLng: number
  dropoffLabel: string | null
  dropoffBarangay: string | null
  dropoffCity: string | null
  distanceToPickupKm: number
  tripKm: number
  deliveryFee: number
  orderTotal: number
  /** Item subtotal; optional only for older server responses. */
  itemSubtotal?: number
  /** Service fee in pesos; optional only for older server responses. */
  serviceFee?: number | null
  feePercent?: number | null
  paymentMethod: RiderPaymentMethod
  searchStartedAt: string
  /** Handed over; waiting for the client to confirm. */
  riderDeliveredAt?: string | null
  items: OrderItemDTO[]
  /** Missing on an older server. */
  merchantImage?: string | null
  photo?: string | null
}

export type IdType = 'NATIONAL_ID' | 'DRIVERS_LICENSE' | 'PASSPORT' | 'UMID' | 'POSTAL_ID' | 'PRC_ID' | 'VOTERS_ID'
export type IdCheckStatus = 'PENDING' | 'APPROVED' | 'REJECTED'

export interface PhoneCheckDTO {
  /** REQUESTED: waiting for an admin to text the code. SENT: the code can be typed. */
  status: 'NONE' | 'REQUESTED' | 'SENT' | 'VERIFIED'
  phone: string | null
}

export interface IdCheckDTO {
  status: 'NONE' | IdCheckStatus
  /** Why it was rejected. */
  reason: string | null
}

export interface IdCheckRequest {
  idType: IdType
  idNumber: string
  /** YYYY-MM-DD */
  birthDate: string
  consent: boolean
  idPhoto: File
  selfie: File
}

export interface AdminPhoneCheckDTO {
  id: number
  userId: number
  userName: string
  phone: string
  code: string
  createdAt: string
  sentAt: string | null
}

export interface AdminIdCheckDTO {
  id: number
  userId: number
  userName: string
  status: IdCheckStatus
  idType: IdType
  /** The number and birth date are only kept until the decision. */
  idNumber: string | null
  birthDate: string | null
  reason: string | null
  createdAt: string
  reviewedAt: string | null
  hasPhotos: boolean
  matches: {
    userId: number
    userName: string
    idType: IdType
    sameId: boolean
    samePerson: boolean
    banned: boolean
    accountDeletedAt: string | null
    bonusGiven: boolean
  }[]
}

export interface PartnerRiderDTO {
  id: number
  userId: number
  userName: string
  avatarUrl: string | null
  status: PartnerRiderStatus
  vehicleType: RiderVehicleType
  plateNumber: string | null
  gcashAccountName: string | null
  gcashNumber: string | null
  gcashQrUrl: string | null
  isAvailable: boolean
  lastLat: number | null
  lastLng: number | null
  locationUpdatedAt: string | null
  adminNote: string | null
  createdAt: string
}

export interface PartnerRiderRequest {
  vehicleType: RiderVehicleType
  plateNumber?: string | null
}

export interface RiderModerationRequest {
  action: 'APPROVE' | 'REJECT' | 'SUSPEND' | 'REINSTATE'
  /** Required for REJECT and SUSPEND. */
  note?: string
}

export interface CodStatusDTO {
  deliveredCount: number
  unlockAt: number
  unlocked: boolean
  maxTotal: number
  withinCap: boolean
  /** Why COD is unavailable; null when it is allowed. */
  message: string | null
}

export interface DeliveryQuoteDTO {
  distanceKm: number
  distanceEstimated: boolean
  deliveryFee: number
}

export interface FlaggedRiderOrdersDTO {
  delivery: MerchantOrderDTO[]
}

/** Deliver-now only; the fee is computed server-side from road distance. */
export interface CreateMerchantOrderRequest {
  merchantId: number
  items: Array<{ productId: number; quantity: number; notes?: string }>
  paymentMethod: RiderPaymentMethod
  landmark?: string
  dropoff: Pin
}

export interface SubmitPaymentRequest {
  referenceNumber: string
  proofUrl: string
}

/** A business the caller helps run, or an invite they have not answered (active false). */
export interface WorkplaceDTO {
  id: number
  kind: BusinessKind
  businessId: number
  name: string
  ownerName: string
  active: boolean
  canConfirmPayments: boolean
  /** Stores only. */
  open: boolean | null
}

export interface StaffMemberDTO {
  id: number
  email: string
  /** Null until they accept. */
  name: string | null
  active: boolean
  canConfirmPayments: boolean
}

export interface StaffActionDTO {
  id: number
  who: string
  action: string
  at: string
}

/** What someone picks and writes when the other side cancelled or did not come. The note is for the admin only. */
export interface NoShowReport {
  kind: 'CANCELLED' | 'NO_SHOW'
  note?: string
}
