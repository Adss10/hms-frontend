import { CalendarClock, UserCog, Stethoscope, Users } from "lucide-react";
import StatCard from "../../components/ui/StatCard.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useDashboardData } from "../../hooks/useDashboardData.js";
import PatientTrendChart from "./PatientTrendChart.jsx";
import TodaysSchedule from "./TodaysSchedule.jsx";
import DepartmentOverview from "./DepartmentOverview.jsx";
import RecentPatients from "./RecentPatients.jsx";
import AppointmentStatusSummary from "./AppointmentStatusSummary.jsx";

export default function AdminDashboard() {
  const { session } = useAuth();
  const data = useDashboardData();

  if (data.error) {
    return (
      <div className="rounded-xl2 bg-surface-card p-6 text-sm text-accent-rose shadow-card">
        Couldn't load the dashboard. Confirm the backend is running at the configured API URL and that your
        session has permission to read patients, doctors, staff and appointments.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Hello, {session?.firstName ?? "there"} 👋</h1>
        <p className="text-sm text-ink-800/60">
          Here's what's happening at {session?.hospitalName ?? "your hospital"} today.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={CalendarClock}
          label="Appointments today"
          value={data.appointmentsToday}
          tone="brand"
          loading={data.loading}
        />
        <StatCard
          icon={Stethoscope}
          label="Doctors"
          value={data.doctorCount}
          tone="white"
          loading={data.loading}
        />
        <StatCard
          icon={UserCog}
          label="Active staff"
          value={data.activeStaffCount}
          tone="white"
          loading={data.loading}
        />
        <StatCard
          icon={Users}
          label="Total patients"
          value={data.patientCount}
          tone="white"
          loading={data.loading}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <PatientTrendChart
          patientTrend={data.patientTrend}
          appointmentTrend={data.appointmentTrend}
          loading={data.loading}
        />
        <TodaysSchedule appointments={data.todaySchedule} loading={data.loading} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <AppointmentStatusSummary appointments={data.todayAppointments} loading={data.loading} />
        <DepartmentOverview departments={data.doctorsByDept} loading={data.loading} />
        <RecentPatients patients={data.recentPatients} loading={data.loading} />
      </div>
    </div>
  );
}
