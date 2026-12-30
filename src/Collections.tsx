import { A, useSearchParams } from "@solidjs/router";
import { createSignal, For, Show } from "solid-js";
import {
  Search,
  Plus,
  Pencil,
  ArrowUpRight,
  Link as LinkIcon,
} from "lucide-solid";
import {
  ActivityTime,
  ActivityTitle,
  CategoryIcon,
  DayTabs,
  External,
  PageHeading,
  usePlan,
} from "./shared";
import { buttonVariants } from "./components/ui/button";

export function Collection(props: { links?: boolean }) {
  const { plan } = usePlan();
  const [params, setParams] = useSearchParams();
  const day = () =>
    [1, 2, 3].includes(Number(params.day)) ? Number(params.day) : 0;
  const [query, setQuery] = createSignal("");
  const matches = (s: string) =>
    s.toLocaleLowerCase().includes(query().trim().toLocaleLowerCase());
  const entries = () =>
    plan()!.activities.filter(
      (a) =>
        (!day() || a.day === day()) &&
        (!props.links || a.url) &&
        matches([a.title, a.place, a.link_label, a.url].join(" ")),
    );
  return (
    <main class="container secondary-page">
      <PageHeading
        title={props.links ? "ลิงก์ของทริป" : "จัดการกิจกรรม"}
        description={plan()!.trip.title + " · 1 – 3 มกราคม 2570"}
      >
        <A
          class={buttonVariants()}
          href={"/activities/new?day=" + (day() || 1)}
        >
          <Plus size={17} />
          เพิ่มกิจกรรม
        </A>
      </PageHeading>
      <div class="collection-toolbar">
        <DayTabs
          day={day()}
          onChange={(n) => setParams({ day: n || undefined })}
        />
        <label class="searchbox">
          <Search size={16} />
          <input
            aria-label="ค้นหา"
            placeholder={
              props.links ? "ค้นหาลิงก์หรือสถานที่" : "ค้นหากิจกรรมหรือสถานที่"
            }
            type="search"
            value={query()}
            onInput={(e) => setQuery(e.currentTarget.value)}
          />
        </label>
      </div>
      <Show
        when={entries().length > 0}
        fallback={
          <div class="empty-state">
            <Search />
            <h2>ไม่พบ{props.links ? "ลิงก์" : "กิจกรรม"}</h2>
            <p>
              {query()
                ? "ลองเปลี่ยนคำค้นหาหรือเลือกวันอื่น"
                : "เพิ่มกิจกรรมและแนบลิงก์เพื่อเริ่มวางแผนทริป"}
            </p>
          </div>
        }
      >
        <For each={[1, 2, 3]}>
          {(d) => (
            <Show when={entries().some((a) => a.day === d)}>
              <section class={"collection-day day-color-" + d}>
                <div class="collection-head">
                  <span class="day-badge">DAY 0{d}</span>
                  <h2>{d} มกราคม</h2>
                </div>
                <For each={entries().filter((a) => a.day === d)}>
                  {(a) => (
                    <div class="collection-row">
                      <Show
                        when={props.links}
                        fallback={
                          <>
                            <div class="time-cell">
                              <ActivityTime start={a.start} end={a.end} />
                            </div>
                            <ActivityTitle a={a} all={plan()!.activities} />
                          </>
                        }
                      >
                        <CategoryIcon category={a.category} />
                        <div class="link-detail">
                          <External href={a.url} class="activity-name">
                            {a.title}
                          </External>
                          <small>
                            <LinkIcon size={12} />
                            {new URL(a.url).host}
                          </small>
                        </div>
                      </Show>
                      <div class="row-end">
                        <Show when={props.links}>
                          <External href={a.url} class="link-pill">
                            {a.link_label || "เปิดลิงก์"}
                            <ArrowUpRight size={14} />
                          </External>
                        </Show>
                        <A
                          class="edit-small"
                          aria-label={"แก้ไข " + a.title}
                          href={
                            "/activities/" +
                            a.id +
                            "/edit?from=" +
                            (props.links ? "links" : "activities")
                          }
                        >
                          <Pencil size={16} />
                        </A>
                      </div>
                    </div>
                  )}
                </For>
              </section>
            </Show>
          )}
        </For>
      </Show>
    </main>
  );
}
