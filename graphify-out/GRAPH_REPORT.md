# Graph Report - wegotcha-web  (2026-12-23)

## Corpus Check
- 213 files · ~145,974 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 1 file(s) not represented in the graph (top: (none) 1)

## Summary
- 1845 nodes · 7536 edges · 84 communities (79 shown, 5 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 38 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `3faf38e1`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- index.ts
- explore-controls.tsx
- cn
- voice-to-gig-sheet.tsx
- explore-page.tsx
- use-api.ts
- format.ts
- edit-job-page.tsx
- rider-order-page.tsx
- explore-mine-view.tsx
- AdminUsersTab.tsx
- applied-gigs.tsx
- App.tsx
- stays-tab.tsx
- AdminReportsTab.tsx
- package.json
- ref_node_assert
- job-details-page.tsx
- legal-page.tsx
- dependencies
- AdminOverviewTab.tsx
- profile-page.tsx
- date-time.ts
- app-shell.tsx
- AccentContext.tsx
- useAuth
- chat-page.tsx
- LocationPinPicker
- property-detail-page.tsx
- rider-live-map.tsx
- FeatureTutorialModal
- compilerOptions
- posted-gigs.tsx
- components.json
- Textarea
- Label
- auth.tsx
- rider-history.tsx
- venue-pin-field.tsx
- polishGigText
- post-job-page.tsx
- MerchantDashboardPage
- merchant-card.tsx
- ref_node_assert
- AdminSettingsTab.tsx
- isPublicFeedKey
- upload.ts
- VoiceToGigSheet
- applicant-row.tsx
- explore-mine-view.tsx
- property-filters.tsx
- AdminDateRangeFilter.tsx
- gigster-detail-sheet.tsx
- use-admin-api.ts
- push.ts
- AdminGigsTab.tsx
- AdminDisputesTab.tsx
- pull-to-refresh.tsx
- scripts
- toggleVoiceSearch
- UserAvatar
- UserSummaryDTO
- Button
- AdminPartnerRidersTab.tsx
- vercel.json
- push-sw.js
- PropertyDTO
- StayBookingDTO
- vite-env.d.ts
- NotificationsPage
- messages-page.tsx
- arrival-code.tsx
- location-pin-picker.tsx
- appeal-modal.tsx
- BottomNav
- ThemeContext.tsx
- LoginPage
- StaysTab
- EditProfileDialog
- AdminOverviewTabProps
- use-prevent-zoom.ts
- useHideTutorialButtons
- HomeLocationSheet

## God Nodes (most connected - your core abstractions)
1. `cn()` - 215 edges
2. `Button()` - 175 edges
3. `react` - 101 edges
4. `WegotchaApi` - 100 edges
5. `lucide-react` - 97 edges
6. `useAuth()` - 96 edges
7. `Label()` - 90 edges
8. `ExplorePage()` - 88 edges
9. `Input()` - 74 edges
10. `api` - 60 edges

## Surprising Connections (you probably didn't know these)
- `intent()` --calls--> `findExploreTabIntent()`  [EXTRACTED]
  tests/explore-search.test.ts → src/lib/explore-search.ts
- `LocationPinPickerProps` --references--> `Pin`  [EXTRACTED]
  src/components/location/location-pin-picker.tsx → src/types/index.ts
- `upload()` --calls--> `uploadRiderDocument()`  [EXTRACTED]
  src/components/rider/rider-apply-form.tsx → src/lib/upload.ts
- `onPickAvatar()` --calls--> `uploadProfileImage()`  [EXTRACTED]
  src/pages/profile-page.tsx → src/lib/upload.ts
- `handleInvite()` --calls--> `initials()`  [EXTRACTED]
  src/pages/explore-page.tsx → src/lib/utils.ts

## Import Cycles
- None detected.

## Communities (84 total, 5 thin omitted)

### Community 1 - "index.ts"
Cohesion: 0.04
Nodes (114): API_BASE_URL, http, PolishGigText, springBootApi, WegotchaApi, AdjustGigCoinsRequest, AdminApplicationDTO, AdminApplicationSearchParams (+106 more)

### Community 2 - "explore-controls.tsx"
Cohesion: 0.14
Nodes (20): CategoryPills(), FeedFilters, FilterButton(), apply(), locationValue(), openSheet(), PitchSheet(), TEMPLATES (+12 more)

### Community 3 - "cn"
Cohesion: 0.11
Nodes (32): StatCard(), AdminApplicationsTab(), AdminApplicationStatusBadge(), APPLICATION_BADGE_STYLES, formatApplicationTimestamp(), AdminDateRangeFilter(), AdminTimeRangeFilter(), JobStatusBadge() (+24 more)

### Community 4 - "voice-to-gig-sheet.tsx"
Cohesion: 0.10
Nodes (44): buildDraft(), capitalizeLandmark(), capitalizeSentence(), DateCandidate, ensureSentenceEnd(), extractBudgetAmount(), extractDetailsSummary(), findExplicitDate() (+36 more)

### Community 5 - "explore-page.tsx"
Cohesion: 0.06
Nodes (46): VOICE_SEARCH_TUTORIAL_STEPS, JobCardSkeleton(), MerchantCardSkeleton(), PropertyCardSkeleton(), applyPropertyFilters(), DEFAULT_PROPERTY_FILTERS, FilterChip(), OrdersPaymentChips() (+38 more)

### Community 6 - "use-api.ts"
Cohesion: 0.13
Nodes (23): STATUS_LABELS, isOrderKey(), liveOrderOptions, liveRefreshInterval(), notificationsKey(), ORDER_KEY_ROOTS, orderKeyRoot(), orderRefreshInterval() (+15 more)

### Community 7 - "format.ts"
Cohesion: 0.16
Nodes (17): APP_STATUS_STYLES, JOB_STATUS_STYLES, NegotiableBadge(), PAYMENT_STYLES, ContactBar(), NO_CONTACT, APPLICATION_STATUS_LABELS, CATEGORIES (+9 more)

### Community 8 - "edit-job-page.tsx"
Cohesion: 0.19
Nodes (19): sonner, RATE_TYPE_OPTIONS, LightboxItem, VEHICLE_LABELS, LocationSelect(), LocationSelectProps, StepperInputProps, ToggleSwitch() (+11 more)

### Community 9 - "rider-order-page.tsx"
Cohesion: 0.10
Nodes (37): CodeButton(), NotThereButton(), ConfirmDialog(), Countdown(), OrderRow(), STATUS_LABELS, OrderStepTracker(), RiderLiveMap() (+29 more)

### Community 10 - "explore-mine-view.tsx"
Cohesion: 0.13
Nodes (18): ExplorePillToggle(), booked, publicInvite, redirect(), serviceReq, ExplorePill, hasPills(), isGigsterBookingIMade() (+10 more)

### Community 11 - "AdminUsersTab.tsx"
Cohesion: 0.12
Nodes (29): exportReport(), describeAdminDateRange(), exportReport(), exportReport(), describeAdminTimeRange(), filterAdminRecordsByTime(), exportReport(), DEFAULT_USER_FILTERS (+21 more)

### Community 12 - "applied-gigs.tsx"
Cohesion: 0.17
Nodes (16): AppliedGigs(), withdrawLabel(), isBooking(), CounterOfferSheet(), send(), CounterOfferSheetProps, isMyTurn(), isNegotiating() (+8 more)

### Community 13 - "App.tsx"
Cohesion: 0.15
Nodes (29): react-router, router, StoreOrders(), BackButton(), PageHeader(), ReportListingButton(), ListingReviews(), ProductPicker() (+21 more)

### Community 14 - "stays-tab.tsx"
Cohesion: 0.16
Nodes (25): AdjustGigCoinsDialog(), reset(), save(), ResetPasswordDialog(), EnterCode(), EnterCodeDialog(), ChangePasswordDialog(), ConfirmIntent (+17 more)

### Community 15 - "AdminReportsTab.tsx"
Cohesion: 0.17
Nodes (14): EmptyState(), Loading(), Pagination(), StatusPill(), useDebouncedValue(), AdminCatalogPartnersTab(), onDeductionBlur(), onDeductionChange() (+6 more)

### Community 16 - "package.json"
Cohesion: 0.09
Nodes (29): devDependencies, tailwindcss@^4.3.3, @tailwindcss/vite@^4.3.5, @types/leaflet@^1.9.23, @types/node@^24, @types/react@^19, @types/react-dom@^19, typescript@5.7.3 (+21 more)

### Community 17 - "ref_node_assert"
Cohesion: 0.30
Nodes (11): cleanSearchLeadIns(), EXPLORE_TAB_KEYWORDS, ExploreTabIntent, findExploreTabIntent(), hasIncompleteTabKeywordPhrase(), queryForTab(), resolveSearchTab(), searchTermForTab() (+3 more)

### Community 18 - "job-details-page.tsx"
Cohesion: 0.21
Nodes (13): PaymentPill(), UrgencyBadge(), APPLY_TO_GIG_TUTORIAL_STEPS, hasSeenTutorial(), LowBalanceNote(), useJob(), useJobDocumentTitle(), contactShared() (+5 more)

### Community 19 - "legal-page.tsx"
Cohesion: 0.31
Nodes (13): LegalLinks(), LegalList(), LegalPage(), LegalSection(), LEGAL_LINKS, LEGAL_VERSION, SUPPORT_EMAIL, GuidelinesPage() (+5 more)

### Community 20 - "dependencies"
Cohesion: 0.08
Nodes (25): dependencies, axios@^1.21.1, @base-ui/react@^1.5.0, class-variance-authority@^0.7.1, clsx@^2.1.1, exceljs@^4.4.0, @flaticon/flaticon-uicons@^3.3.1, lucide-react@^1.16.0 (+17 more)

### Community 21 - "AdminOverviewTab.tsx"
Cohesion: 0.11
Nodes (18): AdminOverviewTab(), BarangayRow(), CollapsibleSection(), KpiCard(), SectionTitle(), SortHeader(), SortKey, StatRow() (+10 more)

### Community 22 - "profile-page.tsx"
Cohesion: 0.15
Nodes (14): MyGigsterServices(), ThemeToggle(), useUserReviews(), formatMemberSince(), AccentColorSection(), AppAppearanceSection(), AppPwaUtilitiesSection(), ContactCard() (+6 more)

### Community 23 - "date-time.ts"
Cohesion: 0.10
Nodes (20): AdminTimePreset, AdminTimeRangeBounds, AdminTimeRangeValue, DEFAULT_ADMIN_TIME_RANGE, getAdminTimeRangeBounds(), getTimeWindow(), manilaTimeFormatter, secondsSinceMidnightInManila() (+12 more)

### Community 24 - "app-shell.tsx"
Cohesion: 0.11
Nodes (24): ADMIN_ITEM, ADMIN_NAV_ITEMS, AppShell(), AppShellInner(), NAV_ITEMS, NavItem, PostJobModal(), RiderLocationReporter() (+16 more)

### Community 25 - "AccentContext.tsx"
Cohesion: 0.22
Nodes (9): ACCENT_PRESETS, AccentColor, AccentContext, AccentContextValue, AccentPreset, AccentProvider(), AccentTokens, getStoredAccent() (+1 more)

### Community 26 - "useAuth"
Cohesion: 0.19
Nodes (14): GenerateGigModal(), AdminOnly(), loginHref(), NonAdminOnly(), RedirectIfAuthed(), useCodStatus(), useDeliveryQuote(), useMyProperties() (+6 more)

### Community 27 - "chat-page.tsx"
Cohesion: 0.21
Nodes (12): useChatThread(), formatClock(), AppealNotice(), appealWindowStatus(), Bubble(), CHAT_REPORT_REASONS, ChatConversation(), DayDivider() (+4 more)

### Community 28 - "LocationPinPicker"
Cohesion: 0.24
Nodes (10): PinPlaceCard(), PinSearch(), useDebounced(), describePin(), MAPILLARY_TOKEN, nearbyPhoto(), NominatimResult, Place (+2 more)

### Community 29 - "property-detail-page.tsx"
Cohesion: 0.15
Nodes (9): react-dom@^19, react-dom, clampTo(), DocumentButton(), isImageItem(), PhotoLightbox(), ZoomableImage(), BookStaySheet() (+1 more)

### Community 30 - "rider-live-map.tsx"
Cohesion: 0.14
Nodes (15): leaflet@^1.9.4, react-leaflet@^5.0.0, leaflet, react-leaflet, MapTiles(), dropoffIcon, FitBounds(), pickupIcon (+7 more)

### Community 31 - "FeatureTutorialModal"
Cohesion: 0.47
Nodes (5): FeatureTutorialModal(), dismiss(), handleOpenChange(), handleTouchEnd(), moveToStep()

### Community 32 - "compilerOptions"
Cohesion: 0.10
Nodes (19): compilerOptions, allowImportingTsExtensions, esModuleInterop, isolatedModules, jsx, lib, module, moduleResolution (+11 more)

### Community 33 - "posted-gigs.tsx"
Cohesion: 0.22
Nodes (14): applicantRank(), PostedJobCard(), cancel(), useMyJobReview(), awaitingArrival(), bookingLine(), cancelGigNote(), store (+6 more)

### Community 34 - "components.json"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 35 - "Textarea"
Cohesion: 0.14
Nodes (11): AdminReportsTab(), STATUS_LABEL, STATUS_TONE, TARGET_LABEL, targetLabel(), AdminTopUpsTab(), STATUSES, statusTone() (+3 more)

### Community 36 - "Label"
Cohesion: 0.17
Nodes (13): GigsterServiceEditor(), submit(), LandmarkInput(), Input(), Label(), uploadGigsterServiceImage(), StepDetails(), StepPayLocation() (+5 more)

### Community 37 - "auth.tsx"
Cohesion: 0.14
Nodes (13): swr, Toaster(), QUICK_AMOUNTS, useTheme(), AuthContext, AuthProvider(), ME_KEY, subscribe() (+5 more)

### Community 38 - "rider-history.tsx"
Cohesion: 0.15
Nodes (17): AdminDateRangeValue, activeCount(), Chip(), HistoryCard(), HistoryFilters, HistorySort, periodParams(), RiderHistoryList() (+9 more)

### Community 39 - "venue-pin-field.tsx"
Cohesion: 0.12
Nodes (20): submit(), SaveHomePinCheckbox(), Source, VenuePinField(), choose(), submit(), manilaDateTimeInputToApi(), Place (+12 more)

### Community 40 - "polishGigText"
Cohesion: 0.33
Nodes (4): data(), mapAuthResponse(), mapUserDTO(), polishGigText()

### Community 41 - "post-job-page.tsx"
Cohesion: 0.08
Nodes (26): POST_GIG_TUTORIAL_STEPS, VOICE_TO_GIG_TUTORIAL_STEPS, PostJobModalContext, PostJobModalContextValue, PostJobModalDraft, useSystemSettings(), uploadGigImage(), ConfirmationStep (+18 more)

### Community 42 - "MerchantDashboardPage"
Cohesion: 0.13
Nodes (9): StepperInput(), uploadMerchantImage(), uploadMerchantProductImage(), InlineProductForm(), submit(), MerchantDashboardPage(), removeStorefront(), saveStorefront() (+1 more)

### Community 43 - "merchant-card.tsx"
Cohesion: 0.32
Nodes (8): openHomePinSheet(), DistanceLine(), MerchantCard(), MERCHANT_CATEGORY_LABELS, distanceLabel(), distanceMeters(), kmBetween(), Point

### Community 44 - "ref_node_assert"
Cohesion: 0.12
Nodes (11): FilterableGigster, GigsterFilters, matchesGigsterFilters(), canCollapseHeader(), NegotiableStay, STAY_MAX_ROUNDS, stayAwaitingMe(), ALL (+3 more)

### Community 45 - "AdminSettingsTab.tsx"
Cohesion: 0.10
Nodes (17): AdminSettingsTab(), handleSave(), normalizeNumber(), onPickDisplayQr(), onPickQr(), setNumber(), EMPTY_RIDER_INPUTS, NumericSettingField (+9 more)

### Community 46 - "isPublicFeedKey"
Cohesion: 0.25
Nodes (9): useBrowseRevalidate(), useRefreshFeeds(), createPersistentCache(), save(), isPublicFeedKey(), keyRoot(), PUBLIC_ROOTS, readSnapshot() (+1 more)

### Community 47 - "upload.ts"
Cohesion: 0.11
Nodes (24): assertImageSize(), assertSourceImage(), canvasToJpeg(), decodeImage(), loadImage(), MAX_IMAGE_BYTES, MAX_IMAGE_DIMENSION, MAX_IMAGE_MB (+16 more)

### Community 48 - "VoiceToGigSheet"
Cohesion: 0.19
Nodes (14): getRecognitionErrorMessage(), VoiceToGigSheet(), clearTranscript(), clearTranscriptThenClose(), continueToPost(), BARANGAY_ALIASES, capitalizeSentences(), cleanVoiceTranscript() (+6 more)

### Community 49 - "applicant-row.tsx"
Cohesion: 0.20
Nodes (13): ApplicationStatusBadge(), SkillTag(), ApplicantRow(), confirmScreenFn(), screen(), upsertScreeningThread(), DirectRequests(), useRefreshAll() (+5 more)

### Community 50 - "explore-mine-view.tsx"
Cohesion: 0.32
Nodes (14): ExploreMineView(), MineContent(), MinePill, MyOrdersOrEmpty(), PropertySide(), StoreSide(), MyOrders(), PostedGigs() (+6 more)

### Community 51 - "property-filters.tsx"
Cohesion: 0.20
Nodes (14): @base-ui/react, Chip(), countActivePropertyFilters(), datesSet(), locationKey(), PropertyActiveFilters(), PropertyFilterButton(), PropertyFilters (+6 more)

### Community 52 - "AdminDateRangeFilter.tsx"
Cohesion: 0.27
Nodes (10): addDays(), AdminDatePreset, getAdminDateRangeBounds(), localDateTime(), manilaWallTime(), parseLocalDate(), startOfDay(), DATE_PRESET_LABELS (+2 more)

### Community 53 - "gigster-detail-sheet.tsx"
Cohesion: 0.17
Nodes (20): VerifiedBadge(), GigsterCard(), GigsterDetailSheet(), JobCard(), PropertyCard(), RATING_WORDS, RatingInline(), ReportTargetSheet() (+12 more)

### Community 54 - "use-admin-api.ts"
Cohesion: 0.28
Nodes (17): adminRefreshInterval(), CatalogKind, useAdminApplications(), useAdminCatalogPartner(), useAdminCatalogPartners(), useAdminEnabled(), useAdminGigDetail(), useAdminGigs() (+9 more)

### Community 55 - "push.ts"
Cohesion: 0.25
Nodes (16): base64UrlToBytes(), hasPushSubscription(), isPushSupported(), lastPushError, pushOptedOut(), resyncPushSubscription(), saveSubscription(), setPushOptOut() (+8 more)

### Community 56 - "AdminGigsTab.tsx"
Cohesion: 0.16
Nodes (8): DEFAULT_ADMIN_DATE_RANGE, AdminGigsFilterState, AdminGigsTab(), formatAdminTimestamp(), GigSchedule(), GenerateReportButton(), DialogClose(), formatManilaDateTime()

### Community 57 - "AdminDisputesTab.tsx"
Cohesion: 0.17
Nodes (10): AdminDisputesTab(), EvidenceList(), isEvidenceImage(), normalizeReportSearch(), REPORT_STATUS_FILTER_LABELS, REPORT_STATUS_LABELS, reportTone(), ResolveReportDialog() (+2 more)

### Community 58 - "pull-to-refresh.tsx"
Cohesion: 0.43
Nodes (6): Anchor, PullToRefresh(), finish(), updatePull(), scrollParent(), stickyHeader()

### Community 59 - "scripts"
Cohesion: 0.40
Nodes (5): scripts, build, dev, preview, typecheck

### Community 60 - "toggleVoiceSearch"
Cohesion: 0.43
Nodes (7): clearVoiceSearchSilenceTimeout(), resetVoiceSearchSilenceTimeout(), stopVoiceSearch(), toggleVoiceSearch(), getVoiceSearchErrorMessage(), getVoiceSearchRecognitionConstructor(), normalizeVoiceSearchQuery()

### Community 61 - "UserAvatar"
Cohesion: 0.20
Nodes (12): StayCard(), Stars(), Avatar(), AvatarFallback(), AvatarImage(), PALETTE, UserAvatar(), formatStayDates() (+4 more)

### Community 62 - "UserSummaryDTO"
Cohesion: 0.40
Nodes (5): AuthContextValue, ApplicantDTO, AuthResponse, UserDTO, UserSummaryDTO

### Community 63 - "Button"
Cohesion: 0.09
Nodes (26): lucide-react, react, BlockedUsersList(), FeatureTutorialModalProps, FeatureTutorialStep, getSeenKey(), markTutorialSeen(), BeforeInstallPromptEvent (+18 more)

### Community 64 - "AdminPartnerRidersTab.tsx"
Cohesion: 0.15
Nodes (9): ACTION_DONE, AdminPartnerRidersTab(), CodeLookup(), LOOKUP_KINDS, PendingAction, STATUS_FILTERS, STATUS_LABEL, STATUS_TONE (+1 more)

### Community 65 - "vercel.json"
Cohesion: 0.50
Nodes (3): headers, redirects, rewrites

### Community 67 - "PropertyDTO"
Cohesion: 0.67
Nodes (3): BookStaySheetProps, PropertyDTO, RoomTypeDTO

### Community 68 - "StayBookingDTO"
Cohesion: 0.67
Nodes (3): Ask, StayCardProps, StayBookingDTO

### Community 70 - "NotificationsPage"
Cohesion: 0.33
Nodes (8): NOTIFICATIONS_UNREAD_KEY, NotificationList(), NotificationRow(), NotificationsPage(), markAllRead(), open(), setRead(), TYPE_ICONS

### Community 71 - "messages-page.tsx"
Cohesion: 0.23
Nodes (11): GigCoinBadge(), GigCoinBadgeProps, RequireAuth(), CHAT_THREADS_KEY, useChatThreads(), useCrossTabRevalidation(), useUnreadNotificationCount(), isStayThread() (+3 more)

### Community 72 - "arrival-code.tsx"
Cohesion: 0.28
Nodes (10): DialogProps, Meeting, ShowCodeDialog(), useArrivalCode(), ArrivalKind, DISPUTE_LINES, ENTER_COPY, pinFromQr() (+2 more)

### Community 73 - "location-pin-picker.tsx"
Cohesion: 0.23
Nodes (10): ClickToPin(), DEFAULT_PIN, dropoffPinIcon, LocationPinPicker(), LocationPinPickerProps, makeIcon(), pinIcon, pinSvg() (+2 more)

### Community 74 - "appeal-modal.tsx"
Cohesion: 0.31
Nodes (5): AppealEvidenceWithFile, AppealModal(), submit(), isImage(), uploadAppealEvidence()

### Community 75 - "BottomNav"
Cohesion: 0.36
Nodes (9): BottomNav(), clearHoldTimer(), handleOpenPostJob(), handlePostClick(), handlePostPointerCancel(), handlePostPointerDown(), handlePostPointerLeave(), handlePostPointerUp() (+1 more)

### Community 76 - "ThemeContext.tsx"
Cohesion: 0.36
Nodes (8): applyTheme(), computeResolved(), getStoredTheme(), syncThemeColor(), Theme, ThemeContext, ThemeContextValue, ThemeProvider()

### Community 77 - "LoginPage"
Cohesion: 0.32
Nodes (7): BrandLogo(), SIZES, LoginPage(), finish(), handlePhoneChange(), onSubmit(), sanitizePhoneNumber()

### Community 78 - "StaysTab"
Cohesion: 0.36
Nodes (5): StaysTab(), act(), refresh(), submitAsk(), submitCancel()

### Community 79 - "EditProfileDialog"
Cohesion: 0.47
Nodes (5): EditProfileDialog(), onPickImage(), save(), sortDays(), uploadProfileImage()

### Community 81 - "use-prevent-zoom.ts"
Cohesion: 0.67
Nodes (3): App(), isEditableTarget(), usePreventZoom()

### Community 82 - "useHideTutorialButtons"
Cohesion: 0.67
Nodes (3): readHideTutorialButtons(), useHideTutorialButtons(), syncPreference()

## Knowledge Gaps
- **5 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `cn()` connect `cn` to `explore-controls.tsx`, `voice-to-gig-sheet.tsx`, `explore-page.tsx`, `format.ts`, `edit-job-page.tsx`, `rider-order-page.tsx`, `explore-mine-view.tsx`, `AdminUsersTab.tsx`, `applied-gigs.tsx`, `App.tsx`, `stays-tab.tsx`, `AdminReportsTab.tsx`, `job-details-page.tsx`, `AdminOverviewTab.tsx`, `profile-page.tsx`, `date-time.ts`, `app-shell.tsx`, `useAuth`, `chat-page.tsx`, `property-detail-page.tsx`, `FeatureTutorialModal`, `posted-gigs.tsx`, `Textarea`, `Label`, `auth.tsx`, `rider-history.tsx`, `venue-pin-field.tsx`, `post-job-page.tsx`, `MerchantDashboardPage`, `merchant-card.tsx`, `AdminSettingsTab.tsx`, `VoiceToGigSheet`, `applicant-row.tsx`, `explore-mine-view.tsx`, `property-filters.tsx`, `AdminDateRangeFilter.tsx`, `gigster-detail-sheet.tsx`, `AdminGigsTab.tsx`, `AdminDisputesTab.tsx`, `pull-to-refresh.tsx`, `UserAvatar`, `Button`, `AdminPartnerRidersTab.tsx`, `NotificationsPage`, `messages-page.tsx`, `appeal-modal.tsx`, `BottomNav`, `LoginPage`, `EditProfileDialog`?**
  _High betweenness centrality (0.106) - this node is a cross-community bridge._
- **Should `contract.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.013888888888888888 - nodes in this community are weakly interconnected._
- **Why does `Button()` connect `Button` to `explore-controls.tsx`, `cn`, `voice-to-gig-sheet.tsx`, `explore-page.tsx`, `format.ts`, `edit-job-page.tsx`, `rider-order-page.tsx`, `AdminUsersTab.tsx`, `applied-gigs.tsx`, `App.tsx`, `stays-tab.tsx`, `AdminReportsTab.tsx`, `job-details-page.tsx`, `profile-page.tsx`, `useAuth`, `chat-page.tsx`, `property-detail-page.tsx`, `FeatureTutorialModal`, `posted-gigs.tsx`, `Textarea`, `Label`, `auth.tsx`, `rider-history.tsx`, `venue-pin-field.tsx`, `post-job-page.tsx`, `MerchantDashboardPage`, `AdminSettingsTab.tsx`, `upload.ts`, `VoiceToGigSheet`, `applicant-row.tsx`, `explore-mine-view.tsx`, `property-filters.tsx`, `gigster-detail-sheet.tsx`, `push.ts`, `AdminGigsTab.tsx`, `AdminDisputesTab.tsx`, `UserAvatar`, `AdminPartnerRidersTab.tsx`, `NotificationsPage`, `arrival-code.tsx`, `location-pin-picker.tsx`, `appeal-modal.tsx`, `LoginPage`, `StaysTab`, `EditProfileDialog`, `HomeLocationSheet`?**
  _High betweenness centrality (0.079) - this node is a cross-community bridge._
- **Should `index.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.04059250818971656 - nodes in this community are weakly interconnected._
- **Why does `react` connect `Button` to `explore-controls.tsx`, `cn`, `voice-to-gig-sheet.tsx`, `explore-page.tsx`, `use-api.ts`, `format.ts`, `edit-job-page.tsx`, `rider-order-page.tsx`, `AdminUsersTab.tsx`, `applied-gigs.tsx`, `App.tsx`, `stays-tab.tsx`, `AdminReportsTab.tsx`, `package.json`, `job-details-page.tsx`, `dependencies`, `AdminOverviewTab.tsx`, `profile-page.tsx`, `date-time.ts`, `app-shell.tsx`, `AccentContext.tsx`, `useAuth`, `chat-page.tsx`, `LocationPinPicker`, `property-detail-page.tsx`, `rider-live-map.tsx`, `posted-gigs.tsx`, `Textarea`, `auth.tsx`, `rider-history.tsx`, `venue-pin-field.tsx`, `post-job-page.tsx`, `AdminSettingsTab.tsx`, `applicant-row.tsx`, `property-filters.tsx`, `AdminDateRangeFilter.tsx`, `gigster-detail-sheet.tsx`, `AdminGigsTab.tsx`, `AdminDisputesTab.tsx`, `pull-to-refresh.tsx`, `AdminPartnerRidersTab.tsx`, `NotificationsPage`, `messages-page.tsx`, `arrival-code.tsx`, `location-pin-picker.tsx`, `appeal-modal.tsx`, `ThemeContext.tsx`, `use-prevent-zoom.ts`?**
  _High betweenness centrality (0.054) - this node is a cross-community bridge._
- **Should `explore-controls.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.13636363636363635 - nodes in this community are weakly interconnected._
- **Should `cn` be split into smaller, more focused modules?**
  _Cohesion score 0.10693877551020409 - nodes in this community are weakly interconnected._