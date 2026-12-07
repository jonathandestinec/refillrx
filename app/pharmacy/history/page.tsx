import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";

import AccountNavigation from "@/app/components/account-navigation";
import { formatDate } from "@/lib/date-format";
import { createClient } from "@/lib/supabase/server";

export const instant = false;

export default async function PharmacyHistoryPage() {
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const pharmacistId = data?.claims?.sub;
  if (!pharmacistId) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", pharmacistId).maybeSingle();
  if (profile?.role !== "pharmacist") redirect("/dashboard");

  const [{ data: orders }, { data: openOrders }, { data: unreadNotificationRows }] = await Promise.all([
    supabase
      .from("refill_orders")
      .select("id, patient_id, medicine_id, status, requested_at, completed_at, updated_at, private_price_amount")
      .in("status", ["completed", "cancelled"])
      .order("updated_at", { ascending: false })
      .limit(40),
    supabase.from("refill_orders").select("id").in("status", ["requested", "reviewing", "ready"]),
    supabase.from("notifications").select("id").eq("patient_id", pharmacistId).is("read_at", null),
  ]);
  const past = orders ?? [];
  const openIds = (openOrders ?? []).map((order) => order.id);
  const patientIds = [...new Set(past.map((order) => order.patient_id))];
  const medicineIds = [...new Set(past.map((order) => order.medicine_id))];
  const [{ data: patients }, { data: medicines }, { data: unreadRows }] = await Promise.all([
    patientIds.length ? supabase.from("profiles").select("id, full_name").in("id", patientIds) : Promise.resolve({ data: [] }),
    medicineIds.length ? supabase.from("medicines").select("id, name, strength").in("id", medicineIds) : Promise.resolve({ data: [] }),
    openIds.length
      ? supabase.from("refill_order_messages").select("id").in("order_id", openIds).neq("sender_id", pharmacistId).is("read_at", null)
      : Promise.resolve({ data: [] }),
  ]);
  const patientById = new Map((patients ?? []).map((patient) => [patient.id, patient]));
  const medicineById = new Map((medicines ?? []).map((medicine) => [medicine.id, medicine]));

  return (
    <div className="account account--paper app">
      <a className="skip-link" href="#account-main">Skip to main content</a>
      <AccountNavigation role="pharmacist" userId={pharmacistId} unreadMessages={unreadRows?.length ?? 0} unreadNotifications={unreadNotificationRows?.length ?? 0} />
      <main className="app-main app-main--narrow" id="account-main" tabIndex={-1}>
        <section className="app-card" aria-labelledby="past-title">
          <h1 id="past-title">Past requests</h1>
          <p className="app-lede">The last 40 requests that were collected or cancelled.</p>
          {past.length ? (
            <ul className="app-hist">
              {past.map((order) => {
                const medicine = medicineById.get(order.medicine_id);
                const collected = order.status === "completed";
                return (
                  <li key={order.id}>
                    <span>
                      <b>{patientById.get(order.patient_id)?.full_name ?? "Patient"}</b>
                      <span className="app-hist__d">
                        {medicine ? `${medicine.name}${medicine.strength ? ` ${medicine.strength}` : ""}` : "Medicine unavailable"}
                        {" · "}
                        {collected ? `Collected ${formatDate(order.completed_at ?? order.updated_at)}` : `Cancelled ${formatDate(order.updated_at)}`}
                        {collected && order.private_price_amount != null ? ` · ₦${order.private_price_amount.toLocaleString()}` : ""}
                      </span>
                    </span>
                    <span className={`app-pill${collected ? " app-pill--pink" : ""}`}>{collected ? "Collected" : "Cancelled"}</span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="app-empty">Nothing here yet. Requests appear here once they are collected or cancelled.</p>
          )}
          <Link className="app-sec" href="/pharmacy">Back to open requests</Link>
        </section>
      </main>
    </div>
  );
}
