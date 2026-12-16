# Putting the Work Scheduler live on Hostinger (PHP + MySQL)

The Work Scheduler now saves everything in your **Hostinger MySQL database**:
accounts, team logins, clients, plans, shoots, editing work, and uploaded files.
That's what lets Rushi log in on his own phone and see only his own shoots.

You only do steps 1–3 once. After that, every update is just step 4 + 5.

---

## 1. Fill in the settings file (on your computer, in VS Code)

Open **`public/api/config.php`**. Right now it has your **computer's** (XAMPP) values
(`127.0.0.1`, `ws`, `root`). Before uploading, change these 4 lines to your **Hostinger** values:

| Setting | What to put |
|---|---|
| `db_host` | `localhost` |
| `db_name` | hPanel → Databases → **Management** → the "MySQL database" column (looks like `u123456789_workscheduler`) |
| `db_user` | Same table, the "MySQL user" column (looks like `u123456789_wsadmin`) |
| `db_password` | The password you chose when you created the database. **Type it yourself. Don't send it to anyone.** |

(Your computer keeps working with XAMPP, because `config.local.php` is used there.)

No email setup is needed: Create Account saves the account at once, with no code.

> Keep `db_host` as `localhost`. Hostinger's database is on the same server.

## 2. Build the website

In the VS Code terminal, inside the `kraftcone-exact-react` folder:

```
npm install
npm run build
```

This makes the `dist` folder. Inside it there is now an **`api`** folder too: that's the server part.

## 3. Check the upload size limit (once)

Raw shoot videos can be big. In hPanel → **Advanced → PHP Configuration → PHP Options**, set:

- `upload_max_filesize` → **512M** (or the highest it allows)
- `post_max_size` → **512M**
- `max_execution_time` → **300**

If Hostinger allows less, files bigger than the limit get a clear "too big" message.
For those, the shooter or editor can send a Google Drive link instead.

## 4. Upload

hPanel → **Files → File Manager** → open **`public_html`**.

1. Delete the old website files there, **but not** the folder `api/uploads` if it already exists
   (it holds the uploaded videos).
2. Upload **everything inside** `dist` (not the `dist` folder itself), including the `api` folder
   and the hidden `.htaccess` file.

## 5. Test it

1. Open **https://kraftcone.in/api/auth/me**. You should see `{"error":"Please log in."}`.
   - If you see **"Can't connect to the database"**, check the 3 database lines in `config.php`.
2. Open **https://kraftcone.in/work-scheduler/** → **Create Account** → you're taken to Log in.
3. Log in → open the **Team** tab → add Rushi as a **Shooter** with a first password →
   click **Send on WhatsApp** to send him his login details.

---

## Who sees what

| Person | Tabs they see | What's in them |
|---|---|---|
| **Admin** (business owner) | All tabs + **Team** | Everything |
| **Shooter** | Shoot Team | Only the shoots you ticked them for on "Assign Team" |
| **Editor** | Editors | Only the editing work you sent to them |
| **Social Media** | Social Media | Only the approved videos you gave them ("Assigned to") |
| **Client** | Planning + My Projects | Planning: their own plans to review (approve / ask for changes). My Projects: buttons to their booking and videos |

The **server** checks this on every request, not just the menu.

## How people get an account

- **Plan review needs a login.** When a client opens their plan link, they first create an
  account (or log in). There the dropdown offers only Business Owner (Admin) and Client,
  and no join code is needed. After logging in they go straight to the plan.
  Booking and video links still open without logging in.

- **Business owner:** Create Account → "I am a" dropdown: "Business Owner (Admin)" → business details.
- **Everyone else:** Create Account → in the "I am a" dropdown choose Shooter, Editor, Social Media or Client →
  type the **business join code** (on your Team tab; use "Send on WhatsApp" to share it).
  They're in your business at once.
- Or the admin adds a team member directly on the Team tab with a first password.
- Login: choose the same role in the "Log in as" dropdown, then email and password.
- "Make a new code" on the Team tab stops the old code (people already in stay in).
  Remove anyone you don't recognise from the Team list.

## Seeing your data in Hostinger

hPanel → Databases → **phpMyAdmin** → **Enter phpMyAdmin**, then click a table:

- `accounts`: every business that created an account
- `users`: everyone who can log in (admin, team and clients), with their role.
  Passwords are stored only as a secure fingerprint, never as readable text.
- `records`: clients, plans, bookings, teams, editing jobs and notifications
- `files`: the uploaded videos (the files themselves are in `public_html/api/uploads`)

## Testing on your computer (optional)

You need XAMPP (PHP + MySQL) on your computer.

1. Start **MySQL** in the XAMPP Control Panel.
2. `public/api/config.local.php` has your local database details
   (`127.0.0.1`, `ws`, `root`, no password). It's used only on your computer;
   on Hostinger it is ignored.
3. In the VS Code terminal: `npm run local` (starts PHP and the website together),
   then open http://localhost:5173/work-scheduler/
