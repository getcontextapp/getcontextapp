'use client'
import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/lib/supabase'
import { trackClientEvent } from '@/lib/client-analytics'
import { getLocalDateKey, getUtcRangeForLocalDay } from '@/lib/dates'
import type { Profile, ActivityLog, PlannedActivity, TimelineEvent, CalendarEvent } from '@/types'
import { useRouter } from 'next/navigation'
import { Open } from '@/components/participant/Navigation'
import { OfflineStatus } from '@/components/participant/OfflineStatus'
import { useOfflineMarks } from '@/components/participant/offline-actions'
import { AppointmentBanner } from '@/components/participant/AppointmentBanner'
import { MoveUndo } from '@/components/daily-loop/MoveUndo'
import { ActionPair, Capture, Card, Control, Sheet } from '@/components/today/primitives'
import { field, inset, stack } from '@/components/daily-loop/frame-style'
import { NowBand } from '@/components/today/NowBand'
import { type DoseAnswer } from '@/lib/medication-answers'
import { TodayFrame } from '@/components/today/TodayFrame'
import { CallContact } from '@/components/participant/HelpActions'
import EditTaskSheet from '@/components/mci/EditTaskSheet'
import NotificationUpdates from '@/components/notifications/NotificationUpdates'
import { addDaysToKey } from '@/lib/task-scheduling'
import { buildRecoveryAnswerText } from '@/lib/recovery-copy'
import type { ContinuityCard, RecoveryIntent, RecoverySession, ScoredCandidate } from '@/lib/context-rank'
import type { CalendarDashboardData } from '@/lib/calendar-sync'
import TodayCard from '@/components/today/TodayCard'
import { useDeviceTimeZone } from '@/components/participant/DeviceTimeZone'
import { controlsFor } from '@/lib/card-controls'
import { chooseNowItem, taskDateInZone, todayClock, todayItems, todayItemDomId } from '@/lib/today-view'

interface Props {
  profile: Profile
  renderedAt: number
  initialActivities: ActivityLog[]
  initialPlannedActivities: PlannedActivity[]
  initialTimelineEvents: TimelineEvent[]
  carePartner: Profile | null
  calendar: CalendarDashboardData
  dashboardSource: 'sms_link' | 'direct' | 'home_screen'
  initialNotificationTaskId: string | null
  initialNotificationEventId: string | null
  initialNotificationCalendarEventId: string | null
  showSyncStatus?: boolean
}

type RecoveryApiResponse = {
  session?: RecoverySession
  card?: ContinuityCard
  resolved?: boolean
  message?: string
  error?: string
}

const PRIMARY_RECOVERY_INTENTS: Array<{ intent: RecoveryIntent; label: string }> = [
  { intent: 'what_was_i_doing', label: 'What was I doing?' },
  { intent: 'what_should_i_do_next', label: 'What should I do next?' },
  { intent: 'did_i_finish_this', label: 'Did I finish this?' },
]

const MORE_RECOVERY_INTENTS: Array<{ intent: RecoveryIntent; label: string }> = [
  { intent: 'where_did_i_leave_off', label: 'Where did I leave off?' },
  { intent: 'what_changed_today', label: 'What changed today?' },
]

const VISIBLE_PLAN_STATUSES = new Set(['planned', 'not_now', 'confirmed'])
type PlanAction = 'confirm' | 'not_now' | 'skipped' | 'reopen' | 'delete' | 'remove_today' | 'stop_repeating' | 'in_progress' | 'stop_in_progress'
type TaskRemovalAction = 'remove_today' | 'stop_repeating' | 'delete'

export default function MCIUserClient({ profile, renderedAt, initialActivities, initialPlannedActivities, initialTimelineEvents, carePartner, calendar, dashboardSource, initialNotificationTaskId, initialNotificationEventId, initialNotificationCalendarEventId, showSyncStatus = false }: Props) {
  const router = useRouter()
  const [supabase] = useState(createClient)

  const [, setActivities] = useState<ActivityLog[]>(initialActivities)
  const [plannedActivities, setPlannedActivities] = useState<PlannedActivity[]>(initialPlannedActivities)
  const [, setTimelineEvents] = useState<TimelineEvent[]>(initialTimelineEvents)
  const [calendarEvents, setCalendarEvents] = useState(calendar.events)
  useEffect(() => {
    let mounted = true
    queueMicrotask(() => { if (mounted) setCalendarEvents(calendar.events) })
    return () => { mounted = false }
  }, [calendar.events])
  const [deleteCandidate, setDeleteCandidate] = useState<{ task: PlannedActivity; action: TaskRemovalAction } | null>(null)
  const [editCandidate, setEditCandidate] = useState<PlannedActivity | null>(null)
  const [moveCandidate, setMoveCandidate] = useState<PlannedActivity | null>(null)
  const [moveDate, setMoveDate] = useState('')
  const [moveError, setMoveError] = useState<string | null>(null)
  const [openMoreId, setOpenMoreId] = useState<string | null>(null)
  const [deletingPlanId, setDeletingPlanId] = useState<string | null>(null)
  const [confirmingPlanIds, setConfirmingPlanIds] = useState<string[]>([])
  const [clockNow, setClockNow] = useState(() => new Date(renderedAt))
  const [recoveryOpen, setRecoveryOpen] = useState(false)
  const [recoveryMoreOpen, setRecoveryMoreOpen] = useState(false)
  const [recoveryLoading, setRecoveryLoading] = useState(false)
  const [recoveryError, setRecoveryError] = useState<string | null>(null)
  const [recoveryIntent, setRecoveryIntent] = useState<RecoveryIntent | null>(null)
  const [recoverySession, setRecoverySession] = useState<RecoverySession | null>(null)
  const [recoveryCard, setRecoveryCard] = useState<ContinuityCard | null>(null)
  const [recoveryResolvedMessage, setRecoveryResolvedMessage] = useState('')
  const [recoveryFeedbackSaving, setRecoveryFeedbackSaving] = useState(false)
  const [recoveryCorrection, setRecoveryCorrection] = useState('')
  const [recoveryCorrectionFor, setRecoveryCorrectionFor] = useState<string | null>(null)
  const notificationTaskId = initialNotificationTaskId
  const notificationEventId = initialNotificationEventId
  const notificationCalendarEventId = initialNotificationCalendarEventId
  const [appointmentSavingIds, setAppointmentSavingIds] = useState<string[]>([])
  const [appointmentError, setAppointmentError] = useState<string | null>(null)
  const [appointmentActionId, setAppointmentActionId] = useState<string | null>(null)
  const [recentlyHiddenAppointment, setRecentlyHiddenAppointment] = useState<CalendarEvent | null>(null)
  const [planError, setPlanError] = useState<string | null>(null)

  const timeZone = useDeviceTimeZone(profile.timezone)
  const date = new Intl.DateTimeFormat('en-GB', {
    timeZone: timeZone, weekday: 'long', day: 'numeric', month: 'long',
  }).format(clockNow)
  const time = todayClock(clockNow.getTime(), timeZone)
  const todayKey = getLocalDateKey(clockNow, timeZone)
  const tomorrowKey = addDaysToKey(todayKey, 1)

  const refreshDashboardData = useCallback(async () => {
    const todayRange = getUtcRangeForLocalDay(new Date(), timeZone)
    const currentTodayKey = getLocalDateKey(new Date(), timeZone)
    const [activityResult, plannedResult, timelineResult] = await Promise.all([
      supabase
        .from('activity_logs')
        .select('*')
        .eq('household_id', profile.household_id)
        .gte('occurred_at', todayRange.start)
        .lt('occurred_at', todayRange.end)
        .order('occurred_at', { ascending: false })
        .limit(20),
      supabase
        .from('planned_activities')
        .select('*')
        .eq('household_id', profile.household_id)
        .gte('planned_for', addDaysToKey(currentTodayKey, -2))
        .lte('planned_for', addDaysToKey(currentTodayKey, 2))
        .in('status', ['planned', 'not_now', 'confirmed'])
        .order('created_at', { ascending: true }),
      supabase
        .from('timeline_events')
        .select('*')
        .eq('household_id', profile.household_id)
        .gte('created_at', todayRange.start)
        .lt('created_at', todayRange.end)
        .order('created_at', { ascending: false })
        .limit(20),
    ])

    if (activityResult.data) setActivities(activityResult.data as ActivityLog[])
    if (plannedResult.data) setPlannedActivities(plannedResult.data as PlannedActivity[])
    if (timelineResult.data) setTimelineEvents(timelineResult.data as TimelineEvent[])
  }, [profile.household_id, timeZone, supabase])

  useEffect(() => {
    if (todayKey !== getLocalDateKey(new Date(renderedAt), profile.timezone)) {
      const refresh = window.setTimeout(() => {
        void refreshDashboardData()
        if (timeZone === profile.timezone) router.refresh()
      }, 0)
      return () => window.clearTimeout(refresh)
    }
  }, [todayKey, renderedAt, profile.timezone, refreshDashboardData, router, timeZone])

  const refreshAfterMarks = useCallback(() => {
    void refreshDashboardData()
  }, [refreshDashboardData])
  const offlineMarks = useOfflineMarks(profile.id, refreshAfterMarks, setCalendarEvents)

  // Subscribe to realtime activity updates
  useEffect(() => {
    trackClientEvent('mci_dashboard_viewed', {
      activity_count: initialActivities.length,
      planned_activity_count: initialPlannedActivities.length,
      source: dashboardSource,
    })

    const channel = supabase
      .channel('activity-logs')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'activity_logs',
        filter: `household_id=eq.${profile.household_id}`,
      }, payload => {
        const created = payload.new as ActivityLog
        if (getLocalDateKey(new Date(created.occurred_at), timeZone) !== getLocalDateKey(new Date(), timeZone)) {
          return
        }
        setActivities(prev => prev.some(activity => activity.id === created.id) ? prev : [created, ...prev])
      })
      .on('postgres_changes', {
        event: 'DELETE',
        schema: 'public',
        table: 'activity_logs',
        filter: `household_id=eq.${profile.household_id}`,
      }, payload => {
        const deleted = payload.old as Partial<ActivityLog>
        setActivities(prev => prev.filter(activity => activity.id !== deleted.id))
      })
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'planned_activities',
        filter: `household_id=eq.${profile.household_id}`,
      }, payload => {
        const created = payload.new as PlannedActivity
        if (taskDateInZone(created, timeZone) !== getLocalDateKey(new Date(), timeZone)) return
        if (!VISIBLE_PLAN_STATUSES.has(created.status)) return
        setPlannedActivities(prev => prev.some(item => item.id === created.id) ? prev : [...prev, created])
      })
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'planned_activities',
        filter: `household_id=eq.${profile.household_id}`,
      }, payload => {
        const updated = payload.new as PlannedActivity
        setPlannedActivities(prev => {
          if (taskDateInZone(updated, timeZone) !== getLocalDateKey(new Date(), timeZone) || !VISIBLE_PLAN_STATUSES.has(updated.status)) {
            return prev.filter(item => item.id !== updated.id)
          }
          return prev.some(item => item.id === updated.id)
            ? prev.map(item => item.id === updated.id ? updated : item)
            : [...prev, updated]
        })
      })
      .on('postgres_changes', {
        event: 'DELETE',
        schema: 'public',
        table: 'planned_activities',
        filter: `household_id=eq.${profile.household_id}`,
      }, payload => {
        const deleted = payload.old as Partial<PlannedActivity>
        setPlannedActivities(prev => prev.filter(item => item.id !== deleted.id))
      })
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'timeline_events',
        filter: `household_id=eq.${profile.household_id}`,
      }, payload => {
        const created = payload.new as TimelineEvent
        if (getLocalDateKey(new Date(created.created_at), timeZone) !== getLocalDateKey(new Date(), timeZone)) {
          return
        }
        setTimelineEvents(prev => prev.some(event => event.id === created.id) ? prev : [created, ...prev])
      })
      .subscribe()

    const refreshWhenVisible = () => {
      if (document.visibilityState === 'visible') {
        setClockNow(new Date())
        refreshDashboardData()
      }
    }
    const refreshWhenFocused = () => {
      setClockNow(new Date())
      refreshDashboardData()
    }
    document.addEventListener('visibilitychange', refreshWhenVisible)
    window.addEventListener('focus', refreshWhenFocused)
    const refreshTimer = window.setInterval(refreshDashboardData, 30_000)
    const clockTimer = window.setInterval(() => setClockNow(new Date()), 15_000)
    const initialClock = window.setTimeout(() => setClockNow(new Date()), 0)

    return () => {
      supabase.removeChannel(channel)
      document.removeEventListener('visibilitychange', refreshWhenVisible)
      window.removeEventListener('focus', refreshWhenFocused)
      window.clearInterval(refreshTimer)
      window.clearInterval(clockTimer)
      window.clearTimeout(initialClock)
    }
  }, [profile.household_id, timeZone, initialActivities.length, initialPlannedActivities.length, dashboardSource, supabase, refreshDashboardData])

  function openRecovery() {
    setRecoveryOpen(true)
    setRecoveryMoreOpen(false)
    setRecoveryLoading(false)
    setRecoveryError(null)
    setRecoveryIntent(null)
    setRecoverySession(null)
    setRecoveryCard(null)
    setRecoveryResolvedMessage('')
    setRecoveryFeedbackSaving(false)
    setRecoveryCorrection('')
    setRecoveryCorrectionFor(null)
  }

  async function runRecoveryIntent(intent: RecoveryIntent) {
    setRecoveryIntent(intent)
    setRecoveryLoading(true)
    setRecoveryError(null)
    setRecoveryCard(null)
    setRecoveryResolvedMessage('')
    setRecoveryCorrection('')
    setRecoveryCorrectionFor(null)
    try {
      const response = await fetch('/api/recovery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ intent }),
      })
      const result = await response.json().catch(() => ({})) as RecoveryApiResponse
      if (!response.ok || result.error) throw new Error(result.error || 'Could not look back over your day.')
      if (result.session) setRecoverySession(result.session)
      if (result.card) setRecoveryCard(result.card)
    } catch (error) {
      setRecoveryError(error instanceof Error ? error.message : 'Could not look back over your day.')
    } finally {
      setRecoveryLoading(false)
    }
  }

  async function sendRecoveryFeedback(candidate: ScoredCandidate, responseValue: 'confirmed' | 'rejected' | 'corrected') {
    if (!recoverySession || !recoveryIntent) return
    const correctionText = recoveryCorrectionFor === candidate.episode.id ? recoveryCorrection.trim() : ''
    setRecoveryFeedbackSaving(true)
    setRecoveryError(null)
    try {
      const response = await fetch('/api/recovery/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: recoverySession.id,
          episode_id: candidate.episode.id,
          intent: recoveryIntent,
          response: responseValue,
          answer_text: recoveryAnswerText(candidate),
          activity_text: candidate.episode.activityLabel,
          correction_text: correctionText,
          confidence: candidate.confidence,
        }),
      })
      const result = await response.json().catch(() => ({})) as RecoveryApiResponse
      if (!response.ok || result.error) throw new Error(result.error || 'Could not save that response.')
      setRecoveryCorrection('')
      setRecoveryCorrectionFor(null)
      if (result.resolved) {
        setRecoveryResolvedMessage(result.message || "That's everything I know right now.")
        setRecoveryCard(null)
        if (result.session) setRecoverySession(result.session)
        return
      }
      if (result.session) setRecoverySession(result.session)
      if (result.card) setRecoveryCard(result.card)
    } catch (error) {
      setRecoveryError(error instanceof Error ? error.message : 'Could not save that response.')
    } finally {
      setRecoveryFeedbackSaving(false)
    }
  }

  function closeRecoveryAndShowPlan() {
    setRecoveryOpen(false)
    window.setTimeout(() => {
      document.getElementById('todays-plan')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }, 50)
  }

  const handlePlanAction = useCallback(async (
    plannedActivity: PlannedActivity,
    action: PlanAction,
    notification?: { source: 'notification_action'; eventId: string | null },
  ) => {
    setPlanError(null)
    if (action === 'confirm') {
      if (confirmingPlanIds.includes(plannedActivity.id)) return false
      setConfirmingPlanIds(current => [...current, plannedActivity.id])
    }

    let res: Response
    try {
      res = await fetch('/api/planned-activities', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: plannedActivity.id,
          action,
          source: notification?.source,
          notification_event_id: notification?.eventId ?? null,
        }),
      })
    } catch {
      setConfirmingPlanIds(current => current.filter(id => id !== plannedActivity.id))
      setPlanError('Context could not update that task. Please try again.')
      return false
    }

    if (!res.ok) {
      setConfirmingPlanIds(current => current.filter(id => id !== plannedActivity.id))
      const detail = await res.json().catch(() => null) as { error?: string } | null
      setPlanError(detail?.error ? `Context could not update that task: ${detail.error}` : 'Context could not update that task. Please try again.')
      return false
    }

    const result: {
      plannedActivity: PlannedActivity | null
      activity: ActivityLog | null
      deleted_planned_activity_id?: string | null
      deleted_planned_activity_ids?: string[] | null
      deleted_activity_id?: string | null
      deleted_activity_ids?: string[] | null
    } = await res.json()

    const deletedPlanIds = result.deleted_planned_activity_ids ?? (result.deleted_planned_activity_id ? [result.deleted_planned_activity_id] : [])
    if (deletedPlanIds.length > 0) {
      setPlannedActivities(prev => prev.filter(item => !deletedPlanIds.includes(item.id)))
    }
    if (result.plannedActivity) {
      setPlannedActivities(prev => {
        if (!VISIBLE_PLAN_STATUSES.has(result.plannedActivity!.status)) {
          return prev.filter(item => item.id !== result.plannedActivity!.id)
        }
        return prev.some(item => item.id === result.plannedActivity!.id)
          ? prev.map(item => item.id === result.plannedActivity!.id ? result.plannedActivity! : item)
          : [...prev, result.plannedActivity!]
      })
    }

    const deletedActivityIds = result.deleted_activity_ids ?? (result.deleted_activity_id ? [result.deleted_activity_id] : [])
    if (deletedActivityIds.length > 0) {
      setActivities(prev => prev.filter(activity => !deletedActivityIds.includes(activity.id)))
    }

    if (!result.activity) {
      setConfirmingPlanIds(current => current.filter(id => id !== plannedActivity.id))
      return true
    }

    setActivities(prev => prev.some(activity => activity.id === result.activity!.id) ? prev : [result.activity!, ...prev])
    setConfirmingPlanIds(current => current.filter(id => id !== plannedActivity.id))
    return true
  }, [confirmingPlanIds])

  useEffect(() => {
    if (!notificationTaskId && !notificationCalendarEventId && !notificationEventId) return
    const targetId = notificationTaskId
      ? todayItemDomId('task', notificationTaskId)
      : notificationCalendarEventId
        ? todayItemDomId('appointment', notificationCalendarEventId)
        : null
    let cancelled = false
    let attempts = 0
    const focusTarget = () => {
      if (cancelled) return
      const target = targetId ? document.getElementById(targetId) : null
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'center' })
        target.setAttribute('data-notification-target', 'true')
        window.setTimeout(() => target.removeAttribute('data-notification-target'), 2400)
        return
      }
      if (attempts++ < 10) window.setTimeout(focusTarget, 100)
      else document.getElementById('todays-plan')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
    window.requestAnimationFrame(focusTarget)
    if (notificationEventId) {
      void fetch('/api/notifications', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'mark_read', eventId: notificationEventId }),
      }).catch(() => undefined)
    }
    window.history.replaceState({}, '', window.location.pathname)
    return () => { cancelled = true }
  }, [notificationTaskId, notificationCalendarEventId, notificationEventId, plannedActivities.length])

  async function movePlanToDate(task: PlannedActivity, plannedFor: string) {
    setMoveError(null)
    const response = await fetch('/api/planned-activities', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: task.id, action: 'move', planned_for: plannedFor }),
    })
    const result = await response.json()
    if (!response.ok) {
      setMoveError(result.error ?? 'Could not move this task. Please try again.')
      return false
    }
    setPlannedActivities(current => {
      const withoutOriginal = current.filter(item => item.id !== task.id)
      return result.movedActivity?.planned_for === todayKey
        ? [...withoutOriginal, result.movedActivity]
        : withoutOriginal
    })
    return true
  }

  async function handleMoveConfirmed() {
    if (!moveCandidate || !moveDate) return
    const moved = await movePlanToDate(moveCandidate, moveDate)
    if (!moved) return
    setMoveCandidate(null)
    setMoveDate('')
  }

  const handleDeleteConfirmed = useCallback(async () => {
    if (!deleteCandidate) return
    setDeletingPlanId(deleteCandidate.task.id)
    try {
      await handlePlanAction(deleteCandidate.task, deleteCandidate.action)
      setDeleteCandidate(null)
    } finally {
      setDeletingPlanId(null)
    }
  }, [deleteCandidate, handlePlanAction])

  const todayPlannedActivities = plannedActivities.filter(item => taskDateInZone(item, timeZone) === todayKey)

  const todayCalendarEvents = calendarEvents
    .filter(event => !event.hidden_at && getLocalDateKey(new Date(event.starts_at), timeZone) === todayKey)
    .sort((left, right) => Date.parse(left.starts_at) - Date.parse(right.starts_at))
  const linkedEventIds = new Set(todayPlannedActivities.flatMap(item => item.external_event_id ? [item.external_event_id] : []))

  function recoveryIntentTitle(intent: RecoveryIntent) {
    return [...PRIMARY_RECOVERY_INTENTS, ...MORE_RECOVERY_INTENTS].find(item => item.intent === intent)?.label ?? 'Memory help'
  }

  async function handleAppointmentMark(eventId: string, markState: 'attended' | 'did_not_attend' | null) {
    if (appointmentSavingIds.includes(eventId)) return
    setAppointmentError(null)
    setAppointmentSavingIds(current => [...current, eventId])
    const response = await fetch('/api/calendar/mark', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event_id: eventId, mark_state: markState }),
    })
    const result = await response.json().catch(() => ({}))
    if (response.ok && result.calendar?.events) {
      setCalendarEvents(result.calendar.events)
    } else {
      setAppointmentError(result.error ?? 'Context could not save that response. Please try again.')
    }
    setAppointmentSavingIds(current => current.filter(id => id !== eventId))
  }

  async function handleAppointmentReminder(eventId: string, offsetMinutes: number) {
    if (appointmentSavingIds.includes(eventId)) return
    setAppointmentError(null)
    setAppointmentSavingIds(current => [...current, eventId])
    const response = await fetch('/api/calendar/reminder', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event_id: eventId, offset_minutes: offsetMinutes }),
    })
    const result = await response.json().catch(() => ({}))
    if (response.ok && result.calendar?.events) {
      setCalendarEvents(result.calendar.events)
      setAppointmentActionId(null)
    } else {
      setAppointmentError(result.error ?? 'Context could not set that reminder. Please try again.')
    }
    setAppointmentSavingIds(current => current.filter(id => id !== eventId))
  }

  async function handleAppointmentAddToContext(eventId: string) {
    if (appointmentSavingIds.includes(eventId)) return
    setAppointmentError(null)
    setAppointmentSavingIds(current => [...current, eventId])
    const response = await fetch('/api/calendar/add-to-context', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event_id: eventId }),
    })
    const result = await response.json().catch(() => ({}))
    if (response.ok && result.plannedActivity) {
      setPlannedActivities(current => current.some(item => item.id === result.plannedActivity.id) ? current : [...current, result.plannedActivity])
      if (result.calendar?.events) setCalendarEvents(result.calendar.events)
      setAppointmentActionId(null)
    } else {
      setAppointmentError(result.error ?? 'Context could not add that reminder. Please try again.')
    }
    setAppointmentSavingIds(current => current.filter(id => id !== eventId))
  }

  async function handleAppointmentHide(eventId: string) {
    if (appointmentSavingIds.includes(eventId)) return
    setAppointmentError(null)
    setAppointmentSavingIds(current => [...current, eventId])
    const response = await fetch('/api/calendar/hide', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event_id: eventId }),
    })
    const result = await response.json().catch(() => ({}))
    if (response.ok) {
      setRecentlyHiddenAppointment(calendarEvents.find(event => event.id === eventId) ?? null)
      setCalendarEvents(current => current.filter(event => event.id !== eventId))
      setAppointmentActionId(null)
    } else {
      setAppointmentError(result.error ?? 'Context could not hide that event. Please try again.')
    }
    setAppointmentSavingIds(current => current.filter(id => id !== eventId))
  }

  async function handleAppointmentRestore() {
    const event = recentlyHiddenAppointment
    if (!event || appointmentSavingIds.includes(event.id)) return
    setAppointmentError(null)
    setAppointmentSavingIds(current => [...current, event.id])
    const response = await fetch('/api/calendar/hide', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ event_id: event.id, action: 'restore' }),
    })
    const result = await response.json().catch(() => ({}))
    if (response.ok) {
      const restoredEvents = result.events as CalendarEvent[] | undefined
      setCalendarEvents(current => restoredEvents ?? [...current.filter(item => item.id !== event.id), { ...event, hidden_at: null }])
      setRecentlyHiddenAppointment(null)
    } else {
      setAppointmentError(result.error ?? 'Context could not restore that event. Please try again.')
    }
    setAppointmentSavingIds(current => current.filter(id => id !== event.id))
  }

  function recoveryConfidenceLabel(candidate: ScoredCandidate) {
    if (candidate.confidence >= 0.78) return 'Certain'
    if (candidate.confidence >= 0.45) return 'Best guess'
    return 'Not sure'
  }

  function recoveryAnswerText(candidate: ScoredCandidate) {
    return buildRecoveryAnswerText({
      intent: recoveryIntent,
      activityLabel: candidate.episode.activityLabel,
      statusDistribution: candidate.episode.statusDistribution,
      episodeState: candidate.episode.state,
    })
  }

  function recoveryEvidenceSnippets(candidate: ScoredCandidate) {
    const seen = new Set<string>()
    return candidate.because.evidence.filter(item => {
      const normalized = item.snippet.trim().toLowerCase()
      if (!normalized || seen.has(normalized)) return false
      seen.add(normalized)
      return true
    })
  }

  function recoveryCardPrompt(card: ContinuityCard) {
    if (card.mode === 'leading') return 'Is that right?'
    if (card.mode === 'options') return 'Which one sounds closest?'
    if (card.mode === 'weak_clue') return 'Does this help?'
    return ''
  }

  function renderRecoveryCandidate(candidate: ScoredCandidate) {
    const correctionOpen = recoveryCorrectionFor === candidate.episode.id
    const snippets = recoveryEvidenceSnippets(candidate)
    return <Card key={candidate.episode.id} title={recoveryAnswerText(candidate)} description={recoveryConfidenceLabel(candidate)}>
      <div style={inset}>
        <p>{candidate.because.summary}</p>
        {snippets.length > 0 && <ul>{snippets.map(item => <li key={item.id}>{item.snippet}</li>)}</ul>}
        {recoveryCard && recoveryCard.mode !== 'options' && <p>{recoveryCardPrompt(recoveryCard)}</p>}
        <ActionPair primary={{ label: 'Yes', disabled: recoveryFeedbackSaving,
          onClick: () => void sendRecoveryFeedback(candidate, 'confirmed') }}
          secondary={{ label: 'No', disabled: recoveryFeedbackSaving,
            onClick: () => void sendRecoveryFeedback(candidate, 'rejected') }} />
        <Control label="Let me fix it" onClick={() => {
          setRecoveryCorrectionFor(correctionOpen ? null : candidate.episode.id)
          setRecoveryCorrection('')
        }} />
        {correctionOpen && <>
          <label>What should Context say instead?
            <input value={recoveryCorrection} style={field} onChange={event => setRecoveryCorrection(event.target.value)} />
          </label>
          <Control label="Save this" disabled={recoveryFeedbackSaving || !recoveryCorrection.trim()}
            onClick={() => void sendRecoveryFeedback(candidate, 'corrected')} />
        </>}
      </div>
    </Card>
  }

  const recoveryQuestions = recoveryMoreOpen ? [...PRIMARY_RECOVERY_INTENTS, ...MORE_RECOVERY_INTENTS] : PRIMARY_RECOVERY_INTENTS
  const closeRecovery = () => setRecoveryOpen(false)
  const nextRecoveryQuestion = () => {
    setRecoveryCard(null)
    setRecoveryIntent(null)
    setRecoveryResolvedMessage('')
    setRecoveryError(null)
  }
  const [doseStatus, setDoseStatus] = useState<Record<string, DoseAnswer> | null>(null)
  const [answeringDose, setAnsweringDose] = useState(false)
  const [skipDoseId, setSkipDoseId] = useState<string | null>(null)
  const [doseError, setDoseError] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    void fetch('/api/medication/answers', { signal: controller.signal, cache: 'no-store' })
      .then(async response => {
        if (!response.ok) return
        const result: { answers: { activity_id: string; answer: DoseAnswer }[] } = await response.json()
        if (!controller.signal.aborted) setDoseStatus(Object.fromEntries(result.answers.map(record => [record.activity_id, record.answer])))
      }).catch(() => undefined)
    return () => controller.abort()
  }, [todayKey, timeZone])
  async function saveDose(id: string, answer: DoseAnswer) {
    if (answeringDose) return
    setAnsweringDose(true)
    setDoseError('')
    try {
      const response = await fetch('/api/medication/answers', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id, answer }),
      })
      const result = await response.json()
      if (!response.ok || !result.answer) throw new Error()
      setDoseStatus(current => ({ ...current, [id]: result.answer.answer }))
      setSkipDoseId(null)
    } catch {
      setDoseError('Context could not save that answer. Check your connection and try again.')
    } finally {
      setAnsweringDose(false)
    }
  }

  const dayEvents = todayCalendarEvents.filter(event => !linkedEventIds.has(event.id))
  const home = '/mci-user'
  const featured = chooseNowItem(todayItems(todayPlannedActivities, dayEvents, timeZone, doseStatus ?? {}),
    clockNow.getTime(), timeZone, profile.id, doseStatus !== null)
  const featuredId = featured && todayItemDomId(featured.kind, featured.kind === 'task' ? featured.task.id : featured.event.id)
  const featuredClock = featured?.time == null ? '' : todayClock(featured.time, timeZone)
  const bandClock = { time: featuredClock.slice(0, -2), period: featuredClock.endsWith('pm') ? 'pm' as const : 'am' as const }
  const appointmentHref = (id: string) => `${home}/appointments/${encodeURIComponent(id)}`
  function moveTask(task: PlannedActivity) {
    if (task.assigned_to === profile.id) router.push(`${home}/move?task=${encodeURIComponent(task.id)}`)
    else { setMoveCandidate(task); setMoveDate(tomorrowKey); setMoveError(null) }
  }

  function markTask(task: PlannedActivity, action: 'confirm' | 'not_now' | 'reopen' | 'in_progress' | 'stop_in_progress') {
    if (offlineMarks.pending.some(item => item.kind === 'task' && item.id === task.id)) return
    if (offlineMarks.online) { void handlePlanAction(task, action); return }
    if (task.assigned_to !== profile.id) {
      setPlanError('This task can only be changed while connected.')
      return
    }
    offlineMarks.queue({ kind: 'task', id: task.id, action, revision: task.updated_at })
  }

  function markAppointment(eventId: string, state: 'attended' | 'did_not_attend' | null) {
    if (offlineMarks.pending.some(item => item.kind === 'appointment' && item.id === eventId)) return
    if (offlineMarks.online) { void handleAppointmentMark(eventId, state); return }
    const event = todayCalendarEvents.find(item => item.id === eventId)
    if (event) offlineMarks.queue({ kind: 'appointment', id: eventId, mark: state, revision: event.marked_at ?? null })
  }

  const taskBusy = (id: string) => confirmingPlanIds.includes(id) || offlineMarks.pending.some(item => item.kind === 'task' && item.id === id)
  const appointmentBusy = (id: string) => appointmentSavingIds.includes(id) || offlineMarks.pending.some(item => item.kind === 'appointment' && item.id === id)
  let nowBand
  if (featured?.kind === 'task') {
    const { task } = featured
    const title = task.note?.trim() || task.label
    nowBand = task.category === 'medication'
      ? <NowBand id={featuredId} title={title} {...bandClock} pending={answeringDose}
        onAnswer={answer => void saveDose(task.id, answer)}
        extra={<Control label="More options ›" variant="bare" inheritInk onClick={() => setSkipDoseId(task.id)} disabled={answeringDose} />} />
      : <NowBand id={featuredId} title={title} {...bandClock} pending={taskBusy(task.id)} actions={[
        { label: 'Mark done', onClick: () => markTask(task, 'confirm') },
        { label: 'Doing it now', onClick: () => markTask(task, 'in_progress') },
        { label: 'Move to another time', onClick: () => moveTask(task) },
      ]} />
  } else if (featured?.kind === 'appointment') {
    const { event } = featured
    nowBand = controlsFor({ kind: 'appointment', ...event }, clockNow.getTime()).layout === 'appt_past'
      ? <NowBand id={featuredId} title={event.title} {...bandClock} pending={appointmentBusy(event.id)} question="Did this happen?" actions={[
        { label: 'Yes', onClick: () => markAppointment(event.id, 'attended') },
        { label: 'No', onClick: () => markAppointment(event.id, 'did_not_attend') },
      ]} />
      : <NowBand id={featuredId} title={event.title} {...bandClock} actions={[
        { label: 'Move reminder', onClick: () => router.push(`${home}/move?event=${encodeURIComponent(event.id)}`) },
        { label: 'I cannot go', onClick: () => router.push(`${appointmentHref(event.id)}?change=1`) },
        { label: 'Open the appointment', onClick: () => router.push(appointmentHref(event.id)) },
      ]} />
  }
  const deleteLabel = deleteCandidate?.action === 'stop_repeating' ? 'Stop repeating'
    : deleteCandidate?.action === 'remove_today' ? 'Remove from today' : 'Delete task'

  return <TodayFrame date={date} time={time} timeZone={timeZone}
    nowBand={nowBand}
    updates={<NotificationUpdates />}>
    <div id="capture-entry" style={{ paddingInline: inset.padding, paddingBlockStart: inset.padding }}><Capture onOpen={() => router.push(`${home}/add`)} onMicrophone={() => router.push(`${home}/add/listening`)} /></div>
    <OfflineStatus state={offlineMarks} tasks={todayPlannedActivities} events={todayCalendarEvents} always={showSyncStatus} />
    {offlineMarks.online && <AppointmentBanner events={dayEvents} now={clockNow.getTime()} />}
    {doseError && <p role="alert">{doseError}</p>}
    <TodayCard
      doseStatus={doseStatus ?? {}}
      onDoseSkip={doseStatus && !answeringDose ? id => { setDoseError(''); setSkipDoseId(id) } : undefined}
      tasks={todayPlannedActivities}
      events={dayEvents}
      timeZone={timeZone}
      now={clockNow.getTime()}
      featuredId={featuredId}
      onTaskAction={markTask}
      onAppointmentMark={markAppointment}
      onAppointmentReminder={(eventId, offsetMinutes) => void handleAppointmentReminder(eventId, offsetMinutes)}
      onAppointmentAddToContext={eventId => void handleAppointmentAddToContext(eventId)}
      onAppointmentHide={eventId => void handleAppointmentHide(eventId)}
      onMove={moveTask}
      recapHref={`${home}/recap`}
      appointmentDetailsHref={appointmentHref}
      onMore={task => { setEditCandidate(task); setOpenMoreId(null) }}
      openMoreId={openMoreId}
      onToggleMore={task => setOpenMoreId(current => current === task.id ? null : task.id)}
      openAppointmentActionId={appointmentActionId}
      onToggleAppointmentAction={(eventId, action) => setAppointmentActionId(current => current === `${action}:${eventId}` ? null : `${action}:${eventId}`)}
      busyTaskIds={[...confirmingPlanIds, ...offlineMarks.pending.filter(item => item.kind === 'task').map(item => item.id)]}
      busyEventIds={[...appointmentSavingIds, ...offlineMarks.pending.filter(item => item.kind === 'appointment').map(item => item.id)]}
      appointmentError={appointmentError}
      planError={planError}
      hiddenAppointmentTitle={recentlyHiddenAppointment?.title ?? null}
      onUndoAppointmentHide={() => void handleAppointmentRestore()}
    />
    <div style={inset}><Open href={`${home}/calendar`} label="View full calendar" /></div>

    {skipDoseId && <Sheet open title="Medication options" description="Save this only if the dose was not needed today."
      onCancel={() => { if (!answeringDose) setSkipDoseId(null) }}
      action={{ label: 'Not needed today', disabled: answeringDose, onClick: () => void saveDose(skipDoseId, 'not_needed') }}>
      {doseError && <p role="alert">{doseError}</p>}
    </Sheet>}
    <div id="recovery-entry" style={inset}>
      <Control label="Need Help Remembering?" wrap onClick={openRecovery} />
      <CallContact contact={carePartner ? { name: carePartner.display_name, phone: carePartner.phone_e164 } : null} />
    </div>

    <MoveUndo today={todayKey} refresh={refreshAfterMarks} />

    {recoveryOpen && <Sheet open title={recoveryIntent ? recoveryIntentTitle(recoveryIntent) : 'Memory help'}
      description="Look back at your plans and notes." onCancel={closeRecovery} cancelLabel="Back to Today">
      <div style={stack}>
        {recoveryLoading ? <p role="status">Context is looking back over your day…</p>
          : recoveryResolvedMessage ? <p role="status">{recoveryResolvedMessage}</p>
          : recoveryCard ? recoveryCard.mode === 'abstain' ? <>
            <p>{recoveryCard.message}</p>
            <Control label="Try another question" onClick={nextRecoveryQuestion} />
            <Control label="Show today’s plan" onClick={closeRecoveryAndShowPlan} />
          </> : <>
            {recoveryCard.mode === 'options' && <p>{recoveryCard.message}</p>}
            {recoveryCard.candidates.map(renderRecoveryCandidate)}
          </> : <>
            {recoveryQuestions.map(item => <Control key={item.intent} label={item.label} wrap onClick={() => void runRecoveryIntent(item.intent)} />)}
            {!recoveryMoreOpen && <Control label="More questions" onClick={() => setRecoveryMoreOpen(true)} />}
          </>}
        {recoveryError && <p role="alert">{recoveryError}</p>}
      </div>
    </Sheet>}

    {deleteCandidate && <Sheet open title={deleteLabel} description={deleteCandidate.task.note || deleteCandidate.task.label}
      onCancel={() => setDeleteCandidate(null)} action={{ label: deleteLabel, disabled: deletingPlanId === deleteCandidate.task.id,
        onClick: () => void handleDeleteConfirmed() }}>
      <p>{deleteCandidate.action === 'remove_today' ? 'Future repeats stay on your calendar.'
        : deleteCandidate.action === 'stop_repeating' ? 'Past completed notes stay saved.' : 'This removes the task from Context.'}</p>
    </Sheet>}
    {editCandidate && <EditTaskSheet task={editCandidate}
      onClose={() => setEditCandidate(null)}
      onSaved={(updated, removedTaskIds = []) => {
        setPlannedActivities(current => current.filter(item => !removedTaskIds.includes(item.id))
          .map(item => item.id === updated.id ? updated : item))
        setEditCandidate(null)
      }}
      onDelete={(action = editCandidate.repeat_rule !== 'none' ? 'stop_repeating' : 'delete') => {
        setDeleteCandidate({ task: editCandidate, action })
        setEditCandidate(null)
      }} />}
    {moveCandidate && <Sheet open title="Move this task?" description={moveCandidate.note || moveCandidate.label}
      onCancel={() => { setMoveCandidate(null); setMoveError(null) }}
      action={{ label: 'Move task', disabled: !moveDate, onClick: () => void handleMoveConfirmed() }}>
      <label>New day <input type="date" style={field} min={tomorrowKey} value={moveDate} onChange={event => setMoveDate(event.target.value)} /></label>
      {moveError && <p role="alert">{moveError}</p>}
    </Sheet>}
  </TodayFrame>
}
