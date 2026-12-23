# Booking a call

`/book` lets a visitor pick a time for the free AI audit. The bookings live on Mitchell's Google Calendar, each with its own Google Meet link. The emails go out through Resend, from `bookings@mitchell-codes.com`.

When calls are offered is set in `HOURS` in `src/lib/booking.ts`: Monday to Thursday, 1 to 5 PM Eastern, from January 5, 2027. Anything already on the calendar blocks its time, so to take an afternoon off, put an event on it.

## Setting it up

1. **Email.** At resend.com/domains, add `mitchell-codes.com` and verify it. Until then Resend refuses to write to visitors.
2. **Calendar script.** At script.google.com, signed in to the Google account whose calendar should fill up:
   1. New project. Replace the code with `scripts/booking-calendar.gs`.
   2. Next to Services, press +, pick Google Calendar API, Add.
   3. Choose `setup` in the toolbar and press Run. Allow calendar access. The log shows the secret.
   4. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone. Copy the web app URL.
3. **Settings.** In Vercel, for Production and Preview: `BOOKING_CALENDAR_URL`, `BOOKING_CALENDAR_SECRET`, `BOOKING_NOTIFY_EMAIL`, and `RESEND_API_KEY` if Preview lacks it. Redeploy.

"Anyone" is needed because the site calls the script without a Google sign-in. The script answers only requests that carry the secret, and can only show, move or cancel events the site booked.

## Changing the script

The copy at script.google.com is the one that runs. After a change to the file, paste it there and use Deploy > Manage deployments > Edit > New version, which keeps the address.

## Checking it

A preview shows which settings are missing, and marks its calendar events `[Test]`. `/api/booking/sample?event=booked&to=visitor` shows an email in the browser (`moved`, `cancelled`, and `to=owner` work too). The live site answers 404 there.
