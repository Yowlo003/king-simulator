# GitHub Upload Guide — `king-simulator`

Your repository already includes:
- `README.md` (project overview, controls, structure, MIT license link)
- `LICENSE` (MIT License — `Copyright (c) 2026 Yahiko003 (@Yowlo003)`)
- `.gitignore` (ignores `node_modules` and `dist`)

---

## 1. Create the repository on GitHub
1. Sign in at https://github.com/Yowlo003.
2. Click **New repository** (`+` button → **New repository**).
3. Set **Repository name** to: `king-simulator`
4. Choose **Public** (recommended for a community game) or **Private**.
5. **Do NOT** check **Add a README file**, **Add .gitignore**, or **Choose a license** — you already have all three in this folder.
6. Click **Create repository**.

Your repository URL will be:
`https://github.com/Yowlo003/king-simulator.git`

---

## 2. Optional: exclude backup zips (`ver/`)
Your `ver/` folder holds ~1.8 MB of older `.zip` snapshots. If you don't want them uploaded to GitHub, run:

```powershell
cd D:\Angelou-Project\king-sim-var1
Add-Content .gitignore "`nver"
```

---

## 3. Check Git & set your identity (first time only)
```powershell
cd D:\Angelou-Project\king-sim-var1
git --version
git config --global user.name "Yahiko003"
git config --global user.email "YOUR-GITHUB-EMAIL@users.noreply.github.com"
```

*(You can use your real email or GitHub's private `noreply` address from **GitHub → Settings → Emails**.)*

---

## 4. Initialize, commit, and upload
Run these commands in Windows PowerShell:

```powershell
cd D:\Angelou-Project\king-sim-var1
git init
git branch -M main
git add .
git status
git commit -m "Initial commit: King Simulator"
git remote add origin https://github.com/Yowlo003/king-simulator.git
git push -u origin main
```

- Check `git status` to make sure `node_modules` and `dist` are **not** staged.
- When `git push` runs, Git Credential Manager will open a sign-in window for GitHub.

---

## 5. Pushing future updates
Whenever you make changes later:

```powershell
cd D:\Angelou-Project\king-sim-var1
git add .
git commit -m "Describe your change"
git push
```

---

## 6. Optional: publish live with GitHub Pages
Because `king-simulator` is a static Vite browser game, you can host it free on GitHub Pages at:
`https://yowlo003.github.io/king-simulator/`

1. In `vite.config.js`, add `base: '/king-simulator/'`.
2. Add a GitHub Actions workflow at `.github/workflows/deploy.yml` that runs `npm ci`, `npm run build`, and deploys `dist/`.
3. On GitHub, open **Settings → Pages → Build and deployment → Source: GitHub Actions**.

---

## 7. Quick troubleshooting
- **`git` is not recognized:** Install Git for Windows from https://git-scm.com/download/win and restart PowerShell.
- **`remote origin already exists`:** Run `git remote set-url origin https://github.com/Yowlo003/king-simulator.git` instead of `git remote add`.
- **Authentication failed:** Sign in through the browser prompt, or create a **Personal Access Token** in **GitHub → Settings → Developer settings → Tokens** and use it as your password.
