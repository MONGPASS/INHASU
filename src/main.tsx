import { StrictMode } from 'react'

// Fix for ReactQuill in Vite (global is not defined)
if (typeof window !== 'undefined') {
  (window as any).global = window;
}

import { createRoot } from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import { PageError } from './components/common/PageError'
import './i18n';
import { UserProvider } from './contexts/UserContext'

import { HelmetProvider } from 'react-helmet-async'

import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { isPublicContentQuery, subscribeContentSaved } from './lib/publicContent'
import { initAppInstall } from './lib/appInstall'
import { clearPrepared, readBoot } from './lib/preparedData'
import { fillFromSeed } from './lib/pageQueries'
import { firstPage, initPagePreload } from './lib/pagePreload'

// 홈 화면에 추가(앱 설치) 신호는 화면보다 먼저 올 수 있어 가장 먼저 듣는다.
initAppInstall()
// 첫 문서가 함께 담아 온 자료를 화면이 부르기 전에 읽어 둔다.
readBoot()
initPagePreload()




const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes (Data stays fresh)
      gcTime: 1000 * 60 * 30,   // 30 minutes (Keep in cache)
      retry: 1,
      refetchOnWindowFocus: false, // Don't refetch on window focus for better UX
    },
  },
})

subscribeContentSaved(() => {
  clearPrepared();
  void queryClient.invalidateQueries({ predicate: query => isPublicContentQuery(query.queryKey) });
});

import { ToastProvider } from './components/ui/Toast'

// A data router allows editors to protect both normal navigation and browser Back.
// The existing App route tree and provider order remain the same.
const router = createBrowserRouter([{
  path: '*',
  element: <UserProvider><ToastProvider><App /></ToastProvider></UserProvider>,
  errorElement: <PageError />,
}]);

const start = () => createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <HelmetProvider>
        <RouterProvider router={router} />
      </HelmetProvider>
    </QueryClientProvider>
  </StrictMode>,
)
void Promise.all([firstPage(location.pathname), fillFromSeed(queryClient, location.pathname)]).catch(() => {}).then(start)
;(window as unknown as { __mwTest?: string }).__mwTest = 't3';
