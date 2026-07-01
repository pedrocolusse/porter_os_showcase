import { Sidebar } from "@/components/layout/Sidebar"
import { Header } from "@/components/layout/Header"
import { SidebarProvider } from "@/components/layout/SidebarContext"
import { ProfileCompletePopup } from "@/components/layout/ProfileCompletePopup"

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <SidebarProvider>
      <div className="flex min-h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex flex-col">
          <Header />
          {children}
        </div>
      </div>
      <ProfileCompletePopup />
    </SidebarProvider>
  )
}
