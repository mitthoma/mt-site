"use client";

import { useState } from 'react';
import { AnimatedBorderButton } from './AnimatedBorder';
import styles from '../home.module.css';

type Status = 'idle' | 'sending' | 'sent' | 'failed';

export default function ContactSection() {
  const [formData, setFormData] = useState({ name: '', email: '', message: '' });
  const [status, setStatus] = useState<Status>('idle');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus('sending');

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (response.ok) {
        setStatus('sent');
        setFormData({ name: '', email: '', message: '' });
      } else {
        setStatus('failed');
      }
    } catch (error) {
      console.error('Error submitting form:', error);
      setStatus('failed');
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
              <input id="contact-name" type="text" name="name" autoComplete="name" value={formData.name} onChange={handleChange} required className="mc-field" />
            </div>
            <div>
              <label htmlFor="contact-email" className={styles.label}>Email</label>
              <input id="contact-email" type="email" name="email" autoComplete="email" value={formData.email} onChange={handleChange} required className="mc-field" />
            </div>
            <div>
              <label htmlFor="contact-message" className={styles.label}>Message</label>
              <textarea id="contact-message" name="message" value={formData.message} onChange={handleChange} required rows={6} className="mc-field" style={{ resize: 'vertical' }} />
            </div>
            <AnimatedBorderButton type="submit" disabled={status === 'sending'} variant="solid" className="mc-lg" style={{ width: '100%', justifyContent: 'center' }}>
              {status === 'sending' ? 'Sending…' : 'Send message'}
            </AnimatedBorderButton>
          </form>

          <p className={`${styles.status} ${status === 'failed' ? styles.statusError : ''}`} role="status">
            {status === 'sent' ? 'Message sent. I\'ll be in touch.' : null}
            {status === 'failed' ? 'That did not send. Please try again.' : null}
          </p>
        </div>
      </div>
    </section>
  );
}
