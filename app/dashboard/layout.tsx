'use client'
import { useState } from 'react'
import Header from '../components/dashboard/Header'
import Sidebar from '../components/dashboard/Sidebar'
import { usePresenceHeartbeat } from '@/app/hooks/usePresenceHeartbeat'
import "leaflet/dist/leaflet.css"

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [currentPage, setCurrentPage] = useState('Dashboard');
  usePresenceHeartbeat();

  return (
    <div className='min-h-screen bg-white dark:bg-slate-950'>
      <div className='flex h-screen'>
        <Sidebar 
          collapsed={true} 
          currentPage={currentPage}
          onPageChange={setCurrentPage} 
        />
        <div className='flex-1 flex min-w-0 flex-col overflow-hidden'>
          <Header />
          <main className='flex-1 overflow-y-auto p-6'>
            {children}
          </main>
        </div>
      </div>
    </div>
  )
}