/**
 * The booking calendar: a Google Apps Script that runs in my own Google
 * account and does the calendar work for mitchell-codes.com/book. The site
 * asks it which times are busy, and to add, move or cancel a call. Each call
 * gets its own Google Meet link.
 *
 * It runs at script.google.com, not on the site. Setup is in docs/booking.md.
 * Only requests that carry the secret from `setup` are answered.
 */

// An event on any of these makes a time busy. Add a calendar's ID (Google
// Calendar > its settings > Integrate calendar) to check more than the main one.
var BUSY_CALENDARS = ['primary'];

// A flood guard: no more new bookings than this in 24 hours.
var MAX_NEW_PER_DAY = 20;

var SITE = 'mitchell-codes.com';

/** Run once by hand: asks for calendar access, makes the secret and logs it. */
function setup() {
  var props = PropertiesService.getScriptProperties();
  var secret = props.getProperty('SECRET');
  if (!secret) {
    secret = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
    props.setProperty('SECRET', secret);
  }
  Calendar.Events.list('primary', { maxResults: 1 });
  Logger.log('BOOKING_CALENDAR_SECRET is ' + secret);
}

var ACTIONS = { busy: busy, book: book, find: find, move: move, cancel: cancel };

function doPost(e) {
  var reply;
  try {
    var request = JSON.parse(e.postData.contents);
    var secret = PropertiesService.getScriptProperties().getProperty('SECRET');
    if (!secret || request.secret !== secret) reply = { error: 'wrong secret' };
    else if (!Object.prototype.hasOwnProperty.call(ACTIONS, request.action)) reply = { error: 'unknown action' };
    else reply = { result: ACTIONS[request.action](request) };
  } catch (err) {
    console.error(err);
    reply = { error: String((err && err.message) || err) };
  }
  return ContentService.createTextOutput(JSON.stringify(reply)).setMimeType(ContentService.MimeType.JSON);
}

/** One change at a time, so two people can never get the same time. */
function locked(work) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    return work();
  } finally {
    lock.releaseLock();
  }
}

function busy(request) {
  var answer = Calendar.Freebusy.query({
    timeMin: request.from,
    timeMax: request.to,
    items: BUSY_CALENDARS.map(function (id) { return { id: id }; })
  });
  var out = [];
  Object.keys(answer.calendars).forEach(function (id) {
    var calendar = answer.calendars[id];
    if (calendar.errors && calendar.errors.length) throw new Error('Cannot read calendar ' + id);
    (calendar.busy || []).forEach(function (b) {
      out.push({ start: iso(b.start), end: iso(b.end) });
    });
  });
  return out;
}

function book(request) {
  var b = request.booking;
  return locked(function () {
    var calls = upcoming();
    var email = b.email.toLowerCase();
    if (calls.some(function (c) { return c.email.toLowerCase() === email; })) return { outcome: 'already' };
    var dayAgo = Date.now() - 24 * 60 * 60 * 1000;
    if (calls.filter(function (c) { return Date.parse(c.created) > dayAgo; }).length >= MAX_NEW_PER_DAY) return { outcome: 'full' };
    if (!isFree(b.start, b.end, calls)) return { outcome: 'taken' };

    var event = Calendar.Events.insert({
      id: b.id,
      summary: b.title,
      description: b.description,
      start: { dateTime: b.start },
      end: { dateTime: b.end },
      extendedProperties: {
        private: { site: SITE, name: b.name, email: b.email, notes: b.notes, timeZone: b.timeZone, sequence: '0' }
      },
      conferenceData: { createRequest: { requestId: b.id, conferenceSolutionKey: { type: 'hangoutsMeet' } } }
    }, 'primary', { conferenceDataVersion: 1, sendUpdates: 'none' });

    try {
      // Google can take a moment to make the Meet link.
      for (var tries = 0; !event.hangoutLink && tries < 6; tries++) {
        Utilities.sleep(1000);
        event = Calendar.Events.get('primary', b.id);
      }
      if (!event.hangoutLink) throw new Error('Google made no Meet link');
      return { outcome: 'ok', booking: read(event) };
    } catch (err) {
      Calendar.Events.remove('primary', b.id, { sendUpdates: 'none' });
      throw err;
    }
  });
}

function find(request) {
  var event = get(request.id);
  return event ? read(event) : null;
}

function move(request) {
  return locked(function () {
    var event = get(request.id);
    if (!event) return { outcome: 'gone' };
    var others = upcoming().filter(function (c) { return c.id !== request.id; });
    var was = { start: iso(event.start.dateTime), end: iso(event.end.dateTime) };
    if (!isFree(request.start, request.end, others, was)) return { outcome: 'taken' };
    var sequence = String(Number(event.extendedProperties.private.sequence) + 1);
    var moved = Calendar.Events.patch({
      start: { dateTime: request.start },
      end: { dateTime: request.end },
      extendedProperties: { private: { sequence: sequence } }
    }, 'primary', request.id, { sendUpdates: 'none' });
    return { outcome: 'ok', booking: read(moved) };
  });
}

/** Answers the booking it cancelled, or null when there was nothing left to cancel. */
function cancel(request) {
  return locked(function () {
    var event = get(request.id);
    if (!event) return null;
    Calendar.Events.remove('primary', request.id, { sendUpdates: 'none' });
    return read(event);
  });
}

/** An event this site booked, or null. Other events on my calendar are never readable from the site. */
function get(id) {
  var event;
  try {
    event = Calendar.Events.get('primary', id);
  } catch (err) {
    if (/not found/i.test(String(err && err.message))) return null;
    throw err;
  }
  var props = event.extendedProperties && event.extendedProperties.private;
  return event.status !== 'cancelled' && props && props.site === SITE ? event : null;
}

/** Calls booked through the site that are not over. */
function upcoming() {
  var page = Calendar.Events.list('primary', {
    privateExtendedProperty: 'site=' + SITE,
    timeMin: new Date().toISOString(),
    singleEvents: true,
    maxResults: 2500
  });
  return (page.items || []).map(read);
}

/** `except` is the call's own current time, which must not block a move that overlaps it. */
function isFree(start, end, calls, except) {
  var overlaps = function (b) { return b.start < end && b.end > start; };
  var isOwn = function (b) { return except && b.start === except.start && b.end === except.end; };
  return !calls.some(overlaps) && !busy({ from: start, to: end }).some(function (b) { return overlaps(b) && !isOwn(b); });
}

function read(event) {
  var p = event.extendedProperties.private;
  return {
    id: event.id,
    start: iso(event.start.dateTime),
    end: iso(event.end.dateTime),
    name: p.name,
    email: p.email,
    notes: p.notes || '',
    timeZone: p.timeZone,
    meetingUrl: event.hangoutLink || '',
    sequence: Number(p.sequence),
    created: event.created
  };
}

function iso(time) {
  return new Date(time).toISOString();
}
