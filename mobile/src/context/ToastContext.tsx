import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { FONTS } from '../theme/tokens.ts'
import { useTheme } from './ThemeContext.tsx'

export type ToastKind = 'info' | 'success' | 'error'

interface ToastItem {
  id: number
  message: string
  kind: ToastKind
}

interface ToastContextValue {
  show: (message: string, kind?: ToastKind) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const { tokens } = useTheme()
  const [toast, setToast] = useState<ToastItem | null>(null)
  const counter = useRef(0)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  const show = useCallback((message: string, kind: ToastKind = 'info') => {
    const id = ++counter.current
    setToast({ id, message, kind })
    if (timerRef.current) clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr))
    }, 3600)
  }, [])

  const bg =
    toast?.kind === 'error'
      ? tokens.peachSurface
      : toast?.kind === 'success'
        ? tokens.pine
        : tokens.surface
  const border =
    toast?.kind === 'error'
      ? tokens.borderError
      : toast?.kind === 'success'
        ? tokens.pineBorder
        : tokens.borderCard
  const textColor =
    toast?.kind === 'error'
      ? tokens.peachInk
      : toast?.kind === 'success'
        ? tokens.mint
        : tokens.ink

  const value = useMemo(() => ({ show }), [show])

  return (
    <ToastContext.Provider value={value}>
      <View style={styles.root}>
        {children}
        {toast ? (
          <View pointerEvents="box-none" style={styles.overlay}>
            <Pressable
              accessibilityRole="alert"
              testID="toast-banner"
              onPress={() => setToast(null)}
              style={[styles.pill, { backgroundColor: bg, borderColor: border }]}
            >
              <Text style={[styles.text, { color: textColor }]}>{toast.message}</Text>
            </Pressable>
          </View>
        ) : null}
      </View>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside ToastProvider')
  return ctx
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  overlay: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 84,
    alignItems: 'center',
    zIndex: 100,
  },
  pill: {
    width: '100%',
    maxWidth: 400,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  text: {
    fontFamily: FONTS.semibold,
    fontSize: 13,
    lineHeight: 18,
  },
})
