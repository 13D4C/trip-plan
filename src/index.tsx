import { render } from "solid-js/web";
import {
  type ParentProps,
  For,
  Show,
  createEffect,
  createSignal,
  onCleanup,
} from "solid-js";
import { Router, Route, A, useLocation } from "@solidjs/router";
import {
  CalendarDays,
  ListChecks,
  Link as LinkIcon,
  Radio,
  CheckCircle2,
  Luggage,
  RefreshCw,
  Moon,
  Sun,
} from "lucide-solid";
import { createPlanStore } from "./model";
import { PlanContext } from "./shared";
import Agenda from "./Agenda";
import { Collection } from "./Collections";
import { ActivityEditor, NotFound, TripEditor } from "./Editors";
import { Button } from "./components/ui/button";
import "@fontsource-variable/inter";
import "@fontsource-variable/noto-sans-thai";
import "./styles.css";

const pages = [
  { href: "/", text: "แผนการเดินทาง", icon: CalendarDays },
  { href: "/activities", text: "กิจกรรม", icon: ListChecks },
  { href: "/links", text: "ลิงก์ของทริป", icon: LinkIcon },
];
function ThemeToggle() {
  const system = matchMedia("(prefers-color-scheme: dark)");
  const [dark, setDark] = createSignal(
    document.documentElement.dataset.theme === "dark",
  );
  let chosen: boolean | undefined;
  try {
    const stored = localStorage.getItem("tripplan-theme");
    if (stored === "dark" || stored === "light") chosen = stored === "dark";
  } catch {}
  function followSystem(event: MediaQueryListEvent) {
    if (chosen === undefined) setDark(event.matches);
  }
  system.addEventListener("change", followSystem);
  onCleanup(() => system.removeEventListener("change", followSystem));
  createEffect(() => {
    document.documentElement.dataset.theme = dark() ? "dark" : "light";
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", dark() ? "#222a36" : "#ffffff");
  });
  return (
    <Button
      variant="ghost"
      size="icon"
      class="theme-toggle"
      aria-label="โหมดมืด"
      aria-pressed={dark()}
      title={dark() ? "เปิดโหมดสว่าง" : "เปิดโหมดมืด"}
      onClick={() => {
        const next = !dark();
        chosen = next;
        setDark(next);
        try {
          localStorage.setItem("tripplan-theme", next ? "dark" : "light");
        } catch {}
      }}
    >
      <Show when={dark()} fallback={<Moon size={18} aria-hidden="true" />}>
        <Sun size={18} aria-hidden="true" />
      </Show>
    </Button>
  );
}
function Shell(props: ParentProps) {
  const store = createPlanStore();
  const location = useLocation();
  createEffect(() => {
    const path = location.pathname;
    const title =
      path === "/activities/new"
        ? "เพิ่มกิจกรรม"
        : path.endsWith("/edit")
          ? "แก้ไขรายละเอียด"
          : pages.find((p) => p.href === path)?.text || "แผนการเดินทาง";
    document.title = title + " · TripPlan";
  });
  return (
    <PlanContext.Provider value={store}>
      <header class="app-header">
        <div class="container header-inner">
          <A href="/" class="brand" aria-label="TripPlan หน้าหลัก">
            <img src="/mark.svg" width="33" height="33" alt="" />
            <span>
              Trip<span>Plan</span>
            </span>
          </A>
          <nav class="main-nav" aria-label="เมนูหลัก">
            <For each={pages}>
              {(p) => (
                <A href={p.href} end={p.href === "/"} activeClass="active">
                  <p.icon size={16} />
                  {p.text}
                </A>
              )}
            </For>
          </nav>
          <div class="header-end">
            <span
              class="sync-status"
              classList={{ disconnected: !store.live() }}
            >
              <Radio size={17} />
              {store.error()
                ? "ออฟไลน์"
                : !store.plan()
                  ? "กำลังโหลด"
                  : store.live()
                    ? "อัปเดตสด"
                    : "กำลังเชื่อมต่อ"}
            </span>
            <ThemeToggle />
            <A class="trip-avatar" href="/trip/edit" aria-label="ตั้งค่าทริป">
              <Luggage size={19} />
            </A>
          </div>
        </div>
      </header>
      <Show
        when={!store.error()}
        fallback={
          <main class="container">
            <div class="empty-state">
              <RefreshCw />
              <h2>โหลดแผนการเดินทางไม่สำเร็จ</h2>
              <Button onClick={() => store.refetch()}>ลองอีกครั้ง</Button>
            </div>
          </main>
        }
      >
        <Show
          when={store.plan()}
          fallback={
            <main class="container">
              <div role="status" class="loading">
                กำลังโหลดแผนการเดินทาง…
              </div>
            </main>
          }
        >
          {props.children}
        </Show>
      </Show>
      <Show when={store.notice()}>
        <div class="toast" role="status">
          <CheckCircle2 size={18} />
          {store.notice()}
        </div>
      </Show>
    </PlanContext.Provider>
  );
}
render(
  () => (
    <Router root={Shell}>
      <Route path="/" component={Agenda} />
      <Route path="/activities" component={() => <Collection />} />
      <Route path="/links" component={() => <Collection links />} />
      <Route path="/activities/new" component={ActivityEditor} />
      <Route path="/activities/:id/edit" component={ActivityEditor} />
      <Route path="/trip/edit" component={TripEditor} />
      <Route path="*404" component={NotFound} />
    </Router>
  ),
  document.getElementById("root")!,
);
