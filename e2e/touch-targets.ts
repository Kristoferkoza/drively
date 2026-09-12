import type { Page } from "@playwright/test";

/**
 * How a control is measured against a thumb, in one place.
 *
 * Extracted so the panel sweep measures the same thing as QA-01's hand-picked
 * screens: two definitions of "big enough" would disagree on the day one of
 * them is corrected.
 */

export const PHONE = { width: 390, height: 844 };
export const MIN_TOUCH_TARGET = 44;

const INTERACTIVE = [
  "button",
  "a[href]",
  "input:not([type=hidden])",
  "select",
  "textarea",
  '[role="button"]',
  '[role="switch"]',
  '[role="checkbox"]',
  '[role="radio"]',
  '[role="combobox"]',
].join(", ");

/** Every reachable control on the page, measured together with its label. */
export async function undersizedTargets(page: Page) {
  return page.evaluate(
    ({ selector, minimum }) =>
      [...document.querySelectorAll(selector)]
        .filter((node) => {
          const box = node.getBoundingClientRect();
          if (box.width === 0 || box.height === 0) return false;
          // The desktop table renders the same controls with a zero box, and a
          // screen-reader helper is not something a thumb can reach.
          if (String(node.className).includes("sr-only")) return false;
          // Radix renders a hidden native input beside every checkbox and
          // switch so the value reaches a form post. It sits under the real
          // control at zero opacity and keeps the browser's own 13 px until a
          // stylesheet lands, so counting it means measuring something no
          // thumb can reach and no user can see.
          //
          // Read on the ancestors, not on the control. React Aria puts its own
          // shadow input inside a one-pixel clipped wrapper that carries the
          // attribute, and the input overflows that box, so asking the control
          // alone still measured a date field nobody can see or reach.
          //
          // Invisible, not untabbable: `tabindex="-1"` was the first cut here
          // and it was wrong. A radio group moves focus with a roving
          // tabindex, so four of five rating stars carry `-1` while being
          // exactly the targets this test exists to measure.
          if (node.closest('[aria-hidden="true"]')) return false;
          const style = getComputedStyle(node);
          // `visibility: hidden` still reports a real box, so it has to be
          // named here; `display: none` reports a zero one and is already gone.
          return (
            style.visibility !== "hidden" &&
            Number.parseFloat(style.opacity) > 0.01 &&
            style.pointerEvents !== "none"
          );
        })
        .map((node) => {
          const own = node.getBoundingClientRect();
          const label = node.id
            ? document.querySelector(`label[for="${node.id}"]`)
            : null;
          const labelBox = label?.getBoundingClientRect();

          // A control can be activated from more than one region: its own box,
          // the label tied to it by `htmlFor`, and an absolutely positioned
          // `::after` stretched with a negative inset. Each is a separate
          // rectangle and each is measured on its own.
          //
          // Not a per-axis maximum across them. Taking the widest width and
          // the tallest height composes a rectangle nothing actually occupies:
          // an 8 px control beside a 300x10 label would report 300x10, which
          // is neither region and could pass on a dimension no thumb can use.
          const after = getComputedStyle(node, "::after");
          // Three conditions, not two. An absolutely positioned pseudo-element
          // resolves its inset against the nearest ancestor that is not
          // `static`, so a control that lost `relative` keeps its inset
          // numbers unchanged while the reach they describe lands on an
          // ancestor instead. Trusting the numbers alone would credit a hit
          // area that is not on this control at all.
          const positioned = getComputedStyle(node).position !== "static";
          const reaches =
            after.position === "absolute" &&
            after.content !== "none" &&
            positioned;
          // Read both axes. `-inset` sets them equal today, but `inset-x` and
          // `inset-y` do not, and one value doubled onto both would then be
          // measuring a rectangle that is not there. `auto` parses to NaN,
          // which loses every later comparison in silence and hands back the
          // bare control as if no reach had been declared, so it is floored
          // here rather than allowed to travel.
          const outset = (value: string) => {
            const parsed = -Number.parseFloat(value);
            return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
          };
          const outsetY = reaches ? outset(after.top) : 0;
          const outsetX = reaches ? outset(after.left) : 0;

          // A fourth region, and the one a negative inset cannot describe.
          // `after:absolute after:inset-0` is how a whole card is made tappable
          // from one link inside it: the inset numbers are zero, so reading them
          // reported the bare text and called a clickable card a 22 px target.
          // The rectangle a thumb lands in is the ancestor that overlay resolves
          // against, which is `offsetParent`.
          //
          // Static controls only. A positioned one resolves `inset-0` against
          // its own box, already the first region, and crediting an ancestor
          // there would pass a small control on a rectangle it does not own.
          const overlay =
            after.position === "absolute" &&
            after.content !== "none" &&
            after.inset !== "auto" &&
            !positioned &&
            outsetX === 0 &&
            outsetY === 0
              ? (node as HTMLElement).offsetParent?.getBoundingClientRect()
              : null;

          const regions = [
            { width: own.width, height: own.height },
            {
              width: own.width + 2 * outsetX,
              height: own.height + 2 * outsetY,
            },
            ...(overlay
              ? [{ width: overlay.width, height: overlay.height }]
              : []),
            ...(labelBox
              ? [{ width: labelBox.width, height: labelBox.height }]
              : []),
          ];
          const biggest = regions.reduce((best, region) =>
            Math.min(region.width, region.height) >
            Math.min(best.width, best.height)
              ? region
              : best,
          );

          return {
            label: (
              node.getAttribute("aria-label") ??
              label?.textContent ??
              node.textContent ??
              node.tagName
            )
              .trim()
              .replace(/\s+/g, " ")
              .slice(0, 40),
            width: Math.round(biggest.width),
            height: Math.round(biggest.height),
          };
        })
        .filter((target) => target.height < minimum || target.width < minimum),
    { selector: INTERACTIVE, minimum: MIN_TOUCH_TARGET },
  );
}
