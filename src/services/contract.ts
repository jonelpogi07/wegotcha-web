import type { EarningsDTO, EarningsEntry, EarningsPeriod, ScheduleEvent, WorkKind } from '@/lib/earnings'
import type { GcashFields } from '@/lib/stay-downpayment'
import type { ArrivalKind } from '@/lib/arrival-code'
import type {
  ApplicationDTO,
  AppealDTO,
  AppealEvidence,
  AdjustGigCoinsRequest,
  AdminApplicationDTO,
  AdminApplicationSearchParams,
  AdminCatalogPartnerDTO,
  AdminCatalogPartnerSearchParams,
  AdminGigDTO,
  AdminGigSearchParams,
  AdminOverviewDTO,
  AdminStayDTO,
  AdminNumbersDTO,
  AdminOrderSearchParams,
  AdminProductDTO,
  AdminProductSearchParams,
  AdminStaySearchParams,
  CancelStayRequest,
  CreatePropertyRequest,
  CreateStayRequest,
  PropertyBookingDTO,
  PropertyDTO,
  PropertySearchParams,
  RoomBlockDTO,
  RoomBlockRequest,
  RoomTypeDTO,
  RoomTypeRequest,
  StayBookingDTO,
  StayStatus,
  UpdatePropertyRequest,
  AdminReportDTO,
  AdminReportSearchParams,
  AdminTopupRequestDTO,
  AdminUserDTO,
  AdminUserSearchParams,
  AuthResponse,
  ChatMessageDTO,
  ChatThreadDTO,
  NotificationDTO,
  PushSubscriptionRequest,
  CreateApplicationRequest,
  CreateChatReportRequest,
  CreateTargetReportRequest,
  UserSummaryDTO,
  CreateGigcoinTopupRequest,
  CreateJobPostRequest,
  CreateGigsterBookingRequest,
  CreateMerchantOrderRequest,
  MerchantOrderDTO,
  OrderRouteDTO,
  SubmitPaymentRequest,
  AdminIdCheckDTO,
  AdminPhoneCheckDTO,
  IdCheckDTO,
  PhoneCheckDTO,
  IdCheckRequest,
  IdCheckStatus,
  PartnerRiderDTO,
  PartnerRiderRequest,
  PartnerRiderStatus,
  RiderJobDTO,
  RiderModerationRequest,
  CodStatusDTO,
  DeliveryQuoteDTO,
  FlaggedRiderOrdersDTO,
  CreateServiceGigRequest,
  GigsterServiceDTO,
  GigsterServiceRequest,
  MerchantDTO,
  MerchantProductDTO,
  MerchantProductRequest,
  MerchantProfileRequest,
  CatalogSearchParams,
  ServiceProviderDTO,
  ServiceProviderProfileRequest,
  ServicePackageDTO,
  ServicePackageRequest,
  CreateReviewRequest,
  SavedPinDTO,
  CrashReportDTO,
  PromoCodeDTO,
  ForgotPasswordRequest,
  DeleteProof,
  GoogleLoginRequest,
  GoogleLoginResponse,
  GigcoinTopupRequestDTO,
  JobPostDTO,
  NoShowReport,
  JobSearchParams,
  LoginRequest,
  Page,
  RegisterRequest,
  ReportDTO,
  ResolveReportRequest,
  ReviewDTO,
  ReviewGigcoinTopupRequest,
  SearchNearbyGigstersRequest,
  SearchNearbyGigstersResponse,
  SendMessageRequest,
  TopupStatus,
  UpdateJobPostRequest,
  UpdateUserRequest,
  UpdateAdminCatalogModerationRequest,
  UserDTO,
  SystemSettingsDTO,
  UpdateSystemSettingsRequest,
  UpdateCompletionDeductionRequest,
  UpdateGigPostCostRequest,
  UpdateScreeningUnlockCostRequest,
  ScreeningUnlockResponse,
  UpdateLocationRequest,
  WorkplaceDTO,
  FavoriteDTO,
  SavedKind,
  InviteDTO,
  StaffMemberDTO,
  StaffActionDTO,
  WalletTransactionDTO,
} from '@/types'
import type { CategoryId } from '@/lib/push-categories'
import type { BusinessKind } from '@/lib/staff'

/**
 * Every backend call the UI makes. Both the mock implementation and the
 * Axios (Spring Boot) implementation satisfy this interface, so swapping
 * them is a one-line change in `api.ts`.
 */
export interface WegotchaApi {
  settings: {
    get(): Promise<SystemSettingsDTO>
  }
  auth: {
    /** POST /auth/login */
    login(req: LoginRequest): Promise<AuthResponse>
    /** POST /auth/email-code: emails a sign-up code. */
    requestEmailCode(email: string): Promise<void>
    /** POST /auth/register */
    register(req: RegisterRequest): Promise<AuthResponse>
    /** POST /auth/google: only the token first, then what the answer asks for. */
    google(req: GoogleLoginRequest): Promise<GoogleLoginResponse>
    /** POST /auth/forgot-password: emails a code if the account exists. */
    forgotPassword(req: ForgotPasswordRequest): Promise<void>
    /** POST /auth/reset-password: sets the new password and logs in. */
    resetPassword(req: { email: string; code: string; password: string }): Promise<AuthResponse>
  }
  users: {
    /** GET /users/me */
    me(): Promise<UserDTO>
    /** PUT /users/me */
    updateMe(req: UpdateUserRequest): Promise<UserDTO>
    /** POST /users/me/password — ends every other session and returns a fresh token for this one. */
    changePassword(currentPassword: string, newPassword: string): Promise<AuthResponse>
    /** PUT /users/me/location — saves the caller's home pin. */
    updateMyLocation(req: UpdateLocationRequest): Promise<UserDTO>
    /** PUT /users/me/gcash: the one account every buyer, guest and client pays. */
    updateGcash(req: GcashFields): Promise<UserDTO>
    /** GET /users/{id}/reviews */
    reviews(id: number, page?: number, size?: number): Promise<Page<ReviewDTO>>
    /** GET /users/me/gigster-services */
    myGigsterServices(): Promise<GigsterServiceDTO[]>
    /** POST /users/me/gigster-services */
    addGigsterService(req: GigsterServiceRequest): Promise<GigsterServiceDTO>
    /** PUT /users/me/gigster-services/{id} */
    updateGigsterService(id: number, req: GigsterServiceRequest): Promise<GigsterServiceDTO>
    /** DELETE /users/me/gigster-services/{id} */
    removeGigsterService(id: number): Promise<void>
    /** POST /users/me/accept-terms — records consent to the current legal version. */
    acceptTerms(version: string): Promise<UserDTO>
    /** GET /users/me/export — the account data as a JSON file. */
    exportMyData(): Promise<Blob>
    /** DELETE /users/me — anonymizes and disables the account. */
    deleteAccount(proof: DeleteProof, forfeitGigCoins?: boolean): Promise<void>
  }
  reports: {
    /** POST /reports/target — report a user profile or a listing. */
    createTarget(req: CreateTargetReportRequest): Promise<ReportDTO>
  }
  blocks: {
    /** GET /blocks */
    list(): Promise<UserSummaryDTO[]>
    /** POST /blocks/{userId} */
    block(userId: number): Promise<void>
    /** DELETE /blocks/{userId} */
    unblock(userId: number): Promise<void>
  }
  jobs: {
    /** GET /jobs?q=&category=&barangay=&city=&minPay=&page=&size=&sort= */
    search(params: JobSearchParams): Promise<Page<JobPostDTO>>
    /** GET /jobs/{id} */
    getById(id: number): Promise<JobPostDTO>
    /** POST /jobs */
    create(req: CreateJobPostRequest): Promise<JobPostDTO>
    createFromService(req: CreateServiceGigRequest): Promise<JobPostDTO>
    /** POST /jobs/from-gigster — direct booking of a gigster's service. */
    createFromGigster(req: CreateGigsterBookingRequest): Promise<JobPostDTO>
    /** PUT /jobs/{id}  (poster only) */
    update(id: number, req: UpdateJobPostRequest): Promise<JobPostDTO>
    /** GET /jobs/mine */
    mine(page?: number, size?: number): Promise<Page<JobPostDTO>>
    /** POST /jobs/{id}/complete */
    /** The client closes the gig; the worker only says it is done. Hours on hourly gigs only. */
    complete(id: number, hours?: number): Promise<JobPostDTO>
    /** POST /jobs/{id}/screen — charges once to unlock applicant screening. */
    screen(id: number): Promise<ScreeningUnlockResponse>
    /** GET /applications/job/{jobId}  (poster only) */
    applications(jobId: number, page?: number, size?: number): Promise<Page<ApplicationDTO>>
    /** POST /jobs/{id}/applications */
    apply(jobId: number, req: CreateApplicationRequest): Promise<ApplicationDTO>
    /** POST /jobs/{id}/invite-gigster */
    inviteGigsterToGig(gigId: number, gigster: { id: number; name: string; avatarInitials?: string; rating?: number; completedGigs?: number; barangay?: string; skills?: string[]; bio?: string; phone?: string }): Promise<ApplicationDTO>
    /** POST /jobs/{id}/reviews */
    review(jobId: number, req: CreateReviewRequest): Promise<ReviewDTO>
    /** GET /jobs/{id}/reviews/mine — the review the current user wrote for this job, or null */
    myReview(jobId: number): Promise<ReviewDTO | null>
    /** POST /jobs/{id}/still-open */
    stillOpen(id: number): Promise<JobPostDTO>
    /** POST /jobs/{id}/not-finished — the client says the work is not done yet. */
    notFinished(id: number): Promise<JobPostDTO>
    /** POST /jobs/{id}/cancel */
    cancel(id: number, reason?: string): Promise<JobPostDTO>
    /** POST /jobs/{id}/report-no-show (no body) */
    reportNoShow(id: number, report: NoShowReport): Promise<JobPostDTO>
    /** POST /jobs/search-nearby-gigsters */
    searchNearbyGigsters(req: SearchNearbyGigstersRequest): Promise<SearchNearbyGigstersResponse>
  }
  gigsters: {
    getById(id: number): Promise<SearchNearbyGigstersResponse['gigsters'][number]>
    reviews(id: number): Promise<Page<ReviewDTO>>
  }
  merchants: {
    search(params: CatalogSearchParams): Promise<Page<MerchantDTO>>
    getById(id: number): Promise<MerchantDTO>
    reviews(id: number): Promise<Page<ReviewDTO>>
    mine(): Promise<MerchantDTO | null>
    create(req: MerchantProfileRequest): Promise<MerchantDTO>
    update(id: number, req: MerchantProfileRequest): Promise<MerchantDTO>
    remove(id: number): Promise<void>
    addProduct(id: number, req: MerchantProductRequest): Promise<MerchantProductDTO>
    updateProduct(id: number, productId: number, req: MerchantProductRequest): Promise<MerchantProductDTO>
    removeProduct(id: number, productId: number): Promise<void>
    setProductStock(id: number, productId: number, inStock: boolean): Promise<MerchantProductDTO>
  }
  serviceProviders: {
    search(params: CatalogSearchParams): Promise<Page<ServiceProviderDTO>>
    getById(id: number): Promise<ServiceProviderDTO>
    reviews(id: number): Promise<Page<ReviewDTO>>
    mine(): Promise<ServiceProviderDTO | null>
    create(req: ServiceProviderProfileRequest): Promise<ServiceProviderDTO>
    update(id: number, req: ServiceProviderProfileRequest): Promise<ServiceProviderDTO>
    remove(id: number): Promise<void>
    addPackage(id: number, req: ServicePackageRequest): Promise<ServicePackageDTO>
    updatePackage(id: number, packageId: number, req: ServicePackageRequest): Promise<ServicePackageDTO>
    removePackage(id: number, packageId: number): Promise<void>
    setPackageActive(id: number, packageId: number, isActive: boolean): Promise<ServicePackageDTO>
  }
  properties: {
    /** GET /properties?q=&type=&city=&barangay=&checkIn=&checkOut=&guests= */
    search(params: PropertySearchParams): Promise<Page<PropertyDTO>>
    /** GET /properties/{id}?checkIn=&checkOut= */
    getById(id: number, dates?: { checkIn?: string; checkOut?: string }): Promise<PropertyDTO>
    reviews(id: number): Promise<Page<ReviewDTO>>
    /** GET /properties/mine */
    mine(): Promise<PropertyDTO[]>
    /** POST /properties */
    create(req: CreatePropertyRequest): Promise<PropertyDTO>
    /** PUT /properties/{id} */
    update(id: number, req: UpdatePropertyRequest): Promise<PropertyDTO>
    /** DELETE /properties/{id} */
    remove(id: number): Promise<void>
    /** POST /properties/{id}/rooms */
    addRoom(id: number, req: RoomTypeRequest): Promise<RoomTypeDTO>
    /** PUT /properties/{id}/rooms/{roomId} */
    updateRoom(id: number, roomId: number, req: RoomTypeRequest): Promise<RoomTypeDTO>
    /** DELETE /properties/{id}/rooms/{roomId} */
    removeRoom(id: number, roomId: number): Promise<void>
    /** GET /properties/{id}/rooms/{roomId}/blocks */
    blocks(id: number, roomId: number): Promise<RoomBlockDTO[]>
    /** POST /properties/{id}/rooms/{roomId}/blocks */
    addBlock(id: number, roomId: number, req: RoomBlockRequest): Promise<RoomBlockDTO>
    /** DELETE /properties/{id}/rooms/{roomId}/blocks/{blockId} */
    removeBlock(id: number, roomId: number, blockId: number): Promise<void>
    /** GET /properties/{id}/bookings?status= */
    bookings(id: number, status?: StayStatus): Promise<PropertyBookingDTO[]>
  }
  /** Instant-confirm stay bookings, paid at the property. */
  stays: {
    /** POST /stays */
    book(req: CreateStayRequest): Promise<StayBookingDTO>
    /** GET /stays/property/{id}: one property's bookings, for its owner or staff. */
    forProperty(propertyId: number): Promise<StayBookingDTO[]>
    /** GET /stays/mine?role=guest|owner&status= */
    mine(params?: { role?: 'guest' | 'owner'; status?: StayStatus }): Promise<StayBookingDTO[]>
    /** GET /stays/{id} */
    getById(id: number): Promise<StayBookingDTO>
    /** POST /stays/{id}/cancel */
    cancel(id: number, req?: CancelStayRequest): Promise<StayBookingDTO>
    /** POST /stays/{id}/confirm */
    confirm(id: number): Promise<StayBookingDTO>
    /** POST /stays/{id}/decline */
    decline(id: number, req: CancelStayRequest): Promise<StayBookingDTO>
    /** POST /stays/{id}/counter — owner or guest proposes a new total; the stay stays PENDING. */
    counter(id: number, req: { totalPrice: number; note?: string; counterRound?: number }): Promise<StayBookingDTO>
    /** POST /stays/{id}/accept-counter — the receiver accepts; the stay becomes CONFIRMED at counterTotal. */
    acceptCounter(id: number, counterRound?: number): Promise<StayBookingDTO>
    /** POST /stays/{id}/dispute-no-show — the guest says they were there. */
    disputeNoShow(id: number): Promise<StayBookingDTO>
    /** POST /stays/{id}/host-no-show — the guest came and nobody was there. */
    /** Where the guest stands: the server checks that they are at the property. */
    hostNoShow(id: number, at: { lat: number; lng: number }): Promise<StayBookingDTO>
    /** POST /stays/{id}/complete */
    complete(id: number): Promise<StayBookingDTO>
    /** POST /stays/{id}/no-show */
    noShow(id: number): Promise<StayBookingDTO>
    /** POST /stays/{id}/downpayment: the guest sends the GCash reference and screenshot. */
    payDownpayment(id: number, req: SubmitPaymentRequest): Promise<StayBookingDTO>
    /** POST /stays/{id}/downpayment/received: the host has the money; the stay is confirmed. */
    downpaymentReceived(id: number): Promise<StayBookingDTO>
    /** POST /stays/{id}/downpayment/not-received: the guest gets a new deadline to send it again. */
    downpaymentNotReceived(id: number): Promise<StayBookingDTO>
    /** POST /stays/{id}/reviews */
    review(id: number, req: CreateReviewRequest): Promise<ReviewDTO>
  }
  /** POST /api/v1/topups  (authenticated user) */
  wallet: {
    /** GET /wallet/transactions — the caller's GigCoin ledger, newest first. */
    transactions(page: number, size: number): Promise<Page<WalletTransactionDTO>>
  }
  topups: {
    /** POST /api/v1/topups — creates a PENDING GCash top-up request. */
    create(req: CreateGigcoinTopupRequest): Promise<GigcoinTopupRequestDTO>
    /** GET /api/v1/topups/mine — the caller's top-up requests, newest first. */
    mine(): Promise<GigcoinTopupRequestDTO[]>
  }
  /** /api/v1/merchant-orders: Delivery orders a Partner Rider accepts directly (no gig, no admin escrow). */
  arrivalCodes: {
    /** GET /arrival-codes/{kind}/{id} — the PIN, for the side that shows it (or an admin). 409 once used. */
    show(kind: ArrivalKind, id: number): Promise<{ pin: string }>
    /** POST /arrival-codes/{kind}/{id} — the arriving side proves both met. */
    enter(kind: ArrivalKind, id: number, pin: string): Promise<void>
  }
  /** People who help run a store, service or stay. */
  invites: {
    mine(): Promise<InviteDTO>
    enter(code: string): Promise<{ message: string }>
  }
  savedPins: {
    list(): Promise<SavedPinDTO[]>
    add(pin: { name: string; lat: number; lng: number }): Promise<SavedPinDTO>
    remove(id: number): Promise<void>
  }
  favorites: {
    list(): Promise<FavoriteDTO[]>
    save(kind: SavedKind, id: number): Promise<void>
    remove(kind: SavedKind, id: number): Promise<void>
  }
  staff: {
    /** GET /staff/mine: where the caller is staff, invites included. */
    mine(): Promise<WorkplaceDTO[]>
    accept(staffId: number): Promise<void>
    /** The owner removes someone, or the person declines or leaves. */
    remove(staffId: number): Promise<void>
    allowPayments(staffId: number, allowed: boolean): Promise<StaffMemberDTO>
    list(kind: BusinessKind, id: number): Promise<StaffMemberDTO[]>
    add(kind: BusinessKind, id: number, email: string): Promise<StaffMemberDTO>
    actions(kind: BusinessKind, id: number): Promise<StaffActionDTO[]>
    setOpen(merchantId: number, open: boolean): Promise<void>
  }
  merchantOrders: {
    place(req: CreateMerchantOrderRequest): Promise<MerchantOrderDTO>
    mine(page?: number, size?: number): Promise<Page<MerchantOrderDTO>>
    /** The caller's store: every order from PENDING_MERCHANT on. */
    store(page?: number, size?: number, merchantId?: number): Promise<Page<MerchantOrderDTO>>
    get(id: number): Promise<MerchantOrderDTO>
    /** Road line and ETA for the order's rider legs. */
    route(id: number): Promise<OrderRouteDTO>
    /** Merchant: accept the order so riders can be searched. */
    confirm(id: number): Promise<MerchantOrderDTO>
    /** Merchant: reject the order. */
    reject(id: number, reason: string): Promise<MerchantOrderDTO>
    cancel(id: number): Promise<MerchantOrderDTO>
    /** Rider: claim the order (409 "Another rider took this" if someone else did). */
    accept(id: number): Promise<MerchantOrderDTO>
    /** Rider: give the order back. */
    drop(id: number): Promise<MerchantOrderDTO>
    /** Client: attach the GCash payment proof sent to the store. */
    payment(id: number, req: SubmitPaymentRequest): Promise<MerchantOrderDTO>
    /** Merchant: payment received. */
    confirmPayment(id: number): Promise<MerchantOrderDTO>
    /** Merchant: the client's payment did not arrive. */
    notReceived(id: number): Promise<MerchantOrderDTO>
    /** Merchant: the delivery fee was handed to the rider in cash. */
    riderFeePaid(id: number): Promise<MerchantOrderDTO>
    /** Rider: the store did not hand the delivery fee over. */
    riderFeeReport(id: number): Promise<MerchantOrderDTO>
    /** Merchant: food is ready. */
    ready(id: number): Promise<MerchantOrderDTO>
    /** Rider. */
    /** The rider or the store reports that the other side is not there; admin is told. */
    notThere(id: number, photoUrl?: string): Promise<MerchantOrderDTO>
    /** POST /merchant-orders/{id}/pickup-photo */
    pickupPhoto(id: number, photoUrl: string): Promise<MerchantOrderDTO>
    /** Rider. */
    /** Admin only: settles a report as delivered. */
    confirmDelivered(id: number): Promise<MerchantOrderDTO>
    notDelivered(id: number): Promise<MerchantOrderDTO>
    /** Admin only: closes an order the client says never arrived. */
    closeUndelivered(id: number): Promise<MerchantOrderDTO>
    startWait(id: number): Promise<MerchantOrderDTO>
    startReturn(id: number): Promise<MerchantOrderDTO>
    returned(id: number): Promise<MerchantOrderDTO>
    storeCancel(id: number, reason: string): Promise<MerchantOrderDTO>
    adminCancel(id: number, reason: string): Promise<MerchantOrderDTO>
    rate(id: number, req: CreateReviewRequest): Promise<ReviewDTO>
    rateStore(id: number, req: CreateReviewRequest): Promise<ReviewDTO>
    report(id: number, req: Pick<CreateTargetReportRequest, 'reason' | 'note'>): Promise<ReportDTO>
  }
  /** /api/v1/rider-orders: pricing helpers for the order forms. */
  riderOrders: {
    /** GET /rider-orders/quote */
    quote(from: { lat: number; lng: number }, to: { lat: number; lng: number }): Promise<DeliveryQuoteDTO>
    /** GET /rider-orders/cod-status?total= */
    codStatus(total: number): Promise<CodStatusDTO>
  }
  /** /api/v1/earnings: the signed-in earner's own money and schedule. */
  earnings: {
    summary(period: EarningsPeriod): Promise<EarningsDTO>
    ledger(params: EarningsPeriod & { kind?: WorkKind; page: number; size: number }): Promise<Page<EarningsEntry>>
    schedule(): Promise<ScheduleEvent[]>
  }
  /** /api/v1/rider/jobs */
  riderJobs: {
    /** Every open delivery; the pin only sorts nearest first and updates the rider's last location. */
    available(lat?: number, lng?: number): Promise<RiderJobDTO[]>
    active(): Promise<RiderJobDTO[]>
  }
  /** /api/v1/phone-check */
  phoneCheck: {
    mine(): Promise<PhoneCheckDTO>
    save(phone: string): Promise<PhoneCheckDTO>
    request(): Promise<PhoneCheckDTO>
    confirm(code: string): Promise<PhoneCheckDTO>
  }
  /** /api/v1/id-check */
  idCheck: {
    mine(): Promise<IdCheckDTO>
    submit(req: IdCheckRequest): Promise<IdCheckDTO>
  }
  /** /api/v1/partner-riders */
  partnerRiders: {
    apply(req: PartnerRiderRequest): Promise<PartnerRiderDTO>
    resubmit(req: PartnerRiderRequest): Promise<PartnerRiderDTO>
    mine(): Promise<PartnerRiderDTO>
    setAvailable(available: boolean): Promise<PartnerRiderDTO>
    /** POST /rider/location */
    updateLocation(lat: number, lng: number): Promise<void>
  }
  /** POST /reports/{reportId}/appeal */
  appeals: {
    submit(reportId: number, req: { reason: string; evidence: AppealEvidence[] }): Promise<AppealDTO>
  }
  applications: {
    /** GET /applications/mine */
    mine(page?: number, size?: number): Promise<Page<ApplicationDTO>>
    /** GET /applications/provider/{id}: one provider's bookings, for its owner or staff. */
    forProvider(providerId: number): Promise<ApplicationDTO[]>
    /** POST /applications/{id}/screen — opens screening chat after the gig is unlocked. */
    screen(id: number): Promise<ApplicationDTO>
    /** POST /applications/{id}/accept */
    accept(id: number): Promise<ApplicationDTO>
    /**
     * POST /applications/{id}/accept-offer — accepts the price on the table. Poster: sends the hire offer
     * at that price. Gigster: accepting the poster's counteroffer hires them at it.
     */
    acceptOffer(id: number, offerId: number): Promise<ApplicationDTO>
    /** POST /applications/{id}/counter-offer — answers the price on the table with a new one. */
    /** offerId is null for a gigster's first counter on a booking; the server seeds the booker's price as entry 0. */
    counterOffer(id: number, offerId: number | null, amount: number, note?: string): Promise<ApplicationDTO>
    /** POST /applications/{id}/withdraw-offer — takes back your pending counteroffer. */
    withdrawOffer(id: number, offerId: number): Promise<ApplicationDTO>
    /** POST /applications/{id}/decline */
    decline(id: number): Promise<ApplicationDTO>
    /** POST /applications/{id}/cancel (applicant cancels their own application) */
    /** A reason is needed once the worker arrived. */
    cancel(id: number, reason?: string): Promise<ApplicationDTO>
    /** POST /applications/{id}/report-no-show (no body) */
    reportNoShow(id: number, report: NoShowReport): Promise<ApplicationDTO>
    /** POST /applications/{id}/respond-invitation */
    respondToInvitation(id: number, accept: boolean): Promise<ApplicationDTO>
  }
  chat: {
    /** GET /chat/threads — conversations the caller is part of. */
    threads(): Promise<ChatThreadDTO[]>
    /** GET /chat/threads/{id} — one thread, including closed ones the Inbox no longer lists. */
    thread(threadId: number): Promise<ChatThreadDTO>
    /** GET /chat/threads/{id}/messages?afterId= — newest 200 without afterId; does not mark the thread read. */
    messages(threadId: number, afterId?: number): Promise<ChatMessageDTO[]>
    /** POST /chat/threads/{id}/messages */
    send(threadId: number, req: SendMessageRequest): Promise<ChatMessageDTO>
    /** POST /chat/threads/{id}/photos. The same clientKey on a retry never sends a second photo. */
    sendPhoto(threadId: number, file: File, clientKey: string): Promise<ChatMessageDTO>
    /** POST /chat/threads/{id}/read */
    markAsRead(threadId: number, lastReadId: number): Promise<void>
    /** POST /chat/threads/{id}/report */
    report(threadId: number, req: CreateChatReportRequest): Promise<ReportDTO>
  }
  notifications: {
    /** GET /notifications?page=&size=20 — newest first. */
    list(page: number): Promise<Page<NotificationDTO>>
    /** GET /notifications/unread-count */
    unreadCount(): Promise<{ count: number }>
    /** POST /notifications/{id}/read */
    markRead(id: number): Promise<void>
    /** POST /notifications/read-all */
    markAllRead(): Promise<void>
  }
  push: {
    /** GET /push/public-key — empty string when push is not configured on the server. */
    publicKey(): Promise<{ publicKey: string }>
    /** POST /push/subscribe */
    subscribe(sub: PushSubscriptionRequest): Promise<void>
    /** DELETE /push/subscribe — `token` overrides the stored one (used right after sign-out clears it). */
    unsubscribe(endpoint: string, token?: string): Promise<void>
    getMutes(): Promise<{ muted: CategoryId[] }>
    setMute(id: CategoryId, muted: boolean): Promise<void>
  }
  admin: {
    /** GET /admin/overview */
    overview(): Promise<AdminOverviewDTO>
    getSettings(): Promise<SystemSettingsDTO>
    updateSettings(req: UpdateSystemSettingsRequest): Promise<SystemSettingsDTO>
    updateMerchantCompletionDeduction(id: number, req: UpdateCompletionDeductionRequest): Promise<AdminCatalogPartnerDTO>
    updateServiceProviderCompletionDeduction(id: number, req: UpdateCompletionDeductionRequest): Promise<AdminCatalogPartnerDTO>
    updateMerchantGigPostCost(id: number, req: UpdateGigPostCostRequest): Promise<AdminCatalogPartnerDTO>
    updateMerchantScreeningUnlockCost(id: number, req: UpdateScreeningUnlockCostRequest): Promise<AdminCatalogPartnerDTO>
    updateServiceProviderGigPostCost(id: number, req: UpdateGigPostCostRequest): Promise<AdminCatalogPartnerDTO>
    /** GET /admin/applications */
    applications(params: AdminApplicationSearchParams): Promise<Page<AdminApplicationDTO>>
    /** GET /admin/gigs */
    gigs(params: AdminGigSearchParams): Promise<Page<AdminGigDTO>>
    /** GET /admin/gigs/{id} */
    gig(id: number): Promise<AdminGigDTO>
    /** PATCH /admin/gigs/{id}/cancel */
    cancelGig(id: number): Promise<AdminGigDTO>
    /** GET /admin/users */
    users(params: AdminUserSearchParams): Promise<Page<AdminUserDTO>>
    /** GET /admin/users/{id}/gigster-services */
    userGigsterServices(id: number): Promise<GigsterServiceDTO[]>
    /** GET /admin/merchants */
    merchants(params: AdminCatalogPartnerSearchParams): Promise<Page<AdminCatalogPartnerDTO>>
    /** GET /admin/merchants/{id} */
    merchant(id: number): Promise<AdminCatalogPartnerDTO>
    /** PATCH /admin/merchants/{id}/moderation */
    moderateMerchant(id: number, req: UpdateAdminCatalogModerationRequest): Promise<AdminCatalogPartnerDTO>
    /** GET /admin/service-providers */
    serviceProviders(params: AdminCatalogPartnerSearchParams): Promise<Page<AdminCatalogPartnerDTO>>
    /** GET /admin/service-providers/{id} */
    serviceProvider(id: number): Promise<AdminCatalogPartnerDTO>
    /** PATCH /admin/service-providers/{id}/moderation */
    moderateServiceProvider(id: number, req: UpdateAdminCatalogModerationRequest): Promise<AdminCatalogPartnerDTO>
    /** GET /admin/properties */
    properties(params: AdminCatalogPartnerSearchParams): Promise<Page<AdminCatalogPartnerDTO>>
    /** GET /admin/properties/{id} */
    property(id: number): Promise<AdminCatalogPartnerDTO>
    /** PATCH /admin/properties/{id}/moderation — deactivating cancels upcoming confirmed stays. */
    moderateProperty(id: number, req: UpdateAdminCatalogModerationRequest): Promise<AdminCatalogPartnerDTO>
    /** PATCH /admin/properties/{id}/completion-deduction */
    updatePropertyCompletionDeduction(id: number, req: UpdateCompletionDeductionRequest): Promise<AdminCatalogPartnerDTO>
    /** GET /admin/stays */
    stays(params: AdminStaySearchParams): Promise<Page<AdminStayDTO>>
    /** PATCH /admin/users/{id}/status */
    setUserStatus(id: number, enabled: boolean): Promise<AdminUserDTO>
    /** POST /admin/users/{id}/reset-password — the temporary password is returned once. */
    resetPassword(id: number): Promise<{ temporaryPassword: string }>
    /** POST /admin/users/{id}/gigcoins */
    adjustGigCoins(id: number, req: AdjustGigCoinsRequest): Promise<AdminUserDTO>
    /** GET /admin/reports */
    reports(params: AdminReportSearchParams): Promise<Page<AdminReportDTO>>
    /** GET /admin/reports/{id} */
    report(id: number): Promise<AdminReportDTO>
    /** POST /admin/reports/{reportId}/resolve */
    resolveReport(reportId: number, req: ResolveReportRequest): Promise<AdminReportDTO>
    /** GET /admin/topups?status=&page=&size= */
    topups(params?: { status?: TopupStatus | 'ALL'; page?: number; size?: number }): Promise<Page<AdminTopupRequestDTO>>
    /** POST /admin/topups/{id}/approve */
    approveTopup(id: number): Promise<GigcoinTopupRequestDTO>
    /** POST /admin/topups/{id}/reject */
    rejectTopup(id: number, req: ReviewGigcoinTopupRequest): Promise<GigcoinTopupRequestDTO>
    /** GET /admin/help-requests: messages sent from Ask wegotcha, unanswered first. */
    helpRequests(page: number): Promise<Page<NotificationDTO>>
    markHelpAnswered(id: number): Promise<void>
    promoCodes(page: number): Promise<Page<PromoCodeDTO>>
    createPromoCode(req: { code: string; coins: number; maxUses: number; lastDay: string | null }): Promise<PromoCodeDTO>
    switchPromoCode(id: number, active: boolean): Promise<PromoCodeDTO>
    crashReports(page: number): Promise<Page<CrashReportDTO>>
    clearCrashReport(id: number): Promise<void>
    /** GET /admin/phone-checks: codes to text by hand, then the ones sent in the last 24 hours. */
    phoneChecks(): Promise<AdminPhoneCheckDTO[]>
    markPhoneCodeSent(id: number): Promise<AdminPhoneCheckDTO>
    /** GET /admin/id-checks?status=&page= */
    idChecks(status: IdCheckStatus, page?: number): Promise<Page<AdminIdCheckDTO>>
    /** GET /admin/id-checks/{id}/{id|selfie}: the photo itself, only while the ID is pending. */
    idCheckPhoto(id: number, photo: 'id' | 'selfie'): Promise<Blob>
    approveIdCheck(id: number): Promise<AdminIdCheckDTO>
    rejectIdCheck(id: number, reason: string): Promise<AdminIdCheckDTO>
    /** GET /admin/partner-riders?status=&page= */
    partnerRiders(status?: PartnerRiderStatus, page?: number): Promise<Page<PartnerRiderDTO>>
    /** POST /admin/partner-riders/{id}/moderate */
    moderatePartnerRider(id: number, req: RiderModerationRequest): Promise<PartnerRiderDTO>
    /** GET /admin/rider-orders/flagged */
    flaggedRiderOrders(): Promise<FlaggedRiderOrdersDTO>
    /** GET /admin/rider-orders/unpaid-fees */
    unpaidRiderFees(): Promise<MerchantOrderDTO[]>
    /** POST /admin/rider-orders/{id}/rider-fee-paid */
    markRiderFeePaid(id: number): Promise<MerchantOrderDTO>
    /** GET /admin/numbers: inclusive Manila days, either side may be left out. */
    numbers(range: { from?: string; to?: string }): Promise<AdminNumbersDTO>
    /** GET /admin/orders */
    orders(params: AdminOrderSearchParams): Promise<Page<MerchantOrderDTO>>
    /** POST /admin/orders/{id}/checked: takes a finished order off the checking list. */
    markOrderChecked(id: number): Promise<MerchantOrderDTO>
    /** GET /admin/products */
    products(params: AdminProductSearchParams): Promise<Page<AdminProductDTO>>
    /** GET /admin/products/counts */
    productCounts(): Promise<{ inStock: number; outOfStock: number }>
    /** PUT /admin/products/{id}/stock */
    setProductStock(id: number, inStock: boolean): Promise<AdminProductDTO>
    /** DELETE /admin/products/{id} */
    removeProduct(id: number): Promise<void>
  }
}
