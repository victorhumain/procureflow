/**
 * @file src/components/ui/index.tsx
 * Composants UI atomiques réutilisables.
 * Aucune logique métier — uniquement présentation + accessibilité.
 */

import React, { useEffect, useRef } from 'react'

// ── Button ─────────────────────────────────────────────────────────────────

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  size?:    'sm' | 'md'
  loading?: boolean
  icon?:    string // Material Symbol name
}

const BUTTON_VARIANTS: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:   'bg-act text-white hover:bg-blue-700 dark:bg-dk-act dark:hover:bg-blue-500',
  secondary: 'border border-act text-act hover:bg-blue-50 dark:border-dk-act dark:text-dk-act dark:hover:bg-blue-950',
  ghost:     'text-txt-muted hover:bg-slate-100 dark:hover:bg-dk-brd',
  danger:    'text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950',
}

const BUTTON_SIZES: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'px-3 py-1.5 text-[12px]',
  md: 'px-4 py-2 text-[13px]',
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon,
  children,
  className = '',
  disabled,
  ...rest
}: ButtonProps) {
  return (
    <button
      className={`inline-flex items-center gap-2 rounded font-semibold transition-colors disabled:opacity-50 disabled:cursor-not-allowed
        ${BUTTON_VARIANTS[variant]} ${BUTTON_SIZES[size]} ${className}`}
      disabled={disabled || loading}
      {...rest}
    >
      {loading
        ? <span className="mi animate-spin text-[16px]">progress_activity</span>
        : icon && <span className="mi text-[16px]">{icon}</span>}
      {children}
    </button>
  )
}

// ── Badge ──────────────────────────────────────────────────────────────────

interface BadgeProps {
  variant?: 'green' | 'blue' | 'gray' | 'red' | 'yellow'
  children: React.ReactNode
  icon?:    string
}

const BADGE_VARIANTS: Record<NonNullable<BadgeProps['variant']>, string> = {
  green:  'bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-400',
  blue:   'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-400',
  gray:   'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
  red:    'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-400',
  yellow: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-400',
}

export function Badge({ variant = 'gray', icon, children }: BadgeProps) {
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold uppercase ${BADGE_VARIANTS[variant]}`}>
      {icon && <span className="mi" style={{ fontSize: 12 }}>{icon}</span>}
      {children}
    </span>
  )
}

// ── Card ───────────────────────────────────────────────────────────────────

export function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-bg-card dark:bg-dk-card border border-brd dark:border-dk-brd rounded ${className}`}>
      {children}
    </div>
  )
}

// ── Input ──────────────────────────────────────────────────────────────────

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
}

export function Input({ label, error, className = '', ...rest }: InputProps) {
  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label className="text-[11px] font-medium uppercase tracking-wide text-txt-muted dark:text-dk-muted">
          {label}
        </label>
      )}
      <input
        className={`border rounded px-3 py-2 text-[13px]
          bg-bg-main dark:bg-dk-bg text-txt-body dark:text-dk-txt
          border-brd dark:border-dk-brd
          focus:outline-none focus:border-act dark:focus:border-dk-act focus:ring-1 focus:ring-act/30
          ${error ? 'border-red-500' : ''}
          ${className}`}
        {...rest}
      />
      {error && <p className="text-[11px] text-red-500">{error}</p>}
    </div>
  )
}

// ── Select ─────────────────────────────────────────────────────────────────

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
}

export function Select({ label, children, className = '', ...rest }: SelectProps) {
  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label className="text-[11px] font-medium uppercase tracking-wide text-txt-muted dark:text-dk-muted">
          {label}
        </label>
      )}
      <select
        className={`border rounded px-3 py-2 text-[13px]
          bg-bg-main dark:bg-dk-bg text-txt-body dark:text-dk-txt
          border-brd dark:border-dk-brd
          focus:outline-none focus:border-act dark:focus:border-dk-act
          ${className}`}
        {...rest}
      >
        {children}
      </select>
    </div>
  )
}

// ── Textarea ───────────────────────────────────────────────────────────────

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
}

export function Textarea({ label, className = '', ...rest }: TextareaProps) {
  return (
    <div className="flex flex-col gap-1">
      {label && (
        <label className="text-[11px] font-medium uppercase tracking-wide text-txt-muted dark:text-dk-muted">
          {label}
        </label>
      )}
      <textarea
        className={`border rounded px-3 py-2 text-[13px]
          bg-bg-main dark:bg-dk-bg text-txt-body dark:text-dk-txt
          border-brd dark:border-dk-brd
          focus:outline-none focus:border-act dark:focus:border-dk-act
          resize-none ${className}`}
        {...rest}
      />
    </div>
  )
}

// ── Modal ──────────────────────────────────────────────────────────────────

interface ModalProps {
  open:     boolean
  onClose:  () => void
  title:    string
  children: React.ReactNode
  footer?:  React.ReactNode
  width?:   string
}

export function Modal({ open, onClose, title, children, footer, width = 'w-[480px]' }: ModalProps) {
  const backdropRef = useRef<HTMLDivElement>(null)

  // Fermer sur Escape
  useEffect(() => {
    if (!open) return
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      ref={backdropRef}
      className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[100] flex items-center justify-center"
      onClick={e => { if (e.target === backdropRef.current) onClose() }}
    >
      <div className={`bg-bg-card dark:bg-dk-card border border-brd dark:border-dk-brd rounded shadow-xl ${width} max-h-[85vh] flex flex-col`}>
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-brd dark:border-dk-brd flex-shrink-0">
          <h3 className="text-[15px] font-semibold text-txt-main dark:text-dk-act">{title}</h3>
          <button onClick={onClose} className="text-txt-muted hover:text-txt-body dark:text-dk-muted dark:hover:text-dk-txt transition-colors">
            <span className="mi">close</span>
          </button>
        </div>
        {/* Body */}
        <div className="px-6 py-5 overflow-y-auto flex-1">{children}</div>
        {/* Footer */}
        {footer && (
          <div className="flex justify-end gap-3 px-6 py-4 border-t border-brd dark:border-dk-brd flex-shrink-0">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}

// ── Toast ──────────────────────────────────────────────────────────────────

interface ToastProps {
  message:  string
  type?:    'success' | 'error' | 'info'
  visible:  boolean
}

const TOAST_ICONS: Record<NonNullable<ToastProps['type']>, string> = {
  success: 'check_circle',
  error:   'error',
  info:    'info',
}

const TOAST_COLORS: Record<NonNullable<ToastProps['type']>, string> = {
  success: 'text-green-400',
  error:   'text-red-400',
  info:    'text-blue-400',
}

export function Toast({ message, type = 'success', visible }: ToastProps) {
  return (
    <div
      className={`fixed bottom-6 right-6 z-[200] flex items-center gap-3
        bg-slate-800 text-white px-4 py-3 rounded shadow-lg text-[13px] max-w-sm
        transition-all duration-300 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4 pointer-events-none'}`}
    >
      <span className={`mi ${TOAST_COLORS[type]}`}>{TOAST_ICONS[type]}</span>
      <span>{message}</span>
    </div>
  )
}

// ── useToast hook ──────────────────────────────────────────────────────────

export function useToast() {
  const [state, setState] = React.useState<{ message: string; type: ToastProps['type']; visible: boolean }>({
    message: '', type: 'success', visible: false,
  })
  const timerRef = React.useRef<ReturnType<typeof setTimeout>>()

  const show = React.useCallback((message: string, type: ToastProps['type'] = 'success') => {
    clearTimeout(timerRef.current)
    setState({ message, type, visible: true })
    timerRef.current = setTimeout(() => setState(s => ({ ...s, visible: false })), 3200)
  }, [])

  return { toast: state, show }
}

// ── Spinner ────────────────────────────────────────────────────────────────

export function Spinner({ className = '' }: { className?: string }) {
  return <span className={`mi animate-spin text-act dark:text-dk-act ${className}`}>progress_activity</span>
}

// ── EmptyState ─────────────────────────────────────────────────────────────

export function EmptyState({ icon, message, action }: { icon: string; message: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3 text-txt-muted dark:text-dk-muted">
      <span className="mi" style={{ fontSize: 48, opacity: 0.3 }}>{icon}</span>
      <p className="text-[14px]">{message}</p>
      {action}
    </div>
  )
}
