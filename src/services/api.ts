import type { EarningsDTO, EarningsEntry, ScheduleEvent } from '@/lib/earnings'
import type { GcashFields } from '@/lib/stay-downpayment'
import axios, { AxiosError } from 'axios'
import { language } from '@/lib/language'
import type {
  CrashReportDTO,
  PromoCodeDTO,
  AdjustGigCoinsRequest,
  AdminApplicationDTO,
  AdminApplicationSearchParams,
  AdminCatalogPartnerDTO,
  AdminCatalogPartnerSearchParams,
  AdminStayDTO,
  AdminNumbersDTO,
  AdminProductDTO,
  AdminStaySearchParams,
  CancelStayRequest,
  CreatePropertyRequest,
  CreateReviewRequest,
  SavedPinDTO,
  CreateStayRequest,
  PropertyBookingDTO,
  PropertyDTO,
  PropertySearchParams,
  RoomBlockDTO,
  RoomBlockRequest,
  RoomTypeDTO,
  RoomTypeRequest,
  StayBookingDTO,
  SubmitPaymentRequest,
  StayStatus,
  UpdatePropertyRequest,
  AdminGigDTO,
  AdminGigSearchParams,
  AdminOverviewDTO,
  AdminReportDTO,
  AdminReportSearchParams,
  AdminTopupRequestDTO,
  AdminUserDTO,
  AdminUserSearchParams,
  ApiErrorDTO,
  ApplicationDTO,
  AppealDTO,
  AuthResponse,
  GoogleLoginResponse,
  ChatMessageDTO,
  ChatThreadDTO,
  NotificationDTO,
  CatalogSearchParams,
  CreateGigcoinTopupRequest,
  CreateTargetReportRequest,
  CreateGigsterBookingRequest,
  MerchantOrderDTO,
  OrderRouteDTO,
  AdminIdCheckDTO,
  AdminPhoneCheckDTO,
  IdCheckDTO,
  PhoneCheckDTO,
  PartnerRiderDTO,
  RiderJobDTO,
  CodStatusDTO,
  DeliveryQuoteDTO,
  FlaggedRiderOrdersDTO,
  CreateServiceGigRequest,
  GigsterServiceDTO,
  GigsterServiceRequest,
  GigcoinTopupRequestDTO,
  JobPostDTO,
  LoginRequest,
  MerchantDTO,
  MerchantProductDTO,
  MerchantProductRequest,
  MerchantProfileRequest,
  Page,
  RegisterRequest,
  ReportDTO,
  ResolveReportRequest,
  ReviewDTO,
  ReviewGigcoinTopupRequest,
  SearchNearbyGigstersRequest,
  ServicePackageDTO,
  ServicePackageRequest,
  ServiceProviderDTO,
  ServiceProviderProfileRequest,
  TopupStatus,
  UpdateAdminCatalogModerationRequest,
  UserDTO,
  UserSummaryDTO,
  SystemSettingsDTO,
  UpdateSystemSettingsRequest,
  UpdateCompletionDeductionRequest,
  UpdateGigPostCostRequest,
  UpdateScreeningUnlockCostRequest,
  ScreeningUnlockResponse,
  UpdateLocationRequest,
  WorkplaceDTO,
  FavoriteDTO,
  InviteDTO,
  StaffMemberDTO,
  StaffActionDTO,
  WalletTransactionDTO,
} from '@/types'
import type { CategoryId } from '@/lib/push-categories'
import type { WegotchaApi } from './contract'
import { toast } from 'sonner'
import { t } from '../lib/t'
import { READ_TIMEOUT, requestTimeout } from '../lib/session'
import { ApiError, tokenStorage } from './token'

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'https://wegotcha-backend.onrender.com/api/v1'

export const http = axios.create({
  baseURL: API_BASE_URL,
  timeout: READ_TIMEOUT,
  headers: { 'Content-Type': 'application/json' },
})

http.interceptors.request.use((config) => {
  config.timeout = requestTimeout(config.method, config.timeout)
  const token = tokenStorage.get()
  // A caller-set Authorization wins (push cleanup after sign-out sends the old user's token).
  if (token && !config.headers.Authorization) config.headers.Authorization = `Bearer ${token}`
  return config
})

http.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorDTO>) => {
    const status = error.response?.status ?? 0
    if (status === 401 && tokenStorage.expire(error.config?.headers?.Authorization)) {
      toast.info(t('Your login has ended'), { description: t('Log in again to continue.') })
    }
    const message =
      error.response?.data?.message || (status === 0 ? 'Cannot reach the server. Check your connection.' : error.message)
    return Promise.reject(new ApiError(status, message))
  },
)

const data = <T>(p: Promise<{ data: T }>) => p.then((r) => r.data)

export interface PolishGigText {
  title: string
  details: string
}

export function polishGigText(text: PolishGigText): Promise<PolishGigText> {
  return data(http.post<PolishGigText>('/ai/polish-gig', text))
}

/** Help topic ids that fit a question; empty when the AI is off or unsure. */
export async function matchHelpTopics(question: string): Promise<string[]> {
  const found = await data(http.post<{ topics: string[] }>('/help/match', { question }, { timeout: 10_000 }))
  return found.topics
}

/** An admin gets an alert with the question and answers by email. */
export async function messageSupport(question: string): Promise<void> {
  await http.post('/help/support', { question })
}

function mapUserDTO(backendUser: UserDTO): UserDTO {
  const avatarUrl = backendUser.avatarUrl ?? backendUser.profileImage ?? null
  return {
    ...backendUser,
    avatarUrl,
    fullName: `${backendUser.firstName ?? ''} ${backendUser.lastName ?? ''}`.trim(),
    barangay: backendUser.barangay ?? '',
    city: backendUser.city ?? '',
    bio: backendUser.bio ?? '',
    skills: backendUser.skills ?? [],
    availableDays: backendUser.availableDays ?? [],
    completedGigs: backendUser.completedGigs ?? 0,
    gigCoins: backendUser.gigCoins ?? 0,
    ratingAverage: backendUser.ratingAverage ?? 0,
    ratingCount: backendUser.ratingCount ?? 0,
    phoneVerified: backendUser.phoneVerified ?? false,
    role: backendUser.role ?? 'USER',
    enabled: backendUser.enabled ?? true,
  }
}

function mapAuthResponse(response: AuthResponse): AuthResponse {
  return {
    ...response,
    user: mapUserDTO(response.user),
  }
}

function mapLoginRequest(req: LoginRequest): { email: string; password: string } {
  return { email: req.email, password: req.password }
}

function mapRegisterRequest(req: RegisterRequest): {
  email: string
  password: string
  firstName: string
  lastName: string
  adult: boolean
  emailCode: string
  acceptedTermsVersion?: string
} {
  return {
    email: req.email,
    password: req.password,
    adult: req.adult,
    emailCode: req.emailCode,
    firstName: req.firstName,
    lastName: req.lastName,
    acceptedTermsVersion: req.acceptedTermsVersion,
  }
}

const springBootApi: WegotchaApi = {
  settings: {
    get: () => data(http.get<SystemSettingsDTO>('/settings')),
  },
  auth: {
    login: (req) => data(http.post<AuthResponse>('/auth/login', mapLoginRequest(req))).then(mapAuthResponse),
    requestEmailCode: (email) => data(http.post<void>('/auth/email-code', { email })),
    register: (req) => data(http.post<AuthResponse>('/auth/register', mapRegisterRequest(req))).then(mapAuthResponse),
    google: (req) => data(http.post<GoogleLoginResponse>('/auth/google', req)).then((r) => ({ ...r, auth: r.auth ? mapAuthResponse(r.auth) : null })),
    forgotPassword: (req) => data(http.post<void>('/auth/forgot-password', req)),
    resetPassword: (req) => data(http.post<AuthResponse>('/auth/reset-password', req)).then(mapAuthResponse),
  },
  users: {
    me: () => data(http.get<UserDTO>('/users/me')).then(mapUserDTO),
    updateMe: (req) => data(http.put<UserDTO>('/users/me', req)).then(mapUserDTO),
    changePassword: (currentPassword, newPassword) =>
      data(http.post<AuthResponse>('/users/me/password', { currentPassword, newPassword })).then(mapAuthResponse),
    updateGcash: (req: GcashFields) => data(http.put<UserDTO>('/users/me/gcash', req)).then(mapUserDTO),
    updateMyLocation: (req: UpdateLocationRequest) =>
      data(http.put<UserDTO>('/users/me/location', req)).then(mapUserDTO),
    reviews: (id, page = 0, size = 20) =>
      data(http.get<Page<ReviewDTO>>(`/users/${id}/reviews`, { params: { page, size } })),
    myGigsterServices: () => data(http.get<GigsterServiceDTO[]>('/users/me/gigster-services')),
    addGigsterService: (req: GigsterServiceRequest) =>
      data(http.post<GigsterServiceDTO>('/users/me/gigster-services', req)),
    updateGigsterService: (id: number, req: GigsterServiceRequest) =>
      data(http.put<GigsterServiceDTO>(`/users/me/gigster-services/${id}`, req)),
    removeGigsterService: (id: number) => data(http.delete<void>(`/users/me/gigster-services/${id}`)),
    acceptTerms: (version: string) =>
      data(http.post<UserDTO>('/users/me/accept-terms', { version })).then(mapUserDTO),
    exportMyData: () =>
      http
        .get<Blob>('/users/me/export', { responseType: 'blob' })
        .then((response) => response.data),
    deleteAccount: (proof, forfeitGigCoins = false) =>
      data(http.delete<void>('/users/me', { data: { ...proof, forfeitGigCoins } })),
  },
  reports: {
    createTarget: (req: CreateTargetReportRequest) =>
      data(http.post<ReportDTO>('/reports/target', req)),
  },
  blocks: {
    list: () => data(http.get<UserSummaryDTO[]>('/blocks')),
    block: (userId: number) => data(http.post<void>(`/blocks/${userId}`)),
    unblock: (userId: number) => data(http.delete<void>(`/blocks/${userId}`)),
  },
  jobs: {
    // Repeat list params (timing=A&timing=B) so Spring binds them as lists.
    search: (params) => data(http.get<Page<JobPostDTO>>('/jobs', { params, paramsSerializer: { indexes: null } })),
    getById: (id) => data(http.get<JobPostDTO>(`/jobs/${id}`)),
    create: (req) => data(http.post<JobPostDTO>('/jobs', req)),
    createFromService: (req: CreateServiceGigRequest) =>
      data(http.post<JobPostDTO>('/jobs/from-service', req)),
    createFromGigster: (req: CreateGigsterBookingRequest) =>
      data(http.post<JobPostDTO>('/jobs/from-gigster', req)),
    update: (id, req) => data(http.put<JobPostDTO>(`/jobs/${id}`, req)),
    mine: (page = 0, size = 20) => data(http.get<Page<JobPostDTO>>('/jobs/mine', { params: { page, size } })),
    complete: (id, hours) => data(http.post<JobPostDTO>(`/jobs/${id}/complete`, { hours: hours ?? null })),
    screen: (id) => data(http.post<ScreeningUnlockResponse>(`/jobs/${id}/screen`)),
    stillOpen: (id) => data(http.post<JobPostDTO>(`/jobs/${id}/still-open`)),
    notFinished: (id) => data(http.post<JobPostDTO>(`/jobs/${id}/not-finished`)),
    cancel: (id, reason) => data(http.post<JobPostDTO>(`/jobs/${id}/cancel`, reason ? { reason } : undefined)),
    reportNoShow: (id, report) => data(http.post<JobPostDTO>(`/jobs/${id}/report-no-show`, report)),
    applications: (jobId, page = 0, size = 20) =>
      data(http.get<Page<ApplicationDTO>>(`/applications/job/${jobId}`, { params: { page, size } })),
    apply: (jobId, req) => data(http.post<ApplicationDTO>(`/jobs/${jobId}/apply`, req)),
    inviteGigsterToGig: (gigId, gigster) => data(http.post<ApplicationDTO>(`/jobs/${gigId}/invite-gigster`, gigster)),
    review: (jobId, req) => data(http.post<ReviewDTO>(`/jobs/${jobId}/reviews`, req)),
    // The backend sends an empty body when you have not rated this job yet.
    myReview: (jobId) => data(http.get<ReviewDTO | ''>(`/jobs/${jobId}/reviews/mine`)).then((r) => r || null),
    searchNearbyGigsters: (req: SearchNearbyGigstersRequest) =>
      data(http.post<{ gigsters: import('@/types').NearbyGigsterDTO[]; count: number }>('/jobs/search-nearby-gigsters', req)),
  },
  gigsters: {
    getById: (id: number) => data(http.get<import('@/types').NearbyGigsterDTO>(`/jobs/gigsters/${id}`)),
    reviews: (id: number) => data(http.get<Page<ReviewDTO>>(`/jobs/gigsters/${id}/reviews`)),
  },
  merchants: {
    search: (params: CatalogSearchParams) =>
      data(http.get<Page<MerchantDTO>>('/merchants', { params, paramsSerializer: { indexes: null } })),
    getById: (id: number) => data(http.get<MerchantDTO>(`/merchants/${id}`)),
    reviews: (id: number) => data(http.get<Page<ReviewDTO>>(`/merchants/${id}/reviews`)),
    mine: () => data(http.get<MerchantDTO | null>('/merchants/me')),
    create: (req: MerchantProfileRequest) => data(http.post<MerchantDTO>('/merchants', req)),
    update: (id: number, req: MerchantProfileRequest) => data(http.put<MerchantDTO>(`/merchants/${id}`, req)),
    remove: (id: number) => data(http.delete<void>(`/merchants/${id}`)),
    addProduct: (id: number, req: MerchantProductRequest) =>
      data(http.post<MerchantProductDTO>(`/merchants/${id}/products`, req)),
    updateProduct: (id: number, productId: number, req: MerchantProductRequest) =>
      data(http.put<MerchantProductDTO>(`/merchants/${id}/products/${productId}`, req)),
    removeProduct: (id: number, productId: number) =>
      data(http.delete<void>(`/merchants/${id}/products/${productId}`)),
    setProductStock: (id: number, productId: number, inStock: boolean) =>
      data(http.put<MerchantProductDTO>(`/merchants/${id}/products/${productId}/stock`, { inStock })),
  },
  serviceProviders: {
    search: (params: CatalogSearchParams) => data(http.get<Page<ServiceProviderDTO>>('/service-providers', { params })),
    getById: (id: number) => data(http.get<ServiceProviderDTO>(`/service-providers/${id}`)),
    reviews: (id: number) => data(http.get<Page<ReviewDTO>>(`/service-providers/${id}/reviews`)),
    mine: () => data(http.get<ServiceProviderDTO | null>('/service-providers/me')),
    create: (req: ServiceProviderProfileRequest) => data(http.post<ServiceProviderDTO>('/service-providers', req)),
    update: (id: number, req: ServiceProviderProfileRequest) =>
      data(http.put<ServiceProviderDTO>(`/service-providers/${id}`, req)),
    remove: (id: number) => data(http.delete<void>(`/service-providers/${id}`)),
    addPackage: (id: number, req: ServicePackageRequest) =>
      data(http.post<ServicePackageDTO>(`/service-providers/${id}/packages`, req)),
    updatePackage: (id: number, packageId: number, req: ServicePackageRequest) =>
      data(http.put<ServicePackageDTO>(`/service-providers/${id}/packages/${packageId}`, req)),
    removePackage: (id: number, packageId: number) =>
      data(http.delete<void>(`/service-providers/${id}/packages/${packageId}`)),
    setPackageActive: (id: number, packageId: number, isActive: boolean) =>
      data(http.put<ServicePackageDTO>(`/service-providers/${id}/packages/${packageId}/active`, { isActive })),
  },
  properties: {
    search: (params: PropertySearchParams) => data(http.get<Page<PropertyDTO>>('/properties', { params })),
    getById: (id: number, dates?: { checkIn?: string; checkOut?: string }) =>
      data(http.get<PropertyDTO>(`/properties/${id}`, { params: dates })),
    reviews: (id: number) => data(http.get<Page<ReviewDTO>>(`/properties/${id}/reviews`)),
    mine: () => data(http.get<PropertyDTO[]>('/properties/mine')),
    create: (req: CreatePropertyRequest) => data(http.post<PropertyDTO>('/properties', req)),
    update: (id: number, req: UpdatePropertyRequest) => data(http.put<PropertyDTO>(`/properties/${id}`, req)),
    remove: (id: number) => data(http.delete<void>(`/properties/${id}`)),
    addRoom: (id: number, req: RoomTypeRequest) => data(http.post<RoomTypeDTO>(`/properties/${id}/rooms`, req)),
    updateRoom: (id: number, roomId: number, req: RoomTypeRequest) =>
      data(http.put<RoomTypeDTO>(`/properties/${id}/rooms/${roomId}`, req)),
    removeRoom: (id: number, roomId: number) => data(http.delete<void>(`/properties/${id}/rooms/${roomId}`)),
    blocks: (id: number, roomId: number) =>
      data(http.get<RoomBlockDTO[]>(`/properties/${id}/rooms/${roomId}/blocks`)),
    addBlock: (id: number, roomId: number, req: RoomBlockRequest) =>
      data(http.post<RoomBlockDTO>(`/properties/${id}/rooms/${roomId}/blocks`, req)),
    removeBlock: (id: number, roomId: number, blockId: number) =>
      data(http.delete<void>(`/properties/${id}/rooms/${roomId}/blocks/${blockId}`)),
    bookings: (id: number, status?: StayStatus) =>
      data(http.get<PropertyBookingDTO[]>(`/properties/${id}/bookings`, { params: { status } })),
  },
  stays: {
    book: (req: CreateStayRequest) => data(http.post<StayBookingDTO>('/stays', req)),
    mine: (params?: { role?: 'guest' | 'owner'; status?: StayStatus }) =>
      data(http.get<StayBookingDTO[]>('/stays/mine', { params })),
    forProperty: (propertyId: number) => data(http.get<StayBookingDTO[]>(`/stays/property/${propertyId}`)),
    getById: (id: number) => data(http.get<StayBookingDTO>(`/stays/${id}`)),
    cancel: (id: number, req?: CancelStayRequest) => data(http.post<StayBookingDTO>(`/stays/${id}/cancel`, req ?? {})),
    confirm: (id: number) => data(http.post<StayBookingDTO>(`/stays/${id}/confirm`)),
    decline: (id: number, req: CancelStayRequest) => data(http.post<StayBookingDTO>(`/stays/${id}/decline`, req)),
    counter: (id: number, req: { totalPrice: number; note?: string; counterRound?: number }) =>
      data(http.post<StayBookingDTO>(`/stays/${id}/counter`, req)),
    acceptCounter: (id: number, counterRound?: number) =>
      data(http.post<StayBookingDTO>(`/stays/${id}/accept-counter`, { counterRound })),
    disputeNoShow: (id: number) => data(http.post<StayBookingDTO>(`/stays/${id}/dispute-no-show`)),
    hostNoShow: (id: number, at: { lat: number; lng: number }) => data(http.post<StayBookingDTO>(`/stays/${id}/host-no-show`, at)),
    complete: (id: number) => data(http.post<StayBookingDTO>(`/stays/${id}/complete`)),
    noShow: (id: number) => data(http.post<StayBookingDTO>(`/stays/${id}/no-show`)),
    payDownpayment: (id: number, req: SubmitPaymentRequest) => data(http.post<StayBookingDTO>(`/stays/${id}/downpayment`, req)),
    downpaymentReceived: (id: number) => data(http.post<StayBookingDTO>(`/stays/${id}/downpayment/received`)),
    downpaymentNotReceived: (id: number) => data(http.post<StayBookingDTO>(`/stays/${id}/downpayment/not-received`)),
    review: (id: number, req: CreateReviewRequest) => data(http.post<ReviewDTO>(`/stays/${id}/reviews`, req)),
  },
  wallet: {
    transactions: (page, size) => data(http.get<Page<WalletTransactionDTO>>('/wallet/transactions', { params: { page, size } })),
  },
  topups: {
    create: (req: CreateGigcoinTopupRequest) =>
      data(http.post<GigcoinTopupRequestDTO>('/topups', req)),
    mine: () => data(http.get<GigcoinTopupRequestDTO[]>('/topups/mine')),
  },
  invites: {
    mine: () => data(http.get<InviteDTO>('/invites')),
    enter: (code) => data(http.post<{ message: string }>('/invites/code', { code })),
  },
  savedPins: {
    list: () => data(http.get<SavedPinDTO[]>('/users/me/pins')),
    add: (pin) => data(http.post<SavedPinDTO>('/users/me/pins', pin)),
    remove: (id) => data(http.delete<void>(`/users/me/pins/${id}`)),
  },
  favorites: {
    list: () => data(http.get<FavoriteDTO[]>('/favorites', { params: { all: true } })),
    save: (kind, id) => data(http.put<void>(`/favorites/${kind}/${id}`)),
    remove: (kind, id) => data(http.delete<void>(`/favorites/${kind}/${id}`)),
  },
  staff: {
    mine: () => data(http.get<WorkplaceDTO[]>('/staff/mine')),
    accept: (staffId) => data(http.post<void>(`/staff/${staffId}/accept`)),
    remove: (staffId) => data(http.delete<void>(`/staff/${staffId}`)),
    allowPayments: (staffId, allowed) => data(http.put<StaffMemberDTO>(`/staff/${staffId}/payments`, { allowed })),
    list: (kind, id) => data(http.get<StaffMemberDTO[]>(`/staff/${kind}/${id}`)),
    add: (kind, id, email) => data(http.post<StaffMemberDTO>(`/staff/${kind}/${id}`, { email })),
    actions: (kind, id) => data(http.get<StaffActionDTO[]>(`/staff/${kind}/${id}/actions`)),
    setOpen: (merchantId, open) => data(http.put<void>(`/staff/stores/${merchantId}/open`, { open })),
  },
  arrivalCodes: {
    show: (kind, id) => data(http.get<{ pin: string }>(`/arrival-codes/${kind}/${id}`)),
    enter: (kind, id, pin) => data(http.post<void>(`/arrival-codes/${kind}/${id}`, { pin })),
  },
  merchantOrders: {
    place: (req) => data(http.post<MerchantOrderDTO>('/merchant-orders', req)),
    mine: (page = 0, size = 20) =>
      data(http.get<Page<MerchantOrderDTO>>('/merchant-orders/mine', { params: { page, size } })),
    store: (page = 0, size = 20, merchantId) =>
      data(http.get<Page<MerchantOrderDTO>>('/merchant-orders/store', { params: { page, size, merchantId } })),
    confirm: (id) => data(http.post<MerchantOrderDTO>(`/merchant-orders/${id}/confirm`)),
    reject: (id, reason) => data(http.post<MerchantOrderDTO>(`/merchant-orders/${id}/reject`, { reason })),
    ready: (id) => data(http.post<MerchantOrderDTO>(`/merchant-orders/${id}/ready`)),
    notThere: (id, photoUrl) => data(http.post<MerchantOrderDTO>(`/merchant-orders/${id}/not-there`, { photoUrl })),
    pickupPhoto: (id, photoUrl) => data(http.post<MerchantOrderDTO>(`/merchant-orders/${id}/pickup-photo`, { photoUrl })),
    startWait: (id) => data(http.post<MerchantOrderDTO>(`/merchant-orders/${id}/wait`)),
    startReturn: (id) => data(http.post<MerchantOrderDTO>(`/merchant-orders/${id}/return`)),
    returned: (id) => data(http.post<MerchantOrderDTO>(`/merchant-orders/${id}/returned`)),
    storeCancel: (id, reason) => data(http.post<MerchantOrderDTO>(`/merchant-orders/${id}/store-cancel`, { reason })),
    adminCancel: (id, reason) => data(http.post<MerchantOrderDTO>(`/merchant-orders/${id}/admin-cancel`, { reason })),
    get: (id) => data(http.get<MerchantOrderDTO>(`/merchant-orders/${id}`)),
    route: (id) => data(http.get<OrderRouteDTO>(`/merchant-orders/${id}/route`)),
    cancel: (id) => data(http.post<MerchantOrderDTO>(`/merchant-orders/${id}/cancel`)),
    accept: (id) => data(http.post<MerchantOrderDTO>(`/merchant-orders/${id}/accept`)),
    drop: (id) => data(http.post<MerchantOrderDTO>(`/merchant-orders/${id}/drop`)),
    payment: (id, req) => data(http.post<MerchantOrderDTO>(`/merchant-orders/${id}/payment`, req)),
    confirmPayment: (id) => data(http.post<MerchantOrderDTO>(`/merchant-orders/${id}/confirm-payment`)),
    notReceived: (id) => data(http.post<MerchantOrderDTO>(`/merchant-orders/${id}/not-received`)),
    riderFeePaid: (id) => data(http.post<MerchantOrderDTO>(`/merchant-orders/${id}/rider-fee-paid`)),
    riderFeeReport: (id) => data(http.post<MerchantOrderDTO>(`/merchant-orders/${id}/rider-fee-report`)),
    confirmDelivered: (id) => data(http.post<MerchantOrderDTO>(`/merchant-orders/${id}/confirm-delivered`)),
    notDelivered: (id) => data(http.post<MerchantOrderDTO>(`/merchant-orders/${id}/not-delivered`)),
    closeUndelivered: (id) => data(http.post<MerchantOrderDTO>(`/merchant-orders/${id}/close-undelivered`)),
    rate: (id, req) => data(http.post<ReviewDTO>(`/merchant-orders/${id}/rating`, req)),
    rateStore: (id, req) => data(http.post<ReviewDTO>(`/merchant-orders/${id}/store-rating`, req)),
    report: (id, req) => data(http.post<ReportDTO>(`/merchant-orders/${id}/report`, req)),
  },
  riderOrders: {
    quote: (from, to) =>
      data(
        http.get<DeliveryQuoteDTO>('/rider-orders/quote', {
          params: { fromLat: from.lat, fromLng: from.lng, toLat: to.lat, toLng: to.lng },
        }),
      ),
    codStatus: (total) => data(http.get<CodStatusDTO>('/rider-orders/cod-status', { params: { total } })),
  },
  earnings: {
    summary: (params) => data(http.get<EarningsDTO>('/earnings', { params })),
    ledger: (params) => data(http.get<Page<EarningsEntry>>('/earnings/ledger', { params })),
    schedule: () => data(http.get<ScheduleEvent[]>('/earnings/schedule')),
  },
  riderJobs: {
    available: (lat, lng) => data(http.get<RiderJobDTO[]>('/rider/jobs/available', { params: { lat, lng } })),
    active: () => data(http.get<RiderJobDTO[]>('/rider/jobs/active')),
  },
  phoneCheck: {
    mine: () => data(http.get<PhoneCheckDTO>('/phone-check')),
    save: (phone) => data(http.put<PhoneCheckDTO>('/phone-check', { phone })),
    request: () => data(http.post<PhoneCheckDTO>('/phone-check')),
    confirm: (code) => data(http.post<PhoneCheckDTO>('/phone-check/confirm', { code })),
  },
  idCheck: {
    mine: () => data(http.get<IdCheckDTO>('/id-check')),
    submit: (req) => {
      const form = new FormData()
      form.append('idType', req.idType)
      form.append('idNumber', req.idNumber)
      form.append('birthDate', req.birthDate)
      form.append('consent', String(req.consent))
      form.append('idPhoto', req.idPhoto)
      form.append('selfie', req.selfie)
      return data(http.post<IdCheckDTO>('/id-check', form, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 120_000 }))
    },
  },
  partnerRiders: {
    apply: (req) => data(http.post<PartnerRiderDTO>('/partner-riders', req)),
    resubmit: (req) => data(http.put<PartnerRiderDTO>('/partner-riders/me', req)),
    mine: () => data(http.get<PartnerRiderDTO>('/partner-riders/me')),
    setAvailable: (available) => data(http.put<PartnerRiderDTO>('/partner-riders/me/availability', { available })),
    updateLocation: (lat, lng) => data(http.post<void>('/rider/location', { lat, lng })),
  },
  appeals: {
    submit: (reportId, req) => data(http.post<AppealDTO>(`/reports/${reportId}/appeal`, req)),
  },
  applications: {
    mine: (page = 0, size = 20) =>
      data(http.get<Page<ApplicationDTO>>('/applications/mine', { params: { page, size } })),
    forProvider: (providerId) => data(http.get<ApplicationDTO[]>(`/applications/provider/${providerId}`)),
    screen: (id) => data(http.post<ApplicationDTO>(`/applications/${id}/screen`)),
    accept: (id) => data(http.post<ApplicationDTO>(`/applications/${id}/accept`)),
    acceptOffer: (id, offerId) => data(http.post<ApplicationDTO>(`/applications/${id}/accept-offer`, { offerId })),
    counterOffer: (id, offerId, amount, note) =>
      data(http.post<ApplicationDTO>(`/applications/${id}/counter-offer`, { offerId, amount, note })),
    withdrawOffer: (id, offerId) => data(http.post<ApplicationDTO>(`/applications/${id}/withdraw-offer`, { offerId })),
    decline: (id) => data(http.post<ApplicationDTO>(`/applications/${id}/decline`)),
    cancel: (id, reason) => data(http.post<ApplicationDTO>(`/applications/${id}/cancel`, { reason: reason ?? null })),
    reportNoShow: (id, report) => data(http.post<ApplicationDTO>(`/applications/${id}/report-no-show`, report)),
    respondToInvitation: (id, accept) => data(http.post<ApplicationDTO>(`/applications/${id}/respond-invitation`, { response: accept ? 'accept' : 'decline' })),
  },
  chat: {
    threads: () => data(http.get<ChatThreadDTO[]>('/chat/threads')),
    thread: (threadId) => data(http.get<ChatThreadDTO>(`/chat/threads/${threadId}`)),
    messages: (threadId, afterId) =>
      data(http.get<ChatMessageDTO[]>(`/chat/threads/${threadId}/messages`, { params: { afterId } })),
    send: (threadId, req) => data(http.post<ChatMessageDTO>(`/chat/threads/${threadId}/messages`, req)),
    sendPhoto: (threadId, file, clientKey) => {
      const form = new FormData()
      form.append('file', file)
      form.append('clientKey', clientKey)
      return data(http.post<ChatMessageDTO>(`/chat/threads/${threadId}/photos`, form, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 120_000 }))
    },
    markAsRead: (threadId, lastReadId) => data(http.post<void>(`/chat/threads/${threadId}/read`, { lastReadId })),
    report: (threadId, req) => data(http.post<ReportDTO>(`/chat/threads/${threadId}/report`, req)),
  },
  notifications: {
    list: (page) => data(http.get<Page<NotificationDTO>>('/notifications', { params: { page, size: 20, lang: language() } })),
    unreadCount: () => data(http.get<{ count: number }>('/notifications/unread-count')),
    markRead: (id) => data(http.post<void>(`/notifications/${id}/read`)),
    markAllRead: () => data(http.post<void>('/notifications/read-all')),
  },
  push: {
    publicKey: () => data(http.get<{ publicKey: string }>('/push/public-key')),
    subscribe: (sub) => data(http.post<void>('/push/subscribe', { ...sub, lang: language() })),
    unsubscribe: (endpoint, token) =>
      data(
        http.delete<void>('/push/subscribe', {
          data: { endpoint },
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        }),
      ),
    getMutes: () => data(http.get<{ muted: CategoryId[] }>('/push/mutes')),
    setMute: (id, muted) => data(http.put<void>(`/push/mutes/${id}`, { muted })),
  },
  admin: {
    overview: () => data(http.get<AdminOverviewDTO>('/admin/overview')),
    getSettings: () => data(http.get<SystemSettingsDTO>('/admin/settings')),
    updateSettings: (req: UpdateSystemSettingsRequest) =>
      data(http.patch<SystemSettingsDTO>('/admin/settings', req)),
    updateMerchantCompletionDeduction: (id: number, req: UpdateCompletionDeductionRequest) =>
      data(http.patch<AdminCatalogPartnerDTO>(`/admin/merchants/${id}/completion-deduction`, req)),
    updateServiceProviderCompletionDeduction: (id: number, req: UpdateCompletionDeductionRequest) =>
      data(http.patch<AdminCatalogPartnerDTO>(`/admin/service-providers/${id}/completion-deduction`, req)),
    updateMerchantGigPostCost: (id: number, req: UpdateGigPostCostRequest) =>
      data(http.patch<AdminCatalogPartnerDTO>(`/admin/merchants/${id}/gig-post-cost`, req)),
    updateMerchantScreeningUnlockCost: (id: number, req: UpdateScreeningUnlockCostRequest) =>
      data(http.patch<AdminCatalogPartnerDTO>(`/admin/merchants/${id}/screening-unlock-cost`, req)),
    updateServiceProviderGigPostCost: (id: number, req: UpdateGigPostCostRequest) =>
      data(http.patch<AdminCatalogPartnerDTO>(`/admin/service-providers/${id}/gig-post-cost`, req)),
    applications: (params: AdminApplicationSearchParams) =>
      data(http.get<Page<AdminApplicationDTO>>('/admin/applications', { params })),
    gigs: (params: AdminGigSearchParams) => data(http.get<Page<AdminGigDTO>>('/admin/gigs', { params })),
    gig: (id: number) => data(http.get<AdminGigDTO>(`/admin/gigs/${id}`)),
    cancelGig: (id) => data(http.patch<AdminGigDTO>(`/admin/gigs/${id}/cancel`)),
    users: (params: AdminUserSearchParams) => data(http.get<Page<AdminUserDTO>>('/admin/users', { params })),
    userGigsterServices: (id: number) => data(http.get<GigsterServiceDTO[]>(`/admin/users/${id}/gigster-services`)),
    merchants: (params: AdminCatalogPartnerSearchParams) =>
      data(http.get<Page<AdminCatalogPartnerDTO>>('/admin/merchants', { params })),
    merchant: (id: number) => data(http.get<AdminCatalogPartnerDTO>(`/admin/merchants/${id}`)),
    moderateMerchant: (id: number, req: UpdateAdminCatalogModerationRequest) =>
      data(http.patch<AdminCatalogPartnerDTO>(`/admin/merchants/${id}/moderation`, req)),
    serviceProviders: (params: AdminCatalogPartnerSearchParams) =>
      data(http.get<Page<AdminCatalogPartnerDTO>>('/admin/service-providers', { params })),
    serviceProvider: (id: number) => data(http.get<AdminCatalogPartnerDTO>(`/admin/service-providers/${id}`)),
    moderateServiceProvider: (id: number, req: UpdateAdminCatalogModerationRequest) =>
      data(http.patch<AdminCatalogPartnerDTO>(`/admin/service-providers/${id}/moderation`, req)),
    properties: (params: AdminCatalogPartnerSearchParams) =>
      data(http.get<Page<AdminCatalogPartnerDTO>>('/admin/properties', { params })),
    property: (id: number) => data(http.get<AdminCatalogPartnerDTO>(`/admin/properties/${id}`)),
    moderateProperty: (id: number, req: UpdateAdminCatalogModerationRequest) =>
      data(http.patch<AdminCatalogPartnerDTO>(`/admin/properties/${id}/moderation`, req)),
    updatePropertyCompletionDeduction: (id: number, req: UpdateCompletionDeductionRequest) =>
      data(http.patch<AdminCatalogPartnerDTO>(`/admin/properties/${id}/completion-deduction`, req)),
    stays: (params: AdminStaySearchParams) =>
      data(http.get<Page<AdminStayDTO>>('/admin/stays', { params })),
    setUserStatus: (id, enabled) =>
      data(http.patch<AdminUserDTO>(`/admin/users/${id}/status`, { enabled })),
    resetPassword: (id) => data(http.post<{ temporaryPassword: string }>(`/admin/users/${id}/reset-password`)),
    adjustGigCoins: (id, req: AdjustGigCoinsRequest) =>
      data(http.post<AdminUserDTO>(`/admin/users/${id}/gigcoins`, req)),
    reports: (params: AdminReportSearchParams) => data(http.get<Page<AdminReportDTO>>('/admin/reports', { params })),
    report: (id) => data(http.get<AdminReportDTO>(`/admin/reports/${id}`)),
    resolveReport: (reportId, req: ResolveReportRequest) =>
      data(http.post<AdminReportDTO>(`/admin/reports/${reportId}/resolve`, req)),
    topups: (params?: { status?: TopupStatus | 'ALL'; page?: number; size?: number }) =>
      data(http.get<Page<AdminTopupRequestDTO>>('/admin/topups', { params })),
    approveTopup: (id: number) =>
      data(http.post<GigcoinTopupRequestDTO>(`/admin/topups/${id}/approve`)),
    rejectTopup: (id: number, req: ReviewGigcoinTopupRequest) =>
      data(http.post<GigcoinTopupRequestDTO>(`/admin/topups/${id}/reject`, req)),
    helpRequests: (page) => data(http.get<Page<NotificationDTO>>('/admin/help-requests', { params: { page } })),
    promoCodes: (page) => data(http.get<Page<PromoCodeDTO>>('/admin/promo-codes', { params: { page } })),
    createPromoCode: (req) => data(http.post<PromoCodeDTO>('/admin/promo-codes', req)),
    switchPromoCode: (id, active) => data(http.put<PromoCodeDTO>(`/admin/promo-codes/${id}/active`, null, { params: { active } })),
    crashReports: (page) => data(http.get<Page<CrashReportDTO>>('/admin/crash-reports', { params: { page } })),
    clearCrashReport: (id) => data(http.delete<void>(`/admin/crash-reports/${id}`)),
    markHelpAnswered: (id) => data(http.post<void>(`/admin/help-requests/${id}/answered`)),
    phoneChecks: () => data(http.get<AdminPhoneCheckDTO[]>('/admin/phone-checks')),
    markPhoneCodeSent: (id) => data(http.post<AdminPhoneCheckDTO>(`/admin/phone-checks/${id}/sent`)),
    idChecks: (status, page = 0) => data(http.get<Page<AdminIdCheckDTO>>('/admin/id-checks', { params: { status, page } })),
    idCheckPhoto: (id, photo) => data(http.get<Blob>(`/admin/id-checks/${id}/${photo}`, { responseType: 'blob', timeout: 60_000 })),
    approveIdCheck: (id) => data(http.post<AdminIdCheckDTO>(`/admin/id-checks/${id}/approve`)),
    rejectIdCheck: (id, reason) => data(http.post<AdminIdCheckDTO>(`/admin/id-checks/${id}/reject`, { reason })),
    partnerRiders: (status, page = 0) =>
      data(http.get<Page<PartnerRiderDTO>>('/admin/partner-riders', { params: { status, page } })),
    moderatePartnerRider: (id, req) =>
      data(http.post<PartnerRiderDTO>(`/admin/partner-riders/${id}/moderate`, req)),
    flaggedRiderOrders: () => data(http.get<FlaggedRiderOrdersDTO>('/admin/rider-orders/flagged')),
    unpaidRiderFees: () => data(http.get<MerchantOrderDTO[]>('/admin/rider-orders/unpaid-fees')),
    markRiderFeePaid: (id) => data(http.post<MerchantOrderDTO>(`/admin/rider-orders/${id}/rider-fee-paid`)),
    numbers: (range) => data(http.get<AdminNumbersDTO>('/admin/numbers', { params: range })),
    orders: (params) => data(http.get<Page<MerchantOrderDTO>>('/admin/orders', { params })),
    markOrderChecked: (id) => data(http.post<MerchantOrderDTO>(`/admin/orders/${id}/checked`)),
    products: (params) => data(http.get<Page<AdminProductDTO>>('/admin/products', { params })),
    productCounts: () => data(http.get<{ inStock: number; outOfStock: number }>('/admin/products/counts')),
    setProductStock: (id, inStock) => data(http.put<AdminProductDTO>(`/admin/products/${id}/stock`, { inStock })),
    removeProduct: (id) => data(http.delete<void>(`/admin/products/${id}`)),
  },
}

export const api: WegotchaApi = springBootApi