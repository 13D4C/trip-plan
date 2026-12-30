import { A } from "@solidjs/router";
import { Show } from "solid-js";
import { CalendarDays, ImagePlus, MapPin, Pencil } from "lucide-solid";
import type { BannerPosition, Trip } from "./model";

interface Preview {
  alt: string;
  onLoad: () => void;
  onError: () => void;
  move?: (position: BannerPosition) => void;
}

const percent = (value: number) =>
  Math.round(Math.max(0, Math.min(100, value)));

export default function TripBanner(props: {
  trip: Trip;
  image?: string | null;
  position: BannerPosition;
  preview?: Preview;
}) {
  let image!: HTMLImageElement;
  let drag:
    | {
        id: number;
        x: number;
        y: number;
        position: BannerPosition;
        overflowX: number;
        overflowY: number;
      }
    | undefined;

  function begin(event: PointerEvent & { currentTarget: HTMLElement }) {
    if (
      !props.preview?.move ||
      event.button !== 0 ||
      !event.isPrimary ||
      !image.naturalWidth
    )
      return;
    const width = image.clientWidth;
    const height = image.clientHeight;
    const scale = Math.max(
      width / image.naturalWidth,
      height / image.naturalHeight,
    );
    drag = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      position: props.position,
      overflowX: image.naturalWidth * scale - width,
      overflowY: image.naturalHeight * scale - height,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function move(event: PointerEvent) {
    if (!drag || drag.id !== event.pointerId) return;
    const offsetX =
      drag.overflowX > 1 ? (event.clientX - drag.x) / drag.overflowX : 0;
    const offsetY =
      drag.overflowY > 1 ? (event.clientY - drag.y) / drag.overflowY : 0;
    props.preview?.move?.({
      x: percent(drag.position.x - offsetX * 100),
      y: percent(drag.position.y - offsetY * 100),
    });
  }

  function moveWithKey(event: KeyboardEvent) {
    if (!props.preview?.move) return;
    const directions: Record<string, [number, number]> = {
      ArrowLeft: [5, 0],
      ArrowRight: [-5, 0],
      ArrowUp: [0, 5],
      ArrowDown: [0, -5],
    };
    const direction = directions[event.key];
    if (!direction) return;
    event.preventDefault();
    props.preview.move({
      x: percent(props.position.x + direction[0]),
      y: percent(props.position.y + direction[1]),
    });
  }

  return (
    <header
      class="trip-banner"
      classList={{ "banner-crop": Boolean(props.preview?.move) }}
      role={props.preview ? "group" : undefined}
      aria-label={props.preview ? "ตัวอย่างตำแหน่งรูปปก" : undefined}
      aria-describedby={props.preview ? "banner-drag-help" : undefined}
      tabindex={props.preview?.move ? 0 : undefined}
      onPointerDown={begin}
      onPointerMove={move}
      onLostPointerCapture={() => {
        drag = undefined;
      }}
      onKeyDown={moveWithKey}
    >
      <img
        ref={image}
        class="banner-art"
        src={props.image || "/japan.webp"}
        alt={props.preview?.alt || ""}
        draggable={false}
        style={{
          "object-position": `${props.position.x}% ${props.position.y}%`,
        }}
        onLoad={() => props.preview?.onLoad()}
        onError={() => props.preview?.onError()}
      />
      <div
        class="banner-content"
        aria-hidden={props.preview ? "true" : undefined}
      >
        <Show
          when={!props.preview}
          fallback={<p class="banner-title">{props.trip.title}</p>}
        >
          <h1 class="banner-title">{props.trip.title}</h1>
        </Show>
        <div class="banner-meta">
          <span>
            <MapPin />
            {props.trip.destination}
          </span>
          <i />
          <span>
            <CalendarDays />1 – 3 มกราคม 2570
          </span>
        </div>
        <div class="banner-actions">
          <Show
            when={!props.preview}
            fallback={
              <>
                <span class="banner-edit">
                  <Pencil size={13} /> แก้ไขทริป
                </span>
                <span class="banner-edit">
                  <ImagePlus size={14} /> เปลี่ยนรูปปก
                </span>
              </>
            }
          >
            <A class="banner-edit" href="/trip/edit">
              <Pencil size={13} /> แก้ไขทริป
            </A>
            <A class="banner-edit" href="/trip/edit#banner">
              <ImagePlus size={14} /> เปลี่ยนรูปปก
            </A>
          </Show>
        </div>
      </div>
    </header>
  );
}
