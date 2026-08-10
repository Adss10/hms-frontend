import { useEffect, useState } from "react";
import dayjs from "dayjs";
import { getPatientCount, listPatients, listRecentPatients } from "../lib/api/patients";
import { getDoctorCount, listAllDoctorsForBreakdown } from "../lib/api/doctors";
import { getStaffCount } from "../lib/api/staff";
import { listAppointmentsForDate, listAppointmentsInRange } from "../lib/api/appointments";

const TODAY = dayjs().format("YYYY-MM-DD");
const TREND_MONTHS = 6;

function monthBuckets() {
  return Array.from({ length: TREND_MONTHS }, (_, i) =>
    dayjs()
      .subtract(TREND_MONTHS - 1 - i, "month")
      .startOf("month")
  );
}

function bucketByMonth(items, dateField) {
  const buckets = monthBuckets();
  const counts = buckets.map((m) => ({ key: m.format("YYYY-MM"), label: m.format("MMM"), count: 0 }));
  const indexByKey = Object.fromEntries(counts.map((c, i) => [c.key, i]));

  for (const item of items) {
    const raw = item[dateField];
    if (!raw) continue;
    const key = dayjs(raw).format("YYYY-MM");
    if (key in indexByKey) counts[indexByKey[key]].count += 1;
  }
  return counts;
}

function departmentBreakdown(rows) {
  const map = new Map();
  for (const row of rows) {
    const dept = row.departmentName || "Unassigned";
    map.set(dept, (map.get(dept) || 0) + 1);
  }
  return [...map.entries()]
    .map(([department, count]) => ({ department, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);
}

export function useDashboardData() {
  const [state, setState] = useState({
    loading: true,
    error: null,
    patientCount: 0,
    doctorCount: 0,
    activeStaffCount: 0,
    appointmentsToday: 0,
    todaySchedule: [],
    todayAppointments: [],
    patientTrend: [],
    appointmentTrend: [],
    doctorsByDept: [],
    recentPatients: [],
  });

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const rangeStart = dayjs().subtract(TREND_MONTHS - 1, "month").startOf("month").format("YYYY-MM-DD");

        const [
          patientCount,
          doctorCount,
          activeStaffCount,
          todayPage,
          allPatientsForTrend,
          appointmentsForTrend,
          doctorRows,
          recentPatients,
        ] = await Promise.all([
          getPatientCount(),
          getDoctorCount(),
          getStaffCount(true),
          listAppointmentsForDate(TODAY, 200),
          listPatients({ page: 0, size: 500, sortBy: "createdAt", sortDir: "desc" }),
          listAppointmentsInRange(rangeStart, TODAY, 1000),
          listAllDoctorsForBreakdown(),
          listRecentPatients(5),
        ]);

        if (cancelled) return;

        const todayAppointments = todayPage.content ?? [];

        setState({
          loading: false,
          error: null,
          patientCount,
          doctorCount,
          activeStaffCount,
          appointmentsToday: todayPage.totalElements ?? todayAppointments.length,
          todaySchedule: todayAppointments.slice(0, 8),
          todayAppointments,
          patientTrend: bucketByMonth(allPatientsForTrend.content ?? [], "createdAt"),
          appointmentTrend: bucketByMonth(appointmentsForTrend, "appointmentDate"),
          doctorsByDept: departmentBreakdown(doctorRows),
          recentPatients: recentPatients.content ?? [],
        });
      } catch (err) {
        if (!cancelled) {
          setState((prev) => ({ ...prev, loading: false, error: err }));
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
