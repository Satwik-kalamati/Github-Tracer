import { create } from 'zustand'

const readStoredValue = (key, fallback) => {
  const stored = localStorage.getItem(key)
  return stored === null ? fallback : stored
}
const initialTheme = ['light', 'dark'].includes(readStoredValue('campus-theme', 'dark')) ? readStoredValue('campus-theme', 'dark') : 'dark'
if (typeof document !== 'undefined') {
  document.documentElement.setAttribute('data-theme', initialTheme)
  if (initialTheme === 'dark') {
    document.documentElement.classList.add('dark')
  } else {
    document.documentElement.classList.remove('dark')
  }
}
const readTheme = () => initialTheme
const readBoolean = (key) => readStoredValue(key, 'false') === 'true'

export const useUiStore = create((set) => ({
  theme: readTheme(),
  sidebarCollapsed: readBoolean('campus-sidebar-collapsed'),
  highContrast: readBoolean('campus-high-contrast'),
  largeText: readBoolean('campus-large-text'),
  density: readStoredValue('campus-density', 'comfortable') === 'compact' ? 'compact' : 'comfortable',
  toggleSidebar: () => set((state) => {
    const sidebarCollapsed = !state.sidebarCollapsed
    localStorage.setItem('campus-sidebar-collapsed', String(sidebarCollapsed))
    return { sidebarCollapsed }
  }),
  toggleHighContrast: () => set((state) => {
    const highContrast = !state.highContrast
    localStorage.setItem('campus-high-contrast', String(highContrast))
    return { highContrast }
  }),
  toggleLargeText: () => set((state) => {
    const largeText = !state.largeText
    localStorage.setItem('campus-large-text', String(largeText))
    return { largeText }
  }),
  setDensity: (density) => {
    localStorage.setItem('campus-density', density)
    set({ density })
  },
  toggleTheme: () => set((state) => {
    const theme = state.theme === 'light' ? 'dark' : 'light'
    localStorage.setItem('campus-theme', theme)
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', theme)
      if (theme === 'dark') {
        document.documentElement.classList.add('dark')
      } else {
        document.documentElement.classList.remove('dark')
      }
    }
    return { theme }
  }),
}))
