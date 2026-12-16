// Starts EVERYTHING for testing the Work Scheduler on your own computer, in ONE terminal:
//   1. the PHP server (the api/ folder: logins, Create Account and the work lists)
//                                        → http://127.0.0.1:8000
//   2. the Django backend (work-scheduler-backend/: the shoot data clients send)
//                                        → http://127.0.0.1:8001
//   3. the website (Vite)                → http://localhost:5173/work-scheduler/
//
// Run it with:   npm run local
// Stop it with:  Ctrl + C   (stops all of them)
//
// If a port is still used by an old PHP or Python server (e.g. a Django started by hand
// with "python manage.py runserver"), it is stopped automatically.
//
// MySQL must be started in the XAMPP Control Panel first, and PostgreSQL must be running
// (for Django). Django is set up once as in work-scheduler-backend/README.md (venv + pip).
import { spawn, spawnSync, execSync } from "node:child_process";
import { existsSync } from "node:fs";
import net from "node:net";
import { resolve } from "node:path";

// Where PHP is: XAMPP's PHP on Windows, otherwise "php" (if it's installed another way)
const PHP = existsSync("C:\\xampp\\php\\php.exe") ? "C:\\xampp\\php\\php.exe" : "php";

// The ports (if you change one, also change it in vite.config.js)
const PHP_PORT = 8000; // PHP: logins, Create Account and the work lists
const DJANGO_PORT = 8001; // Django: the shoot data clients send

// Is something already using this port?
function portInUse(port) {
  return new Promise((resolve) => {
    const socket = net.connect(port, "127.0.0.1");
    socket.on("connect", () => { socket.destroy(); resolve(true); });
    socket.on("error", () => resolve(false));
  });
}

const wait = (ms) => new Promise((done) => setTimeout(done, ms));

// The programs listening on a port: [{ pid, name }]  (Windows only; [] elsewhere)
function programsOnPort(port) {
  if (process.platform !== "win32") return [];
  try {
    const lines = execSync("netstat -ano -p tcp", { encoding: "utf8" }).split(/\r?\n/);
    const pids = new Set();
    for (const line of lines) {
      const cols = line.trim().split(/\s+/);
      // e.g.  TCP  127.0.0.1:8000  0.0.0.0:0  LISTENING  12345
      if (cols[0] === "TCP" && cols[1]?.endsWith(`:${port}`) && cols[3] === "LISTENING" && cols[4] !== "0") {
        pids.add(cols[4]);
      }
    }
    return [...pids].map((pid) => {
      let name = "";
      try {
        const out = execSync(`tasklist /FI "PID eq ${pid}" /FO CSV /NH`, { encoding: "utf8" });
        name = (out.split(",")[0] || "").replace(/"/g, "").trim();
      } catch { /* unknown name */ }
      return { pid, name };
    });
  } catch {
    return [];
  }
}

// Port busy? If it's an old PHP or Python (Django) server left running, stop it
// automatically. Anything else is left alone, with a message.
async function freePort(port, label) {
  if (!(await portInUse(port))) return true;
  const programs = programsOnPort(port);
  const ours = programs.filter((p) => /^(php|python[0-9.]*|pythonw|py)(\.exe)?$/i.test(p.name));
  if (programs.length > 0 && ours.length === programs.length) {
    for (const p of ours) {
      console.log(`▶ Port ${port} was used by an old ${p.name} (PID ${p.pid}): stopping it ...`);
      try { execSync(`taskkill /PID ${p.pid} /F`, { stdio: "ignore" }); } catch { /* already gone */ }
    }
    for (let i = 0; i < 20 && (await portInUse(port)); i++) await wait(250);
    if (!(await portInUse(port))) return true;
  }
  const who = programs.map((p) => `${p.name || "?"} (PID ${p.pid})`).join(", ");
  console.log(`\n⚠  Port ${port} (needed for ${label}) is used by ${who || "another program"}.`);
  console.log(`   Close it, then run  npm run local  again.`);
  console.log(`   To find it:  netstat -ano | findstr :${port}    then:  taskkill /PID <number> /F\n`);
  return false;
}

if (!(await freePort(PHP_PORT, "the PHP server"))) process.exit(1);

console.log(`\n▶ Starting the PHP server with ${PHP} on port ${PHP_PORT} ...`);
const php = spawn(PHP, ["-S", `127.0.0.1:${PHP_PORT}`, "public/api/index.php"], { stdio: ["ignore", "inherit", "inherit"] });
php.on("error", () => {
  console.log("\n✖ PHP was not found. Install XAMPP (into C:\\xampp) and try again.\n");
  process.exit(1);
});
php.on("exit", (code) => {
  console.log(`\n✖ The PHP server stopped (code ${code}). Stopping everything.\n`);
  process.exit(1);
});

// Django: the Python of its venv (made once, see work-scheduler-backend/README.md).
// If the venv's Python is missing or doesn't work (e.g. the folder was moved or the venv
// is broken), the computer's own Python is used, if Django is installed there.
const BACKEND = "work-scheduler-backend";

// true if this Python starts and has Django (and psycopg for PostgreSQL)
function pythonWorks(cmd, args = []) {
  try {
    const r = spawnSync(cmd, [...args, "-c", "import django, psycopg"], { cwd: BACKEND, encoding: "utf8", timeout: 30000 });
    if (r.status === 0) return { ok: true };
    return { ok: false, why: (r.stderr || r.error?.message || "").trim().split(/\r?\n/).pop() };
  } catch (e) {
    return { ok: false, why: e.message };
  }
}

function findPython() {
  const venv = [`${BACKEND}/venv/Scripts/python.exe`, `${BACKEND}/venv/bin/python`]
    .map((p) => resolve(p)) // full path (Django is started inside its own folder)
    .find((p) => existsSync(p));
  if (venv) {
    const check = pythonWorks(venv);
    if (check.ok) return { cmd: venv, args: [] };
    console.log(`\n⚠  Django's venv Python doesn't work: ${check.why || "unknown error"}`);
    console.log("   Trying the computer's own Python instead ...");
  } else {
    console.log("\n⚠  Django's venv was not found in work-scheduler-backend/venv. Trying the computer's own Python ...");
  }
  for (const [cmd, args] of [["py", ["-3"]], ["python", []], ["python3", []]]) {
    if (pythonWorks(cmd, args).ok) return { cmd, args };
  }
  return null;
}

const PY = findPython();
const PYTHON = PY && PY.cmd;
let django = null;
if (!PY) {
  console.log("\n✖ No Python with Django was found, so Django is NOT started.");
  console.log("   Fix it once (in a terminal, inside work-scheduler-backend):");
  console.log("     python -m venv venv");
  console.log("     venv\\Scripts\\activate");
  console.log("     pip install -r requirements.txt\n");
} else if (!(await freePort(DJANGO_PORT, "Django"))) {
  console.log("   (Django is not started: clients can't send their shoot data until it runs.)\n");
} else {
  console.log(`▶ Starting Django with ${[PYTHON, ...PY.args].join(" ")} ...`);
  // "migrate" first: creates any new tables (e.g. the shoot data table), then the server
  const migrate = spawn(PYTHON, [...PY.args, "manage.py", "migrate", "--noinput"], { cwd: BACKEND, stdio: "inherit" });
  const migrated = await new Promise((done) => {
    migrate.on("exit", done);
    migrate.on("error", () => done(1));
  });
  if (migrated !== 0) {
    console.log("\n⚠  Django's \"migrate\" failed (see the message above). Usually PostgreSQL is not running:");
    console.log("   start it (Windows: Services → postgresql → Start), then run  npm run local  again.");
    console.log("   Django is started anyway.\n");
  }
  console.log(`▶ Starting Django on port ${DJANGO_PORT} ...`);
  django = spawn(PYTHON, [...PY.args, "manage.py", "runserver", `127.0.0.1:${DJANGO_PORT}`, "--noreload"], {
    cwd: BACKEND,
    stdio: ["ignore", "inherit", "inherit"],
  });
  django.on("error", (e) => console.log(`\n✖ Django could not start: ${e.message}\n`));
  django.on("exit", (code) => console.log(`\n⚠  Django stopped (code ${code}). The shoot data won't work until it runs.\n`));
  // Say clearly when it's up (or not)
  let up = false;
  for (let i = 0; i < 60 && !up && django.exitCode === null; i++) {
    await wait(250);
    up = await portInUse(DJANGO_PORT);
  }
  console.log(
    up
      ? `✓ Django is running on http://127.0.0.1:${DJANGO_PORT}\n`
      : `⚠  Django did not start on port ${DJANGO_PORT} (see the messages above).\n`
  );
}

console.log("▶ Starting the website ...\n");
const vite = spawn(process.execPath, ["node_modules/vite/bin/vite.js"], { stdio: "inherit" });
vite.on("exit", () => {
  php.kill();
  django?.kill();
  process.exit(0);
});

// Ctrl + C stops both
process.on("SIGINT", () => {
  php.kill();
  django?.kill();
  vite.kill();
  process.exit(0);
});
