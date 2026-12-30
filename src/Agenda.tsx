import { A, useSearchParams } from "@solidjs/router";
import { For, Show } from "solid-js";
import { Plus, Printer, Route, CalendarRange } from "lucide-solid";
import { activitiesFor, categories, type Activity } from "./model";
import {
  ActivityTime,
  ActivityTitle,
  Attachment,
  DayDate,
  DayTabs,
  StatLine,
  usePlan,
} from "./shared";
import { buttonVariants, Button } from "./components/ui/button";

import TripBanner from "./TripBanner";

function DaySection(props: {
  day: number;
  activities: Activity[];
  all: Activity[];
}) {
  const rows = () => props.activities.length;
  return (
    <tbody class={"agenda-day day-color-" + props.day}>
      <For
        each={props.activities}
        fallback={
          <tr>
            <th scope="rowgroup" class="date-cell">
              <DayDate day={props.day} />
            </th>
            <td colSpan={3} class="empty-day">
              ยังไม่มีกิจกรรม{" "}
              <A href={"/activities/new?day=" + props.day}>เพิ่มกิจกรรม</A>
            </td>
          </tr>
        }
      >
        {(a, i) => (
          <tr>
            <Show when={i() === 0}>
              <th scope="rowgroup" rowSpan={rows()} class="date-cell">
                <DayDate day={props.day} />
              </th>
            </Show>
            <td class="time-cell">
              <ActivityTime start={a.start} end={a.end} />
            </td>
            <td class="program-cell">
              <ActivityTitle a={a} all={props.all} />
            </td>
            <td class="attachment-cell">
              <Attachment a={a} />
            </td>
          </tr>
        )}
      </For>
    </tbody>
  );
}
function MobileDay(props: {
  day: number;
  activities: Activity[];
  all: Activity[];
}) {
  return (
    <section class={"mobile-day day-color-" + props.day}>
      <header>
        <DayDate day={props.day} />
        <small>{props.activities.length} กิจกรรม</small>
      </header>
      <For
        each={props.activities}
        fallback={
          <div class="empty-day">
            <A href={"/activities/new?day=" + props.day}>เพิ่มกิจกรรมแรก</A>
          </div>
        }
      >
        {(a) => (
          <div class="mobile-activity">
            <div class="time-cell">
              <ActivityTime start={a.start} end={a.end} />
            </div>
            <div>
              <ActivityTitle a={a} all={props.all} />
              <Show when={a.url}>
                <div class="mobile-link">
                  <Attachment a={a} />
                </div>
              </Show>
            </div>
          </div>
        )}
      </For>
    </section>
  );
}
export default function Agenda() {
  const { plan } = usePlan();
  const [params, setParams] = useSearchParams();
  const day = () =>
    [1, 2, 3].includes(Number(params.day)) ? Number(params.day) : 0;
  const days = () => plan()!.days.filter((d) => !day() || d.day === day());
  const visibleCategories = () =>
    Array.from(
      new Set(
        plan()!
          .activities.filter((a) => !day() || a.day === day())
          .map((a) => a.category),
      ),
    );
  return (
    <main class="container agenda-page">
      <TripBanner
        trip={plan()!.trip}
        image={plan()!.banner_url}
        position={plan()!.banner_position}
      />
      <section class="schedule">
        <div class="section-heading">
          <div class="heading-inline">
            <span class="heading-icon">
              <CalendarRange size={22} />
            </span>
            <h2>ตารางการเดินทาง</h2>
          </div>
          <div class="heading-actions">
            <Button
              variant="outline"
              class="print-button"
              aria-label="พิมพ์ตาราง"
              onClick={() => window.print()}
            >
              <Printer size={16} />
              <span>พิมพ์ตาราง</span>
            </Button>
            <A
              class={buttonVariants()}
              href={"/activities/new" + (day() ? "?day=" + day() : "")}
            >
              <Plus size={18} />
              เพิ่มกิจกรรม
            </A>
          </div>
        </div>
        <div class="schedule-toolbar">
          <DayTabs
            day={day()}
            onChange={(n) => setParams({ day: n || undefined })}
          />
          <div class="legend">
            <For each={visibleCategories()}>
              {(c) => (
                <span>
                  <i class={"dot " + c} />
                  {categories[c].name}
                </span>
              )}
            </For>
          </div>
        </div>
        <div class="table-wrap">
          <table class="agenda-table">
            <caption class="sr-only">
              ตารางกิจกรรมวันที่ 1 ถึง 3 มกราคม 2570
            </caption>
            <colgroup>
              <col class="col-day" />
              <col class="col-time" />
              <col />
              <col class="col-link" />
            </colgroup>
            <thead>
              <tr>
                <th scope="col">วันที่</th>
                <th scope="col">เวลา</th>
                <th scope="col">กิจกรรม / สถานที่</th>
                <th scope="col">ลิงก์แนบ</th>
              </tr>
            </thead>
            <For each={days()}>
              {(d) => (
                <DaySection
                  day={d.day}
                  activities={activitiesFor(plan()!, d.day)}
                  all={plan()!.activities}
                />
              )}
            </For>
          </table>
        </div>
        <div class="mobile-agenda">
          <For each={days()}>
            {(d) => (
              <MobileDay
                day={d.day}
                activities={activitiesFor(plan()!, d.day)}
                all={plan()!.activities}
              />
            )}
          </For>
        </div>
        <div class="schedule-footer">
          <Route size={15} />
          <StatLine plan={plan()!} />
        </div>
      </section>
    </main>
  );
}
