import Link from 'next/link'

export const metadata = {
  title: 'Terms and Conditions | Context',
}

export default function TermsPage() {
  return (
    <main className="min-h-svh bg-cream-50 px-6 py-10">
      <article className="mx-auto max-w-3xl space-y-8">
        <header className="space-y-3">
          <Link href="/" className="text-sm font-medium text-terracotta-500 underline underline-offset-2">
            Context
          </Link>
          <h1 className="font-serif text-3xl font-semibold text-warm-900">Terms and Conditions</h1>
          <p className="text-sm text-warm-400">Last updated: September 18, 2026</p>
        </header>

        <section className="card space-y-5 p-6 text-warm-700">
          <p>
            These Terms and Conditions govern use of Context, a cognitive continuity web app for
            everyday plans, activity logging, reminders, read-only calendar support, AI-assisted
            recall, daily reflections, SMS commands, and care partner summaries.
          </p>

          <h2 className="font-serif text-xl font-semibold text-warm-900">Using Context</h2>
          <p>
            By using Context, you agree to these Terms. If you are helping another person use
            Context, you confirm that you have permission to help set up or manage the household,
            care partner access, reminders, phone number, and calendar connection.
          </p>

          <h2 className="font-serif text-xl font-semibold text-warm-900">Program Description</h2>
          <p>
            Context helps users record plans and daily activities, check items off, move or delete
            tasks, repeat tasks, add reflections, connect read-only calendar information, ask for
            recall help, and share a calm day view with a care partner. If users opt in, Context may
            send app notifications or text messages that include reminder cues, re-entry prompts,
            task workflows, and daily activity summaries.
          </p>

          <h2 className="font-serif text-xl font-semibold text-warm-900">Not Medical or Emergency Care</h2>
          <p>
            Context is not a medical device, medical treatment, clinical monitoring service, or
            emergency service. Context may help with everyday memory support, but it does not
            diagnose, treat, prevent, or cure any condition. In an emergency, call 911 or local
            emergency services.
          </p>

          <h2 className="font-serif text-xl font-semibold text-warm-900">AI-Assisted Support</h2>
          <p>
            Context may use AI to parse plans, summarize reflections, and suggest what a user may
            have been doing or may need next. AI suggestions can be wrong. Context shows confidence
            language and asks for confirmation when needed. Users and care partners should use their
            own judgment.
          </p>

          <h2 className="font-serif text-xl font-semibold text-warm-900">Calendar Access</h2>
          <p>
            If you connect Google Calendar, Context uses read-only access. Context can show calendar
            events inside the app, but it cannot create, edit, delete, or send events in Google
            Calendar. You can disconnect calendar access in Context settings or in your Google
            Account.
          </p>

          <h2 className="font-serif text-xl font-semibold text-warm-900">Care Partner Sharing</h2>
          <p>
            If a household includes a care partner, the care partner may see plans, completed items,
            calendar previews, daily reflections, tags, and reassurance summaries for the household.
            Context is designed for support without live surveillance.
          </p>

          <h2 className="font-serif text-xl font-semibold text-warm-900">SMS Consent</h2>
          <p>
            By entering your mobile phone number in Context and continuing setup, you agree to
            receive text messages from Context related to reminders, activity summaries, and account
            use. Consent is not a condition of purchase.
          </p>

          <h2 className="font-serif text-xl font-semibold text-warm-900">App Notification Permission</h2>
          <p>
            Context sends push notifications only after you enable them on a supported device.
            You can disable them in Context or in your device settings. Notification delivery is
            not guaranteed, and lock-screen content may be visible to other people with access to
            your device.
          </p>

          <h2 className="font-serif text-xl font-semibold text-warm-900">Message Frequency</h2>
          <p>
            Message frequency varies. Reminder messages may be sent periodically based on user
            settings and activity. Care partner summary messages may be sent daily if enabled. SMS
            command replies may update plans, move tasks, delete tasks, stop repeats, or mark items
            done.
          </p>

          <h2 className="font-serif text-xl font-semibold text-warm-900">Message and Data Rates</h2>
          <p>Message and data rates may apply.</p>

          <h2 className="font-serif text-xl font-semibold text-warm-900">Opt Out and Help</h2>
          <p>
            You can opt out of SMS messages at any time by replying <strong>STOP</strong>. For help,
            reply <strong>HELP</strong> or contact us at{' '}
            <a className="text-terracotta-500 underline underline-offset-2" href="mailto:getcontextapp@gmail.com">
              getcontextapp@gmail.com
            </a>
            .
          </p>

          <h2 className="font-serif text-xl font-semibold text-warm-900">Pilot Features</h2>
          <p>
            Context is in an early pilot phase. Features may change as we improve safety,
            simplicity, and reliability. Some updates may be tested first with internal households
            before participant rollout.
          </p>

          <h2 className="font-serif text-xl font-semibold text-warm-900">Privacy</h2>
          <p>
            Our Privacy Policy explains how we collect, use, and protect information. View it at{' '}
            <a className="text-terracotta-500 underline underline-offset-2" href="/privacy">
              https://getcontextapp.com/privacy
            </a>
            .
          </p>

          <h2 className="font-serif text-xl font-semibold text-warm-900">Appropriate Use</h2>
          <p>
            Do not use Context for unlawful, harmful, abusive, or emergency purposes. Do not enter
            information about another person unless you have permission to do so. Do not rely on
            Context as the only source for time-sensitive medical, legal, safety, or financial
            decisions.
          </p>

          <h2 className="font-serif text-xl font-semibold text-warm-900">Accounts and Access</h2>
          <p>
            You are responsible for keeping your sign-in method and device secure. If you believe
            someone has accessed your account without permission, contact us promptly.
          </p>

          <h2 className="font-serif text-xl font-semibold text-warm-900">Availability and Changes</h2>
          <p>
            We try to keep Context reliable, but we do not guarantee uninterrupted availability,
            error-free suggestions, delivery of every SMS or push notification, or compatibility
            with every device, browser, carrier, or calendar setting.
          </p>

          <h2 className="font-serif text-xl font-semibold text-warm-900">Ownership</h2>
          <p>
            Context, including its design, software, text, and product experience, belongs to
            Context or its licensors. You may use Context only as allowed by these Terms.
          </p>

          <h2 className="font-serif text-xl font-semibold text-warm-900">Ending Use</h2>
          <p>
            You may stop using Context, disconnect calendar access, opt out of SMS messages, or ask
            us to close your account. We may suspend access if needed for safety, security, legal
            compliance, or misuse.
          </p>

          <h2 className="font-serif text-xl font-semibold text-warm-900">Contact</h2>
          <p>
            For support, contact{' '}
            <a className="text-terracotta-500 underline underline-offset-2" href="mailto:getcontextapp@gmail.com">
              getcontextapp@gmail.com
            </a>
            .
          </p>
        </section>
      </article>
    </main>
  )
}
