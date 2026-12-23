/** The words around booking the free call: the page, the confirmation and the emails. The hours are in src/lib/booking.ts. */

export const BOOKING_PATH = '/book';
/** where the link in the confirmation email goes */
export const CHANGE_PATH = '/book/change';

export const callName = 'Free AI audit';
export const callPlace = 'Google Meet, in your browser or the app';

/** What makes a 30-minute call useful. */
export const haveReady = {
  title: 'Have these ready',
  items: [
    'The two or three jobs that eat the most time every week',
    'Roughly how long each one takes, and who does it',
    'The tools you do them in: email, spreadsheets, a CRM, whatever it is',
    "Anything you've already tried with AI, and how it went",
  ],
  note: "Rough numbers are fine. Please don't send passwords or customer data, before the call or on it.",
};
