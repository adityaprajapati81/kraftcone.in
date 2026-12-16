// A "slide the piece into the gap" puzzle, to check that a real person is filling in
// the form (like the slider puzzles of reCAPTCHA-type checks).
//
// A random picture is drawn with a puzzle-shaped gap. The person drags the slider
// until the piece fits the gap. Close enough (within a few pixels) = solved.
// A wrong try shows a new puzzle.
//
// It runs fully in the browser (no server), so it stops casual bots and mistakes,
// but a determined programmer could get around it.
//
// Props:
//   onChange(solved) → called with true when solved, false when a new puzzle starts
//
// Example:  <SliderCaptcha onChange={(ok) => setCaptchaOk(ok)} />
import { useEffect, useRef, useState } from "react";

const WIDTH = 300; // size of the picture
const HEIGHT = 150;
const PIECE = 44; // size of the square part of the piece
const KNOB = 8; // radius of the round bumps on the piece
const TOLERANCE = 5; // how many pixels off still counts as "fits"

// A random whole number between min and max
function random(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

// Draw the outline of a puzzle piece with its top-left corner at (x, y):
// a square with a round bump on the top and on the right
function piecePath(ctx, x, y) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + PIECE / 2 - KNOB, y);
  ctx.arc(x + PIECE / 2, y, KNOB, Math.PI, 0, false); // bump on top
  ctx.lineTo(x + PIECE, y);
  ctx.lineTo(x + PIECE, y + PIECE / 2 - KNOB);
  ctx.arc(x + PIECE, y + PIECE / 2, KNOB, -Math.PI / 2, Math.PI / 2, false); // bump on the right
  ctx.lineTo(x + PIECE, y + PIECE);
  ctx.lineTo(x, y + PIECE);
  ctx.closePath();
}

// Draw a random colourful picture (shapes on a gradient) on a hidden canvas
function drawRandomPicture() {
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");

  const hue = random(0, 359);
  const gradient = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  gradient.addColorStop(0, `hsl(${hue}, 60%, 45%)`);
  gradient.addColorStop(1, `hsl(${(hue + 120) % 360}, 60%, 40%)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  for (let i = 0; i < 18; i++) {
    ctx.fillStyle = `hsla(${random(0, 359)}, ${random(55, 80)}%, ${random(35, 60)}%, 0.85)`;
    if (i % 2 === 0) {
      ctx.beginPath();
      ctx.arc(random(0, WIDTH), random(0, HEIGHT), random(8, 34), 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.save();
      ctx.translate(random(0, WIDTH), random(0, HEIGHT));
      ctx.rotate(Math.random() * Math.PI);
      ctx.fillRect(-random(8, 30), -random(5, 18), random(16, 60), random(10, 36));
      ctx.restore();
    }
  }
  return canvas;
}

function SliderCaptcha({ onChange }) {
  const pictureRef = useRef(null); // the visible picture (with the gap)
  const pieceRef = useRef(null); // the movable piece
  const [puzzle, setPuzzle] = useState(null); // { x, y, picture }: where the gap is
  const [position, setPosition] = useState(0); // slider value = where the piece is
  const [state, setState] = useState("idle"); // "idle", "solved" or "wrong"

  // Start a new random puzzle
  function newPuzzle() {
    setPuzzle({
      x: random(100, WIDTH - PIECE - KNOB - 10),
      y: random(KNOB + 10, HEIGHT - PIECE - 10),
      picture: drawRandomPicture(),
    });
    setPosition(0);
    setState("idle");
    onChange(false);
  }

  useEffect(() => {
    newPuzzle();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Draw the picture with the gap, and the piece, whenever the puzzle changes
  useEffect(() => {
    if (!puzzle) return;

    const ctx = pictureRef.current.getContext("2d");
    ctx.drawImage(puzzle.picture, 0, 0);
    piecePath(ctx, puzzle.x, puzzle.y);
    ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.95)";
    ctx.lineWidth = 2;
    ctx.stroke();

    // The piece: the part of the picture that was cut out for the gap
    const pieceCtx = pieceRef.current.getContext("2d");
    pieceCtx.clearRect(0, 0, PIECE + KNOB + 4, HEIGHT);
    pieceCtx.save();
    piecePath(pieceCtx, 2, puzzle.y);
    pieceCtx.clip();
    pieceCtx.drawImage(puzzle.picture, -puzzle.x + 2, 0);
    pieceCtx.restore();
    piecePath(pieceCtx, 2, puzzle.y);
    pieceCtx.strokeStyle = "rgba(255, 255, 255, 0.95)";
    pieceCtx.lineWidth = 2;
    pieceCtx.stroke();
  }, [puzzle]);

  // When the person lets go of the slider: does the piece fit?
  function check() {
    if (!puzzle || state === "solved" || position === 0) return;
    if (Math.abs(position - puzzle.x) <= TOLERANCE) {
      setState("solved");
      onChange(true);
    } else {
      setState("wrong");
      onChange(false);
      setTimeout(newPuzzle, 800); // show a new puzzle after a moment
    }
  }

  return (
    <div className="select-none" style={{ width: WIDTH, maxWidth: "100%" }}>
      <div className="relative rounded overflow-hidden" style={{ width: WIDTH, height: HEIGHT }}>
        <canvas ref={pictureRef} width={WIDTH} height={HEIGHT} className="block" />
        <canvas
          ref={pieceRef}
          width={PIECE + KNOB + 4}
          height={HEIGHT}
          className="absolute top-0"
          style={{ left: position - 2, filter: "drop-shadow(0 0 3px rgba(0,0,0,0.6))" }}
        />
        {state === "solved" && (
          <div className="absolute inset-0 flex items-center justify-center bg-green-600/70 text-white font-semibold">
            ✓ Verified
          </div>
        )}
      </div>

      <input
        type="range"
        min="0"
        max={WIDTH - PIECE - KNOB}
        value={position}
        disabled={state !== "idle"}
        onChange={(e) => setPosition(Number(e.target.value))}
        onMouseUp={check}
        onTouchEnd={check}
        onKeyUp={check}
        aria-label="Slide to fit the puzzle piece into the gap"
        className="w-full mt-2 accent-blue-600"
      />

      <div className="flex items-center justify-between text-xs mt-1">
        <span
          className={
            state === "solved" ? "text-green-700" : state === "wrong" ? "text-red-600" : "text-gray-500"
          }
        >
          {state === "solved"
            ? "Puzzle solved."
            : state === "wrong"
              ? "Not quite. Try the new puzzle."
              : "Slide to fit the piece into the gap."}
        </span>
        <button type="button" onClick={newPuzzle} className="text-blue-600 hover:underline">
          ↻ New puzzle
        </button>
      </div>
    </div>
  );
}

export default SliderCaptcha;
