import { supabase } from "@/lib/supabase";
import { useEffect, useRef } from "react";

const POLL_INTERVAL_MS = 10000;
let nextChannelId = 0;

/**
 * Runs a callback whenever any driver checks in or out.
 * Polls as well, because the realtime websocket can drop on mobile connections.
 */
export const useCheckInUpdates = (onUpdate: () => void, enabled = true) => {
  const onUpdateRef = useRef(onUpdate);

  useEffect(() => {
    onUpdateRef.current = onUpdate;
  }, [onUpdate]);

  useEffect(() => {
    if (!enabled) return;

    const notify = () => onUpdateRef.current();

    const channel = supabase
      .channel(`check-in-updates-${nextChannelId++}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "check_ins" }, notify)
      .subscribe();

    const pollId = setInterval(notify, POLL_INTERVAL_MS);

    return () => {
      clearInterval(pollId);
      supabase.removeChannel(channel);
    };
  }, [enabled]);
};
