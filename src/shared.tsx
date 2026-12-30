import { createContext, useContext, Show, type JSX } from "solid-js";
import { A } from "@solidjs/router";
import { Dynamic } from "solid-js/web";
import {
  ArrowLeft,
  CalendarDays,
  Link as LinkIcon,
  MapPin,
  Pencil,
  ArrowUpRight,
  Layers2,
} from "lucide-solid";
import {
  type Activity,
  type Plan,
  categories,
  createPlanStore,
  overlap,
  weekdays,
} from "./model";

export const PlanContext = createContext<ReturnType<typeof createPlanStore>>();
export const usePlan = () => useContext(PlanContext)!;
export function External(props: {
  href: string;
  children: JSX.Element;
  class?: string;
}) {
  return (
    <a
      href={props.href}
      target="_blank"
      rel="noopener noreferrer"
      class={props.class}
    >
      {props.children}
    </a>
  );
}
export function CategoryIcon(props: { category: Activity["category"] }) {
  return (
    <span class={"category-icon " + props.category}>
      <Dynamic
        component={categories[props.category].icon}
        size={21}
        strokeWidth={1.85}
      />
    </span>
  );
}
export function ActivityTime(props: Pick<Activity, "start" | "end">) {
  return (
    <>
      <span>{props.start}</span>
      <Show when={props.end !== props.start}>
        <small>– {props.end}</small>
      </Show>
    </>
  );
}
export function DayTabs(props: { day: number; onChange: (n: number) => void }) {
  return (
    <div class="day-tabs" aria-label="กรองตามวัน">
      {[0, 1, 2, 3].map((d) => (
        <button
          type="button"
          classList={{ selected: props.day === d }}
          aria-pressed={props.day === d}
          onClick={() => props.onChange(d)}
        >
          <Show when={d === 0}>
            <CalendarDays size={15} />
          </Show>
          {d === 0 ? "ทุกวัน" : d + " ม.ค."}
        </button>
      ))}
    </div>
  );
}
export function ActivityTitle(props: { a: Activity; all: Activity[] }) {
  return (
    <div class="activity-title">
      <CategoryIcon category={props.a.category} />
      <div class="activity-text">
        <A class="activity-name" href={"/activities/" + props.a.id + "/edit"}>
          {props.a.title}
          <Pencil size={12} class="title-edit" aria-hidden="true" />
        </A>
        <Show when={props.a.place}>
          <span class="place">
            <MapPin size={12} />
            {props.a.place}
          </span>
        </Show>
        <Show when={overlap(props.a, props.all)}>
          <span class="overlap">
            <Layers2 size={12} /> เวลาซ้อนกัน
          </span>
        </Show>
      </div>
    </div>
  );
}
export function Attachment(props: { a: Activity }) {
  return (
    <Show when={props.a.url} fallback={<span class="no-link">—</span>}>
      <External href={props.a.url} class="link-pill">
        <LinkIcon size={12} />
        {props.a.link_label || "เปิดลิงก์"}
        <ArrowUpRight size={12} />
      </External>
    </Show>
  );
}
export function PageHeading(props: {
  back?: string;
  title: string;
  description?: string;
  children?: JSX.Element;
}) {
  return (
    <div class="page-heading">
      <Show when={props.back}>
        <A href={props.back!} class="back">
          <ArrowLeft size={16} /> กลับ
        </A>
      </Show>
      <div class="heading-row">
        <div>
          <h1>{props.title}</h1>
          <Show when={props.description}>
            <p>{props.description}</p>
          </Show>
        </div>
        {props.children}
      </div>
    </div>
  );
}
export function DayDate(props: { day: number }) {
  return (
    <div class={"day-date day-color-" + props.day}>
      <span class="day-badge">DAY {String(props.day).padStart(2, "0")}</span>
      <strong>
        {String(props.day).padStart(2, "0")} <small>ม.ค.</small>
      </strong>
      <span class="weekday">{weekdays[props.day]}</span>
    </div>
  );
}
export function StatLine(props: { plan: Plan }) {
  return (
    <span class="stats">
      3 วัน<span>·</span>
      {props.plan.activities.length} กิจกรรม
    </span>
  );
}
