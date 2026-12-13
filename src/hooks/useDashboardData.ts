import { useEffect, useState } from "react";
import { retrieveTradeRecords } from "../api/client";
import type { DashboardRecord } from "../utils/filterDashboardData";


export function useDashboardData() {
  const [allRecord, setAllRecord] = useState<DashboardRecord[]>([]);
  const [dataloading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const trades = await retrieveTradeRecords();

        if (active) {
          setAllRecord(trades);
          setDataError(null);
        }
      } catch (error) {
        console.error("Trade records loading error:", error);

        if (active) {
          setDataError("Unable to load Dashboard Json");
        }
      } finally {
        if (active) {
          setDataLoading(false);
        }
      }
    };

    load();

    return () => {
      active = false;
    };
  }, []);

  return { allRecord, dataloading, dataError };
}
