import { useRef, useState } from "react";

const CORNERS = [["x1", "y1"], ["x2", "y1"], ["x1", "y2"], ["x2", "y2"]];
const NAMES = { y1: "Top", y2: "Bottom", x1: "left", x2: "right" };
const NEXT_TOP = { up: "right", right: "down", down: "left", left: "up" };
const SMALLEST = 0.03;
const STEPS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

// Shows the group photo with an outline on each card. Outlines can be resized, turned, added or removed.
export default function OutlineEditor({ url, boxes, onChange, disabled, single = false }) {
  const frame = useRef(null);
  const dragging = useRef(false);
  const [selected, setSelected] = useState(single ? boxes[0].id : null);
  const index = boxes.findIndex((b) => b.id === selected);

  const change = (id, values) => onChange((list) => list.map((b) => (b.id === id ? { ...b, ...values } : b)));

  function moveCorner(box, [xKey, yKey], x, y) {
    const clamp = (v, low, high) => Math.min(high, Math.max(low, v));
    change(box.id, {
      [xKey]: xKey === "x1" ? clamp(x, 0, box.x2 - SMALLEST) : clamp(x, box.x1 + SMALLEST, 1),
      [yKey]: yKey === "y1" ? clamp(y, 0, box.y2 - SMALLEST) : clamp(y, box.y1 + SMALLEST, 1),
    });
  }

  function drag(event, box, corner) {
    if (!dragging.current) return;
    const area = frame.current.getBoundingClientRect();
    moveCorner(box, corner, (event.clientX - area.left) / area.width, (event.clientY - area.top) / area.height);
  }

  function nudge(event, box, corner) {
    const step = STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    moveCorner(box, corner, box[corner[0]] + step[0] * 0.005, box[corner[1]] + step[1] * 0.005);
  }

  function add() {
    const id = crypto.randomUUID();
    onChange((list) => [...list, { id, x1: 0.38, y1: 0.35, x2: 0.62, y2: 0.65, top: "up" }]);
    setSelected(id);
  }

  return (
    <div>
      <div className="ca-outline-tools">
        {index >= 0 ? (
          <>
            {!single && <strong>Card {index + 1}</strong>}
            <button type="button" disabled={disabled} onClick={() => change(selected, { top: NEXT_TOP[boxes[index].top] })}>Turn</button>
            {!single && <button type="button" disabled={disabled} onClick={() => onChange((list) => list.filter((b) => b.id !== selected))}>Remove</button>}
          </>
        ) : (
          <span className="ca-muted">Tap a card to adjust its outline.</span>
        )}
        {!single && <button type="button" disabled={disabled} onClick={add}>Add a missing card</button>}
      </div>
      <div className="ca-outline" ref={frame}>
        <img src={url} alt={single ? "Your whole photo" : "Your group photo"} draggable="false" />
        {boxes.map((box, i) => {
          const place = {
            left: `${box.x1 * 100}%`, top: `${box.y1 * 100}%`,
            width: `${(box.x2 - box.x1) * 100}%`, height: `${(box.y2 - box.y1) * 100}%`,
          };
          const active = box.id === selected && !disabled;
          return (
            <div key={box.id} className={active ? "ca-box ca-box-on" : "ca-box"} style={place}>
              <button
                type="button"
                className={`ca-box-face ca-top-${box.top}`}
                aria-label={`Card ${i + 1}, top points ${box.top}`}
                aria-pressed={active}
                disabled={disabled}
                onClick={() => setSelected(active && !single ? null : box.id)}
              >
                {!single && <span>{i + 1}</span>}
              </button>
              {active && CORNERS.map((corner) => (
                <button
                  key={corner.join()}
                  type="button"
                  className="ca-corner"
                  aria-label={`${NAMES[corner[1]]} ${NAMES[corner[0]]} corner. Drag, or use the arrow keys`}
                  style={{ left: corner[0] === "x1" ? 0 : "100%", top: corner[1] === "y1" ? 0 : "100%" }}
                  onPointerDown={(e) => { dragging.current = true; e.currentTarget.setPointerCapture(e.pointerId); }}
                  onPointerMove={(e) => drag(e, box, corner)}
                  onPointerUp={() => { dragging.current = false; }}
                  onPointerCancel={() => { dragging.current = false; }}
                  onKeyDown={(e) => nudge(e, box, corner)}
                />
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}
