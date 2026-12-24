import type { SVGProps } from 'react'

type IconProps = SVGProps<SVGSVGElement>

export function ArrowRightIcon({ className = 'size-[17px]', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 17 17" fill="none" aria-hidden="true" className={className} {...props}>
      <path
        d="M3.54167 8.5H12.75M9.20833 12.0417L12.75 8.5L9.20833 4.95833"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function CheckIcon({ className = 'size-[13px]', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 13 13" fill="none" aria-hidden="true" className={className} {...props}>
      <path
        d="M2.70833 6.5L4.875 8.66667L10.2917 3.25"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function ShieldVerifyIcon({ className = 'size-[17px]', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 17 17" fill="none" aria-hidden="true" className={className} {...props}>
      <path
        d="M5.66667 8.5L7.79167 10.625L11.3333 6.375M8.5 2.125L14.1667 4.25V8.5C14.1667 12.0417 8.5 14.875 8.5 14.875C8.5 14.875 2.83333 12.0417 2.83333 8.5V4.25L8.5 2.125Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function BankIcon({ className = 'size-[22px]', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 22 22" fill="none" aria-hidden="true" className={className} {...props}>
      <path
        d="M4.58333 10.0833V15.5833M9.16667 10.0833V15.5833M12.8333 10.0833V15.5833M17.4167 10.0833V15.5833M2.75 18.3333H19.25M2.75 8.25H19.25L11 3.66667L2.75 8.25Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function SendDiagonalIcon({ className = 'size-[22px]', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 22 22" fill="none" aria-hidden="true" className={className} {...props}>
      <path
        d="M3.66667 16.5L18.3333 5.5M18.3333 13.75V5.5H10.0833"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function SplitBranchIcon({ className = 'size-[22px]', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 22 22" fill="none" aria-hidden="true" className={className} {...props}>
      <path
        d="M11 2.75V11M11 11L6.41667 15.5833V19.25M11 11L15.5833 15.5833V19.25"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function SafeShieldIcon({ className = 'size-[22px]', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 22 22" fill="none" aria-hidden="true" className={className} {...props}>
      <path
        d="M7.33333 11L10.0833 13.75L14.6667 8.25M11 2.75L18.3333 5.5V11C18.3333 15.5833 11 19.25 11 19.25C11 19.25 3.66667 15.5833 3.66667 11V5.5L11 2.75Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function ChartLineIcon({ className = 'size-[22px]', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 22 22" fill="none" aria-hidden="true" className={className} {...props}>
      <path
        d="M3.66667 3.66667V18.3333H18.3333M7.33333 13.75L11 10.0833L13.75 11.9167L18.3333 6.41667"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function KeyIcon({ className = 'size-[20px]', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className={className} {...props}>
      <path
        d="M12.5 11.6667C13.3241 11.6667 14.1297 11.4223 14.8149 10.9645C15.5001 10.5066 16.0341 9.85587 16.3495 9.09451C16.6649 8.33316 16.7474 7.49538 16.5866 6.68712C16.4258 5.87887 16.029 5.13644 15.4463 4.55372C14.8636 3.971 14.1211 3.57417 13.3129 3.41339C12.5046 3.25262 11.6668 3.33514 10.9055 3.6505C10.1441 3.96587 9.49338 4.49992 9.03554 5.18512C8.5777 5.87033 8.33333 6.67591 8.33333 7.5C8.33333 8.16667 8.5 8.83333 8.75 9.41667L2.5 15.8333V17.5H5L6.66667 15.8333V14.1667H8.33333L11.1667 11.3333C11.5833 11.5833 12 11.6667 12.5 11.6667Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function SlidersIcon({ className = 'size-[20px]', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className={className} {...props}>
      <path
        d="M4.16667 3.33333V6.66667M4.16667 10V16.6667M10 3.33333V10.8333M10 14.1667V16.6667M15.8333 3.33333V5M15.8333 8.33333V16.6667M1.66667 6.66667H6.66667M7.5 10.8333H12.5M13.3333 5H18.3333"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function AuditLogIcon({ className = 'size-[20px]', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className={className} {...props}>
      <path
        d="M6.66667 6.66667H13.3333M6.66667 10H13.3333M6.66667 13.3333H10.8333M3.33333 3.33333H16.6667V16.6667H3.33333V3.33333Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function SignalIcon({ className = 'size-[16px]', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className={className} {...props}>
      <path
        d="M2 10.6667H3.33333M4.66667 10.6667V8.66667M7.33333 10.6667V6.66667M10 10.6667V4.66667M12 8H14"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function BellIcon({ className = 'size-[20px]', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" aria-hidden="true" className={className} {...props}>
      <path
        d="M8.33333 16.6667H11.6667M5.83333 8.33333V5.83333C5.83333 4.72826 6.27232 3.66846 7.05372 2.88706C7.83512 2.10565 8.89493 1.66667 10 1.66667C11.1051 1.66667 12.1649 2.10565 12.9463 2.88706C13.7277 3.66846 14.1667 4.72826 14.1667 5.83333V8.33333V10.8333L15.8333 14.1667H4.16667L5.83333 10.8333V8.33333Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function EyeIcon({ className = 'size-[15px]', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 15 15" fill="none" aria-hidden="true" className={className} {...props}>
      <path
        d="M1.25 7.5C1.25 7.5 3.75 3.75 7.5 3.75C11.25 3.75 13.75 7.5 13.75 7.5C13.75 7.5 11.25 11.25 7.5 11.25C3.75 11.25 1.25 7.5 1.25 7.5ZM7.5 6.25C7.16848 6.25 6.85054 6.3817 6.61612 6.61612C6.3817 6.85054 6.25 7.16848 6.25 7.5C6.25 7.83152 6.3817 8.14946 6.61612 8.38388C6.85054 8.6183 7.16848 8.75 7.5 8.75C7.83152 8.75 8.14946 8.6183 8.38388 8.38388C8.6183 8.14946 8.75 7.83152 8.75 7.5C8.75 7.16848 8.6183 6.85054 8.38388 6.61612C8.14946 6.3817 7.83152 6.25 7.5 6.25Z"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function ArrowUpRightShortIcon({ className = 'size-[13px]', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 13 13" fill="none" aria-hidden="true" className={className} {...props}>
      <path
        d="M2.70833 9.20833L10.2917 3.79167M10.2917 8.66667V3.79167H5.41667"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function ArrowDownLeftShortIcon({ className = 'size-[13px]', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 13 13" fill="none" aria-hidden="true" className={className} {...props}>
      <path
        d="M10.2917 3.79167L2.70833 9.20833M2.70833 4.875V9.20833H7.04167"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function MenuIcon({ className = 'size-[24px]', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} {...props}>
      <path
        d="M3 6H21M3 12H21M3 18H21"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  )
}

export function CloseIcon({ className = 'size-[24px]', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className} {...props}>
      <path
        d="M6 6L18 18M18 6L6 18"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  )
}
