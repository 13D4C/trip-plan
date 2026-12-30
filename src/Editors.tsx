import { A, useNavigate, useParams, useSearchParams } from "@solidjs/router";
import {
  createComputed,
  createSignal,
  For,
  onCleanup,
  Show,
  type JSX,
} from "solid-js";
import { createStore } from "solid-js/store";
import {
  CalendarDays,
  Check,
  CheckCheck,
  ImagePlus,
  Trash2,
  Clock3,
  Link as LinkIcon,
  MapPin,
  X,
} from "lucide-solid";
import {
  categories,
  overlap,
  type Activity,
  type BannerPosition,
  type Category,
  type Trip,
  weekdays,
} from "./model";
import { Button, buttonVariants } from "./components/ui/button";
import { PageHeading, usePlan } from "./shared";
import TripBanner from "./TripBanner";

function useSubmit() {
  const { save, notify } = usePlan();
  const navigate = useNavigate();
  const [error, setError] = createSignal("");
  const [busy, setBusy] = createSignal(false);
  async function submit(
    path: string,
    method: string,
    data: unknown,
    back: string,
    message: string,
  ) {
    if (busy()) return;
    setError("");
    setBusy(true);
    try {
      await save(path, method, data);
      notify(message);
      navigate(back);
    } catch (e) {
      setError(e instanceof Error ? e.message : "บันทึกไม่สำเร็จ");
    } finally {
      setBusy(false);
    }
  }
  return { error, setError, busy, submit };
}
function FormEnd(props: {
  busy: boolean;
  error: string;
  back: string;
  children?: JSX.Element;
}) {
  return (
    <>
      <Show when={props.error}>
        <p role="alert" class="form-error">
          {props.error}
        </p>
      </Show>
      <div class="form-actions">
        {props.children}
        <A href={props.back} class={buttonVariants({ variant: "outline" })}>
          ยกเลิก
        </A>
        <Button type="submit" disabled={props.busy}>
          <Check size={16} />
          {props.busy ? "กำลังบันทึก…" : "บันทึก"}
        </Button>
      </div>
    </>
  );
}
function Field(props: {
  label: string;
  optional?: boolean;
  children: JSX.Element;
}) {
  return (
    <label class="field">
      <span>
        {props.label}
        <Show when={props.optional}>
          <small>ไม่บังคับ</small>
        </Show>
      </span>
      {props.children}
    </label>
  );
}
function validLink(value: string) {
  if (!value) return true;
  try {
    return ["https:", "http:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}
export function NotFound() {
  return (
    <main class="container">
      <div class="empty-state">
        <MapPin />
        <h1>ไม่พบหน้านี้</h1>
        <A class={buttonVariants()} href="/">
          กลับไปที่ตารางทริป
        </A>
      </div>
    </main>
  );
}
export function ActivityEditor() {
  const { plan } = usePlan();
  const params = useParams();
  const [search] = useSearchParams();
  const item = () => plan()!.activities.find((a) => a.id === Number(params.id));
  return (
    <Show when={!params.id || item()} fallback={<NotFound />}>
      <ActivityForm
        existing={item()}
        day={Number(search.day)}
        back={
          search.from === "activities"
            ? "/activities"
            : search.from === "links"
              ? "/links"
              : "/"
        }
      />
    </Show>
  );
}
function ActivityForm(props: {
  existing?: Activity;
  day: number;
  back: string;
}) {
  const { plan } = usePlan();
  const [form, setForm] = createStore<Activity>(
    props.existing
      ? {
          ...props.existing,
          end:
            props.existing.end === props.existing.start
              ? ""
              : props.existing.end,
        }
      : {
          id: 0,
          day: [1, 2, 3].includes(props.day) ? props.day : 1,
          title: "",
          place: "",
          start: "09:00",
          end: "10:00",
          category: "sight",
          url: "",
          link_label: "",
        },
  );
  const action = useSubmit();
  let confirmDialog!: HTMLDialogElement;
  const isEdit = Boolean(props.existing);
  const endpoint = isEdit ? "activities/" + form.id : "activities";
  const end = () => form.end || form.start;
  function onSubmit(e: SubmitEvent) {
    e.preventDefault();
    if (!form.title.trim()) return action.setError("กรุณาระบุชื่อกิจกรรม");
    if (end() < form.start)
      return action.setError("เวลาสิ้นสุดต้องเท่ากับหรือหลังเวลาเริ่ม");
    if (!validLink(form.url))
      return action.setError(
        "กรุณาใส่ลิงก์ที่ขึ้นต้นด้วย https:// หรือ http://",
      );
    void action.submit(
      endpoint,
      isEdit ? "PUT" : "POST",
      {
        ...form,
        end: end(),
        title: form.title.trim(),
        place: form.place.trim(),
        url: form.url.trim(),
        link_label: form.url ? form.link_label.trim() || "เปิดลิงก์" : "",
      },
      props.back === "/" ? "/?day=" + form.day : props.back,
      "บันทึกกิจกรรมแล้ว",
    );
  }
  return (
    <main class="form-page">
      <PageHeading
        title={isEdit ? "แก้ไขกิจกรรม" : "เพิ่มกิจกรรม"}
        back={props.back}
        description={plan()!.trip.title}
      />
      <form class="editor" onSubmit={onSubmit}>
        <fieldset disabled={action.busy()}>
          <legend>
            <MapPin />
            รายละเอียดกิจกรรม
          </legend>
          <Field label="ชื่อกิจกรรม">
            <input
              required
              maxlength={160}
              value={form.title}
              onInput={(e) => setForm("title", e.currentTarget.value)}
              placeholder="เช่น เดินเล่นย่านโดทงโบริ"
            />
          </Field>
          <div class="form-grid">
            <Field label="สถานที่" optional>
              <input
                maxlength={160}
                value={form.place}
                onInput={(e) => setForm("place", e.currentTarget.value)}
                placeholder="ชื่อสถานที่หรือที่อยู่"
              />
            </Field>
            <Field label="หมวดหมู่">
              <select
                value={form.category}
                onChange={(e) =>
                  setForm("category", e.currentTarget.value as Category)
                }
              >
                <For each={Object.entries(categories)}>
                  {([key, c]) => <option value={key}>{c.name}</option>}
                </For>
              </select>
            </Field>
          </div>
        </fieldset>
        <fieldset disabled={action.busy()}>
          <legend>
            <Clock3 />
            วันและเวลา
          </legend>
          <div class="date-options">
            <For each={[1, 2, 3]}>
              {(d) => (
                <label classList={{ chosen: form.day === d }}>
                  <input
                    type="radio"
                    name="day"
                    checked={form.day === d}
                    onChange={() => setForm("day", d)}
                  />
                  <span>{d} ม.ค.</span>
                  <small>{weekdays[d]}</small>
                </label>
              )}
            </For>
          </div>
          <div class="form-grid two">
            <Field label="เวลาเริ่ม">
              <input
                type="time"
                required
                value={form.start}
                onInput={(e) => setForm("start", e.currentTarget.value)}
              />
            </Field>
            <Field label="เวลาสิ้นสุด" optional>
              <input
                type="time"
                value={form.end}
                onInput={(e) => setForm("end", e.currentTarget.value)}
              />
            </Field>
          </div>
          <Show when={overlap({ ...form, end: end() }, plan()!.activities)}>
            <p class="time-note">
              <CheckCheck size={16} />
              เวลาซ้อนกับกิจกรรมอื่น สามารถบันทึกได้
            </p>
          </Show>
        </fieldset>
        <fieldset disabled={action.busy()}>
          <legend>
            <LinkIcon />
            ลิงก์แนบ
          </legend>
          <Field label="URL" optional>
            <input
              type="url"
              maxlength={2048}
              placeholder="https://"
              value={form.url}
              onInput={(e) => setForm("url", e.currentTarget.value)}
            />
          </Field>
          <Show when={form.url}>
            <Field label="ชื่อลิงก์" optional>
              <input
                maxlength={40}
                placeholder="เช่น แผนที่ หรือ ใบจอง"
                value={form.link_label}
                onInput={(e) => setForm("link_label", e.currentTarget.value)}
              />
            </Field>
          </Show>
        </fieldset>
        <FormEnd busy={action.busy()} error={action.error()} back={props.back}>
          <Show when={isEdit}>
            <Button
              type="button"
              disabled={action.busy()}
              variant="ghost"
              class="delete-button"
              onClick={() => confirmDialog.showModal()}
            >
              <Trash2 size={16} />
              ลบกิจกรรม
            </Button>
          </Show>
        </FormEnd>
      </form>
      <dialog
        ref={confirmDialog}
        class="confirm-dialog"
        aria-labelledby="delete-heading"
      >
        <div class="dialog-head">
          <h2 id="delete-heading">ลบกิจกรรมนี้?</h2>
          <Button
            variant="ghost"
            size="icon"
            aria-label="ปิด"
            onClick={() => confirmDialog.close()}
          >
            <X size={17} />
          </Button>
        </div>
        <p>“{form.title}” จะถูกลบออกจากตารางการเดินทาง</p>
        <div class="dialog-actions">
          <Button variant="outline" onClick={() => confirmDialog.close()}>
            ยกเลิก
          </Button>
          <Button
            variant="destructive"
            onClick={() => {
              confirmDialog.close();
              void action.submit(
                endpoint,
                "DELETE",
                undefined,
                props.back,
                "ลบกิจกรรมแล้ว",
              );
            }}
          >
            ยืนยันการลบ
          </Button>
        </div>
      </dialog>
    </main>
  );
}
export function TripEditor() {
  const { plan } = usePlan();
  const [form, setForm] = createStore<Trip>({ ...plan()!.trip });
  const action = useSubmit();
  return (
    <main>
      <div class="form-page trip-details">
        <PageHeading title="แก้ไขทริป" back="/" />
        <form
          class="editor"
          onSubmit={(e) => {
            e.preventDefault();
            void action.submit(
              "trip",
              "PUT",
              { ...form },
              "/",
              "บันทึกรายละเอียดทริปแล้ว",
            );
          }}
        >
          <fieldset disabled={action.busy()}>
            <legend>
              <CalendarDays />
              รายละเอียดทริป
            </legend>
            <Field label="ชื่อทริป">
              <input
                required
                maxlength={160}
                value={form.title}
                onInput={(e) => setForm("title", e.currentTarget.value)}
              />
            </Field>
            <Field label="จุดหมายปลายทาง">
              <input
                required
                maxlength={160}
                value={form.destination}
                onInput={(e) => setForm("destination", e.currentTarget.value)}
              />
            </Field>
            <p class="fixed-date">
              <CalendarDays size={16} />1 – 3 มกราคม 2570
            </p>
          </fieldset>
          <FormEnd busy={action.busy()} error={action.error()} back="/" />
        </form>
      </div>
      <BannerEditor />
    </main>
  );
}
const centered = { x: 50, y: 50 };
function BannerEditor() {
  const { plan } = usePlan();
  const action = useSubmit();
  const current = plan()!;
  const originalImage = current.banner_url;
  const originalPosition = { ...current.banner_position };
  const revision = current.banner_revision;
  const [file, setFile] = createSignal<File>();
  const [preview, setPreview] = createSignal<string>();
  const [ready, setReady] = createSignal(false);
  const [position, setPosition] =
    createSignal<BannerPosition>(originalPosition);
  const changed = () =>
    position().x !== originalPosition.x || position().y !== originalPosition.y;
  let input!: HTMLInputElement;

  createComputed(() => {
    const selected = file();
    if (!selected) {
      setPreview(undefined);
      return;
    }
    const url = URL.createObjectURL(selected);
    setPreview(url);
    onCleanup(() => URL.revokeObjectURL(url));
  });

  function clearFile() {
    setReady(false);
    setFile(undefined);
    setPosition(originalPosition);
  }

  function choose(selected: File) {
    action.setError("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(selected.type)) {
      action.setError("กรุณาเลือกไฟล์ JPG, PNG หรือ WebP");
    } else if (selected.size > 8 * 1024 * 1024) {
      action.setError("ไฟล์รูปต้องมีขนาดไม่เกิน 8 MB");
    } else {
      setReady(false);
      setPosition(centered);
      setFile(selected);
    }
  }

  function save(event: SubmitEvent) {
    event.preventDefault();
    if (!ready() || action.busy()) return;
    const next = position();
    if (file()) {
      void action.submit(
        `trip/banner?x=${next.x}&y=${next.y}`,
        "PUT",
        file(),
        "/",
        "บันทึกรูปปกแล้ว",
      );
    } else if (changed()) {
      void action.submit(
        "trip/banner/position",
        "PUT",
        { position: next, revision },
        "/",
        "บันทึกตำแหน่งรูปปกแล้ว",
      );
    }
  }

  return (
    <form
      id="banner"
      class="container banner-editor"
      aria-labelledby="banner-heading"
      onSubmit={save}
    >
      <div class="banner-editor-heading">
        <h2 id="banner-heading">
          <ImagePlus size={20} /> รูปปกทริป
        </h2>
        <p id="banner-drag-help">
          ลากรูปในกรอบเพื่อเลื่อนตำแหน่ง หรือใช้ปุ่มลูกศรบนแป้นพิมพ์
        </p>
      </div>
      <TripBanner
        trip={current.trip}
        image={preview() || originalImage}
        position={position()}
        preview={{
          alt: file() ? "ตัวอย่างรูปปกใหม่" : "รูปปกปัจจุบัน",
          onLoad: () => setReady(true),
          onError: () => {
            if (file()) clearFile();
            action.setError("เปิดไฟล์รูปนี้ไม่ได้");
          },
          move: ready() && !action.busy() ? setPosition : undefined,
        }}
      />
      <div class="editor banner-controls">
        <fieldset disabled={action.busy()}>
          <input
            ref={input}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            hidden
            onChange={(event) => {
              const selected = event.currentTarget.files?.[0];
              if (selected) choose(selected);
              event.currentTarget.value = "";
            }}
          />
          <div class="banner-picker">
            <Button
              variant="outline"
              type="button"
              onClick={() => input.click()}
            >
              <ImagePlus size={16} /> เลือกรูป
            </Button>
            <Button
              variant="ghost"
              type="button"
              disabled={!ready()}
              onClick={() => setPosition(centered)}
            >
              จัดกึ่งกลาง
            </Button>
          </div>
          <p class="banner-file" aria-live="polite">
            {file()?.name || "JPG, PNG หรือ WebP ขนาดไม่เกิน 8 MB"}
          </p>
        </fieldset>
        <Show when={action.error()}>
          <p role="alert" class="form-error">
            {action.error()}
          </p>
        </Show>
        <div class="form-actions">
          <Show
            when={file()}
            fallback={
              <Show
                when={
                  originalImage ||
                  originalPosition.x !== 100 ||
                  originalPosition.y !== 44
                }
              >
                <Button
                  variant="outline"
                  type="button"
                  disabled={action.busy()}
                  onClick={() =>
                    void action.submit(
                      "trip/banner",
                      "DELETE",
                      undefined,
                      "/",
                      "คืนรูปปกเริ่มต้นแล้ว",
                    )
                  }
                >
                  ใช้รูปเริ่มต้น
                </Button>
              </Show>
            }
          >
            <Button
              variant="outline"
              type="button"
              disabled={action.busy()}
              onClick={clearFile}
            >
              ยกเลิกการเลือก
            </Button>
          </Show>
          <Button
            type="submit"
            disabled={!ready() || action.busy() || (!file() && !changed())}
          >
            <Check size={16} /> {action.busy() ? "กำลังบันทึก…" : "บันทึกรูปปก"}
          </Button>
        </div>
      </div>
    </form>
  );
}
