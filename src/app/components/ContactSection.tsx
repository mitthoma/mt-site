"use client";

import { useEffect, useRef, useState } from 'react';
import { AnimatedBorderButton } from './AnimatedBorder';
import styles from '../home.module.css';

type Status = 'idle' | 'sending' | 'sent' | 'failed';

// Kept in step with src/app/api/contact/route.ts.
const MAX = { name: 100, email: 254, message: 5000 } as const;
const MIN_ELAPSED_MS = 3000;
const GENERIC_ERROR = 'That did not send. Please try again.';

export default function ContactSection() {
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState(GENERIC_ERROR);
  // When the form appeared, and a field people never see. Both are bot checks.
  const openedAt = useRef(0);
  const trapRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    openedAt.current = Date.now();
  }, []);

  const fail = (text: string) => {
    setError(text);
    setStatus('failed');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const elapsed = Date.now() - openedAt.current;
    if (elapsed < MIN_ELAPSED_MS) {
      fail('That was quick. Give it a couple of seconds and send again.');
      return;
    }

    setStatus('sending');

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, elapsed, contact_ref: trapRef.current?.value ?? '' }),
      });

      if (response.ok) {
        setStatus('sent');
        setFormData({ name: '', email: '', message: '' });
        return;
      }

      // 429 (too many sends) and 400 (bad input) carry a message meant for people.
      let text = GENERIC_ERROR;
      if (response.status === 429 || response.status === 400) {
        const data = (await response.json().catch(() => null)) as { error?: unknown } | null;
        if (typeof data?.error === 'string') text = data.error;
      }
      fail(text);
    } catch (err) {
      console.error('Error submitting form:', err);
      fail(GENERIC_ERROR);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  return (
    <section id="contact" className={styles.section} aria-labelledby="contact-title">
      <div className={styles.inner}>
        <div className={`${styles.contact} ${styles.reveal}`}>
          <p className={styles.kicker}><span aria-hidden="true">#</span>contact</p>
          <h2 id="contact-title" className={styles.title}>Get in touch</h2>
          <p className={styles.lede}>Have a project in mind or want to collaborate? Send me a message.</p>

          <form onSubmit={handleSubmit} className={styles.form}>
            <div>
              <label htmlFor="contact-name" className={styles.label}>Name</label>
              <input id="contact-name" type="text" name="name" autoComplete="name" value={formData.name} onChange={handleChange} required maxLength={MAX.name} className="mc-field" />
            </div>
            <div>
              <label htmlFor="contact-email" className={styles.label}>Email</label>
              <input id="contact-email" type="email" name="email" autoComplete="email" value={formData.email} onChange={handleChange} required maxLength={MAX.email} className="mc-field" />
            </div>
            <div>
              <label htmlFor="contact-message" className={styles.label}>Message</label>
              <textarea id="contact-message" name="message" value={formData.message} onChange={handleChange} required maxLength={MAX.message} rows={6} className="mc-field" style={{ resize: 'vertical' }} />
            </div>
            {/* Honeypot: off-screen and out of the tab order. People leave it empty; form-filling bots don't. */}
            <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
              <label htmlFor="contact-ref">Leave this empty</label>
              <input id="contact-ref" ref={trapRef} type="text" name="contact_ref" tabIndex={-1} autoComplete="off" defaultValue="" />
            </div>
            <AnimatedBorderButton type="submit" disabled={status === 'sending'} variant="solid" className="mc-lg" style={{ width: '100%', justifyContent: 'center' }}>
              {status === 'sending' ? 'Sending…' : 'Send message'}
            </AnimatedBorderButton>
          </form>

          <p className={`${styles.status} ${status === 'failed' ? styles.statusError : ''}`} role="status">
            {status === 'sent' ? 'Message sent. I\'ll be in touch.' : null}
            {status === 'failed' ? error : null}
          </p>
        </div>
      </div>
    </section>
  );
}
