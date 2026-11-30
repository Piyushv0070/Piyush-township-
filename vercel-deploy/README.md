# Piyush Township Models - Vercel Deployment Package

This folder is **100% ready to deploy directly to Vercel** with zero configuration required.

---

### Option 1: Deploy with Vercel CLI (Fastest)

1. Open your terminal in this `vercel-deploy` directory:
   ```bash
   cd vercel-deploy
   ```

2. Run the Vercel deploy command:
   ```bash
   npx vercel --prod
   ```

3. Follow the quick prompts in your terminal:
   - Set up and deploy? **Yes** (`Y`)
   - Which scope? Select your personal or team account
   - Link to existing project? **No** (`N`)
   - Project name: `piyush-township-models` (or press Enter)
   - Directory located at: `./` (press Enter)

Your site will be live instantly with a production URL like `https://piyush-township-models.vercel.app`!

---

### Option 2: Deploy via Vercel Web Dashboard (Import GitHub Repo)

1. Go to [https://vercel.com/new](https://vercel.com/new).
2. Connect your GitHub account and import your repository:
   **`https://github.com/Piyushv0070/Piyush-township-`**
3. In the **Project Settings**:
   - Set **Root Directory** to: `vercel-deploy` (or leave as root `/` because root `vercel.json` is also pre-configured!)
4. Click **Deploy**.

---

### Included Features in this Build:
- **3D Isometric View**: Three.js masterplan with 31 extruded plots, hover elevation (+16 units), drop shadows, rolling mint hills, and floating badges.
- **2D Blueprint View**: Orthographic top-down 1:1 CAD survey plan aligned with area chart table.
- **Street View (Road View)**: Eye-level road cruise along the 9.00 Mt avenue with waypoints and miniature cars.
- **Villa Cutaway (Roof Toggle)**: Exterior terracotta roof toggle revealing furnished interior villa layouts.
- **Authentication**: Developer / Owner portal with secure password verification.
- **2D-to-3D Layout Converter Studio**: Upload any CAD/survey layout image and generate interactive 3D plots.
