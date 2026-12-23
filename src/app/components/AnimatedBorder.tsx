"use client";
import { useState, ReactNode } from 'react';
import Link from 'next/link';
import Decode from './Decode';

/**
 * One look for every button and link-button on the site: square, hairline
 * border, corner ticks that close in on hover, a status LED, an amber
 * underline sweep, and a label that decrypts on hover or keyboard focus.
 * Styles live in globals.css under `.mc-*`.
 *
 * `variant`: 'ghost' (default, outlined) · 'solid' (white fill, for the one
 * primary action in a view) · 'quiet' (no border — text + LED only).
 */
interface Props {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  style?: React.CSSProperties;
  className?: string;
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
  /** Internal links open in the same tab. Defaults to true for backwards compatibility. */
  external?: boolean;
  /** small mark shown before the label, e.g. a play state */
  index?: string;
  variant?: 'ghost' | 'solid' | 'quiet';
  /** marks the current page / active state */
  active?: boolean;
  'aria-label'?: string;
}

function Inner({ children, index, hovered }: { children: ReactNode; index?: string; hovered: boolean }) {
  return (
    <>
      <i className="mc-led" aria-hidden="true" />
      {index ? <span className="mc-idx" aria-hidden="true">{index}</span> : null}
      <span className="mc-label">
        {typeof children === 'string' ? <Decode text={children} active={hovered} /> : children}
      </span>
      <span className="mc-ticks" aria-hidden="true"><i /></span>
    </>
  );
}

function cls(variant: Props['variant'], active: boolean | undefined, className?: string) {
  return ['mc-ctl', `mc-${variant ?? 'ghost'}`, active ? 'is-active' : '', className ?? ''].filter(Boolean).join(' ');
}

function useHover(disabled?: boolean) {
  const [hovered, setHovered] = useState(false);
  const on = () => !disabled && setHovered(true);
  const off = () => setHovered(false);
  return { hovered, handlers: { onMouseEnter: on, onMouseLeave: off, onFocus: on, onBlur: off } };
}

export function AnimatedBorderLink({ children, href = '#', onClick, style, className, external = true, index, variant, active, ...rest }: Props) {
  const { hovered, handlers } = useHover();
  const common = {
    className: cls(variant, active, className),
    style,
    onClick,
    ...handlers,
    'aria-current': active ? ('page' as const) : undefined,
    'aria-label': rest['aria-label'],
  };
  const inner = <Inner index={index} hovered={hovered}>{children}</Inner>;
  if (external) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" {...common}>
        {inner}
      </a>
    );
  }
  return (
    <Link href={href} {...common}>
      {inner}
    </Link>
  );
}

export function AnimatedBorderButton({ children, onClick, style, className, type = 'button', disabled, index, variant, active, ...rest }: Props) {
  const { hovered, handlers } = useHover(disabled);
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={rest['aria-label']}
      {...handlers}
      className={cls(variant, active, className)}
      style={style}
    >
      <Inner index={index} hovered={hovered}>{children}</Inner>
    </button>
  );
}
