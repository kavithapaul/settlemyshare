# Settle My Share
Split group trip expenses and see who pays whom. No sign-up or server; data stays in your browser.

## Run locally
Install Node.js 22, then:

    npm install
    npm run dev      # open the address shown
    npm test
    npm run build

## Publish free on GitHub Pages
1. Create a free account at github.com.
2. New repository, name it `settlemyshare`, choose **Public**.
3. Upload everything in this folder, including the `.github` folder and `package-lock.json`, to the `main` branch. GitHub Desktop is the easiest way: clone the empty repository, copy the files in, commit, push.
4. In the repository: Settings > Pages > Source: **GitHub Actions**.
5. Actions tab > Deploy to GitHub Pages > Run workflow.
6. Your site: `https://YOUR-USERNAME.github.io/settlemyshare/`

Later pushes to `main` redeploy automatically. For a custom base path, set the `BASE_PATH` environment variable when building.

## Notes
Amounts are stored as integer paise. Transfers are the fewest possible for up to 15 unsettled people, and near-minimal beyond that.
