import crypto from 'crypto'
import type { SupabaseClient } from '@supabase/supabase-js'
import { createServiceClient } from '@/lib/supabase-server'
import { getLocalDateKey, getUtcRangeForLocalDateKey } from '@/lib/dates'
import { calendarPlanTiming } from '@/lib/calendar-plan'
import { resolveParticipantScheduleOwner, type ParticipantCapability } from '@/lib/care-partner-access'
import type { CalendarConnectionSummary, CalendarEvent, Profile } from '@/types'

export const GOOGLE_CALENDAR_SCOPE = 'https://www.googleapis.com/auth/calendar.readonly'
const GOOGLE_OAUTH_SCOPES = GOOGLE_CALENDAR_SCOPE
const STATE_MAX_AGE_MS = 15 * 60 * 1000

type CalendarState = {
  ownerProfileId: string
  connectedByProfileId: string
  householdId: string
  returnTo: '/mci-user' | '/care-partner'
  issuedAt: number
  nonce: string
}

type TokenRow = {
  connection_id: string
  access_token: string | null
  refresh_token: string | null
  scope: string | null
  token_expires_at: string | null
}

type GoogleTokenResponse = {
  access_token?: string
  refresh_token?: string
  expires_in?: number
  scope?: string
  token_type?: string
  error?: string
  error_description?: string
}

type GoogleEvent = {
  id: string
  status?: string
  summary?: string
  description?: string
  location?: string
  htmlLink?: string
  start?: { dateTime?: string; date?: string; timeZone?: string }
  end?: { dateTime?: string; date?: string; timeZone?: string }
}

type GoogleEventsResponse = {
  items?: GoogleEvent[]
  nextPageToken?: string
  error?: { message?: string }
}

type GoogleCalendarListEntry = {
  id: string
  primary?: boolean
  selected?: boolean
  hidden?: boolean
  deleted?: boolean
  summary?: string
  summaryOverride?: string
}

type GoogleCalendarListResponse = {
  items?: GoogleCalendarListEntry[]
  nextPageToken?: string
  error?: { message?: string }
}

export type CalendarDashboardData = {
  enabled: boolean
  connection: CalendarConnectionSummary | null
  events: CalendarEvent[]
  linkedPlanIds?: string[]
}

async function attachCalendarMarks(supabase: SupabaseClient, ownerProfile: Profile, events: CalendarEvent[]) {
  if (events.length === 0) return events
  const { data, error } = await supabase
    .from('calendar_event_marks')
    .select('calendar_event_id,mark_state,marked_at,follow_up_at,marked_by,marked_by_name')
    .eq('profile_id', ownerProfile.id)
    // A cleared mark is a withdrawn answer. It stays on the record for the
    // clinician export, but the day reads as unanswered again.
    .neq('mark_state', 'cleared')
    .in('calendar_event_id', events.map(event => event.id))
  if (error) {
    if (!isMissingTableError(error)) console.error('[Calendar] Could not load appointment marks:', error.message)
    return events
  }
  const marks = new Map((data ?? []).map(mark => [mark.calendar_event_id, mark]))
  return events.map(event => ({ ...event, ...(marks.get(event.id) ?? {}) }))
}

export type CalendarRangeData = CalendarDashboardData & {
  linkedPlanIds: string[]
}

function base64url(value: string | Buffer) {
  return Buffer.from(value).toString('base64url')
}

function stateSecret() {
  return process.env.CALENDAR_OAUTH_STATE_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || 'local-calendar-state'
}

function signState(payload: string) {
  return crypto.createHmac('sha256', stateSecret()).update(payload).digest('base64url')
}

export function createCalendarOAuthState(input: Omit<CalendarState, 'issuedAt' | 'nonce'>) {
  const payload = base64url(JSON.stringify({
    ...input,
    issuedAt: Date.now(),
    nonce: crypto.randomBytes(12).toString('hex'),
  }))
  return `${payload}.${signState(payload)}`
}

export function verifyCalendarOAuthState(state: string): CalendarState | null {
  const [payload, signature] = state.split('.')
  if (!payload || !signature) return null
  const expected = signState(payload)
  const actualBuffer = Buffer.from(signature)
  const expectedBuffer = Buffer.from(expected)
  if (actualBuffer.length !== expectedBuffer.length) return null
  if (!crypto.timingSafeEqual(actualBuffer, expectedBuffer)) return null
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as CalendarState
    if (!parsed.issuedAt || Date.now() - parsed.issuedAt > STATE_MAX_AGE_MS) return null
    return parsed
  } catch {
    return null
  }
}

export function googleCalendarConfigured() {
  return Boolean(process.env.GOOGLE_CALENDAR_CLIENT_ID && process.env.GOOGLE_CALENDAR_CLIENT_SECRET)
}

export function googleAuthUrl({ state, redirectUri }: { state: string; redirectUri: string }) {
  const url = new URL('https://accounts.google.com/o/oauth2/v2/auth')
  url.searchParams.set('client_id', process.env.GOOGLE_CALENDAR_CLIENT_ID!)
  url.searchParams.set('redirect_uri', redirectUri)
  url.searchParams.set('response_type', 'code')
  url.searchParams.set('scope', GOOGLE_OAUTH_SCOPES)
  url.searchParams.set('access_type', 'offline')
  url.searchParams.set('prompt', 'consent')
  // Do not carry forward legacy grants that Google has removed or that this
  // application no longer requests. Users should receive only the current,
  // reviewed Calendar read-only scope during re-consent.
  url.searchParams.set('include_granted_scopes', 'false')
  url.searchParams.set('state', state)
  return url.toString()
}

function isMissingTableError(error: { code?: string; message?: string } | null | undefined) {
  const message = error?.message?.toLowerCase() ?? ''
  return error?.code === '42P01' ||
    error?.code === 'PGRST205' ||
    error?.code === 'PGRST204' ||
    message.includes('does not exist') ||
    message.includes('could not find the table')
}

export async function isCalendarEnabledForHousehold(supabase: SupabaseClient, householdId: string | null) {
  if (!householdId) return false
  if (process.env.NEXT_PUBLIC_CALENDAR_SYNC_ENABLED === 'true') return true
  const { data, error } = await supabase
    .from('household_feature_flags')
    .select('enabled')
    .eq('household_id', householdId)
    .eq('feature_key', 'calendar_sync')
    .maybeSingle()
  if (isMissingTableError(error)) return false
  if (error) {
    console.error('[Calendar] Feature flag lookup failed:', error.message)
    return false
  }
  // Calendar is part of the pilot baseline. An explicit false still supports a
  // household-level safety rollback, while households without a legacy flag
  // receive the same experience as new participants.
  return data?.enabled ?? true
}

export async function resolveCalendarOwnerProfile(
  supabase: SupabaseClient,
  currentProfile: Profile,
  ownerProfileId?: string | null,
  requireManage = false,
  capability: ParticipantCapability = 'schedule',
) {
  return resolveParticipantScheduleOwner(supabase, currentProfile, ownerProfileId, requireManage, capability)
}

function dayWindowForProfile(profile: Profile) {
  const todayKey = getLocalDateKey(new Date(), profile.timezone)
  const tomorrowDate = new Date(`${todayKey}T12:00:00.000Z`)
  tomorrowDate.setUTCDate(tomorrowDate.getUTCDate() + 2)
  const endKey = tomorrowDate.toISOString().slice(0, 10)
  return {
    start: getUtcRangeForLocalDateKey(todayKey, profile.timezone).start,
    end: getUtcRangeForLocalDateKey(endKey, profile.timezone).start,
  }
}

function calendarSyncWindowForProfile(profile: Profile, futureDays = 70) {
  const todayKey = getLocalDateKey(new Date(), profile.timezone)
  const startDate = new Date(`${todayKey}T12:00:00.000Z`)
  startDate.setUTCDate(startDate.getUTCDate() - 35)
  const endDate = new Date(`${todayKey}T12:00:00.000Z`)
  endDate.setUTCDate(endDate.getUTCDate() + futureDays)
  return {
    start: getUtcRangeForLocalDateKey(startDate.toISOString().slice(0, 10), profile.timezone).start,
    end: getUtcRangeForLocalDateKey(endDate.toISOString().slice(0, 10), profile.timezone).start,
  }
}

async function linkedCalendarPlanIds(supabase: SupabaseClient, householdId: string) {
  const { data, error } = await supabase
    .from('analytics_events')
    .select('properties')
    .eq('household_id', householdId)
    .eq('event_name', 'calendar_event_added_to_context')
    .limit(1000)
  if (error) {
    console.error('[Calendar] Could not load calendar links:', error.message)
    return []
  }
  return [...new Set((data ?? []).flatMap(row => {
    const planId = row.properties?.planned_activity_id
    return typeof planId === 'string' ? [planId] : []
  }))]
}

async function exchangeCodeForTokens(code: string, redirectUri: string) {
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CALENDAR_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CALENDAR_CLIENT_SECRET!,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    }),
  })
  const result = await response.json() as GoogleTokenResponse
  if (!response.ok || result.error || !result.access_token) {
    throw new Error(result.error_description || result.error || 'Google did not return a calendar token.')
  }
  return result
}

async function refreshGoogleToken(refreshToken: string) {
  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: process.env.GOOGLE_CALENDAR_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CALENDAR_CLIENT_SECRET!,
      refresh_token: refreshToken,
      grant_type: 'refresh_token',
    }),
  })
  const result = await response.json() as GoogleTokenResponse
  if (!response.ok || result.error || !result.access_token) {
    throw new Error(result.error_description || result.error || 'Google calendar token refresh failed.')
  }
  return result
}

async function googleAccountEmail(accessToken: string) {
  const response = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
    headers: { Authorization: `Bearer ${accessToken}` },
  })
  if (!response.ok) return null
  const result = await response.json().catch(() => ({})) as { email?: string }
  return result.email ?? null
}

function tokenExpiry(expiresInSeconds?: number) {
  const seconds = Math.max(60, expiresInSeconds ?? 3600)
  return new Date(Date.now() + seconds * 1000).toISOString()
}

async function usableGoogleToken(service: SupabaseClient, connectionId: string) {
  const { data: tokenRow, error } = await service
    .from('calendar_connection_tokens')
    .select('*')
    .eq('connection_id', connectionId)
    .maybeSingle()
  if (error) throw new Error(error.message)
  const token = tokenRow as TokenRow | null
  if (!token?.access_token) throw new Error('Calendar token is missing.')

  const expiresAt = token.token_expires_at ? Date.parse(token.token_expires_at) : 0
  if (expiresAt > Date.now() + 2 * 60 * 1000) return { accessToken: token.access_token, scope: token.scope }
  if (!token.refresh_token) return { accessToken: token.access_token, scope: token.scope }

  const refreshed = await refreshGoogleToken(token.refresh_token)
  const scope = refreshed.scope ?? token.scope
  await service
    .from('calendar_connection_tokens')
    .update({
      access_token: refreshed.access_token,
      scope,
      token_expires_at: tokenExpiry(refreshed.expires_in),
      updated_at: new Date().toISOString(),
    })
    .eq('connection_id', connectionId)
  return { accessToken: refreshed.access_token!, scope }
}

export async function saveGoogleCalendarConnection({
  ownerProfile,
  connectedByProfile,
  code,
  redirectUri,
}: {
  ownerProfile: Profile
  connectedByProfile: Profile
  code: string
  redirectUri: string
}) {
  if (!ownerProfile.household_id) throw new Error('No household linked.')
  const service = createServiceClient()
  const tokens = await exchangeCodeForTokens(code, redirectUri)
  const accountEmail = await googleAccountEmail(tokens.access_token!)

  const { data: existing } = await service
    .from('calendar_connections')
    .select('id')
    .eq('owner_profile_id', ownerProfile.id)
    .eq('provider', 'google')
    .maybeSingle()

  const connectionValues = {
    household_id: ownerProfile.household_id,
    owner_profile_id: ownerProfile.id,
    connected_by_profile_id: connectedByProfile.id,
    provider: 'google',
    provider_account_email: accountEmail,
    status: 'active',
    updated_at: new Date().toISOString(),
  }

  const { data: connection, error: connectionError } = existing?.id
    ? await service
      .from('calendar_connections')
      .update(connectionValues)
      .eq('id', existing.id)
      .select('*')
      .single()
    : await service
      .from('calendar_connections')
      .insert(connectionValues)
      .select('*')
      .single()

  if (connectionError || !connection) throw new Error(connectionError?.message ?? 'Could not save calendar connection.')

  const currentRefreshToken = existing?.id
    ? ((await service
      .from('calendar_connection_tokens')
      .select('refresh_token')
      .eq('connection_id', existing.id)
      .maybeSingle()).data as { refresh_token?: string | null } | null)?.refresh_token
    : null

  const { error: tokenError } = await service
    .from('calendar_connection_tokens')
    .upsert({
      connection_id: connection.id,
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token ?? currentRefreshToken,
      scope: tokens.scope ?? GOOGLE_CALENDAR_SCOPE,
      token_expires_at: tokenExpiry(tokens.expires_in),
      updated_at: new Date().toISOString(),
    })

  if (tokenError) throw new Error(tokenError.message)
  await syncGoogleCalendarConnection(ownerProfile, connection as CalendarConnectionSummary)
  return connection as CalendarConnectionSummary
}

function parseGoogleDate(value: { dateTime?: string; date?: string } | undefined, allDay: boolean, timeZone?: string | null) {
  if (!value) return null
  if (value.dateTime) return value.dateTime
  if (value.date && allDay) return getUtcRangeForLocalDateKey(value.date, timeZone ?? 'UTC').start
  return null
}

function providerEventId(containerId: string, itemId: string) {
  return `calendar:${base64url(containerId)}:${itemId}`
}

function isBirthdayCalendar(calendar: GoogleCalendarListEntry) {
  const label = `${calendar.summary ?? ''} ${calendar.summaryOverride ?? ''} ${calendar.id ?? ''}`.toLowerCase()
  return label.includes('birthday') || label.includes('#contacts@group.v.calendar.google.com')
}

async function googleCalendarList(accessToken: string) {
  const calendars: GoogleCalendarListEntry[] = []
  let pageToken: string | undefined
  do {
    const url = new URL('https://www.googleapis.com/calendar/v3/users/me/calendarList')
    url.searchParams.set('minAccessRole', 'reader')
    url.searchParams.set('maxResults', '250')
    if (pageToken) url.searchParams.set('pageToken', pageToken)
    const response = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } })
    const result = await response.json() as GoogleCalendarListResponse
    if (!response.ok || result.error) throw new Error(result.error?.message || 'Google calendar list sync failed.')
    calendars.push(...(result.items ?? []))
    pageToken = result.nextPageToken
  } while (pageToken)

  // Context follows the linked account's visible calendars, not only the
  // calendar Google happens to mark as selected on this device. This prevents
  // valid events from disappearing when they live on a secondary calendar.
  const visibleCalendars = calendars
    .filter(calendar => calendar.id && !calendar.deleted && !calendar.hidden)
  if (calendars.length === 0) return [{ id: 'primary', primary: true }]
  return visibleCalendars.length > 0 ? visibleCalendars : [{ id: 'primary', primary: true }]
}

async function googleCalendarEvents(accessToken: string, calendarId: string, window: { start: string; end: string }) {
  const events: GoogleEvent[] = []
  let pageToken: string | undefined
  do {
    const url = new URL(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(calendarId)}/events`)
    url.searchParams.set('timeMin', window.start)
    url.searchParams.set('timeMax', window.end)
    url.searchParams.set('singleEvents', 'true')
    url.searchParams.set('orderBy', 'startTime')
    url.searchParams.set('maxResults', '250')
    if (pageToken) url.searchParams.set('pageToken', pageToken)
    const response = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` } })
    const result = await response.json() as GoogleEventsResponse
    if (!response.ok || result.error) throw new Error(result.error?.message || 'Google calendar sync failed.')
    events.push(...(result.items ?? []))
    pageToken = result.nextPageToken
  } while (pageToken)
  return events
}

async function markMissingCalendarEventsCancelled({
  service,
  connection,
  ownerProfile,
  window,
  activeProviderIds,
}: {
  service: SupabaseClient
  connection: CalendarConnectionSummary
  ownerProfile: Profile
  window: { start: string; end: string }
  activeProviderIds: Set<string>
}) {
  const { data: localEvents, error } = await service
    .from('calendar_events')
    .select('id, provider_event_id')
    .eq('connection_id', connection.id)
    .eq('owner_profile_id', ownerProfile.id)
    .eq('status', 'confirmed')
    .gte('starts_at', window.start)
    .lt('starts_at', window.end)

  if (error) throw new Error(error.message)

  const staleIds = (localEvents ?? [])
    .filter(event => !activeProviderIds.has(event.provider_event_id))
    .map(event => event.id)

  if (staleIds.length === 0) return

  const { error: updateError } = await service
    .from('calendar_events')
    .update({
      status: 'cancelled',
      synced_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })
    .in('id', staleIds)

  if (updateError) throw new Error(updateError.message)
}

async function syncCalendarLinkedPlans(
  service: SupabaseClient,
  ownerProfile: Profile,
  events: Array<{ id: string; title: string; starts_at: string; all_day: boolean }>,
) {
  if (events.length === 0) return
  const eventById = new Map(events.map(event => [event.id, event]))
  const { data: links, error: linkError } = await service
    .from('analytics_events')
    .select('properties')
    .eq('household_id', ownerProfile.household_id)
    .eq('event_name', 'calendar_event_added_to_context')
    .limit(500)
  if (linkError) {
    console.error('[Calendar] Could not load linked Context plans:', linkError.message)
    return
  }

  const linkedPlans = new Map<string, string>()
  for (const link of links ?? []) {
    const eventId = link.properties?.calendar_event_id
    const planId = link.properties?.planned_activity_id
    if (typeof eventId === 'string' && typeof planId === 'string' && eventById.has(eventId)) {
      linkedPlans.set(planId, eventId)
    }
  }

  await Promise.all([...linkedPlans].map(async ([planId, eventId]) => {
    const event = eventById.get(eventId)
    if (!event) return
    const timing = calendarPlanTiming(event.starts_at, event.all_day, ownerProfile.timezone)
    const { error } = await service.from('planned_activities').update({
      label: event.title,
      note: null,
      expected_period: timing.expectedPeriod,
      expected_time: timing.expectedTime,
      planned_for: timing.plannedFor,
      updated_at: new Date().toISOString(),
    })
      .eq('id', planId)
      .eq('assigned_to', ownerProfile.id)
      .in('status', ['planned', 'not_now'])
    if (error) console.error('[Calendar] Could not update a linked Context plan:', error.message)
  }))
}

export async function syncGoogleCalendarConnection(ownerProfile: Profile, connection: CalendarConnectionSummary, futureDays = 70) {
  if (!googleCalendarConfigured()) return
  const service = createServiceClient()
  const token = await usableGoogleToken(service, connection.id)
  const window = calendarSyncWindowForProfile(ownerProfile, futureDays)
  const rows: Array<Record<string, string | boolean | null>> = []
  const activeProviderIds = new Set<string>()
  let syncHadErrors = false

  const calendars = await googleCalendarList(token.accessToken)
  const calendarResults = await Promise.all(calendars.map(async calendar => {
    try {
      return await googleCalendarEvents(token.accessToken, calendar.id, window)
    } catch (error) {
      // One inaccessible/expired secondary calendar should not prevent the
      // primary calendar (and its events) from syncing.
      console.error('[Calendar] Could not sync Google calendar:', calendar.summary || calendar.id, error instanceof Error ? error.message : error)
      syncHadErrors = true
      return []
    }
  }))
  calendars.forEach((calendar, calendarIndex) => {
    const items = calendarResults[calendarIndex] ?? []
    for (const item of items) {
      if (!item.id || item.status === 'cancelled') continue
      const allDay = Boolean(item.start?.date)
      const startsAt = parseGoogleDate(item.start, allDay, ownerProfile.timezone)
      if (!startsAt) continue
      const id = providerEventId(calendar.id, item.id)
      activeProviderIds.add(id)
      rows.push({
        household_id: ownerProfile.household_id,
        owner_profile_id: ownerProfile.id,
        connection_id: connection.id,
        provider: 'google',
        provider_event_id: id,
        title: (item.summary || 'Calendar event').slice(0, 160),
        description: item.description ?? null,
        location: item.location ?? null,
        starts_at: startsAt,
        ends_at: parseGoogleDate(item.end, allDay, ownerProfile.timezone),
        all_day: allDay,
        status: 'confirmed',
        html_link: item.htmlLink ?? null,
        synced_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
    }
  })

  if (rows.length > 0) {
    const { data: syncedEvents, error } = await service
      .from('calendar_events')
      .upsert(rows, { onConflict: 'connection_id,provider_event_id' })
      .select('id,title,starts_at,all_day')
    if (error) throw new Error(error.message)
    await syncCalendarLinkedPlans(service, ownerProfile, syncedEvents ?? [])
  }

  // Do not cancel cached events when one calendar failed. Keeping a stale
  // event is safer than deleting a valid appointment because of a transient
  // Google/ACL error; the next background refresh will reconcile it.
  if (!syncHadErrors) {
    await markMissingCalendarEventsCancelled({
      service,
      connection,
      ownerProfile,
      window,
      activeProviderIds,
    })
  }

  await service
    .from('calendar_connections')
    .update({ last_synced_at: new Date().toISOString(), status: 'active', updated_at: new Date().toISOString() })
    .eq('id', connection.id)
}

export async function getCalendarDashboardData(
  supabase: SupabaseClient,
  ownerProfile: Profile | null,
  futureDays = 70,
  sync = true,
): Promise<CalendarDashboardData> {
  if (!ownerProfile?.household_id) return { enabled: false, connection: null, events: [] }
  const enabled = await isCalendarEnabledForHousehold(supabase, ownerProfile.household_id)
  if (!enabled) return { enabled: false, connection: null, events: [] }

  const { data: connection, error: connectionError } = await supabase
    .from('calendar_connections')
    .select('*')
    .eq('owner_profile_id', ownerProfile.id)
    .eq('provider', 'google')
    .eq('status', 'active')
    .maybeSingle()

  if (isMissingTableError(connectionError)) return { enabled: false, connection: null, events: [] }
  if (connectionError) {
    console.error('[Calendar] Connection lookup failed:', connectionError.message)
    return { enabled, connection: null, events: [] }
  }

  if (sync && connection && googleCalendarConfigured()) {
    try {
      await syncGoogleCalendarConnection(ownerProfile, connection as CalendarConnectionSummary, futureDays)
    } catch (error) {
      console.error('[Calendar] Sync failed:', error instanceof Error ? error.message : error)
    }
  }

  const window = dayWindowForProfile(ownerProfile)
  const { data: events, error: eventError } = await supabase
    .from('calendar_events')
    .select('*')
    .eq('owner_profile_id', ownerProfile.id)
    .eq('status', 'confirmed')
    .gte('starts_at', window.start)
    .lt('starts_at', window.end)
    .order('starts_at', { ascending: true })
    .limit(12)

  if (isMissingTableError(eventError)) return { enabled: false, connection: null, events: [] }
  if (eventError) {
    console.error('[Calendar] Event lookup failed:', eventError.message)
  }

  return {
    enabled,
    connection: (connection as CalendarConnectionSummary | null) ?? null,
    events: await attachCalendarMarks(supabase, ownerProfile, ((events ?? []) as CalendarEvent[]).filter(event => !event.hidden_at)),
    linkedPlanIds: await linkedCalendarPlanIds(supabase, ownerProfile.household_id),
  }
}

export async function getCalendarRangeData(
  supabase: SupabaseClient,
  ownerProfile: Profile,
  start: string,
  end: string,
  futureDays = 70,
  sync = true,
): Promise<CalendarRangeData> {
  const dashboard = await getCalendarDashboardData(supabase, ownerProfile, futureDays, sync)
  if (!dashboard.enabled || !dashboard.connection) {
    return { ...dashboard, linkedPlanIds: dashboard.linkedPlanIds ?? [] }
  }

  const { data: events, error } = await supabase
    .from('calendar_events')
    .select('*')
    .eq('owner_profile_id', ownerProfile.id)
    .eq('status', 'confirmed')
    .gte('starts_at', start)
    .lt('starts_at', end)
    .order('starts_at', { ascending: true })
    .limit(500)

  if (error) console.error('[Calendar] Range lookup failed:', error.message)
  return {
    ...dashboard,
    events: await attachCalendarMarks(supabase, ownerProfile, ((events ?? []) as CalendarEvent[]).filter(event => !event.hidden_at)),
    linkedPlanIds: dashboard.linkedPlanIds ?? [],
  }
}
