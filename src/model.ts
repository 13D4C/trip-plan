import {
  createEffect,
  createResource,
  createSignal,
  onCleanup,
  onMount,
} from "solid-js";
import { createStore, reconcile } from "solid-js/store";
import {
  Camera,
  Coffee,
  Ellipsis,
  BedDouble,
  Plane,
  ShoppingBag,
} from "lucide-solid";

export const categories = {
  travel: { name: "เดินทาง", icon: Plane },
  sight: { name: "ท่องเที่ยว", icon: Camera },
  food: { name: "อาหาร", icon: Coffee },
  shop: { name: "ช้อปปิ้ง", icon: ShoppingBag },
  stay: { name: "ที่พัก", icon: BedDouble },
  other: { name: "อื่น ๆ", icon: Ellipsis },
};
export type Category = keyof typeof categories;
export interface Trip {
  title: string;
  destination: string;
}
export interface Day {
  day: number;
}
export interface Activity {
  id: number;
  day: number;
  title: string;
  place: string;
  start: string;
  end: string;
  category: Category;
  url: string;
  link_label: string;
}
export interface Plan {
  trip: Trip;
  banner_url: string | null;
  banner_revision: number;
  banner_position: BannerPosition;
  days: Day[];
  activities: Activity[];
}
export interface BannerPosition {
  x: number;
  y: number;
}
export const weekdays = ["", "วันศุกร์", "วันเสาร์", "วันอาทิตย์"];

async function readPlan(): Promise<Plan> {
  const response = await fetch("/api/plan", { cache: "no-store" });
  if (!response.ok) throw new Error("โหลดตารางไม่สำเร็จ");
  return response.json();
}
export function createPlanStore() {
  const [snapshot, { refetch }] = createResource<Plan>(async (_, { value }) => {
    try {
      return await readPlan();
    } catch (error) {
      if (value) return value;
      throw error;
    }
  });
  const [state, setState] = createStore<{ plan?: Plan }>({});
  const [live, setLive] = createSignal(false);
  createEffect(() => {
    if (!snapshot.error) {
      const data = snapshot();
      if (data) setState("plan", reconcile(data));
    }
  });

  onMount(() => {
    const events = new EventSource("/api/events");
    events.onopen = () => setLive(true);
    events.onerror = () => setLive(false);
    events.addEventListener("plan", () => void refetch());
    const refreshOnReturn = () => {
      if (!document.hidden) void refetch();
    };
    document.addEventListener("visibilitychange", refreshOnReturn);
    onCleanup(() => {
      events.close();
      document.removeEventListener("visibilitychange", refreshOnReturn);
    });
  });
  const [notice, setNotice] = createSignal("");
  let noticeTimer: ReturnType<typeof setTimeout>;
  function notify(message: string) {
    clearTimeout(noticeTimer);
    setNotice(message);
    noticeTimer = setTimeout(() => setNotice(""), 3500);
  }
  async function save(path: string, method: string, body?: unknown) {
    let response: Response;
    try {
      const file = body instanceof Blob;
      response = await fetch("/api/" + path, {
        method,
        headers: file ? undefined : { "Content-Type": "application/json" },
        body: file ? body : JSON.stringify(body),
      });
    } catch {
      throw new Error("เชื่อมต่อไม่ได้ กรุณาลองบันทึกอีกครั้ง");
    }
    if (!response.ok) {
      if (response.status === 413)
        throw new Error("ไฟล์รูปต้องมีขนาดไม่เกิน 8 MB");
      const result = await response.json().catch(() => ({}));
      throw new Error(result.error || "บันทึกไม่สำเร็จ กรุณาลองอีกครั้ง");
    }
    await refetch();
  }
  return {
    plan: () => state.plan,
    error: () => snapshot.error,
    live,
    refetch,
    save,
    notify,
    notice,
  };
}
export function activitiesFor(plan: Plan, day: number) {
  return plan.activities.filter((a) => a.day === day);
}
export function overlap(a: Activity, all: Activity[]) {
  return all.some(
    (b) =>
      a.id !== b.id &&
      a.day === b.day &&
      (a.start === b.start || (a.start < b.end && b.start < a.end)),
  );
}
