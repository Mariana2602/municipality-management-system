import { getCitizenDashboardData } from "@/app/lib/analytics/citizenAnalytics"
import { Card, CardHeader, CardTitle } from "@/app/components/ui"
import { DashboardClient } from "./DashboardClient"

export const dynamic = "force-dynamic"
export const revalidate = 0

export default async function DashboardPage() {
  const data = await getCitizenDashboardData().catch(() => null)

  if (!data) {
    return (
      <div className="flex-1 overflow-y-auto p-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl">Dashboard</CardTitle>
            <p className="text-sm text-red-500">Error cargando datos. Intenta nuevamente.</p>
          </CardHeader>
        </Card>
      </div>
    )
  }

  return <DashboardClient data={data} />
}