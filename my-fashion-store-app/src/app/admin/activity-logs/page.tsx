"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type ActivityLog = {
  id: string;
  actor_email: string | null;
  action: string;
  table_name: string;
  record_id: string | null;
  details: Record<string, unknown>;
  created_at: string;
};

export default function ActivityLogsPage() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadLogs() {
      const supabase = createClient();

      const { data, error } = await supabase
        .from("activity_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(200);

      if (error) {
        setError(error.message);
      } else {
        setLogs((data || []) as ActivityLog[]);
      }

      setLoading(false);
    }

    loadLogs();
  }, []);

  return (
    <main className="min-h-screen bg-[#f8f1e8] p-4 md:p-8 text-black">
      <div className="mx-auto max-w-7xl space-y-6">

        <div>
          <h1 className="text-3xl font-normal text-black">
            Activity Logs
          </h1>

          <p className="mt-2 text-base font-normal text-black">
            Admin activity history and system records
          </p>
        </div>

        <div className="rounded-xl border border-[#cdb69e] bg-white p-5 shadow-md">

          <div className="flex items-center justify-between gap-3 border-b border-[#e4d4c3] pb-4">
            <h2 className="text-xl font-normal text-black">
              Recent Activities
            </h2>

            <span className="rounded-lg bg-[#f0dfcc] px-4 py-2 text-sm font-normal text-black">
              Total: {logs.length}
            </span>
          </div>

          {loading ? (
            <p className="py-10 text-center text-lg font-normal text-black">
              Loading activities...
            </p>
          ) : error ? (
            <p className="py-10 text-center font-normal text-black">
              {error}
            </p>
          ) : logs.length === 0 ? (
            <p className="py-10 text-center text-base font-normal text-black">
              No activity records found yet.
            </p>
          ) : (
            <div className="mt-5 overflow-x-auto">
              <table className="w-full min-w-[900px] border-collapse text-left text-sm text-black">
                <thead>
                  <tr className="bg-[#ead9c5] text-black">
                    <th className="border border-[#d8c5b0] p-4 font-normal">
                      Admin
                    </th>

                    <th className="border border-[#d8c5b0] p-4 font-normal">
                      Action
                    </th>

                    <th className="border border-[#d8c5b0] p-4 font-normal">
                      Section
                    </th>

                    <th className="border border-[#d8c5b0] p-4 font-normal">
                      Record ID
                    </th>

                    <th className="border border-[#d8c5b0] p-4 font-normal">
                      Date & Time
                    </th>

                    <th className="border border-[#d8c5b0] p-4 font-normal">
                      Details
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {logs.map((log, index) => (
                    <tr
                      key={log.id}
                      className={
                        index % 2 === 0
                          ? "bg-white text-black"
                          : "bg-[#f5eadd] text-black"
                      }
                    >
                      <td className="border border-[#d8c5b0] p-4 font-normal text-black">
                        {log.actor_email || "Unknown"}
                      </td>

                      <td className="border border-[#d8c5b0] p-4 font-normal text-black">
                        {log.action}
                      </td>

                      <td className="border border-[#d8c5b0] p-4 font-normal text-black">
                        {log.table_name}
                      </td>

                      <td className="border border-[#d8c5b0] p-4 font-normal text-black">
                        <span className="break-all">
                          {log.record_id || "—"}
                        </span>
                      </td>

                      <td className="border border-[#d8c5b0] p-4 whitespace-nowrap font-normal text-black">
                        {new Date(log.created_at).toLocaleString()}
                      </td>

                      <td className="border border-[#d8c5b0] p-4 text-black">
                        <details>
                          <summary className="cursor-pointer font-normal text-black underline">
                            View Details
                          </summary>

                          <pre className="mt-3 max-w-sm overflow-x-auto whitespace-pre-wrap break-words rounded-lg border border-[#cdb69e] bg-[#fffaf4] p-3 text-xs font-normal leading-6 text-black">
                            {JSON.stringify(log.details, null, 2)}
                          </pre>
                        </details>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}